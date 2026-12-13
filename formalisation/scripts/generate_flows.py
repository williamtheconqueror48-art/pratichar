#!/usr/bin/env python3
"""PRATICHAR flow + span generation for the Lean formalisation.

Reads ../../public/data/cases.json (app corpus; `cases` array with
serviceClass / coverClass / detectionClass / outcomeClass and
dates.offenceStart / dates.arrest) and regenerates the marked
GENERATED section of formalisation/Pratichar/Flows.lean:

  - expected nonzero ribbon lists for service->cover,
    cover->detection, detection->outcome, in taxonomy order
    (mirroring the all* lists in Pratichar/Taxonomy.lean), with
    `by decide` theorems checking them against the ribbons computed
    from `ingestedCases` (the Data.lean encoding). The two encodings
    come from different pipelines, so this is a genuine cross-check,
    ribbon by ribbon.
  - the offenceArrestSpans list: one SpanRecord per case where both
    offence-start and arrest years are recorded
    (span = arrest year - offence-start year, whole years; first
    4-digit year in each date string), outcome class carried along,
    in cases.json order. Theorems pin length, sum, mean rounded to
    tenths, maximum (membership + upper bound), median (middle
    element of the proved-sorted list), pending count, and the
    outcome breakdown of the span subset.

Cases missing either year are excluded, never imputed. A negative
span or unknown class string fails loudly, never silently coerced.

Usage:
  python3 formalisation/scripts/generate_flows.py
  cd formalisation && lake build   # kernel-checks the result
"""
import json
import os
import re
import sys
from collections import Counter

ROOT = os.path.normpath(
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
FORMAL = os.path.join(ROOT, "formalisation")
CASES_JSON = os.path.join(ROOT, "public", "data", "cases.json")
FLOWS_LEAN = os.path.join(FORMAL, "Pratichar", "Flows.lean")

BEGIN = "-- BEGIN GENERATED (scripts/generate_flows.py — do not edit by hand)"
END = "-- END GENERATED"

# Taxonomy order, mirroring Pratichar/Taxonomy.lean all* lists exactly.
SERVICES = ["raw", "ib", "isi", "mss", "chinaState", "cia", "mi6", "fsb",
            "gru", "svr", "kgb", "russiaAggregate", "iran", "northKorea",
            "cuba", "israelAllied", "otherAllied", "other", "notEstablished"]
COVERS = ["diplomat", "journalist", "student", "business", "ngo",
          "academic", "military", "official", "tourist", "diaspora",
          "none", "other", "notEstablished"]
DETECTIONS = ["surveillance", "tipOff", "defector", "intercept",
              "financialTrail", "stingOperation", "borderSearch",
              "confession", "foreignTip", "routineAudit", "technical",
              "other", "notEstablished"]
OUTCOMES = ["convicted", "acquitted", "expelled", "exchanged", "fled",
            "died", "pending", "chargesDropped", "pardoned", "other",
            "notEstablished"]

TRANSITIONS = [
    ("service_cover", "serviceClass", SERVICES, "Service",
     "coverClass", COVERS, "Cover", "serviceCoverRibbons"),
    ("cover_detection", "coverClass", COVERS, "Cover",
     "detectionClass", DETECTIONS, "DetectionTrigger",
     "coverDetectionRibbons"),
    ("detection_outcome", "detectionClass", DETECTIONS, "DetectionTrigger",
     "outcomeClass", OUTCOMES, "Outcome", "detectionOutcomeRibbons"),
]


def year_of(value):
    """First 4-digit year (18xx/19xx/20xx) in a date string, or None."""
    if value is None:
        return None
    m = re.search(r"(1[89]\d\d|20\d\d)", str(value))
    return int(m.group(1)) if m else None


def wrap(items, indent="    ", width=76):
    lines, cur = [], indent
    for it in items:
        if len(cur) + len(it) + 1 > width and cur.strip():
            lines.append(cur.rstrip())
            cur = indent
        cur += it + " "
    if cur.strip():
        lines.append(cur.rstrip())
    return lines


def main():
    with open(CASES_JSON, encoding="utf-8") as fh:
        cases = json.load(fh)["cases"]
    total = len(cases)

    for field, vocab in [("serviceClass", SERVICES), ("coverClass", COVERS),
                         ("detectionClass", DETECTIONS),
                         ("outcomeClass", OUTCOMES)]:
        unknown = sorted({c.get(field) for c in cases} - set(vocab))
        if unknown:
            sys.exit(f"generate_flows: unknown {field} values {unknown}; "
                     "extend Taxonomy.lean first, do not coerce")

    out = [BEGIN,
           "/-! Generated from `public/data/cases.json` "
           f"({total} cases) by",
           "    `scripts/generate_flows.py`. Expected ribbon lists are in",
           "    taxonomy order; the `decide` theorems check them against",
           "    the ribbons computed from `ingestedCases`. -/",
           ""]

    summary = []
    for stem, sfield, sorder, stype, tfield, torder, ttype, rdef in TRANSITIONS:
        counts = Counter((c[sfield], c[tfield]) for c in cases)
        ribbons = [(a, b, counts[(a, b)])
                   for a in sorder for b in torder if counts.get((a, b))]
        assert sum(n for _, _, n in ribbons) == total, stem
        expected = f"{rdef}Expected"
        out += [f"/-- Expected nonzero {stem.replace('_', ' → ')} ribbons "
                f"({len(ribbons)} ribbons,",
                f"    totalling {total}), from `cases.json` class fields. -/",
                f"def {expected} : List ({stype} × {ttype} × Nat) :=",
                "  ["]
        out += wrap([f"(.{a}, .{b}, {n})," for a, b, n in ribbons])
        out += ["  ]",
                "",
                "set_option maxRecDepth 16384 in",
                f"theorem {stem}_ribbons_verified :",
                f"    {rdef} = {expected} := by",
                "  decide",
                "",
                "set_option maxRecDepth 16384 in",
                f"theorem {stem}_ribbons_count :",
                f"    {expected}.length = {len(ribbons)} := by decide",
                "",
                "set_option maxRecDepth 16384 in",
                f"theorem {stem}_ribbons_total :",
                f"    ({expected}.map fun r => r.2.2).sum = {total} := by",
                "  decide",
                ""]
        summary.append(f"{stem}: {len(ribbons)} nonzero ribbons, "
                       f"total {total}")

    # --- offence-to-arrest spans -------------------------------------
    spans = []  # (span, outcomeClass), cases.json order
    for c in cases:
        dates = c.get("dates") or {}
        start = year_of(dates.get("offenceStart"))
        arrest = year_of(dates.get("arrest"))
        if start is None or arrest is None:
            continue
        span = arrest - start
        if span < 0:
            sys.exit(f"generate_flows: negative span for {c.get('id')}: "
                     f"offenceStart={dates.get('offenceStart')!r} "
                     f"arrest={dates.get('arrest')!r}")
        spans.append((span, c["outcomeClass"]))

    n = len(spans)
    years = [s for s, _ in spans]
    total_years = sum(years)
    # Mean in tenths, rounded to nearest (half up).
    mean_tenths = (20 * total_years + n) // (2 * n)
    ordered = sorted(years)
    assert n % 2 == 1, "median index below assumes odd n; revisit if even"
    median_idx = n // 2
    median = ordered[median_idx]
    maximum = max(years)
    pending = sum(1 for _, o in spans if o == "pending")
    outcome_counts = [(o, sum(1 for _, oc in spans if oc == o))
                      for o in OUTCOMES
                      if any(oc == o for _, oc in spans)]
    assert sum(k for _, k in outcome_counts) == n
    corpus_pending = sum(1 for c in cases if c["outcomeClass"] == "pending")

    out += ["/-! ## Offence-to-arrest spans (generated inputs)",
            "",
            "One entry per case with both offence-start and arrest years",
            f"recorded ({n} of {total}); span is whole years, arrest minus",
            "offence start. Missing years are excluded, never imputed.",
            "Pending entries are disposition-censored, not span-censored:",
            "the arrest, hence the span, is observed. -/",
            "",
            "def offenceArrestSpans : List SpanRecord :=",
            "  ["]
    out += wrap([f"⟨{s}, .{o}⟩," for s, o in spans])
    out += ["  ]",
            "",
            "/-- Span years only, in `cases.json` order. -/",
            "def spanYears : List Nat :=",
            "  offenceArrestSpans.map SpanRecord.span",
            "",
            "/-- Span years sorted ascending (proved sorted and a",
            "    permutation of `spanYears` by `sortNat_sorted` /",
            "    `sortNat_perm`). -/",
            "def sortedSpanYears : List Nat := sortNat spanYears",
            "",
            "set_option maxRecDepth 16384 in",
            f"theorem span_count : offenceArrestSpans.length = {n} := by",
            "  decide",
            "",
            "set_option maxRecDepth 16384 in",
            f"theorem span_years_length : spanYears.length = {n} := by",
            "  decide",
            "",
            "set_option maxRecDepth 16384 in",
            "/-- Sum of spans; with `span_count` this fixes the mean at",
            f"    {total_years}/{n} = {total_years / n:.3f} years. -/",
            f"theorem span_sum : spanYears.sum = {total_years} := by decide",
            "",
            "set_option maxRecDepth 16384 in",
            "/-- Mean span rounded to the nearest tenth of a year, in",
            f"    tenths: {mean_tenths} tenths = {mean_tenths / 10:.1f} years.",
            "    (Integer form: `(20 * sum + n) / (2 * n)`.) -/",
            "theorem span_mean_tenths_rounded :",
            "    (20 * spanYears.sum + offenceArrestSpans.length) /",
            f"      (2 * offenceArrestSpans.length) = {mean_tenths} := by",
            "  decide",
            "",
            "set_option maxRecDepth 16384 in",
            f"theorem span_max_mem : {maximum} ∈ spanYears := by decide",
            "",
            "set_option maxRecDepth 16384 in",
            f"theorem span_le_max : ∀ s ∈ spanYears, s ≤ {maximum} := by",
            "  decide",
            "",
            "/-- The sorted span list is a permutation of the spans, so",
            "    the median theorem below reads off a genuine median. -/",
            "theorem sorted_span_years_perm :",
            "    sortedSpanYears.Perm spanYears :=",
            "  sortNat_perm _",
            "",
            "theorem sorted_span_years_sorted :",
            "    sortedSpanYears.Pairwise (· ≤ ·) :=",
            "  sortNat_sorted _",
            "",
            "theorem sorted_span_years_length :",
            f"    sortedSpanYears.length = {n} := by",
            "  unfold sortedSpanYears",
            "  rw [sortNat_length]; exact span_years_length",
            "",
            "set_option maxRecDepth 16384 in",
            f"/-- Median span: element {median_idx} (0-based) of {n}",
            f"    of the sorted spans is {median} years. -/",
            f"theorem span_median : sortedSpanYears[{median_idx}]? = "
            f"some {median} := by",
            "  decide",
            "",
            "set_option maxRecDepth 16384 in",
            "/-- Pending (charged, no disposition yet) cases among the",
            "    span subset: disposition-censored, span observed. -/",
            "theorem span_pending_count :",
            "    (offenceArrestSpans.filter",
            f"      fun r => decide (r.outcome = .pending)).length = {pending} := by",
            "  decide",
            "",
            "set_option maxRecDepth 16384 in",
            "/-- Outcome breakdown of the span subset, in taxonomy order",
            "    (nonzero outcomes only). -/",
            "theorem span_outcome_counts :",
            "    ([" + ", ".join(f".{o}" for o, _ in outcome_counts) +
            "] : List Outcome).map",
            "      (fun o => (offenceArrestSpans.filter",
            "        fun r => decide (r.outcome = o)).length) =",
            "      [" + ", ".join(str(k) for _, k in outcome_counts) +
            "] := by",
            "  decide",
            "",
            "set_option maxRecDepth 16384 in",
            "/-- Pending cases in the whole corpus, for context: only",
            f"    {pending} of them carry both span years. -/",
            "theorem ingested_pending_total :",
            "    countBy CaseRecord.outcome .pending ingestedCases = "
            f"{corpus_pending} := by",
            "  decide",
            "",
            END]

    with open(FLOWS_LEAN, encoding="utf-8") as fh:
        text = fh.read()
    if BEGIN not in text or END not in text:
        sys.exit(f"generate_flows: GENERATED markers not found in {FLOWS_LEAN}")
    head, rest = text.split(BEGIN, 1)
    _, tail = rest.split(END, 1)
    with open(FLOWS_LEAN, "w", encoding="utf-8") as fh:
        fh.write(head + "\n".join(out) + tail)

    for line in summary:
        print(f"generate_flows: {line}")
    print(f"generate_flows: spans n={n} sum={total_years} "
          f"mean={total_years / n:.3f} (rounded {mean_tenths / 10:.1f}) "
          f"median={median} max={maximum} pending={pending} "
          f"outcomes={outcome_counts}")
    print("generate_flows: rewrote GENERATED section of "
          "Pratichar/Flows.lean")


if __name__ == "__main__":
    main()
