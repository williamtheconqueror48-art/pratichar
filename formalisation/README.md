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
- `Pratichar/Flows.lean` — Sankey flow counts and offence-to-arrest
  spans. Generic theorems: ribbons out of any source value sum to its
  stage count (`flowCount_row_sum`), ribbons into any target value sum
  to its stage count (`flowCount_column_sum`), all ribbons of a
  transition sum to the corpus total (`flowCount_total`); instantiated
  for service → cover, cover → detection, detection → outcome, with
  each stage distribution summing to 401. The concrete nonzero ribbon
  lists (81 + 43 + 32 ribbons) are kernel-checked by `decide` against
  expected lists generated from `../public/data/cases.json` class
  fields, so the Lean and app-JSON encodings check each other ribbon
  by ribbon. `CaseRecord` has no offence/arrest years, so the span
  inputs are a generated list in the marked GENERATED section: one
  entry per case with both `dates.offenceStart` and `dates.arrest`
  years recorded (125 of 401; span = arrest year − offence-start
  year, outcome class carried along), missing years excluded, never
  imputed. Theorems pin n = 125, sum = 834 (mean 6.672, i.e. 6.7
  rounded), median 4 (middle element of a proved-sorted,
  proved-permutation list), max 50, and 19 pending among the 125
  (disposition-censored; the span itself is observed) of 65 pending
  corpus-wide. Regenerate that section with
  `scripts/generate_flows.py`; do not edit it by hand. The Flows
  module takes ~40 s to build, mostly the ribbon `decide`s.
- `status.json` — generated counts + theorem inventory, baked into the
  site by `../scripts/ingest.mjs`.

## Ingest + check

```sh
python3 formalisation/scripts/generate.py   # data/cases-*.json -> Data.lean + status.json
python3 formalisation/scripts/generate_flows.py  # public/data/cases.json -> Flows.lean GENERATED section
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
