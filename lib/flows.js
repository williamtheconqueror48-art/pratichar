// PRATICHAR flow computation — the Sankey river, survival spans and wall
// all derive from the same baked cases the library renders. Counts here
// are cross-checked against the Lean formalisation (Pratichar.Flows):
// every ribbon count, stage total and survival input is kernel-checked
// against the ingested corpus encoding.

import { classLabel } from './taxonomy.js';

export const STAGES = [
  { key: 'service', field: 'serviceClass', label: 'Service' },
  { key: 'cover', field: 'coverClass', label: 'Cover' },
  { key: 'detection', field: 'detectionClass', label: 'Detection trigger' },
  { key: 'outcome', field: 'outcomeClass', label: 'Outcome' },
];

// Muted editorial palette. NOT ESTABLISHED is always grey (hatched in
// the river); acquitted / charges dropped get a distinct green so the
// state's failures never blend into the convicted stream.
export const VALUE_COLORS = {
  // service
  russiaAggregate: '#8c3b34', chinaState: '#b07d2b', isi: '#4f6f52',
  kgb: '#6e3a3a', gru: '#a34a3f', mss: '#c19a3d', iran: '#5d7a68',
  svr: '#96504a', fsb: '#7a4038', northKorea: '#546e7a', cuba: '#7d8c5c',
  israelAllied: '#4a6b8a', cia: '#5a7d9a', otherAllied: '#7a8ba0',
  raw: '#8a6d3b', ib: '#8a6d3b', mi6: '#5a7d9a',
  // cover
  diplomat: '#7a5c3e', business: '#4f6f52', official: '#546e7a',
  military: '#6b705c', diaspora: '#9a6b8a', academic: '#b07d2b',
  student: '#c19a3d', journalist: '#8a7a5c', ngo: '#7d8c5c',
  tourist: '#a08c6a', none: '#8d8577',
  // detection
  surveillance: '#8c3b34', technical: '#546e7a', defector: '#b07d2b',
  tipOff: '#4f6f52', financialTrail: '#c1121f', foreignTip: '#7a8ba0',
  intercept: '#6e3a3a', stingOperation: '#96504a', borderSearch: '#7d8c5c',
  confession: '#9a6b8a', routineAudit: '#8a7a5c',
  // outcome
  convicted: '#3e3a34', expelled: '#8c6a3b', pending: '#7a7f8a',
  acquitted: '#2e7d5b', chargesDropped: '#57a773', exchanged: '#4a6b8a',
  fled: '#9a6b8a', died: '#55504a', pardoned: '#7d8c5c',
  // shared
  other: '#a39a86', notEstablished: '#b8b0a0',
};

export function valueColor(value) {
  return VALUE_COLORS[value] || '#a39a86';
}

function stageNodes(cases, stage) {
  const counts = new Map();
  for (const c of cases) {
    const v = c[stage.field];
    counts.set(v, (counts.get(v) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([value, count]) => ({
      stage: stage.key, field: stage.field, value, count,
      label: classLabel(stage.key, value),
    }))
    .sort((a, b) =>
      (a.value === 'notEstablished') - (b.value === 'notEstablished')
      || b.count - a.count || a.label.localeCompare(b.label));
}

/** Nodes per stage + ribbons between consecutive stages. */
export function computeFlows(cases) {
  const stages = STAGES.map((s) => ({ ...s, nodes: stageNodes(cases, s) }));
  const transitions = [];
  for (let i = 0; i < STAGES.length - 1; i += 1) {
    const from = STAGES[i]; const to = STAGES[i + 1];
    const counts = new Map();
    for (const c of cases) {
      const k = `${c[from.field]}|${c[to.field]}`;
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    const fromOrder = new Map(stages[i].nodes.map((n, j) => [n.value, j]));
    const toOrder = new Map(stages[i + 1].nodes.map((n, j) => [n.value, j]));
    const ribbons = [...counts.entries()].map(([k, count]) => {
      const [fromValue, toValue] = k.split('|');
      return {
        fromStage: from.key, fromField: from.field, fromValue,
        fromLabel: classLabel(from.key, fromValue),
        toStage: to.key, toField: to.field, toValue,
        toLabel: classLabel(to.key, toValue),
        count,
      };
    }).sort((a, b) =>
      fromOrder.get(a.fromValue) - fromOrder.get(b.fromValue)
      || toOrder.get(a.toValue) - toOrder.get(b.toValue));
    transitions.push({
      from: from.key, to: to.key,
      label: `${from.label} → ${to.label}`, ribbons,
    });
  }
  return { stages, transitions, total: cases.length };
}

/** A river selection: node {stage,field,value,label} or ribbon. */
export function selectionPredicate(sel) {
  if (!sel) return null;
  if (sel.kind === 'node') {
    return (c) => c[sel.field] === sel.value;
  }
  return (c) => c[sel.fromField] === sel.fromValue
    && c[sel.toField] === sel.toValue;
}

export function selectionLabel(sel) {
  if (!sel) return '';
  if (sel.kind === 'node') return sel.label;
  return `${sel.fromLabel} → ${sel.toLabel}`;
}

function yearOf(v) {
  const m = String(v ?? '').match(/(?:19|20)\d\d/);
  return m ? Number(m[0]) : null;
}

/**
 * Offence-to-arrest spans where both years are recorded (n=125 on the
 * 2026-12-13 snapshot: median 4, mean 6.7, max 50). Pending cases in
 * the span set are marked censored: arrested, outcome unresolved.
 */
export function survivalData(cases) {
  const spans = [];
  for (const c of cases) {
    const a = yearOf(c.dates?.offenceStart);
    const b = yearOf(c.dates?.arrest);
    if (a !== null && b !== null && b >= a) {
      spans.push({ years: b - a, pending: c.outcomeClass === 'pending', id: c.id });
    }
  }
  spans.sort((x, y) => x.years - y.years);
  const n = spans.length;
  const sum = spans.reduce((s, x) => s + x.years, 0);
  const median = n ? (n % 2
    ? spans[(n - 1) / 2].years
    : (spans[n / 2 - 1].years + spans[n / 2].years) / 2) : null;
  return {
    spans, n, sum,
    mean: n ? sum / n : null,
    median,
    max: n ? spans[n - 1].years : null,
    pendingInSpans: spans.filter((s) => s.pending).length,
    pendingTotal: cases.filter((c) => c.outcomeClass === 'pending').length,
    withoutBothYears: cases.length - n,
    // Empirical step points: share of the span set detected by year t.
    steps: [...new Set(spans.map((s) => s.years))].map((t) => ({
      t, detected: spans.filter((s) => s.years <= t).length,
    })),
  };
}

export const OUTCOME_ORDER = [
  'convicted', 'expelled', 'pending', 'acquitted', 'chargesDropped',
  'exchanged', 'other', 'notEstablished',
];
