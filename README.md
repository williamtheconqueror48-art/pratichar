# PRATICHAR

Espionage case law, made checkable. Publicly documented espionage cases
classified on one taxonomy, distributions computed from the ingested
record, counting formalised in Lean 4 — detected cases only,
survivorship bias stated, not hidden.

*Anticipated live URL: https://pratichar.vercel.app · Repository:
https://github.com/williamtheconqueror48-art/pratichar (coordinator
verifies both at deploy).*

## Run it

```sh
npm install
npm run ingest        # data/cases-*.json -> baked JSON for the app
npm run ingest:lean   # data/cases-*.json -> Lean data module + status.json
npm run dev           # local development
npm run build         # production build (fully static export into out/)
cd formalisation && lake build   # kernel-check the counting
python3 formalisation/scripts/generate.py --checked  # record a clean build
npm run ingest        # re-bake so the site shows the checked status
```

No database, deliberately: the data changes only when a new case snapshot
is ingested, so everything is baked to static JSON at build time.

## Data contract

Data workers drop shards at `data/cases-*.json`: a JSON array of case
objects (or `{ "cases": [...] }`). Field names are matched tolerantly
(aliases + snake/camel equivalence); the canonical fields are:

`id`, `title`, `year` (or `arrest_date` / `outcome_date` /
`offence_start`), `jurisdiction`, `service` (alias `adversary_service`),
`cover` (`accused_role_cover`), `recruitment` (`recruitment_approach`),
`comms` (`handling_comms`), `payment_method`, `exfiltration_method`,
`detection_trigger`, `outcome`, `claim_status`, `source_urls`
(+ optional `source_hashes`, `court_or_agency`,
`accused_name_public_record`, `target_country`, `target_sector`,
`sentence`, `service_status`, `notes`, dates).

Rules both ingestions enforce:

- **Nothing invented.** Missing/unknown fields become NOT ESTABLISHED
  (Lean: `.notEstablished`), shown and counted like any other value.
- **No promotion by substring.** Exact/segment matching plus the ordered
  rules below, so "SVR/GRU/FSB not individually established" cannot
  classify as FSB; it lands in `russiaAggregate` with the raw label
  preserved and filterable.
- **Raw preserved.** Every original field rides along in the baked case
  record (`raw`); jurisdiction/service filter on the recorded label.
- **Placeholder is flagged.** With no shards, ingestion emits an empty,
  `placeholder: true` dataset and the site says so on its face. A
  placeholder snapshot must never be deployed as real.

## Taxonomy

One closed vocabulary, mirrored in `formalisation/Pratichar/Taxonomy.lean`
and `lib/taxonomy.js` (same constructors, same order): Service,
Jurisdiction, Cover, Recruitment, Comms, PaymentMethod, Exfiltration,
DetectionTrigger, Outcome, ClaimStatus. Every dimension has `other`
(record establishes something unnamed; raw label kept) where applicable
and `notEstablished`. Claim status is CONFIRMED / REPORTED / ALLEGED /
CONTESTED / NOT ESTABLISHED — denials are first-class, never promoted.

### Classification rules

Implemented identically in `formalisation/scripts/generate.py` and
`scripts/ingest.mjs`; raw labels are always preserved alongside the class.

- **Service.** Explicit service names win (GRU, SVR, FSB, KGB/NKVD, MSS,
  ISI, CIA, R&AW, IB, MI6, IRGC/MOIS). Aggregate or unspecified
  attributions get aggregate classes, never a named service: Russian
  aggregate labels — including the Salisbury and 2022 expulsion waves,
  and labels naming two Russian/Soviet services together (FSB/GRU,
  KGB/SVR) — are `russiaAggregate`; Soviet-era sets (NKVD/KGB/MGB/MVD)
  and bare USSR/Soviet are `kgb`. "China (MSS …)" is `mss`, but
  "MSS not proved / not named" and bare China/PRC/Chinese intelligence
  are `chinaState` (MSS not proved); China labels whose state link or
  service is explicitly NOT ESTABLISHED are `notEstablished`. ISI and
  "Pakistani intelligence" are `isi` (raw label preserved); bare
  Pakistan / military / PAEC stays `other`. IRGC/MOIS/Iranian
  intelligence is `iran`; North Korea/DPRK is `northKorea`; Cuba/DGI is
  `cuba`; Israel/Mossad is `israelAllied`; `otherAllied` is only where
  the record itself labels the service allied/own (ASIS, reported
  Ukraine) — alliance is never inferred, so Norwegian, Saudi, Iraqi,
  Indian (RAW not proved) and similar named services stay `other`.
- **Outcome.** By final disposition: convicted with a swap/pardon
  suffix stays `convicted`; `charged` / `charged/alleged` with no later
  disposition is `pending`, labelled "Charged / pending";
  charged-then-exchanged is `exchanged`; acquitted, expelled and
  dropped are as recorded.
- **Claim status.** Where a shard's `claim_status` field carries an
  outcome word instead of a claim status, it is derived mechanically:
  a genuine claim-status value wins as recorded; else `service_status`
  proved → CONFIRMED, alleged → ALLEGED, denied → CONTESTED; else from
  the classified outcome — convicted → CONFIRMED, charged → ALLEGED,
  expelled → REPORTED, acquitted/dropped → CONTESTED (exchanged →
  REPORTED, pardoned → CONFIRMED, anything else NOT ESTABLISHED).
  The raw `claim_status` and `service_status` fields ride along
  unedited in every baked case record.
- **Cover / detection.** `diaspora` is its own cover class; any
  diplomat/diplomatic variant is `diplomat`. `technical` detection is
  its own class, not narrowed to `intercept`.
- **Honest NOT ESTABLISHED.** Payment, recruitment, comms and
  exfiltration NOT ESTABLISHED counts are not inflated away; only
  obvious exact aliases were added there.

## Visualisation

- **The river** (`#river`): Sankey flow service → cover → detection
  trigger → outcome over all ingested cases. Ribbon widths are counted
  cases; NOT ESTABLISHED is a hatched stream at every stage; acquitted /
  charges-dropped ribbons are green. Hover reads count and share;
  clicking a node or ribbon filters the case library. Nodes are
  keyboard-focusable; a full flow table under the river is the text
  alternative; on narrow screens the river scrolls horizontally with
  legible labels. Custom SVG (`components/River.js`, `lib/flows.js`),
  no chart library.
- **Survival curve** (`#survival`): offence-start year to arrest year
  where both are recorded (n=125, median 4 years, mean 6.7, max 50 on
  the 2026-12-13 snapshot), empirical step chart, pending cases marked
  censored, survivorship caveat on the chart.
- **The wall** (`#wall`): one tile per case coloured by outcome,
  filterable by service / jurisdiction / outcome / decade; every tile
  opens its case record.

Every ribbon count, stage total and survival input is kernel-checked
in Lean (`formalisation/Pratichar/Flows.lean`) against the corpus
encoding; JS counts are cross-checked against Lean with zero
mismatches.

## Formalisation

`formalisation/` — Lean 4.36, plain core, no Mathlib, no
`sorry`/`admit`/`native_decide`. `Counts.lean` proves the arithmetic the
site relies on once, generically (a distribution over a complete
duplicate-free value list sums to the total; predicates partition;
shards add; distinct values are disjoint), instantiated per dimension.
`Pratichar/Data.lean` and `status.json` are generated from the same
shards the app ingests; JS and Lean counts are cross-checked at
ingestion time by the coordinator. Lean checks counting, never the
truth of a case. See `formalisation/README.md`.

## Method and limits

- **Survivorship bias is structural.** Only detected, publicly
  documented cases exist here. Every distribution describes how
  espionage fails and what states choose to disclose — never espionage
  as such. A channel with count zero may simply never have been caught.
- **Allegation is not fact.** Expulsions and charges carry their claim
  status on their face; aggregate counts (names not established) and
  named individual cases coexist, labelled, and are not commensurable
  units.
- **Sources are per-case**, linked in the library, hashed where the
  shard carries hashes. A case with no source link says so.
- Snapshot date and shard list are baked into `data/summary.json` and
  shown on the site.

## Design

NOESIS/PARISIMAN editorial style: Tiro Devanagari Hindi serif, Anek
Latin labels, Fira Code mono; warm paper / dark via `light-dark()`,
hairlines, big serif numbers. Featured/OG image generated by
`scripts/make_og.py` (black 1200×630, cream serif, प्रतिचर); metadata
points at `https://pratichar.vercel.app/og.png`.

MIT-licensed code and site text; case facts belong to their sources.
