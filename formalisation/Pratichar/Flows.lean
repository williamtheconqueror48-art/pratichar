import Pratichar.Data

/-!
# PRATICHAR — Sankey flow counts and offence-to-arrest spans

Two extensions of the counting formalisation, both about numbers the
site displays:

* **Flow counts.** For each Sankey transition (service → cover,
  cover → detection, detection → outcome) every ribbon count is a
  `flowCount` over `ingestedCases`. Generic theorems prove that the
  ribbons out of any source value sum to that value's stage count
  (row sums), the ribbons into any target value sum to that value's
  stage count (column sums), and all ribbons of a transition sum to
  the corpus total. The concrete nonzero ribbon lists are then
  kernel-checked (`by decide`) against expected lists generated from
  `public/data/cases.json` class fields by
  `scripts/generate_flows.py`, so the Lean encoding in `Data.lean`
  and the app JSON encoding are checked against each other, ribbon
  by ribbon — not merely in aggregate.

* **Offence-to-arrest spans.** `CaseRecord` carries a single `year`
  (detection / arrest / charge as recorded), not separate offence
  and arrest years, so the span inputs are a generated list
  (`offenceArrestSpans`, between the GENERATED markers below) derived
  from `dates.offenceStart` / `dates.arrest` in
  `public/data/cases.json`: one entry per case where *both* years
  are recorded, `span = arrest year - offence-start year`, with the
  case's outcome class carried alongside so pending (disposition
  censored) cases can be counted. Cases missing either year are
  excluded, never imputed; the span is observed for pending cases
  (the arrest happened — it is the disposition that is censored).
  Theorems pin the count, sum (hence the mean), maximum, median
  (via a proved-sorted list), and pending count.

Everything here describes the detected, publicly documented record
only. A span distribution over detected cases says nothing about how
long undetected espionage runs; that survivorship limit is stated,
not proved away. No `sorry`, no `admit`, no `native_decide`.
-/

namespace Pratichar

/-! ## Flow counts, generically -/

/-- Cases whose field `f` equals `a` *and* whose field `g` equals
    `b`: the width of one Sankey ribbon. -/
def flowCount {α β : Type} [DecidableEq α] [DecidableEq β]
    (f : CaseRecord → α) (g : CaseRecord → β) (a : α) (b : β)
    (cases : List CaseRecord) : Nat :=
  countWhere (fun c => decide (f c = a ∧ g c = b)) cases

/-- The nonzero ribbons of a transition, in source-list then
    target-list order. Zero ribbons are dropped, as on the site. -/
def ribbons {α β : Type} [DecidableEq α] [DecidableEq β]
    (f : CaseRecord → α) (g : CaseRecord → β)
    (sources : List α) (targets : List β)
    (cases : List CaseRecord) : List (α × β × Nat) :=
  (sources.flatMap fun a =>
    targets.map fun b => (a, b, flowCount f g a b cases)).filter
    (fun r => r.2.2 != 0)

theorem countWhere_congr {p q : CaseRecord → Bool}
    (h : ∀ c, p c = q c) (cases : List CaseRecord) :
    countWhere p cases = countWhere q cases := by
  unfold countWhere
  rw [List.filter_congr (fun c _ => h c)]

/-- A ribbon count is the target count within the source-filtered
    sub-corpus. This is the bridge that lets `distribution_sum`
    prove the row and column sums. -/
theorem flowCount_eq_countBy_filter {α β : Type}
    [DecidableEq α] [DecidableEq β]
    (f : CaseRecord → α) (g : CaseRecord → β) (a : α) (b : β)
    (cases : List CaseRecord) :
    flowCount f g a b cases =
      countBy g b (cases.filter fun c => decide (f c = a)) := by
  unfold flowCount countBy countWhere
  rw [List.filter_filter]
  congr 1
  apply List.filter_congr
  intro c _
  by_cases hf : f c = a <;> by_cases hg : g c = b <;> simp [hf, hg]

/-- Row sums: the ribbons out of source value `a`, summed over a
    complete duplicate-free target list, equal `a`'s stage count.
    No case with `f = a` is dropped or double-counted on its way
    across the transition. -/
theorem flowCount_row_sum {α β : Type} [DecidableEq α] [DecidableEq β]
    (f : CaseRecord → α) (g : CaseRecord → β) (a : α)
    {targets : List β} (hnd : targets.Nodup)
    (hcover : ∀ c : CaseRecord, g c ∈ targets)
    (cases : List CaseRecord) :
    (targets.map fun b => flowCount f g a b cases).sum =
      countBy f a cases := by
  have h := distribution_sum g hnd hcover
    (cases.filter fun c => decide (f c = a))
  unfold distribution at h
  have hmap : (targets.map fun b => flowCount f g a b cases) =
      targets.map (fun b =>
        countBy g b (cases.filter fun c => decide (f c = a))) :=
    List.map_congr_left (fun b _ => flowCount_eq_countBy_filter f g a b cases)
  rw [hmap]
  exact h

/-- Column sums: the ribbons into target value `b`, summed over a
    complete duplicate-free source list, equal `b`'s stage count. -/
theorem flowCount_column_sum {α β : Type} [DecidableEq α] [DecidableEq β]
    (f : CaseRecord → α) (g : CaseRecord → β) (b : β)
    {sources : List α} (hnd : sources.Nodup)
    (hcover : ∀ c : CaseRecord, f c ∈ sources)
    (cases : List CaseRecord) :
    (sources.map fun a => flowCount f g a b cases).sum =
      countBy g b cases := by
  have h := distribution_sum f hnd hcover
    (cases.filter fun c => decide (g c = b))
  unfold distribution at h
  have hmap : (sources.map fun a => flowCount f g a b cases) =
      sources.map (fun a =>
        countBy f a (cases.filter fun c => decide (g c = b))) := by
    apply List.map_congr_left
    intro a _
    unfold flowCount countBy countWhere
    rw [List.filter_filter]
    congr 1
  rw [hmap]
  exact h

theorem sum_flatMap {α : Type} (f : α → List Nat) (l : List α) :
    (l.flatMap f).sum = (l.map fun a => (f a).sum).sum := by
  induction l with
  | nil => rfl
  | cons a l ih => simp [List.flatMap_cons, List.sum_append, ih]

/-- Transition total: every ribbon of a transition, summed over
    complete duplicate-free source and target lists, equals the
    number of cases. A Sankey transition neither creates nor loses
    cases. -/
theorem flowCount_total {α β : Type} [DecidableEq α] [DecidableEq β]
    (f : CaseRecord → α) (g : CaseRecord → β)
    {sources : List α} {targets : List β}
    (hsnd : sources.Nodup) (hscover : ∀ c : CaseRecord, f c ∈ sources)
    (htnd : targets.Nodup) (htcover : ∀ c : CaseRecord, g c ∈ targets)
    (cases : List CaseRecord) :
    ((sources.flatMap fun a =>
      targets.map fun b => flowCount f g a b cases)).sum =
      cases.length := by
  rw [sum_flatMap]
  have hmap : (sources.map fun a =>
        (targets.map fun b => flowCount f g a b cases).sum) =
      distribution f sources cases :=
    List.map_congr_left (fun a _ =>
      flowCount_row_sum f g a htnd htcover cases)
  rw [hmap]
  exact distribution_sum f hsnd hscover cases

/-! ## Stage totals on the ingested corpus

Each Sankey stage's distribution sums to the corpus total, 401. -/

theorem ingested_service_stage_total :
    (distribution CaseRecord.service allServices ingestedCases).sum
      = 401 := by
  rw [service_distribution_sum, ingested_total]

theorem ingested_cover_stage_total :
    (distribution CaseRecord.cover allCovers ingestedCases).sum
      = 401 := by
  rw [cover_distribution_sum, ingested_total]

theorem ingested_detection_stage_total :
    (distribution CaseRecord.detection allDetectionTriggers
      ingestedCases).sum = 401 := by
  rw [detection_distribution_sum, ingested_total]

theorem ingested_outcome_stage_total :
    (distribution CaseRecord.outcome allOutcomes ingestedCases).sum
      = 401 := by
  rw [outcome_distribution_sum, ingested_total]

/-! ## The three transitions, instantiated

Row sums, column sums, and the 401 total for service → cover,
cover → detection, and detection → outcome on `ingestedCases`. -/

theorem service_cover_row_sum (a : Service) :
    (allCovers.map fun b =>
      flowCount CaseRecord.service CaseRecord.cover a b
        ingestedCases).sum =
      countBy CaseRecord.service a ingestedCases :=
  flowCount_row_sum _ _ a nodup_allCovers (fun _ => mem_allCovers _) _

theorem service_cover_column_sum (b : Cover) :
    (allServices.map fun a =>
      flowCount CaseRecord.service CaseRecord.cover a b
        ingestedCases).sum =
      countBy CaseRecord.cover b ingestedCases :=
  flowCount_column_sum _ _ b nodup_allServices
    (fun _ => mem_allServices _) _

theorem service_cover_flow_total :
    ((allServices.flatMap fun a =>
      allCovers.map fun b =>
        flowCount CaseRecord.service CaseRecord.cover a b
          ingestedCases)).sum = 401 := by
  rw [flowCount_total _ _ nodup_allServices (fun _ => mem_allServices _)
    nodup_allCovers (fun _ => mem_allCovers _), ingested_total]

theorem cover_detection_row_sum (a : Cover) :
    (allDetectionTriggers.map fun b =>
      flowCount CaseRecord.cover CaseRecord.detection a b
        ingestedCases).sum =
      countBy CaseRecord.cover a ingestedCases :=
  flowCount_row_sum _ _ a nodup_allDetectionTriggers
    (fun _ => mem_allDetectionTriggers _) _

theorem cover_detection_column_sum (b : DetectionTrigger) :
    (allCovers.map fun a =>
      flowCount CaseRecord.cover CaseRecord.detection a b
        ingestedCases).sum =
      countBy CaseRecord.detection b ingestedCases :=
  flowCount_column_sum _ _ b nodup_allCovers (fun _ => mem_allCovers _) _

theorem cover_detection_flow_total :
    ((allCovers.flatMap fun a =>
      allDetectionTriggers.map fun b =>
        flowCount CaseRecord.cover CaseRecord.detection a b
          ingestedCases)).sum = 401 := by
  rw [flowCount_total _ _ nodup_allCovers (fun _ => mem_allCovers _)
    nodup_allDetectionTriggers (fun _ => mem_allDetectionTriggers _),
    ingested_total]

theorem detection_outcome_row_sum (a : DetectionTrigger) :
    (allOutcomes.map fun b =>
      flowCount CaseRecord.detection CaseRecord.outcome a b
        ingestedCases).sum =
      countBy CaseRecord.detection a ingestedCases :=
  flowCount_row_sum _ _ a nodup_allOutcomes (fun _ => mem_allOutcomes _) _

theorem detection_outcome_column_sum (b : Outcome) :
    (allDetectionTriggers.map fun a =>
      flowCount CaseRecord.detection CaseRecord.outcome a b
        ingestedCases).sum =
      countBy CaseRecord.outcome b ingestedCases :=
  flowCount_column_sum _ _ b nodup_allDetectionTriggers
    (fun _ => mem_allDetectionTriggers _) _

theorem detection_outcome_flow_total :
    ((allDetectionTriggers.flatMap fun a =>
      allOutcomes.map fun b =>
        flowCount CaseRecord.detection CaseRecord.outcome a b
          ingestedCases)).sum = 401 := by
  rw [flowCount_total _ _ nodup_allDetectionTriggers
    (fun _ => mem_allDetectionTriggers _)
    nodup_allOutcomes (fun _ => mem_allOutcomes _), ingested_total]

/-- The nonzero service → cover ribbons computed from the Lean
    encoding (`ingestedCases`). Checked below against the expected
    list generated from `public/data/cases.json`. -/
def serviceCoverRibbons : List (Service × Cover × Nat) :=
  ribbons CaseRecord.service CaseRecord.cover
    allServices allCovers ingestedCases

/-- The nonzero cover → detection ribbons from `ingestedCases`. -/
def coverDetectionRibbons : List (Cover × DetectionTrigger × Nat) :=
  ribbons CaseRecord.cover CaseRecord.detection
    allCovers allDetectionTriggers ingestedCases

/-- The nonzero detection → outcome ribbons from `ingestedCases`. -/
def detectionOutcomeRibbons : List (DetectionTrigger × Outcome × Nat) :=
  ribbons CaseRecord.detection CaseRecord.outcome
    allDetectionTriggers allOutcomes ingestedCases

/-! ## Offence-to-arrest spans: sorting machinery

Plain insertion sort, defined here (rather than `List.mergeSort`,
whose well-founded recursion does not reduce under `decide`) and
proved sorted and a permutation of its input, so the median read
off the sorted span list is a proved median of the span list. -/

def insertNat (x : Nat) : List Nat → List Nat
  | [] => [x]
  | y :: ys => if x ≤ y then x :: y :: ys else y :: insertNat x ys

def sortNat : List Nat → List Nat
  | [] => []
  | x :: xs => insertNat x (sortNat xs)

theorem mem_insertNat {x z : Nat} {l : List Nat} :
    z ∈ insertNat x l ↔ z = x ∨ z ∈ l := by
  induction l with
  | nil => simp [insertNat]
  | cons y ys ih =>
    unfold insertNat
    by_cases h : x ≤ y
    · simp [h]
    · simp only [h, ↓reduceIte, List.mem_cons, ih]
      exact or_left_comm

theorem insertNat_perm (x : Nat) (l : List Nat) :
    (insertNat x l).Perm (x :: l) := by
  induction l with
  | nil => exact List.Perm.refl _
  | cons y ys ih =>
    unfold insertNat
    by_cases h : x ≤ y
    · simp [h]
    · simp only [h, ↓reduceIte]
      exact (List.Perm.cons y ih).trans (List.Perm.swap x y ys)

theorem sortNat_perm (l : List Nat) : (sortNat l).Perm l := by
  induction l with
  | nil => exact List.Perm.refl _
  | cons x xs ih =>
    unfold sortNat
    exact (insertNat_perm x (sortNat xs)).trans (List.Perm.cons x ih)

theorem sortNat_length (l : List Nat) :
    (sortNat l).length = l.length :=
  (sortNat_perm l).length_eq

theorem insertNat_pairwise {x : Nat} {l : List Nat}
    (h : l.Pairwise (· ≤ ·)) : (insertNat x l).Pairwise (· ≤ ·) := by
  induction l with
  | nil => simp [insertNat]
  | cons y ys ih =>
    rw [List.pairwise_cons] at h
    unfold insertNat
    by_cases hxy : x ≤ y
    · simp only [hxy, ↓reduceIte, List.pairwise_cons]
      constructor
      · intro z hz
        rcases List.mem_cons.mp hz with rfl | hz
        · exact hxy
        · exact Nat.le_trans hxy (h.1 z hz)
      · exact ⟨h.1, h.2⟩
    · simp only [hxy, ↓reduceIte, List.pairwise_cons]
      constructor
      · intro z hz
        rcases mem_insertNat.mp hz with rfl | hz
        · omega
        · exact h.1 z hz
      · exact ih h.2

theorem sortNat_sorted (l : List Nat) :
    (sortNat l).Pairwise (· ≤ ·) := by
  induction l with
  | nil => simp [sortNat]
  | cons x xs ih =>
    unfold sortNat
    exact insertNat_pairwise ih

/-- One offence-to-arrest span input: whole years from offence start
    to arrest, with the case's outcome class (so pending /
    disposition-censored cases are countable). Generated below. -/
structure SpanRecord where
  span : Nat
  outcome : Outcome
deriving DecidableEq, Repr, Inhabited

-- BEGIN GENERATED (scripts/generate_flows.py — do not edit by hand)
/-! Generated from `public/data/cases.json` (401 cases) by
    `scripts/generate_flows.py`. Expected ribbon lists are in
    taxonomy order; the `decide` theorems check them against
    the ribbons computed from `ingestedCases`. -/

/-- Expected nonzero service → cover ribbons (81 ribbons,
    totalling 401), from `cases.json` class fields. -/
def serviceCoverRibbonsExpected : List (Service × Cover × Nat) :=
  [
    (.isi, .diplomat, 3), (.isi, .student, 1), (.isi, .military, 6),
    (.isi, .official, 3), (.isi, .diaspora, 2), (.isi, .other, 19),
    (.isi, .notEstablished, 1), (.mss, .student, 2), (.mss, .business, 3),
    (.mss, .academic, 1), (.mss, .official, 5), (.mss, .diaspora, 5),
    (.mss, .other, 7), (.chinaState, .diplomat, 2),
    (.chinaState, .student, 3), (.chinaState, .business, 32),
    (.chinaState, .academic, 9), (.chinaState, .military, 5),
    (.chinaState, .official, 17), (.chinaState, .diaspora, 1),
    (.chinaState, .other, 6), (.cia, .official, 1), (.cia, .other, 1),
    (.fsb, .student, 2), (.fsb, .business, 2), (.fsb, .other, 8),
    (.fsb, .notEstablished, 1), (.gru, .diplomat, 5), (.gru, .academic, 1),
    (.gru, .military, 2), (.gru, .official, 5), (.gru, .other, 9),
    (.gru, .notEstablished, 1), (.svr, .diplomat, 3), (.svr, .business, 5),
    (.svr, .academic, 1), (.svr, .official, 1), (.svr, .other, 6),
    (.kgb, .diplomat, 8), (.kgb, .business, 3), (.kgb, .academic, 1),
    (.kgb, .military, 5), (.kgb, .official, 11), (.kgb, .other, 4),
    (.russiaAggregate, .diplomat, 76), (.russiaAggregate, .business, 3),
    (.russiaAggregate, .academic, 1), (.russiaAggregate, .military, 3),
    (.russiaAggregate, .official, 5), (.russiaAggregate, .diaspora, 1),
    (.russiaAggregate, .other, 26), (.russiaAggregate, .notEstablished, 1),
    (.iran, .diplomat, 3), (.iran, .business, 5), (.iran, .military, 2),
    (.iran, .official, 1), (.iran, .diaspora, 4), (.iran, .other, 3),
    (.iran, .notEstablished, 1), (.northKorea, .business, 2),
    (.northKorea, .diaspora, 2), (.northKorea, .other, 2),
    (.cuba, .official, 4), (.cuba, .other, 1),
    (.israelAllied, .business, 2), (.israelAllied, .official, 3),
    (.otherAllied, .military, 1), (.otherAllied, .official, 1),
    (.other, .diplomat, 3), (.other, .business, 4), (.other, .military, 2),
    (.other, .official, 2), (.other, .diaspora, 1), (.other, .other, 5),
    (.notEstablished, .diplomat, 3), (.notEstablished, .student, 1),
    (.notEstablished, .business, 2), (.notEstablished, .academic, 1),
    (.notEstablished, .military, 2), (.notEstablished, .official, 2),
    (.notEstablished, .other, 1),
  ]

set_option maxRecDepth 16384 in
theorem service_cover_ribbons_verified :
    serviceCoverRibbons = serviceCoverRibbonsExpected := by
  decide

set_option maxRecDepth 16384 in
theorem service_cover_ribbons_count :
    serviceCoverRibbonsExpected.length = 81 := by decide

set_option maxRecDepth 16384 in
theorem service_cover_ribbons_total :
    (serviceCoverRibbonsExpected.map fun r => r.2.2).sum = 401 := by
  decide

/-- Expected nonzero cover → detection ribbons (43 ribbons,
    totalling 401), from `cases.json` class fields. -/
def coverDetectionRibbonsExpected : List (Cover × DetectionTrigger × Nat) :=
  [
    (.diplomat, .surveillance, 5), (.diplomat, .defector, 5),
    (.diplomat, .other, 6), (.diplomat, .notEstablished, 90),
    (.student, .surveillance, 6), (.student, .technical, 2),
    (.student, .notEstablished, 1), (.business, .surveillance, 34),
    (.business, .tipOff, 3), (.business, .defector, 3),
    (.business, .financialTrail, 1), (.business, .technical, 17),
    (.business, .other, 2), (.business, .notEstablished, 3),
    (.academic, .surveillance, 10), (.academic, .tipOff, 1),
    (.academic, .defector, 2), (.academic, .technical, 1),
    (.academic, .other, 1), (.military, .surveillance, 12),
    (.military, .tipOff, 5), (.military, .defector, 1),
    (.military, .technical, 1), (.military, .other, 8),
    (.military, .notEstablished, 1), (.official, .surveillance, 31),
    (.official, .tipOff, 2), (.official, .defector, 13),
    (.official, .financialTrail, 1), (.official, .technical, 3),
    (.official, .other, 8), (.official, .notEstablished, 3),
    (.diaspora, .surveillance, 14), (.diaspora, .tipOff, 1),
    (.diaspora, .technical, 1), (.other, .surveillance, 27),
    (.other, .tipOff, 1), (.other, .defector, 3), (.other, .foreignTip, 1),
    (.other, .technical, 10), (.other, .other, 4),
    (.other, .notEstablished, 52), (.notEstablished, .notEstablished, 5),
  ]

set_option maxRecDepth 16384 in
theorem cover_detection_ribbons_verified :
    coverDetectionRibbons = coverDetectionRibbonsExpected := by
  decide

set_option maxRecDepth 16384 in
theorem cover_detection_ribbons_count :
    coverDetectionRibbonsExpected.length = 43 := by decide

set_option maxRecDepth 16384 in
theorem cover_detection_ribbons_total :
    (coverDetectionRibbonsExpected.map fun r => r.2.2).sum = 401 := by
  decide

/-- Expected nonzero detection → outcome ribbons (32 ribbons,
    totalling 401), from `cases.json` class fields. -/
def detectionOutcomeRibbonsExpected : List (DetectionTrigger × Outcome × Nat) :=
  [
    (.surveillance, .convicted, 87), (.surveillance, .acquitted, 4),
    (.surveillance, .expelled, 12), (.surveillance, .pending, 30),
    (.surveillance, .chargesDropped, 4), (.surveillance, .other, 2),
    (.tipOff, .convicted, 9), (.tipOff, .acquitted, 2),
    (.tipOff, .pending, 2), (.defector, .convicted, 17),
    (.defector, .acquitted, 1), (.defector, .expelled, 1),
    (.defector, .other, 8), (.financialTrail, .convicted, 1),
    (.financialTrail, .pending, 1), (.foreignTip, .pending, 1),
    (.technical, .convicted, 19), (.technical, .pending, 13),
    (.technical, .chargesDropped, 2), (.technical, .other, 1),
    (.other, .convicted, 18), (.other, .acquitted, 1),
    (.other, .expelled, 4), (.other, .pending, 4), (.other, .other, 2),
    (.notEstablished, .convicted, 46), (.notEstablished, .acquitted, 2),
    (.notEstablished, .expelled, 89), (.notEstablished, .exchanged, 1),
    (.notEstablished, .pending, 14), (.notEstablished, .chargesDropped, 1),
    (.notEstablished, .other, 2),
  ]

set_option maxRecDepth 16384 in
theorem detection_outcome_ribbons_verified :
    detectionOutcomeRibbons = detectionOutcomeRibbonsExpected := by
  decide

set_option maxRecDepth 16384 in
theorem detection_outcome_ribbons_count :
    detectionOutcomeRibbonsExpected.length = 32 := by decide

set_option maxRecDepth 16384 in
theorem detection_outcome_ribbons_total :
    (detectionOutcomeRibbonsExpected.map fun r => r.2.2).sum = 401 := by
  decide

/-! ## Offence-to-arrest spans (generated inputs)

One entry per case with both offence-start and arrest years
recorded (125 of 401); span is whole years, arrest minus
offence start. Missing years are excluded, never imputed.
Pending entries are disposition-censored, not span-censored:
the arrest, hence the span, is observed. -/

def offenceArrestSpans : List SpanRecord :=
  [
    ⟨4, .convicted⟩, ⟨4, .convicted⟩, ⟨4, .convicted⟩, ⟨4, .convicted⟩,
    ⟨4, .convicted⟩, ⟨4, .convicted⟩, ⟨4, .convicted⟩, ⟨4, .convicted⟩,
    ⟨8, .convicted⟩, ⟨11, .convicted⟩, ⟨8, .convicted⟩, ⟨11, .convicted⟩,
    ⟨6, .convicted⟩, ⟨11, .convicted⟩, ⟨11, .convicted⟩, ⟨8, .convicted⟩,
    ⟨12, .convicted⟩, ⟨2, .convicted⟩, ⟨14, .convicted⟩, ⟨19, .convicted⟩,
    ⟨0, .convicted⟩, ⟨18, .convicted⟩, ⟨1, .convicted⟩, ⟨33, .convicted⟩,
    ⟨5, .convicted⟩, ⟨2, .convicted⟩, ⟨5, .convicted⟩, ⟨9, .convicted⟩,
    ⟨9, .convicted⟩, ⟨2, .convicted⟩, ⟨10, .convicted⟩, ⟨31, .convicted⟩,
    ⟨17, .convicted⟩, ⟨16, .convicted⟩, ⟨28, .convicted⟩, ⟨23, .convicted⟩,
    ⟨13, .convicted⟩, ⟨30, .convicted⟩, ⟨6, .convicted⟩, ⟨3, .convicted⟩,
    ⟨0, .convicted⟩, ⟨21, .convicted⟩, ⟨4, .convicted⟩, ⟨5, .convicted⟩,
    ⟨0, .chargesDropped⟩, ⟨6, .convicted⟩, ⟨5, .convicted⟩,
    ⟨2, .chargesDropped⟩, ⟨6, .convicted⟩, ⟨3, .convicted⟩,
    ⟨19, .convicted⟩, ⟨0, .convicted⟩, ⟨27, .convicted⟩, ⟨3, .convicted⟩,
    ⟨0, .convicted⟩, ⟨1, .pending⟩, ⟨0, .convicted⟩, ⟨10, .convicted⟩,
    ⟨8, .convicted⟩, ⟨4, .convicted⟩, ⟨3, .convicted⟩, ⟨0, .convicted⟩,
    ⟨5, .convicted⟩, ⟨5, .convicted⟩, ⟨4, .convicted⟩, ⟨2, .convicted⟩,
    ⟨0, .convicted⟩, ⟨0, .convicted⟩, ⟨3, .convicted⟩, ⟨4, .convicted⟩,
    ⟨19, .convicted⟩, ⟨24, .convicted⟩, ⟨1, .convicted⟩, ⟨10, .convicted⟩,
    ⟨5, .convicted⟩, ⟨3, .acquitted⟩, ⟨0, .pending⟩, ⟨0, .pending⟩,
    ⟨6, .acquitted⟩, ⟨1, .convicted⟩, ⟨1, .convicted⟩, ⟨3, .convicted⟩,
    ⟨3, .convicted⟩, ⟨3, .convicted⟩, ⟨3, .convicted⟩, ⟨3, .convicted⟩,
    ⟨3, .convicted⟩, ⟨2, .acquitted⟩, ⟨2, .acquitted⟩, ⟨14, .pending⟩,
    ⟨1, .convicted⟩, ⟨1, .pending⟩, ⟨0, .convicted⟩, ⟨50, .convicted⟩,
    ⟨6, .acquitted⟩, ⟨5, .convicted⟩, ⟨7, .convicted⟩, ⟨2, .convicted⟩,
    ⟨3, .convicted⟩, ⟨3, .convicted⟩, ⟨1, .pending⟩, ⟨1, .convicted⟩,
    ⟨6, .convicted⟩, ⟨2, .pending⟩, ⟨22, .convicted⟩, ⟨2, .pending⟩,
    ⟨2, .convicted⟩, ⟨1, .pending⟩, ⟨2, .convicted⟩, ⟨2, .pending⟩,
    ⟨2, .convicted⟩, ⟨2, .pending⟩, ⟨4, .convicted⟩, ⟨1, .convicted⟩,
    ⟨4, .convicted⟩, ⟨0, .convicted⟩, ⟨1, .pending⟩, ⟨16, .pending⟩,
    ⟨4, .pending⟩, ⟨0, .pending⟩, ⟨0, .pending⟩, ⟨2, .pending⟩,
    ⟨1, .pending⟩, ⟨7, .convicted⟩, ⟨1, .pending⟩,
  ]

/-- Span years only, in `cases.json` order. -/
def spanYears : List Nat :=
  offenceArrestSpans.map SpanRecord.span

/-- Span years sorted ascending (proved sorted and a
    permutation of `spanYears` by `sortNat_sorted` /
    `sortNat_perm`). -/
def sortedSpanYears : List Nat := sortNat spanYears

set_option maxRecDepth 16384 in
theorem span_count : offenceArrestSpans.length = 125 := by
  decide

set_option maxRecDepth 16384 in
theorem span_years_length : spanYears.length = 125 := by
  decide

set_option maxRecDepth 16384 in
/-- Sum of spans; with `span_count` this fixes the mean at
    834/125 = 6.672 years. -/
theorem span_sum : spanYears.sum = 834 := by decide

set_option maxRecDepth 16384 in
/-- Mean span rounded to the nearest tenth of a year, in
    tenths: 67 tenths = 6.7 years.
    (Integer form: `(20 * sum + n) / (2 * n)`.) -/
theorem span_mean_tenths_rounded :
    (20 * spanYears.sum + offenceArrestSpans.length) /
      (2 * offenceArrestSpans.length) = 67 := by
  decide

set_option maxRecDepth 16384 in
theorem span_max_mem : 50 ∈ spanYears := by decide

set_option maxRecDepth 16384 in
theorem span_le_max : ∀ s ∈ spanYears, s ≤ 50 := by
  decide

/-- The sorted span list is a permutation of the spans, so
    the median theorem below reads off a genuine median. -/
theorem sorted_span_years_perm :
    sortedSpanYears.Perm spanYears :=
  sortNat_perm _

theorem sorted_span_years_sorted :
    sortedSpanYears.Pairwise (· ≤ ·) :=
  sortNat_sorted _

theorem sorted_span_years_length :
    sortedSpanYears.length = 125 := by
  unfold sortedSpanYears
  rw [sortNat_length]; exact span_years_length

set_option maxRecDepth 16384 in
/-- Median span: element 62 (0-based) of 125
    of the sorted spans is 4 years. -/
theorem span_median : sortedSpanYears[62]? = some 4 := by
  decide

set_option maxRecDepth 16384 in
/-- Pending (charged, no disposition yet) cases among the
    span subset: disposition-censored, span observed. -/
theorem span_pending_count :
    (offenceArrestSpans.filter
      fun r => decide (r.outcome = .pending)).length = 19 := by
  decide

set_option maxRecDepth 16384 in
/-- Outcome breakdown of the span subset, in taxonomy order
    (nonzero outcomes only). -/
theorem span_outcome_counts :
    ([.convicted, .acquitted, .pending, .chargesDropped] : List Outcome).map
      (fun o => (offenceArrestSpans.filter
        fun r => decide (r.outcome = o)).length) =
      [99, 5, 19, 2] := by
  decide

set_option maxRecDepth 16384 in
/-- Pending cases in the whole corpus, for context: only
    19 of them carry both span years. -/
theorem ingested_pending_total :
    countBy CaseRecord.outcome .pending ingestedCases = 65 := by
  decide

-- END GENERATED

end Pratichar
