/-!
# PRATICHAR — taxonomy

One closed vocabulary for publicly documented espionage cases. Every
dimension has an explicit `notEstablished` constructor: a field the public
record does not establish is a value in the data, never a silent omission,
and it is counted like every other value. `other` means the record
establishes something the vocabulary does not name; the raw label is kept
alongside the constructor in `CaseRecord` (see `serviceLabel` etc. in the
generated data module's comments / the app JSON), so `other` never erases
what the source actually said.

These types classify *detected, publicly documented* cases only. Nothing
here — and no distribution computed from it — says anything about
undetected espionage. That survivorship limit is a property of the
record, stated on the site, not a theorem.
-/

namespace Pratichar

/-- The sponsoring / tasking service as established by the public record.
    Explicit service names win. Aggregate / unspecified attributions get
    their own constructors (`russiaAggregate`, `chinaState`) so they are
    never silently promoted to a named service: a Salisbury / 2022-wave
    "Russian intelligence (aggregate …)" record is `russiaAggregate`, not
    `gru`/`fsb`, and "China" without MSS in the label is `chinaState`,
    not `mss`. `otherAllied` is only for records that themselves label
    the service allied / own; alliance is never inferred. -/
inductive Service where
  | raw            -- Research and Analysis Wing (India)
  | ib             -- Intelligence Bureau (India)
  | isi            -- Inter-Services Intelligence (Pakistan)
  | mss            -- Ministry of State Security (China), named in record
  | chinaState     -- China / PRC state; MSS not proved in the label
  | cia            -- Central Intelligence Agency (USA)
  | mi6            -- Secret Intelligence Service (UK)
  | fsb            -- Federal Security Service (Russia)
  | gru            -- Main Directorate (Russia), named in record
  | svr            -- Foreign Intelligence Service (Russia), named
  | kgb            -- KGB / Soviet services (NKVD/KGB and kin)
  | russiaAggregate -- Russian intelligence, aggregate / unspecified
  | iran           -- IRGC / MOIS / Iranian intelligence
  | northKorea     -- North Korea / DPRK state
  | cuba           -- Cuba (DGI and kin)
  | israelAllied   -- Israel, labelled allied in the record
  | otherAllied    -- other service the record labels allied / own
  | other
  | notEstablished
deriving DecidableEq, Repr, Inhabited

/-- Jurisdiction in which the case was prosecuted / officially recorded. -/
inductive Jurisdiction where
  | india
  | pakistan
  | china
  | usa
  | uk
  | russia
  | other
  | notEstablished
deriving DecidableEq, Repr, Inhabited

/-- Cover under which the person operated, as established by the record. -/
inductive Cover where
  | diplomat
  | journalist
  | student
  | business
  | ngo
  | academic
  | military
  | official       -- government / insider position, no separate cover
  | tourist
  | diaspora       -- diaspora / community position as recorded
  | none           -- record establishes there was no cover
  | other
  | notEstablished
deriving DecidableEq, Repr, Inhabited

/-- Recruitment / motivation channel (MICE and its neighbours). -/
inductive Recruitment where
  | ideological
  | financial
  | coercion       -- blackmail / compromise
  | ego
  | honeytrap
  | kinship        -- ethnic, family or community tie
  | falseFlag
  | volunteer      -- walk-in
  | other
  | notEstablished
deriving DecidableEq, Repr, Inhabited

/-- Handler communication channel. -/
inductive Comms where
  | deadDrop
  | handlerMeeting
  | encryptedMessaging
  | email
  | phone
  | radio
  | courier
  | socialMedia
  | other
  | notEstablished
deriving DecidableEq, Repr, Inhabited

/-- How the person was paid, if the record establishes payment. -/
inductive PaymentMethod where
  | cash
  | bankTransfer
  | hawala
  | crypto
  | inKind
  | none           -- record establishes no payment
  | other
  | notEstablished
deriving DecidableEq, Repr, Inhabited

/-- How material left the target. -/
inductive Exfiltration where
  | documents      -- paper / photographs of documents
  | digitalFiles
  | physicalMedia  -- USB / storage device carried out
  | upload         -- email / network upload
  | verbal         -- memorised / reported orally
  | other
  | notEstablished
deriving DecidableEq, Repr, Inhabited

/-- What, on the public record, triggered detection. -/
inductive DetectionTrigger where
  | surveillance
  | tipOff
  | defector
  | intercept      -- communications interception
  | financialTrail
  | stingOperation
  | borderSearch
  | confession
  | foreignTip     -- tip from a foreign service / government
  | routineAudit
  | technical      -- technical means, as recorded (not narrowed to intercept)
  | other
  | notEstablished
deriving DecidableEq, Repr, Inhabited

/-- Outcome of the case on the public record. `pending` is the
    charged / pending class: a "charged" (or "charged/alleged") record
    with no later disposition. A conviction with a swap/pardon suffix
    stays `convicted`; the suffix does not override the verdict. -/
inductive Outcome where
  | convicted
  | acquitted
  | expelled
  | exchanged
  | fled
  | died
  | pending        -- charged / pending, no disposition yet
  | chargesDropped
  | pardoned
  | other
  | notEstablished
deriving DecidableEq, Repr, Inhabited

/-- Claim-strength of the case as a whole. Denials and contest are
    first-class: a `contested` case is counted as contested, never
    silently promoted to `confirmed`. Where a shard's `claim_status`
    field carries an outcome word instead of a claim status, ingestion
    derives this mechanically (see README): `service_status` proved →
    `confirmed`, alleged → `alleged`, denied → `contested`; otherwise
    convicted → `confirmed`, charged → `alleged`, expelled →
    `reported`, acquitted/dropped → `contested`. Raw fields are
    preserved in the app record either way. -/
inductive ClaimStatus where
  | confirmed      -- court record / official primary document
  | reported       -- reputable reporting, no primary document in hand
  | alleged        -- official allegation, untested / unproven
  | contested      -- denied or materially disputed on the record
  | notEstablished
deriving DecidableEq, Repr, Inhabited

/-- One publicly documented case, classified. `year` is the year of
    detection / arrest / charge as recorded (`none` = NOT ESTABLISHED).
    `sourceCount` is the number of source links carried in the app JSON;
    the links themselves live there, not in the formalisation. -/
structure CaseRecord where
  id : String
  title : String
  year : Option Nat
  jurisdiction : Jurisdiction
  service : Service
  cover : Cover
  recruitment : Recruitment
  comms : Comms
  payment : PaymentMethod
  exfiltration : Exfiltration
  detection : DetectionTrigger
  outcome : Outcome
  claimStatus : ClaimStatus
  sourceCount : Nat
deriving DecidableEq, Repr, Inhabited

/-! ## Complete value lists

Each `all*` list enumerates its type exactly once. The two lemmas per
type (membership + no duplicates) are what make a distribution over the
list sum to the total number of cases — proved once, generically, in
`Pratichar.Counts`, then instantiated per dimension. -/

def allServices : List Service :=
  [.raw, .ib, .isi, .mss, .chinaState, .cia, .mi6, .fsb, .gru, .svr, .kgb,
   .russiaAggregate, .iran, .northKorea, .cuba, .israelAllied, .otherAllied,
   .other, .notEstablished]
def allJurisdictions : List Jurisdiction :=
  [.india, .pakistan, .china, .usa, .uk, .russia, .other, .notEstablished]
def allCovers : List Cover :=
  [.diplomat, .journalist, .student, .business, .ngo, .academic, .military,
   .official, .tourist, .diaspora, .none, .other, .notEstablished]
def allRecruitments : List Recruitment :=
  [.ideological, .financial, .coercion, .ego, .honeytrap, .kinship,
   .falseFlag, .volunteer, .other, .notEstablished]
def allComms : List Comms :=
  [.deadDrop, .handlerMeeting, .encryptedMessaging, .email, .phone, .radio,
   .courier, .socialMedia, .other, .notEstablished]
def allPaymentMethods : List PaymentMethod :=
  [.cash, .bankTransfer, .hawala, .crypto, .inKind, .none, .other,
   .notEstablished]
def allExfiltrations : List Exfiltration :=
  [.documents, .digitalFiles, .physicalMedia, .upload, .verbal, .other,
   .notEstablished]
def allDetectionTriggers : List DetectionTrigger :=
  [.surveillance, .tipOff, .defector, .intercept, .financialTrail,
   .stingOperation, .borderSearch, .confession, .foreignTip, .routineAudit,
   .technical, .other, .notEstablished]
def allOutcomes : List Outcome :=
  [.convicted, .acquitted, .expelled, .exchanged, .fled, .died, .pending,
   .chargesDropped, .pardoned, .other, .notEstablished]
def allClaimStatuses : List ClaimStatus :=
  [.confirmed, .reported, .alleged, .contested, .notEstablished]

theorem mem_allServices (v : Service) : v ∈ allServices := by
  cases v <;> simp [allServices]
theorem mem_allJurisdictions (v : Jurisdiction) : v ∈ allJurisdictions := by
  cases v <;> simp [allJurisdictions]
theorem mem_allCovers (v : Cover) : v ∈ allCovers := by
  cases v <;> simp [allCovers]
theorem mem_allRecruitments (v : Recruitment) : v ∈ allRecruitments := by
  cases v <;> simp [allRecruitments]
theorem mem_allComms (v : Comms) : v ∈ allComms := by
  cases v <;> simp [allComms]
theorem mem_allPaymentMethods (v : PaymentMethod) : v ∈ allPaymentMethods := by
  cases v <;> simp [allPaymentMethods]
theorem mem_allExfiltrations (v : Exfiltration) : v ∈ allExfiltrations := by
  cases v <;> simp [allExfiltrations]
theorem mem_allDetectionTriggers (v : DetectionTrigger) :
    v ∈ allDetectionTriggers := by
  cases v <;> simp [allDetectionTriggers]
theorem mem_allOutcomes (v : Outcome) : v ∈ allOutcomes := by
  cases v <;> simp [allOutcomes]
theorem mem_allClaimStatuses (v : ClaimStatus) : v ∈ allClaimStatuses := by
  cases v <;> simp [allClaimStatuses]

theorem nodup_allServices : allServices.Nodup := by decide
theorem nodup_allJurisdictions : allJurisdictions.Nodup := by decide
theorem nodup_allCovers : allCovers.Nodup := by decide
theorem nodup_allRecruitments : allRecruitments.Nodup := by decide
theorem nodup_allComms : allComms.Nodup := by decide
theorem nodup_allPaymentMethods : allPaymentMethods.Nodup := by decide
theorem nodup_allExfiltrations : allExfiltrations.Nodup := by decide
theorem nodup_allDetectionTriggers : allDetectionTriggers.Nodup := by decide
theorem nodup_allOutcomes : allOutcomes.Nodup := by decide
theorem nodup_allClaimStatuses : allClaimStatuses.Nodup := by decide

end Pratichar
