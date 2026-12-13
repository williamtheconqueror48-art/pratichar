// PRATICHAR taxonomy — the app mirror of formalisation/Pratichar/Taxonomy.lean.
// Keep constructors and order in sync with the Lean `all*` lists; the
// pattern explorer's distributions are over these values, and Lean proves
// each distribution sums to the total number of ingested cases.

export const NOT_ESTABLISHED = 'NOT ESTABLISHED';

export const DIMENSIONS = [
  { key: 'jurisdiction', label: 'Jurisdiction', values: [
    ['india', 'India'], ['pakistan', 'Pakistan'], ['china', 'China'],
    ['usa', 'USA'], ['uk', 'UK'], ['russia', 'Russia'],
    ['other', 'Other (named in record)'], ['notEstablished', NOT_ESTABLISHED]] },
  { key: 'service', label: 'Sponsoring service', values: [
    ['raw', 'R&AW'], ['ib', 'IB'], ['isi', 'ISI'], ['mss', 'MSS'],
    ['chinaState', 'China / PRC state (MSS not proved)'],
    ['cia', 'CIA'], ['mi6', 'MI6 / SIS'], ['fsb', 'FSB'],
    ['gru', 'GRU'], ['svr', 'SVR'], ['kgb', 'KGB / Soviet'],
    ['russiaAggregate', 'Russian intelligence (aggregate / unspecified)'],
    ['iran', 'Iran (IRGC / MOIS / Iranian intelligence)'],
    ['northKorea', 'North Korea'], ['cuba', 'Cuba'],
    ['israelAllied', 'Israel (allied)'],
    ['otherAllied', 'Other allied / own service'],
    ['other', 'Other (named in record)'], ['notEstablished', NOT_ESTABLISHED]] },
  { key: 'cover', label: 'Cover', values: [
    ['diplomat', 'Diplomat'], ['journalist', 'Journalist'],
    ['student', 'Student'], ['business', 'Business'], ['ngo', 'NGO'],
    ['academic', 'Academic'], ['military', 'Military'],
    ['official', 'Official / insider'], ['tourist', 'Tourist'],
    ['diaspora', 'Diaspora'],
    ['none', 'None'], ['other', 'Other'], ['notEstablished', NOT_ESTABLISHED]] },
  { key: 'recruitment', label: 'Recruitment', values: [
    ['ideological', 'Ideological'], ['financial', 'Financial'],
    ['coercion', 'Coercion / blackmail'], ['ego', 'Ego'],
    ['honeytrap', 'Honeytrap'], ['kinship', 'Kinship / community'],
    ['falseFlag', 'False flag'], ['volunteer', 'Volunteer / walk-in'],
    ['other', 'Other'], ['notEstablished', NOT_ESTABLISHED]] },
  { key: 'comms', label: 'Comms', values: [
    ['deadDrop', 'Dead drop'], ['handlerMeeting', 'Handler meeting'],
    ['encryptedMessaging', 'Encrypted messaging'], ['email', 'Email'],
    ['phone', 'Phone'], ['radio', 'Radio'], ['courier', 'Courier'],
    ['socialMedia', 'Social media'], ['other', 'Other'],
    ['notEstablished', NOT_ESTABLISHED]] },
  { key: 'payment', label: 'Payment', values: [
    ['cash', 'Cash'], ['bankTransfer', 'Bank transfer'],
    ['hawala', 'Hawala'], ['crypto', 'Crypto'], ['inKind', 'In kind'],
    ['none', 'None'], ['other', 'Other'],
    ['notEstablished', NOT_ESTABLISHED]] },
  { key: 'exfiltration', label: 'Exfiltration', values: [
    ['documents', 'Documents / photographs'],
    ['digitalFiles', 'Digital files'], ['physicalMedia', 'Physical media'],
    ['upload', 'Upload / email'], ['verbal', 'Verbal'],
    ['other', 'Other'], ['notEstablished', NOT_ESTABLISHED]] },
  { key: 'detection', label: 'Detection trigger', values: [
    ['surveillance', 'Surveillance'], ['tipOff', 'Tip-off'],
    ['defector', 'Defector'], ['intercept', 'Intercept'],
    ['financialTrail', 'Financial trail'], ['stingOperation', 'Sting'],
    ['borderSearch', 'Border search'], ['confession', 'Confession'],
    ['foreignTip', 'Foreign tip'], ['routineAudit', 'Routine audit'],
    ['technical', 'Technical'],
    ['other', 'Other'], ['notEstablished', NOT_ESTABLISHED]] },
  { key: 'outcome', label: 'Outcome', values: [
    ['convicted', 'Convicted'], ['acquitted', 'Acquitted'],
    ['expelled', 'Expelled'], ['exchanged', 'Exchanged'],
    ['fled', 'Fled'], ['died', 'Died'], ['pending', 'Charged / pending'],
    ['chargesDropped', 'Charges dropped'], ['pardoned', 'Pardoned / released'],
    ['other', 'Other'], ['notEstablished', NOT_ESTABLISHED]] },
  { key: 'claimStatus', label: 'Claim status', values: [
    ['confirmed', 'CONFIRMED'], ['reported', 'REPORTED'],
    ['alleged', 'ALLEGED'], ['contested', 'CONTESTED'],
    ['notEstablished', NOT_ESTABLISHED]] },
];

export const DIMENSION_BY_KEY = Object.fromEntries(
  DIMENSIONS.map((d) => [d.key, d]));

export function classLabel(dimKey, value) {
  const dim = DIMENSION_BY_KEY[dimKey];
  const hit = dim?.values.find(([v]) => v === value);
  return hit ? hit[1] : value;
}
