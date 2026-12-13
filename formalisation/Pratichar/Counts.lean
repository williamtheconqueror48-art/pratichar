import Pratichar.Taxonomy

/-!
# PRATICHAR — counting, proved

Every number on the site is a count or a distribution over the ingested
`List CaseRecord`. This module proves, once and generically, the
arithmetic those displays rely on:

* a count never exceeds the total;
* a predicate and its negation partition the total;
* counts add over concatenation (so per-file shards add up);
* a distribution over a complete, duplicate-free value list sums to
  exactly the total — no case double-counted, none dropped, and
  `notEstablished` counted like any other value.

Instantiations for each taxonomy dimension follow at the end. No
`sorry`, no `admit`, no `native_decide`; plain Lean core, no Mathlib.
-/

namespace Pratichar

/-- Cases satisfying a decidable predicate. -/
def countWhere (p : CaseRecord → Bool) (cases : List CaseRecord) : Nat :=
  (cases.filter p).length

/-- Cases whose field `f` equals `v`. -/
def countBy {α : Type} [DecidableEq α] (f : CaseRecord → α) (v : α)
    (cases : List CaseRecord) : Nat :=
  countWhere (fun c => decide (f c = v)) cases

/-- The distribution of field `f` over a list of values, in list order. -/
def distribution {α : Type} [DecidableEq α] (f : CaseRecord → α)
    (values : List α) (cases : List CaseRecord) : List Nat :=
  values.map (fun v => countBy f v cases)

theorem countWhere_nil (p : CaseRecord → Bool) : countWhere p [] = 0 := rfl

theorem countWhere_cons (p : CaseRecord → Bool) (c : CaseRecord)
    (cases : List CaseRecord) :
    countWhere p (c :: cases) =
      (if p c then 1 else 0) + countWhere p cases := by
  unfold countWhere
  by_cases h : p c = true <;> simp [h] <;> omega

theorem countBy_cons {α : Type} [DecidableEq α] (f : CaseRecord → α)
    (v : α) (c : CaseRecord) (cases : List CaseRecord) :
    countBy f v (c :: cases) =
      (if f c = v then 1 else 0) + countBy f v cases := by
  unfold countBy
  rw [countWhere_cons]
  by_cases h : f c = v <;> simp [h]

theorem countWhere_le_length (p : CaseRecord → Bool)
    (cases : List CaseRecord) :
    countWhere p cases ≤ cases.length := by
  unfold countWhere
  exact List.length_filter_le _ _

theorem countBy_le_length {α : Type} [DecidableEq α] (f : CaseRecord → α)
    (v : α) (cases : List CaseRecord) :
    countBy f v cases ≤ cases.length :=
  countWhere_le_length _ _

/-- A predicate and its negation partition the total. -/
theorem countWhere_add_countWhere_not (p : CaseRecord → Bool)
    (cases : List CaseRecord) :
    countWhere p cases + countWhere (fun c => !p c) cases = cases.length := by
  induction cases with
  | nil => rfl
  | cons c cases ih =>
    rw [countWhere_cons, countWhere_cons]
    by_cases h : p c = true <;> simp [h] <;> omega

/-- Counts add over concatenation: shard files (`data/cases-*.json`)
    can be counted separately and summed. -/
theorem countWhere_append (p : CaseRecord → Bool)
    (xs ys : List CaseRecord) :
    countWhere p (xs ++ ys) = countWhere p xs + countWhere p ys := by
  unfold countWhere
  rw [List.filter_append, List.length_append]

theorem countBy_append {α : Type} [DecidableEq α] (f : CaseRecord → α)
    (v : α) (xs ys : List CaseRecord) :
    countBy f v (xs ++ ys) = countBy f v xs + countBy f v ys :=
  countWhere_append _ _ _

/-- Distinct values of the same field count disjointly: no case is
    counted under two values of one dimension. -/
theorem countBy_add_countBy_of_ne {α : Type} [DecidableEq α]
    (f : CaseRecord → α) {v w : α} (h : v ≠ w) (cases : List CaseRecord) :
    countBy f v cases + countBy f w cases ≤ cases.length := by
  induction cases with
  | nil => simp [countBy, countWhere]
  | cons c cases ih =>
    rw [countBy_cons, countBy_cons]
    simp only [List.length_cons]
    by_cases hv : f c = v
    · have hw : ¬ f c = w := fun hw => h (hv.symm.trans hw)
      simp [hv, h]; omega
    · by_cases hw : f c = w <;> simp [hv, hw, Ne.symm h] <;> omega

/-- Helper: adding one case whose value is in the list raises the
    distribution sum by exactly one. -/
theorem distribution_sum_cons {α : Type} [DecidableEq α] (f : CaseRecord → α)
    {values : List α} (hnd : values.Nodup) {c : CaseRecord}
    (hmem : f c ∈ values) (cases : List CaseRecord) :
    (distribution f values (c :: cases)).sum =
      (distribution f values cases).sum + 1 := by
  induction values with
  | nil => simp at hmem
  | cons v values ih =>
    rw [List.nodup_cons] at hnd
    simp only [List.mem_cons] at hmem
    simp only [distribution, List.map_cons, List.sum_cons]
    by_cases hv : f c = v
    · have hsame : values.map (fun w => countBy f w (c :: cases)) =
          values.map (fun w => countBy f w cases) := by
        apply List.map_congr_left
        intro w hw
        rw [countBy_cons]
        have hne : f c ≠ w := fun hEq => hnd.1 (hv ▸ hEq ▸ hw)
        simp [hne]
      rw [hsame, countBy_cons]
      simp [hv]
      omega
    · have hmem' : f c ∈ values := hmem.resolve_left hv
      have hih := ih hnd.2 hmem'
      simp only [distribution] at hih
      rw [countBy_cons]
      simp [hv]
      omega

/-- The headline lemma: a distribution over a complete, duplicate-free
    value list sums to the total number of cases. Every case counted
    exactly once — including the `notEstablished` ones. -/
theorem distribution_sum {α : Type} [DecidableEq α] (f : CaseRecord → α)
    {values : List α} (hnd : values.Nodup)
    (hcover : ∀ c : CaseRecord, f c ∈ values) (cases : List CaseRecord) :
    (distribution f values cases).sum = cases.length := by
  induction cases with
  | nil =>
    simp only [distribution, countBy, countWhere, List.filter_nil,
      List.length_nil]
    clear hnd hcover
    induction values with
    | nil => rfl
    | cons v values ih => simp [ih]
  | cons c cases ih =>
    rw [distribution_sum_cons f hnd (hcover c) cases, ih]
    simp

theorem distribution_length {α : Type} [DecidableEq α] (f : CaseRecord → α)
    (values : List α) (cases : List CaseRecord) :
    (distribution f values cases).length = values.length := by
  unfold distribution
  exact List.length_map _

/-! ## Per-dimension instantiations

Each distribution shown in the pattern explorer sums to the total. -/

theorem service_distribution_sum (cases : List CaseRecord) :
    (distribution CaseRecord.service allServices cases).sum =
      cases.length :=
  distribution_sum _ nodup_allServices (fun _ => mem_allServices _) cases

theorem jurisdiction_distribution_sum (cases : List CaseRecord) :
    (distribution CaseRecord.jurisdiction allJurisdictions cases).sum =
      cases.length :=
  distribution_sum _ nodup_allJurisdictions
    (fun _ => mem_allJurisdictions _) cases

theorem cover_distribution_sum (cases : List CaseRecord) :
    (distribution CaseRecord.cover allCovers cases).sum = cases.length :=
  distribution_sum _ nodup_allCovers (fun _ => mem_allCovers _) cases

theorem recruitment_distribution_sum (cases : List CaseRecord) :
    (distribution CaseRecord.recruitment allRecruitments cases).sum =
      cases.length :=
  distribution_sum _ nodup_allRecruitments (fun _ => mem_allRecruitments _) cases

theorem comms_distribution_sum (cases : List CaseRecord) :
    (distribution CaseRecord.comms allComms cases).sum = cases.length :=
  distribution_sum _ nodup_allComms (fun _ => mem_allComms _) cases

theorem payment_distribution_sum (cases : List CaseRecord) :
    (distribution CaseRecord.payment allPaymentMethods cases).sum =
      cases.length :=
  distribution_sum _ nodup_allPaymentMethods
    (fun _ => mem_allPaymentMethods _) cases

theorem exfiltration_distribution_sum (cases : List CaseRecord) :
    (distribution CaseRecord.exfiltration allExfiltrations cases).sum =
      cases.length :=
  distribution_sum _ nodup_allExfiltrations
    (fun _ => mem_allExfiltrations _) cases

theorem detection_distribution_sum (cases : List CaseRecord) :
    (distribution CaseRecord.detection allDetectionTriggers cases).sum =
      cases.length :=
  distribution_sum _ nodup_allDetectionTriggers
    (fun _ => mem_allDetectionTriggers _) cases

theorem outcome_distribution_sum (cases : List CaseRecord) :
    (distribution CaseRecord.outcome allOutcomes cases).sum =
      cases.length :=
  distribution_sum _ nodup_allOutcomes (fun _ => mem_allOutcomes _) cases

theorem claimStatus_distribution_sum (cases : List CaseRecord) :
    (distribution CaseRecord.claimStatus allClaimStatuses cases).sum =
      cases.length :=
  distribution_sum _ nodup_allClaimStatuses
    (fun _ => mem_allClaimStatuses _) cases

/-- Confirmed + not-confirmed = total: the claim-strength headline
    cannot silently drop contested or alleged cases. -/
theorem confirmed_add_not_confirmed (cases : List CaseRecord) :
    countBy CaseRecord.claimStatus .confirmed cases +
      countWhere (fun c => !(decide (c.claimStatus = .confirmed))) cases =
      cases.length :=
  countWhere_add_countWhere_not _ cases

end Pratichar
