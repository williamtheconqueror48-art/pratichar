// PRATICHAR ingestion. Reads the case shards produced by the data workers
//   data/cases-*.json   (array of case objects, or { cases: [...] })
//   formalisation/status.json   (Lean counts + theorem inventory)
// and bakes static JSON for the app:
//   data/baked-cases.json, data/summary.json, data/status-baked.json
//   public/data/cases.json
// Re-runnable and tolerant: missing shards produce a clearly-flagged
// PLACEHOLDER (placeholder: true, zero cases) so the app builds while
// data is still being fetched. No case is ever invented here; unknown
// fields stay NOT ESTABLISHED, and every original field is preserved in
// each baked case's `raw` object.
//
// Classification mirrors formalisation/scripts/generate.py — keep the
// alias tables and the ordered service/outcome/claimStatus/cover rules
// in sync. Aggregate attributions never promote to a named service:
// "SVR/GRU/FSB not individually established" is russiaAggregate, not FSB.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DIMENSIONS, NOT_ESTABLISHED } from '../lib/taxonomy.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const write = (p, obj) => {
  const f = join(ROOT, p);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, JSON.stringify(obj));
  console.log(`ingest: wrote ${p} (${(JSON.stringify(obj).length / 1024).toFixed(0)} KB)`);
};
const snapshotDate = new Date().toISOString().slice(0, 10);
const norm = (v) => String(v).toLowerCase().replace(/[^a-z0-9]/g, '');
const UNKNOWN = new Set(['', 'unknown', 'notestablished', 'na', 'null',
  'unestablished', 'notknown', 'tbd', 'noneestablished']);

// field -> [input aliases, { normalised value: taxonomy constructor }]
const FIELDS = {
  jurisdiction: [['jurisdiction', 'country', 'prosecuting_country', 'forum', 'state'],
    { india: 'india', pakistan: 'pakistan', china: 'china', usa: 'usa', us: 'usa',
      unitedstates: 'usa', unitedstatesofamerica: 'usa', america: 'usa',
      uk: 'uk', unitedkingdom: 'uk', britain: 'uk', england: 'uk',
      russia: 'russia', russianfederation: 'russia' }],
  service: [['service', 'sponsoring_service', 'agency', 'handler_service',
      'intelligence_service', 'tasking_service', 'adversary_service'],
    { raw: 'raw', researchandanalysiswing: 'raw', ib: 'ib',
      intelligencebureau: 'ib', isi: 'isi', interservicesintelligence: 'isi',
      pakistaniintelligence: 'isi',
      mss: 'mss', ministryofstatesecurity: 'mss',
      china: 'chinaState', prc: 'chinaState', chinesestate: 'chinaState',
      chineseintelligence: 'chinaState', cia: 'cia',
      centralintelligenceagency: 'cia', mi6: 'mi6', sis: 'mi6',
      secretintelligenceservice: 'mi6', fsb: 'fsb',
      federalsecurityservice: 'fsb', gru: 'gru', svr: 'svr',
      foreignintelligenceservice: 'svr', kgb: 'kgb', nkvd: 'kgb',
      ussr: 'kgb', soviet: 'kgb', russianintelligence: 'russiaAggregate',
      russia: 'russiaAggregate', russian: 'russiaAggregate',
      iran: 'iran', iranianintelligence: 'iran', irgc: 'iran', mois: 'iran',
      northkorea: 'northKorea', dprk: 'northKorea', cuba: 'cuba',
      cubanintelligenceservice: 'cuba', dgi: 'cuba',
      israel: 'israelAllied', mossad: 'israelAllied', asis: 'otherAllied' }],
  cover: [['cover', 'cover_type', 'legend', 'accused_role_cover', 'role_cover'],
    { diplomat: 'diplomat', diplomatic: 'diplomat', journalist: 'journalist',
      media: 'journalist', press: 'journalist', student: 'student',
      business: 'business', businessman: 'business', businesswoman: 'business',
      commercial: 'business', trader: 'business', ngo: 'ngo',
      aidworker: 'ngo', academic: 'academic', scholar: 'academic',
      professor: 'academic', researcher: 'academic', military: 'military',
      soldier: 'military', army: 'military', official: 'official',
      governmentofficial: 'official', insider: 'official',
      employee: 'official', civilservant: 'official', tourist: 'tourist',
      diaspora: 'diaspora',
      none: 'none', nocover: 'none' }],
  recruitment: [['recruitment', 'recruitment_channel', 'motivation', 'motive',
      'recruitment_approach'],
    { ideological: 'ideological', ideology: 'ideological',
      financial: 'financial', money: 'financial', greed: 'financial',
      coercion: 'coercion', blackmail: 'coercion', compromise: 'coercion',
      coerced: 'coercion', ego: 'ego', honeytrap: 'honeytrap',
      honeypot: 'honeytrap', romance: 'honeytrap', kinship: 'kinship',
      ethnic: 'kinship', family: 'kinship', community: 'kinship',
      falseflag: 'falseFlag', volunteer: 'volunteer', walkin: 'volunteer',
      selfrecruited: 'volunteer', selfvolunteeredtocia: 'volunteer' }],
  comms: [['comms', 'communications', 'communication', 'channel',
      'comms_channel', 'handler_comms', 'handling_comms'],
    { deaddrop: 'deadDrop', deadletterbox: 'deadDrop',
      handlermeeting: 'handlerMeeting', meeting: 'handlerMeeting',
      meetings: 'handlerMeeting', facetoface: 'handlerMeeting',
      encryptedmessaging: 'encryptedMessaging', encryptedapp: 'encryptedMessaging',
      whatsapp: 'encryptedMessaging', telegram: 'encryptedMessaging',
      signal: 'encryptedMessaging', email: 'email', phone: 'phone',
      telephone: 'phone', mobile: 'phone', radio: 'radio', courier: 'courier',
      socialmedia: 'socialMedia', socialmediaappalleged: 'socialMedia',
      encryptedchatssurveillanceequipmentfalsedocuments: 'encryptedMessaging',
      facebook: 'socialMedia',
      twitter: 'socialMedia', x: 'socialMedia' }],
  payment: [['payment', 'payment_method', 'paid_via', 'compensation'],
    { cash: 'cash', banktransfer: 'bankTransfer', bank: 'bankTransfer',
      wire: 'bankTransfer', hawala: 'hawala', crypto: 'crypto',
      cryptocurrency: 'crypto', bitcoin: 'crypto', inkind: 'inKind',
      gifts: 'inKind', none: 'none', unpaid: 'none', nopayment: 'none',
      shellcompanyhawalaalleged: 'hawala',
      deaddropcashinlockerbackpack: 'cash' }],
  exfiltration: [['exfiltration', 'exfil', 'exfiltration_method', 'material'],
    { documents: 'documents', document: 'documents',
      classifieddocuments: 'documents', paper: 'documents',
      photographs: 'documents', photos: 'documents',
      photographed: 'documents', digitalfiles: 'digitalFiles',
      files: 'digitalFiles', digital: 'digitalFiles',
      physicalmedia: 'physicalMedia', usb: 'physicalMedia',
      pendrive: 'physicalMedia', storagedevice: 'physicalMedia',
      upload: 'upload', uploaded: 'upload', emailed: 'upload',
      verbal: 'verbal', oral: 'verbal', memorised: 'verbal',
      memorized: 'verbal' }],
  detection: [['detection', 'detection_trigger', 'how_detected',
      'detected_by', 'trigger'],
    { surveillance: 'surveillance', watched: 'surveillance',
      tipoff: 'tipOff', tip: 'tipOff', informant: 'tipOff',
      defector: 'defector', defection: 'defector', intercept: 'intercept',
      interception: 'intercept', communicationsintercept: 'intercept',
      wiretap: 'intercept', financialtrail: 'financialTrail',
      moneytrail: 'financialTrail', sting: 'stingOperation',
      stingoperation: 'stingOperation', bordersearch: 'borderSearch',
      border: 'borderSearch', airport: 'borderSearch',
      confession: 'confession', confessed: 'confession',
      foreigntip: 'foreignTip', foreignintelligencetip: 'foreignTip',
      alliedtip: 'foreignTip',
      routineaudit: 'routineAudit', audit: 'routineAudit',
      vetting: 'routineAudit', technical: 'technical' }],
  outcome: [['outcome', 'result', 'verdict', 'disposition'],
    { convicted: 'convicted', conviction: 'convicted', jailed: 'convicted',
      imprisoned: 'convicted', acquitted: 'acquitted',
      acquittal: 'acquitted', expelled: 'expelled', expulsion: 'expelled',
      deported: 'expelled', personanon: 'expelled', exchanged: 'exchanged',
      spyexchange: 'exchanged', swap: 'exchanged', fled: 'fled',
      escaped: 'fled', absconded: 'fled', died: 'died', dead: 'died',
      killed: 'died', pending: 'pending', ongoing: 'pending',
      charged: 'pending', chargedalleged: 'pending',
      undertrial: 'pending', chargesdropped: 'chargesDropped',
      dropped: 'chargesDropped', discharged: 'chargesDropped',
      pardoned: 'pardoned', pardon: 'pardoned', released: 'pardoned' }],
  claimStatus: [['claim_status', 'claimstatus', 'claim_strength', 'status',
      'confidence'],
    { confirmed: 'confirmed', confirmedprimary: 'confirmed',
      primary: 'confirmed', court: 'confirmed', reported: 'reported',
      alleged: 'alleged', allegation: 'alleged', contested: 'contested',
      denied: 'contested', disputed: 'contested' }],
};

function pick(c, aliases) {
  for (const a of aliases) {
    if (c[a] !== undefined && c[a] !== null && c[a] !== '' &&
        !(Array.isArray(c[a]) && !c[a].length)) return c[a];
  }
  const byNorm = {};
  for (const [k, v] of Object.entries(c)) byNorm[norm(k)] = v;
  for (const a of aliases) {
    const v = byNorm[norm(a)];
    if (v !== undefined && v !== null && v !== '' &&
        !(Array.isArray(v) && !v.length)) return v;
  }
  return null;
}

function classify(c, field) {
  // Dimensions with ordered rules beyond the alias tables (mirrored
  // exactly in formalisation/scripts/generate.py; see README).
  if (field === 'service') return classifyService(c);
  if (field === 'outcome') return classifyOutcome(c);
  if (field === 'claimStatus') return classifyClaimStatus(c);
  if (field === 'cover') return classifyCover(c);
  const [aliases, table] = FIELDS[field];
  const ctors = DIMENSIONS.find((d) => d.key === field).values.map(([v]) => v);
  const raw = pick(c, aliases);
  if (raw === null) return 'notEstablished';
  for (const v of Array.isArray(raw) ? raw : [raw]) {
    if (UNKNOWN.has(norm(v))) continue;
    const candidates = [norm(v),
      ...String(v).split(/[/,;()]/).map(norm),
      norm(String(v).split(/\s+/)[0] || '')];
    for (const n of candidates) {
      if (table[n] && ctors.includes(table[n])) return table[n];
    }
    return ctors.includes('other') ? 'other' : 'notEstablished';
  }
  return 'notEstablished';
}


const wordsOf = (v) => String(v).toLowerCase().match(/[a-z0-9]+/g) || [];

function firstValue(c, aliases) {
  const raw = pick(c, aliases);
  if (raw === null) return null;
  for (const v of Array.isArray(raw) ? raw : [raw]) {
    if (UNKNOWN.has(norm(v))) continue;
    return String(v);
  }
  return null;
}

// Ordered service rules; explicit names win, aggregates never promote
// to a named service, negations are honoured. Mirrors generate.py.
function classifyService(c) {
  const raw = firstValue(c, FIELDS.service[0]);
  if (raw === null) return 'notEstablished';
  const text = raw.toLowerCase();
  const w = new Set(wordsOf(raw));
  const has = (...xs) => xs.some((x) => w.has(x));
  if (text.startsWith('not established')) return 'notEstablished';
  if (w.has('aggregate') && has('russian', 'russia')) return 'russiaAggregate';
  if (w.has('mss') && !/mss not (proved|named|established)/.test(text)) return 'mss';
  if (text.includes('ministry of state security')) return 'mss';
  if (w.has('isi') || text.includes('inter-services intelligence') ||
      text.includes('inter services intelligence')) return 'isi';
  const rus = ['gru', 'svr', 'fsb', 'kgb', 'nkvd', 'mgb', 'mvd']
    .filter((t) => w.has(t));
  if (rus.length > 1) {
    return rus.every((t) => ['kgb', 'nkvd', 'mgb', 'mvd'].includes(t))
      ? 'kgb' : 'russiaAggregate';
  }
  if (rus.length === 1) {
    return ['kgb', 'nkvd', 'mgb', 'mvd'].includes(rus[0]) ? 'kgb' : rus[0];
  }
  if (text.includes('federal security service')) return 'fsb';
  if (text.includes('foreign intelligence service')) return 'svr';
  if (w.has('cia') || text.includes('central intelligence agency')) return 'cia';
  if (w.has('raw') && !text.includes('raw not proved')) return 'raw';
  if (text.includes('research and analysis wing')) return 'raw';
  if (w.has('ib') || text.includes('intelligence bureau')) return 'ib';
  if (has('mi6', 'sis') || text.includes('secret intelligence service')) return 'mi6';
  if (has('irgc', 'mois')) return 'iran';
  if (has('israel', 'israeli', 'mossad')) return 'israelAllied';
  if (has('cuba', 'cuban', 'dgi')) return 'cuba';
  if (w.has('asis') || w.has('allied')) return 'otherAllied';
  if (w.has('intelligence') && has('pakistani', 'pakistan')) return 'isi';
  if (has('iran', 'iranian')) return 'iran';
  if (w.has('korea') || w.has('dprk')) return 'northKorea';
  if (has('china', 'chinese', 'prc') || text.includes('hong kong')) {
    if (has('iraq', 'libya')) return 'other';
    if (/(state link|service|state direction)[^.]*not established/.test(text)) {
      return 'notEstablished';
    }
    return 'chinaState';
  }
  // "Norwegian intelligence alleged by Russia": Russia is the alleger.
  if (text.includes('alleged by russia') && !text.startsWith('russian')) {
    return 'other';
  }
  if (has('russia', 'russian', 'wagner')) return 'russiaAggregate';
  if (has('ussr', 'soviet')) {
    if (w.has('east') && w.has('germany')) return 'other';
    return 'kgb';
  }
  return 'other';
}

// Outcome by final disposition: convicted + swap/pardon suffix stays
// convicted; charged with no later disposition is pending.
function classifyOutcome(c) {
  const raw = firstValue(c, FIELDS.outcome[0]);
  if (raw === null) return 'notEstablished';
  const text = raw.toLowerCase();
  const w = new Set(wordsOf(raw));
  const has = (...xs) => xs.some((x) => w.has(x));
  if (text.startsWith('not charged')) return 'acquitted';
  if (has('convicted', 'conviction', 'jailed', 'imprisoned')) return 'convicted';
  if (has('acquitted', 'acquittal')) return 'acquitted';
  if (has('expelled', 'expulsion', 'deported') ||
      text.includes('persona non')) return 'expelled';
  if (has('exchanged', 'swap', 'swapped')) return 'exchanged';
  if (has('dropped', 'discharged')) return 'chargesDropped';
  if (has('pardoned', 'pardon', 'released')) return 'pardoned';
  if (has('fled', 'escaped', 'absconded')) return 'fled';
  if (has('died', 'dead', 'killed')) return 'died';
  if (has('charged', 'pending', 'ongoing', 'undertrial') ||
      text.includes('under trial')) return 'pending';
  return 'other';
}

// Claim status derived transparently where claim_status carries an
// outcome word: genuine value wins, else service_status proved /
// alleged / denied, else from the classified outcome. Raw preserved.
function classifyClaimStatus(c) {
  const raw = firstValue(c, FIELDS.claimStatus[0]);
  const genuine = { confirmed: 'confirmed', confirmedprimary: 'confirmed',
    reported: 'reported', alleged: 'alleged', contested: 'contested',
    denied: 'contested', disputed: 'contested' };
  if (raw !== null && genuine[norm(raw)]) return genuine[norm(raw)];
  const status = firstValue(c, ['service_status', 'servicestatus']);
  if (status) {
    const derived = { proved: 'confirmed', alleged: 'alleged',
      denied: 'contested' }[wordsOf(status)[0] || ''];
    if (derived) return derived;
  }
  return { convicted: 'confirmed', pending: 'alleged',
    expelled: 'reported', acquitted: 'contested',
    chargesDropped: 'contested', exchanged: 'reported',
    pardoned: 'confirmed' }[classifyOutcome(c)] || 'notEstablished';
}

// Cover: diaspora is its own class; any diplomat/diplomatic variant
// is diplomat; the rest goes through the alias table.
function classifyCover(c) {
  const raw = firstValue(c, FIELDS.cover[0]);
  if (raw === null) return 'notEstablished';
  const w = new Set(wordsOf(raw));
  if (w.has('diplomat') || w.has('diplomats') || w.has('diplomatic')) {
    return 'diplomat';
  }
  if (w.has('diaspora')) return 'diaspora';
  const [, table] = FIELDS.cover;
  const ctors = DIMENSIONS.find((d) => d.key === 'cover')
    .values.map(([v]) => v);
  const candidates = [norm(raw), ...raw.split(/[/,;()]/).map(norm),
    norm(raw.split(/\s+/)[0] || '')];
  for (const n of candidates) {
    if (table[n] && ctors.includes(table[n])) return table[n];
  }
  return 'other';
}

function display(c, field) {
  const raw = pick(c, FIELDS[field][0]);
  if (raw === null) return NOT_ESTABLISHED;
  const text = (Array.isArray(raw) ? raw.join(', ') : String(raw)).trim();
  return UNKNOWN.has(norm(text)) ? NOT_ESTABLISHED : text;
}

function yearOf(c) {
  for (const a of ['year', 'year_detected', 'detection_year', 'arrest_date',
      'arrest_year', 'charged_year', 'outcome_date', 'date', 'detected',
      'arrested', 'charged', 'offence_start', 'offense_start']) {
    const raw = pick(c, [a]);
    if (raw === null || UNKNOWN.has(norm(raw))) continue;
    const m = String(raw).match(/(1[89]\d\d|20\d\d)/);
    if (m) return Number(m[1]);
  }
  return null;
}

function sourcesOf(c) {
  const raw = pick(c, ['sources', 'source', 'source_urls', 'urls', 'links',
    'references', 'source_url', 'url']);
  if (raw === null) return [];
  return (Array.isArray(raw) ? raw : [raw]).map((s) => {
    if (typeof s === 'string') return { url: s, label: null };
    return { url: s.url || s.href || s.link || null,
             label: s.label || s.title || s.name || null };
  }).filter((s) => s.url);
}

const text = (c, aliases) => {
  const v = pick(c, aliases);
  if (v === null || UNKNOWN.has(norm(v))) return null;
  return Array.isArray(v) ? v.join(', ') : String(v);
};

// ---- load shards ----
const dataDir = join(ROOT, 'data');
let shardNames = [];
try {
  shardNames = readdirSync(dataDir)
    .filter((f) => /^cases-.*\.json$/.test(f)).sort();
} catch { /* no data dir yet */ }
let rawCases = [];
const usedShards = [];
for (const name of shardNames) {
  try {
    const data = JSON.parse(readFileSync(join(dataDir, name), 'utf8'));
    const rows = Array.isArray(data) ? data : data.cases;
    if (!Array.isArray(rows)) {
      console.warn(`ingest: data/${name}: no case array — skipped`);
      continue;
    }
    usedShards.push(`data/${name}`);
    rawCases.push(...rows.filter((r) => r && typeof r === 'object'));
  } catch (e) {
    console.warn(`ingest: data/${name} unparseable: ${e.message} — skipped`);
  }
}
const placeholder = rawCases.length === 0;
if (placeholder) {
  console.warn('ingest: no data/cases-*.json cases — PLACEHOLDER (empty, flagged)');
}

// ---- bake cases ----
const cases = rawCases.map((c, i) => {
  const title = text(c, ['title', 'name', 'case', 'headline']) ||
    `Untitled case ${i + 1}`;
  const id = text(c, ['id', 'slug', 'case_id']) ||
    title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') ||
    `case-${i + 1}`;
  const year = yearOf(c);
  const baked = {
    id: String(id),
    title,
    summary: text(c, ['summary', 'description']),
    notes: text(c, ['notes', 'note']),
    year,
    decade: year ? `${Math.floor(year / 10) * 10}s` : NOT_ESTABLISHED,
    court: text(c, ['court_or_agency', 'court', 'agency_forum']),
    accused: text(c, ['accused_name_public_record', 'accused', 'accused_name',
      'person']),
    targetCountry: text(c, ['target_country']),
    targetSector: text(c, ['target_sector', 'sector']),
    sentence: text(c, ['sentence']),
    serviceStatus: text(c, ['service_status']),
    dates: {
      offenceStart: text(c, ['offence_start', 'offense_start']),
      offenceEnd: text(c, ['offence_end', 'offense_end']),
      arrest: text(c, ['arrest_date']),
      outcome: text(c, ['outcome_date']),
    },
    sources: sourcesOf(c),
    sourceHashes: Array.isArray(c.source_hashes) ? c.source_hashes : [],
    notEstablished: [],
    raw: c,
  };
  for (const dim of DIMENSIONS) {
    baked[dim.key] = display(c, dim.key);
    baked[`${dim.key}Class`] = classify(c, dim.key);
    if (baked[`${dim.key}Class`] === 'notEstablished' ||
        baked[dim.key] === NOT_ESTABLISHED) {
      baked.notEstablished.push(dim.label);
    }
  }
  return baked;
}).sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999) ||
  a.title.localeCompare(b.title));

// ---- summary + distributions ----
const distributions = {};
for (const dim of DIMENSIONS) {
  distributions[dim.key] = dim.values.map(([value, label]) => ({
    value, label,
    count: cases.filter((c) => c[`${dim.key}Class`] === value).length,
  }));
}
const rawDist = (key) => {
  const counts = new Map();
  for (const c of cases) counts.set(c[key], (counts.get(c[key]) || 0) + 1);
  return [...counts.entries()]
    .map(([value, count]) => ({ value, label: value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
};
const years = cases.map((c) => c.year).filter(Boolean);
const summary = {
  placeholder,
  snapshotDate,
  total: cases.length,
  shards: usedShards,
  jurisdictionsNamed: new Set(cases.map((c) => c.jurisdiction)
    .filter((j) => j !== NOT_ESTABLISHED)).size,
  servicesNamed: new Set(cases.map((c) => c.service)
    .filter((s) => s !== NOT_ESTABLISHED)).size,
  yearMin: years.length ? Math.min(...years) : null,
  yearMax: years.length ? Math.max(...years) : null,
  confirmed: cases.filter((c) => c.claimStatusClass === 'confirmed').length,
  withSources: cases.filter((c) => c.sources.length).length,
  notEstablishedFields: cases.reduce((n, c) => n + c.notEstablished.length, 0),
  distributions,
  rawDistributions: {
    jurisdiction: rawDist('jurisdiction'),
    service: rawDist('service'),
    decade: rawDist('decade'),
  },
};

// ---- Lean status ----
let status = null;
const statusPath = join(ROOT, 'formalisation', 'status.json');
if (existsSync(statusPath)) {
  try { status = JSON.parse(readFileSync(statusPath, 'utf8')); }
  catch (e) { console.warn(`ingest: formalisation/status.json unparseable: ${e.message}`); }
}
if (!status) {
  console.warn('ingest: formalisation/status.json missing — PLACEHOLDER status');
  status = { placeholder: true, checked: false, total_cases: 0,
    toolchain: 'leanprover/lean4:v4.36.0', theorems: [], counts: {} };
}

write('data/baked-cases.json',
  { placeholder, snapshotDate, shards: usedShards, cases });
write('public/data/cases.json',
  { placeholder, snapshotDate, shards: usedShards, cases });
write('data/summary.json', summary);
write('data/status-baked.json', status);
console.log(`ingest: ${cases.length} cases from ${usedShards.join(', ') || 'no shards'}` +
  `${placeholder ? ' (PLACEHOLDER)' : ''}; Lean status checked=${!!status.checked}`);
