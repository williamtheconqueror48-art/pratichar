#!/usr/bin/env python3
"""PRATICHAR Lean ingestion.

Reads ../../data/cases-*.json (each a JSON array of case objects, or an
object with a "cases" array) and generates:
  - formalisation/Pratichar/Data.lean   (the ingested List CaseRecord)
  - formalisation/status.json           (counts + theorem inventory)

Tolerant by design: field aliases are accepted, unknown / missing values
become `.notEstablished` (never invented), unrecognised established
values become `.other`. With no data files present it emits an empty,
clearly-marked PLACEHOLDER dataset so `lake build` stays clean while
data workers are still fetching.

Usage:
  python3 formalisation/scripts/generate.py [--checked]
  --checked   record in status.json that `lake build` has kernel-checked
              this snapshot (run the build first, then re-run with this).
"""
import glob
import json
import os
import re
import sys
from collections import Counter
from datetime import date

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
ROOT = os.path.normpath(ROOT)
FORMAL = os.path.join(ROOT, "formalisation")

# field -> (input aliases, {normalised value: Lean constructor}, all constructors)
FIELDS = {
    "jurisdiction": (
        ["jurisdiction", "country", "prosecuting_country", "forum", "state"],
        {"india": "india", "pakistan": "pakistan", "china": "china",
         "usa": "usa", "us": "usa", "unitedstates": "usa",
         "unitedstatesofamerica": "usa", "america": "usa",
         "uk": "uk", "unitedkingdom": "uk", "britain": "uk", "england": "uk",
         "russia": "russia", "russianfederation": "russia"},
        ["india", "pakistan", "china", "usa", "uk", "russia", "other",
         "notEstablished"],
    ),
    "service": (
        ["service", "sponsoring_service", "agency", "handler_service",
         "intelligence_service", "tasking_service", "adversary_service"],
        {"raw": "raw", "researchandanalysiswing": "raw",
         "ib": "ib", "intelligencebureau": "ib",
         "isi": "isi", "interservicesintelligence": "isi",
         "pakistaniintelligence": "isi",
         "mss": "mss", "ministryofstatesecurity": "mss",
         "china": "chinaState", "prc": "chinaState",
         "chinesestate": "chinaState", "chineseintelligence": "chinaState",
         "cia": "cia", "centralintelligenceagency": "cia",
         "mi6": "mi6", "sis": "mi6", "secretintelligenceservice": "mi6",
         "fsb": "fsb", "federalsecurityservice": "fsb",
         "gru": "gru", "svr": "svr", "foreignintelligenceservice": "svr",
         "kgb": "kgb", "nkvd": "kgb", "ussr": "kgb", "soviet": "kgb",
         "russianintelligence": "russiaAggregate",
         "russia": "russiaAggregate", "russian": "russiaAggregate",
         "iran": "iran", "iranianintelligence": "iran",
         "irgc": "iran", "mois": "iran",
         "northkorea": "northKorea", "dprk": "northKorea",
         "cuba": "cuba", "cubanintelligenceservice": "cuba", "dgi": "cuba",
         "israel": "israelAllied", "mossad": "israelAllied",
         "asis": "otherAllied"},
        ["raw", "ib", "isi", "mss", "chinaState", "cia", "mi6", "fsb",
         "gru", "svr", "kgb", "russiaAggregate", "iran", "northKorea",
         "cuba", "israelAllied", "otherAllied", "other",
         "notEstablished"],
    ),
    "cover": (
        ["cover", "cover_type", "legend", "accused_role_cover", "role_cover"],
        {"diplomat": "diplomat", "diplomatic": "diplomat",
         "journalist": "journalist", "media": "journalist",
         "press": "journalist", "student": "student",
         "business": "business", "businessman": "business",
         "businesswoman": "business", "commercial": "business",
         "trader": "business", "ngo": "ngo", "aidworker": "ngo",
         "academic": "academic", "scholar": "academic",
         "professor": "academic", "researcher": "academic",
         "military": "military", "soldier": "military", "army": "military",
         "official": "official", "governmentofficial": "official",
         "insider": "official", "employee": "official",
         "civilservant": "official", "tourist": "tourist",
         "diaspora": "diaspora",
         "none": "none", "nocover": "none"},
        ["diplomat", "journalist", "student", "business", "ngo", "academic",
         "military", "official", "tourist", "diaspora", "none", "other",
         "notEstablished"],
    ),
    "recruitment": (
        ["recruitment", "recruitment_channel", "motivation", "motive",
         "recruitment_approach"],
        {"ideological": "ideological", "ideology": "ideological",
         "financial": "financial", "money": "financial", "greed": "financial",
         "coercion": "coercion", "blackmail": "coercion",
         "compromise": "coercion", "coerced": "coercion",
         "ego": "ego", "honeytrap": "honeytrap", "honeypot": "honeytrap",
         "romance": "honeytrap", "kinship": "kinship", "ethnic": "kinship",
         "family": "kinship", "community": "kinship",
         "falseflag": "falseFlag", "volunteer": "volunteer",
         "walkin": "volunteer", "selfrecruited": "volunteer",
         "selfvolunteeredtocia": "volunteer"},
        ["ideological", "financial", "coercion", "ego", "honeytrap",
         "kinship", "falseFlag", "volunteer", "other", "notEstablished"],
    ),
    "comms": (
        ["comms", "communications", "communication", "channel",
         "comms_channel", "handler_comms", "handling_comms"],
        {"deaddrop": "deadDrop", "deadletterbox": "deadDrop",
         "handlermeeting": "handlerMeeting", "meeting": "handlerMeeting",
         "meetings": "handlerMeeting", "facetoface": "handlerMeeting",
         "encryptedmessaging": "encryptedMessaging",
         "encryptedapp": "encryptedMessaging", "whatsapp": "encryptedMessaging",
         "telegram": "encryptedMessaging", "signal": "encryptedMessaging",
         "email": "email", "phone": "phone", "telephone": "phone",
         "mobile": "phone", "radio": "radio", "courier": "courier",
         "socialmedia": "socialMedia", "socialmediaappalleged": "socialMedia",
         "encryptedchatssurveillanceequipmentfalsedocuments":
             "encryptedMessaging",
         "facebook": "socialMedia",
         "twitter": "socialMedia", "x": "socialMedia"},
        ["deadDrop", "handlerMeeting", "encryptedMessaging", "email",
         "phone", "radio", "courier", "socialMedia", "other",
         "notEstablished"],
    ),
    "payment": (
        ["payment", "payment_method", "paid_via", "compensation"],
        {"cash": "cash", "banktransfer": "bankTransfer",
         "bank": "bankTransfer", "wire": "bankTransfer",
         "hawala": "hawala", "crypto": "crypto",
         "cryptocurrency": "crypto", "bitcoin": "crypto",
         "inkind": "inKind", "gifts": "inKind", "none": "none",
         "unpaid": "none", "nopayment": "none",
         "shellcompanyhawalaalleged": "hawala",
         "deaddropcashinlockerbackpack": "cash"},
        ["cash", "bankTransfer", "hawala", "crypto", "inKind", "none",
         "other", "notEstablished"],
    ),
    "exfiltration": (
        ["exfiltration", "exfil", "exfiltration_method", "material"],
        {"documents": "documents", "document": "documents",
         "classifieddocuments": "documents",
         "paper": "documents", "photographs": "documents",
         "photos": "documents", "photographed": "documents",
         "digitalfiles": "digitalFiles", "files": "digitalFiles",
         "digital": "digitalFiles", "physicalmedia": "physicalMedia",
         "usb": "physicalMedia", "pendrive": "physicalMedia",
         "storagedevice": "physicalMedia", "upload": "upload",
         "uploaded": "upload", "emailed": "upload", "verbal": "verbal",
         "oral": "verbal", "memorised": "verbal", "memorized": "verbal"},
        ["documents", "digitalFiles", "physicalMedia", "upload", "verbal",
         "other", "notEstablished"],
    ),
    "detection": (
        ["detection", "detection_trigger", "how_detected", "detected_by",
         "trigger"],
        {"surveillance": "surveillance", "watched": "surveillance",
         "tipoff": "tipOff", "tip": "tipOff", "informant": "tipOff",
         "defector": "defector", "defection": "defector",
         "intercept": "intercept", "interception": "intercept",
         "communicationsintercept": "intercept", "wiretap": "intercept",
         "financialtrail": "financialTrail", "moneytrail": "financialTrail",
         "sting": "stingOperation", "stingoperation": "stingOperation",
         "bordersearch": "borderSearch", "border": "borderSearch",
         "airport": "borderSearch", "confession": "confession",
         "confessed": "confession", "foreigntip": "foreignTip",
         "foreignintelligencetip": "foreignTip", "alliedtip": "foreignTip",
         "routineaudit": "routineAudit", "audit": "routineAudit",
         "vetting": "routineAudit", "technical": "technical"},
        ["surveillance", "tipOff", "defector", "intercept", "financialTrail",
         "stingOperation", "borderSearch", "confession", "foreignTip",
         "routineAudit", "technical", "other", "notEstablished"],
    ),
    "outcome": (
        ["outcome", "result", "verdict", "disposition"],
        {"convicted": "convicted", "conviction": "convicted",
         "jailed": "convicted", "imprisoned": "convicted",
         "acquitted": "acquitted", "acquittal": "acquitted",
         "expelled": "expelled", "expulsion": "expelled",
         "deported": "expelled", "personanon": "expelled",
         "exchanged": "exchanged", "spyexchange": "exchanged",
         "swap": "exchanged", "fled": "fled", "escaped": "fled",
         "absconded": "fled", "died": "died", "dead": "died",
         "killed": "died", "pending": "pending", "ongoing": "pending",
         "charged": "pending", "chargedalleged": "pending",
         "undertrial": "pending", "chargesdropped": "chargesDropped",
         "dropped": "chargesDropped", "discharged": "chargesDropped",
         "pardoned": "pardoned", "pardon": "pardoned",
         "released": "pardoned"},
        ["convicted", "acquitted", "expelled", "exchanged", "fled", "died",
         "pending", "chargesDropped", "pardoned", "other",
         "notEstablished"],
    ),
    "claimStatus": (
        ["claim_status", "claimstatus", "claim_strength", "status",
         "confidence"],
        {"confirmed": "confirmed", "confirmedprimary": "confirmed",
         "primary": "confirmed", "court": "confirmed",
         "reported": "reported", "alleged": "alleged",
         "allegation": "alleged", "contested": "contested",
         "denied": "contested", "disputed": "contested"},
        ["confirmed", "reported", "alleged", "contested", "notEstablished"],
    ),
}

UNKNOWN = {"", "unknown", "notestablished", "na", "null", "noneestablished",
           "unestablished", "notknown", "tbd"}


def norm(v):
    return re.sub(r"[^a-z0-9]", "", str(v).lower())


def pick(case, aliases):
    for a in aliases:
        if a in case and case[a] not in (None, "", []):
            return case[a]
    # also try normalised key match (camelCase vs snake_case)
    by_norm = {norm(k): v for k, v in case.items()}
    for a in aliases:
        v = by_norm.get(norm(a))
        if v not in (None, "", []):
            return v
    return None


def classify(case, field):
    # Dimensions with ordered rules beyond the alias tables (mirrored
    # exactly in scripts/ingest.mjs; see README "Classification rules").
    if field == "service":
        return classify_service(case)
    if field == "outcome":
        return classify_outcome(case)
    if field == "claimStatus":
        return classify_claim_status(case)
    if field == "cover":
        return classify_cover(case)
    aliases, table, ctors = FIELDS[field]
    raw = pick(case, aliases)
    if raw is None:
        return "notEstablished"
    # A value may be a list (e.g. multiple comms): take the first that
    # classifies; the full list stays in the app JSON.
    values = raw if isinstance(raw, list) else [raw]
    for v in values:
        if norm(v) in UNKNOWN:
            continue
        # Exact match on the whole value, then on each segment split by
        # punctuation ("diplomat / embassy official" -> diplomat), then
        # on the first word. Deliberately NO substring matching: a value
        # like "SVR/GRU/FSB not individually established" must not
        # classify as .fsb.
        candidates = [norm(v)]
        candidates += [norm(seg) for seg in re.split(r"[/,;()]", str(v))]
        words = str(v).split()
        if words:
            candidates.append(norm(words[0]))
        for n in candidates:
            if n in table and table[n] in ctors:
                return table[n]
        return "other" if "other" in ctors else "notEstablished"
    return "notEstablished"



def _words(v):
    return re.findall(r"[a-z0-9]+", str(v).lower())


def _first_value(case, aliases):
    """First non-unknown raw value for a field, as text, or None."""
    raw = pick(case, aliases)
    if raw is None:
        return None
    for v in (raw if isinstance(raw, list) else [raw]):
        if norm(v) in UNKNOWN:
            continue
        return str(v)
    return None


def classify_service(case):
    """Ordered service rules; explicit names win, aggregates never
    promote to a named service, negations are honoured.

    - "NOT ESTABLISHED …" (and China labels whose state link / service
      is explicitly NOT ESTABLISHED) -> notEstablished.
    - Russian aggregate labels (Salisbury, the 2022 waves, any
      "aggregate") -> russiaAggregate, even when a service is
      attributed inside the aggregate note.
    - "China (MSS …)" -> mss, but "MSS not proved / not named" ->
      chinaState; bare China/PRC/Chinese intelligence -> chinaState.
    - ISI and "Pakistani intelligence" -> isi (raw label preserved);
      bare Pakistan / military / PAEC stays other, not ISI.
    - Two or more distinct Russian/Soviet services named together
      (FSB/GRU, KGB/SVR, GRU/SVR …) -> russiaAggregate, except
      Soviet-era sets (NKVD/KGB/MGB/MVD) -> kgb. USSR/Soviet with no
      named service -> kgb; Soviet/Russian spanning labels ->
      russiaAggregate.
    - IRGC/MOIS/Iranian intelligence -> iran; Israel/Mossad ->
      israelAllied; otherAllied only where the record itself says
      allied/own (ASIS, reported Ukraine) — alliance never inferred,
      so e.g. Norwegian, Saudi, Indian (RAW not proved) stay other.
    """
    raw = _first_value(case, FIELDS["service"][0])
    if raw is None:
        return "notEstablished"
    text = raw.lower()
    w = set(_words(raw))
    if text.startswith("not established"):
        return "notEstablished"
    if "aggregate" in w and w & {"russian", "russia"}:
        return "russiaAggregate"
    if "mss" in w and not re.search(r"mss not (proved|named|established)",
                                     text):
        return "mss"
    if "ministry of state security" in text:
        return "mss"
    if "isi" in w or "inter-services intelligence" in text or \
            "inter services intelligence" in text:
        return "isi"
    rus = [t for t in ("gru", "svr", "fsb", "kgb", "nkvd", "mgb", "mvd")
           if t in w]
    if len(rus) > 1:
        return "kgb" if set(rus) <= {"kgb", "nkvd", "mgb", "mvd"} \
            else "russiaAggregate"
    if rus:
        return "kgb" if rus[0] in ("kgb", "nkvd", "mgb", "mvd") else rus[0]
    if "federal security service" in text:
        return "fsb"
    if "foreign intelligence service" in text:
        return "svr"
    if "cia" in w or "central intelligence agency" in text:
        return "cia"
    if "raw" in w and "raw not proved" not in text:
        return "raw"
    if "research and analysis wing" in text:
        return "raw"
    if "ib" in w or "intelligence bureau" in text:
        return "ib"
    if w & {"mi6", "sis"} or "secret intelligence service" in text:
        return "mi6"
    if w & {"irgc", "mois"}:
        return "iran"
    if w & {"israel", "israeli", "mossad"}:
        return "israelAllied"
    if w & {"cuba", "cuban", "dgi"}:
        return "cuba"
    if "asis" in w or "allied" in w:
        return "otherAllied"
    if "intelligence" in w and w & {"pakistani", "pakistan"}:
        return "isi"
    if w & {"iran", "iranian"}:
        return "iran"
    if "korea" in w or "dprk" in w:
        return "northKorea"
    if w & {"china", "chinese", "prc"} or "hong kong" in text:
        if w & {"iraq", "libya"}:
            return "other"  # multi-state attempted sale, no single service
        if re.search(r"(state link|service|state direction)[^.]*"
                     r"not established", text):
            return "notEstablished"
        return "chinaState"
    # "Norwegian intelligence alleged by Russia": Russia is the alleger,
    # not the sponsoring service.
    if "alleged by russia" in text and not text.startswith("russian"):
        return "other"
    if w & {"russia", "russian", "wagner"}:
        return "russiaAggregate"
    if w & {"ussr", "soviet"}:
        if {"east", "germany"} <= w:
            return "other"  # East Germany / USSR: two unnamed services
        return "kgb"
    return "other"


def classify_outcome(case):
    """Outcome by final disposition. Convicted with a swap/pardon
    suffix stays convicted; charged/charged-alleged with no later
    disposition is pending (labelled "Charged / pending");
    charged-then-exchanged is exchanged; the recorded
    "not charged (acquittal-equivalent no-charge)" is acquitted."""
    raw = _first_value(case, FIELDS["outcome"][0])
    if raw is None:
        return "notEstablished"
    text = raw.lower()
    w = set(_words(raw))
    if text.startswith("not charged"):
        return "acquitted"
    if w & {"convicted", "conviction", "jailed", "imprisoned"}:
        return "convicted"
    if w & {"acquitted", "acquittal"}:
        return "acquitted"
    if w & {"expelled", "expulsion", "deported"} or "persona non" in text:
        return "expelled"
    if w & {"exchanged", "swap", "swapped"}:
        return "exchanged"
    if "dropped" in w or "discharged" in w:
        return "chargesDropped"
    if w & {"pardoned", "pardon", "released"}:
        return "pardoned"
    if w & {"fled", "escaped", "absconded"}:
        return "fled"
    if w & {"died", "dead", "killed"}:
        return "died"
    if w & {"charged", "pending", "ongoing", "undertrial"} or \
            "under trial" in text:
        return "pending"
    return "other"


def classify_claim_status(case):
    """Claim status, derived transparently where the shard's
    claim_status field carries an outcome word instead of a claim
    status (the common case in the ingested shards):

    1. A genuine claim_status value (confirmed / reported / alleged /
       contested / denied) wins as recorded.
    2. Else service_status first word: proved -> confirmed,
       alleged -> alleged, denied -> contested.
    3. Else from the classified outcome: convicted -> confirmed,
       charged (pending) -> alleged, expelled -> reported,
       acquitted / charges dropped -> contested, exchanged ->
       reported, pardoned -> confirmed; anything else stays
       notEstablished. Raw claim_status / service_status are
       preserved in the app record; this derivation never edits them.
    """
    raw = _first_value(case, FIELDS["claimStatus"][0])
    genuine = {"confirmed": "confirmed", "confirmedprimary": "confirmed",
               "reported": "reported", "alleged": "alleged",
               "contested": "contested", "denied": "contested",
               "disputed": "contested"}
    if raw is not None and norm(raw) in genuine:
        return genuine[norm(raw)]
    status = _first_value(case, ["service_status", "servicestatus"])
    if status:
        first = (_words(status) or [""])[0]
        derived = {"proved": "confirmed", "alleged": "alleged",
                   "denied": "contested"}.get(first)
        if derived:
            return derived
    return {"convicted": "confirmed", "pending": "alleged",
            "expelled": "reported", "acquitted": "contested",
            "chargesDropped": "contested", "exchanged": "reported",
            "pardoned": "confirmed"}.get(classify_outcome(case),
                                          "notEstablished")


def classify_cover(case):
    """Cover: diaspora is its own class; any diplomat/diplomatic
    variant ("diplomat / embassy official", "Iranian diplomat …",
    "French diplomatic employee …") is diplomat. Everything else
    goes through the alias table (specific role descriptions the
    vocabulary does not name stay other, raw label preserved)."""
    raw = _first_value(case, FIELDS["cover"][0])
    if raw is None:
        return "notEstablished"
    w = set(_words(raw))
    if w & {"diplomat", "diplomats", "diplomatic"}:
        return "diplomat"
    if "diaspora" in w:
        return "diaspora"
    aliases, table, ctors = FIELDS["cover"]
    candidates = [norm(raw)]
    candidates += [norm(seg) for seg in re.split(r"[/,;()]", raw)]
    words = raw.split()
    if words:
        candidates.append(norm(words[0]))
    for n in candidates:
        if n in table and table[n] in ctors:
            return table[n]
    return "other"


def year_of(case):
    for alias in ["year", "year_detected", "detection_year", "arrest_date",
                  "arrest_year", "charged_year", "outcome_date", "date",
                  "detected", "arrested", "charged", "offence_start",
                  "offense_start"]:
        raw = pick(case, [alias])
        if raw is None or norm(raw) in UNKNOWN:
            continue
        m = re.search(r"(1[89]\d\d|20\d\d)", str(raw))
        if m:
            return int(m.group(1))
    return None


def source_count(case):
    raw = pick(case, ["sources", "source", "source_urls", "urls", "links",
                      "references", "source_url", "url"])
    if raw is None:
        return 0
    return len(raw) if isinstance(raw, list) else 1


def lean_str(s):
    return '"' + str(s).replace("\\", "\\\\").replace('"', '\\"') \
        .replace("\n", " ") + '"'


def load_cases():
    files = sorted(glob.glob(os.path.join(ROOT, "data", "cases-*.json")))
    cases, used = [], []
    for f in files:
        try:
            with open(f, encoding="utf-8") as fh:
                data = json.load(fh)
        except Exception as e:  # noqa: BLE001 - report, never crash ingestion
            print(f"generate: WARNING {f} unparseable: {e}", file=sys.stderr)
            continue
        rows = data if isinstance(data, list) else data.get("cases", [])
        if not isinstance(rows, list):
            print(f"generate: WARNING {f}: no case array", file=sys.stderr)
            continue
        used.append(os.path.relpath(f, ROOT))
        cases.extend(r for r in rows if isinstance(r, dict))
    return cases, used


def main():
    checked = "--checked" in sys.argv
    raw_cases, files = load_cases()
    placeholder = len(raw_cases) == 0
    records = []
    for i, c in enumerate(raw_cases):
        title = pick(c, ["title", "name", "case", "headline"]) or \
            f"Untitled case {i + 1}"
        cid = pick(c, ["id", "slug", "case_id"]) or \
            re.sub(r"[^a-z0-9]+", "-", str(title).lower()).strip("-") or \
            f"case-{i + 1}"
        rec = {"id": str(cid), "title": str(title), "year": year_of(c),
               "sourceCount": source_count(c)}
        for field in FIELDS:
            rec[field] = classify(c, field)
        records.append(rec)

    lines = [
        "import Pratichar.Counts",
        "",
        "/-! GENERATED by formalisation/scripts/generate.py — do not edit.",
        "    Source: " + (", ".join(files) if files else
                           "NO data/cases-*.json yet — PLACEHOLDER, empty"),
        f"    Snapshot: {date.today().isoformat()} · {len(records)} cases.",
        "    Unknown fields are `.notEstablished`, never invented. -/",
        "",
        "namespace Pratichar",
        "",
        f"/-- {'PLACEHOLDER: no cases ingested yet.' if placeholder else 'Ingested cases.'} -/",
        "def ingestedCases : List CaseRecord :=",
    ]
    if records:
        lines.append("  [")
        for r in records:
            year = f"(some {r['year']})" if r["year"] else "none"
            lines.append(
                "    { id := %s, title := %s, year := %s, jurisdiction := .%s,"
                " service := .%s, cover := .%s, recruitment := .%s,"
                " comms := .%s, payment := .%s, exfiltration := .%s,"
                " detection := .%s, outcome := .%s, claimStatus := .%s,"
                " sourceCount := %d },"
                % (lean_str(r["id"]), lean_str(r["title"]), year,
                   r["jurisdiction"], r["service"], r["cover"],
                   r["recruitment"], r["comms"], r["payment"],
                   r["exfiltration"], r["detection"], r["outcome"],
                   r["claimStatus"], r["sourceCount"]))
        lines.append("  ]")
    else:
        lines.append("  []")
    lines += [
        "",
        "set_option maxRecDepth 16384 in",
        f"theorem ingested_total : ingestedCases.length = {len(records)} := by",
        "  decide",
        "",
        "/-- Every dimension's distribution over the ingested record sums",
        "    to the total (instances of `distribution_sum`). -/",
        "theorem ingested_service_sum :",
        "    (distribution CaseRecord.service allServices ingestedCases).sum",
        "      = ingestedCases.length := service_distribution_sum _",
        "theorem ingested_jurisdiction_sum :",
        "    (distribution CaseRecord.jurisdiction allJurisdictions",
        "      ingestedCases).sum = ingestedCases.length :=",
        "  jurisdiction_distribution_sum _",
        "theorem ingested_detection_sum :",
        "    (distribution CaseRecord.detection allDetectionTriggers",
        "      ingestedCases).sum = ingestedCases.length :=",
        "  detection_distribution_sum _",
        "theorem ingested_outcome_sum :",
        "    (distribution CaseRecord.outcome allOutcomes ingestedCases).sum",
        "      = ingestedCases.length := outcome_distribution_sum _",
        "theorem ingested_claimStatus_sum :",
        "    (distribution CaseRecord.claimStatus allClaimStatuses",
        "      ingestedCases).sum = ingestedCases.length :=",
        "  claimStatus_distribution_sum _",
        "",
        "end Pratichar",
        "",
    ]
    out = os.path.join(FORMAL, "Pratichar", "Data.lean")
    with open(out, "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines))

    counts = {}
    for field, (_, _, ctors) in FIELDS.items():
        c = Counter(r[field] for r in records)
        counts[field] = {k: c.get(k, 0) for k in ctors}
    status = {
        "snapshot_date": date.today().isoformat(),
        "toolchain": "leanprover/lean4:v4.36.0",
        "checked": checked,
        "check_method": "lake build (kernel-checked; no sorry/admit/"
                        "native_decide, no Mathlib). Re-run generate.py "
                        "--checked after a clean build.",
        "placeholder": placeholder,
        "data_sources": files,
        "total_cases": len(records),
        "counts": counts,
        "theorems": [
            {"name": n, "statement": s, "status":
             "kernel-checked" if checked else "formalised (build pending)"}
            for n, s in [
                ("Pratichar.distribution_sum",
                 "A distribution over a complete duplicate-free value list "
                 "sums to the total number of cases."),
                ("Pratichar.countWhere_add_countWhere_not",
                 "A predicate and its negation partition the total."),
                ("Pratichar.countBy_add_countBy_of_ne",
                 "Distinct values of one field count disjointly."),
                ("Pratichar.countWhere_append",
                 "Counts add over concatenation (shards add up)."),
                ("Pratichar.countBy_le_length",
                 "No single value's count exceeds the total."),
                ("Pratichar.service_distribution_sum",
                 "Service distribution sums to the total."),
                ("Pratichar.jurisdiction_distribution_sum",
                 "Jurisdiction distribution sums to the total."),
                ("Pratichar.cover_distribution_sum",
                 "Cover distribution sums to the total."),
                ("Pratichar.recruitment_distribution_sum",
                 "Recruitment distribution sums to the total."),
                ("Pratichar.comms_distribution_sum",
                 "Comms distribution sums to the total."),
                ("Pratichar.payment_distribution_sum",
                 "Payment-method distribution sums to the total."),
                ("Pratichar.exfiltration_distribution_sum",
                 "Exfiltration distribution sums to the total."),
                ("Pratichar.detection_distribution_sum",
                 "Detection-trigger distribution sums to the total."),
                ("Pratichar.outcome_distribution_sum",
                 "Outcome distribution sums to the total."),
                ("Pratichar.claimStatus_distribution_sum",
                 "Claim-status distribution sums to the total; contested "
                 "and alleged cases are counted, not dropped."),
                ("Pratichar.confirmed_add_not_confirmed",
                 "Confirmed + not-confirmed = total."),
                ("Pratichar.ingested_total",
                 "The ingested list has exactly the recorded length."),
                ("Pratichar.flowCount_row_sum",
                 "Sankey ribbons out of any source value sum to that "
                 "value's stage count (instantiated for service, cover "
                 "and detection sources)."),
                ("Pratichar.flowCount_column_sum",
                 "Sankey ribbons into any target value sum to that "
                 "value's stage count (instantiated for cover, "
                 "detection and outcome targets)."),
                ("Pratichar.flowCount_total",
                 "All ribbons of a transition sum to the number of "
                 "cases: a transition neither creates nor loses cases."),
                ("Pratichar.service_cover_flow_total",
                 "Service to cover ribbons sum to 401."),
                ("Pratichar.cover_detection_flow_total",
                 "Cover to detection ribbons sum to 401."),
                ("Pratichar.detection_outcome_flow_total",
                 "Detection to outcome ribbons sum to 401."),
                ("Pratichar.service_cover_ribbons_verified",
                 "Every nonzero service to cover ribbon count (81 "
                 "ribbons) computed from the Lean encoding equals the "
                 "count from the app JSON class fields."),
                ("Pratichar.cover_detection_ribbons_verified",
                 "Every nonzero cover to detection ribbon count (43 "
                 "ribbons) computed from the Lean encoding equals the "
                 "count from the app JSON class fields."),
                ("Pratichar.detection_outcome_ribbons_verified",
                 "Every nonzero detection to outcome ribbon count (32 "
                 "ribbons) computed from the Lean encoding equals the "
                 "count from the app JSON class fields."),
                ("Pratichar.ingested_service_stage_total",
                 "Service stage distribution sums to 401."),
                ("Pratichar.ingested_cover_stage_total",
                 "Cover stage distribution sums to 401."),
                ("Pratichar.ingested_detection_stage_total",
                 "Detection stage distribution sums to 401."),
                ("Pratichar.ingested_outcome_stage_total",
                 "Outcome stage distribution sums to 401."),
                ("Pratichar.span_count",
                 "125 cases record both offence-start and arrest "
                 "years; the rest are excluded, never imputed."),
                ("Pratichar.span_sum",
                 "Offence-to-arrest spans sum to 834 years over 125 "
                 "cases (mean 6.672 years, 6.7 rounded)."),
                ("Pratichar.span_median",
                 "Median offence-to-arrest span is 4 years (middle "
                 "element of the proved-sorted span list)."),
                ("Pratichar.span_le_max",
                 "No offence-to-arrest span exceeds 50 years, and 50 "
                 "is attained (span_max_mem)."),
                ("Pratichar.span_pending_count",
                 "19 of the 125 span cases are pending: disposition "
                 "censored, span observed."),
                ("Pratichar.ingested_pending_total",
                 "65 pending cases in the whole corpus."),
            ]
        ],
        "limits": [
            "Detected, publicly documented cases only: survivorship bias "
            "is structural. Distributions describe the detected record, "
            "never espionage as such.",
            "NOT ESTABLISHED is a counted value in every dimension.",
            "Classification follows the public record as ingested; the "
            "formalisation checks counting, not the truth of any case.",
        ],
    }
    with open(os.path.join(FORMAL, "status.json"), "w", encoding="utf-8") as fh:
        json.dump(status, fh, indent=1)
        fh.write("\n")
    print(f"generate: {len(records)} cases from {files or 'no data files'}"
          f"{' (PLACEHOLDER)' if placeholder else ''} -> "
          "Pratichar/Data.lean + status.json")


if __name__ == "__main__":
    main()
