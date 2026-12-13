# PRATICHAR formalisation

Lean 4.36, plain core, no Mathlib, no `sorry` / `admit` / `native_decide`.

- `Pratichar/Taxonomy.lean` — the closed vocabulary: `Service`,
  `Jurisdiction`, `Cover`, `Recruitment`, `Comms`, `PaymentMethod`,
  `Exfiltration`, `DetectionTrigger`, `Outcome`, `ClaimStatus`, and the
  `CaseRecord` structure. Every dimension has an explicit
  `notEstablished` constructor; complete value lists with membership and
  no-duplicate lemmas.
- `Pratichar/Counts.lean` — generic counting: `countWhere`, `countBy`,
  `distribution`, and the proved arithmetic the site relies on (a
  distribution over a complete duplicate-free value list sums to the
  total; predicates partition; shards add; distinct values are disjoint),
  instantiated per dimension.
- `Pratichar/Data.lean` — **generated** by `scripts/generate.py` from
  `../data/cases-*.json`. Do not edit by hand. Empty and clearly marked
  PLACEHOLDER until case data lands.
- `status.json` — generated counts + theorem inventory, baked into the
  site by `../scripts/ingest.mjs`.

## Ingest + check

```sh
python3 formalisation/scripts/generate.py   # data/cases-*.json -> Data.lean + status.json
cd formalisation && lake build              # kernel-checks everything
python3 formalisation/scripts/generate.py --checked   # record the clean build
```

The formalisation checks *counting*, not the truth of any case.
Classification follows the public record as ingested, and the record is
detected cases only — survivorship bias is structural and stated, never
proved away.

## Classification rules (ingestion)

`scripts/generate.py` mirrors `../scripts/ingest.mjs` exactly; the
taxonomy constructors and order mirror `../lib/taxonomy.js`. In brief
(full text in `../README.md`): explicit service names win; Russian
aggregate/unspecified labels (Salisbury, 2022 waves, two services named
together) are `russiaAggregate`, never `gru`/`svr`/`fsb`; Soviet-era
sets and bare USSR/Soviet are `kgb`; "China (MSS …)" is `mss` but
MSS-not-proved and bare China/PRC are `chinaState`; ISI/"Pakistani
intelligence" is `isi` with the raw label preserved; `otherAllied` only
where the record itself says allied/own. Outcome is by final
disposition (`charged` → `pending`, labelled "Charged / pending";
convicted + swap/pardon suffix stays `convicted`). Claim status is
derived transparently where `claim_status` carries an outcome word:
genuine value wins, else `service_status` proved/alleged/denied →
confirmed/alleged/contested, else convicted → confirmed, charged →
alleged, expelled → reported, acquitted/dropped → contested. Cover
adds `diaspora` (diplomat variants → `diplomat`); detection adds
`technical`. Payment/recruitment/comms/exfiltration NOT ESTABLISHED
counts are honest and are not inflated away.
