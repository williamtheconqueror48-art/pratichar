'use client';

import { useState } from 'react';
import { DIMENSIONS, NOT_ESTABLISHED } from '../lib/taxonomy';

// Distributions over the taxonomy classes (the same values Lean counts),
// plus recorded-label distributions for jurisdiction / service / decade
// where the class `other` would hide the name. NOT ESTABLISHED is a row
// like any other, hatched — never dropped to make a chart cleaner.
export default function PatternExplorer({ summary, status }) {
  const dims = [
    ...DIMENSIONS.map((d) => ({ key: d.key, label: d.label, raw: false })),
    { key: 'jurisdictionRaw', label: 'Jurisdiction (as recorded)', raw: 'jurisdiction' },
    { key: 'serviceRaw', label: 'Service (as recorded)', raw: 'service' },
    { key: 'decade', label: 'Decade', raw: 'decade' },
  ];
  const [active, setActive] = useState('outcome');
  const dim = dims.find((d) => d.key === active);
  const rows = dim.raw
    ? (summary.rawDistributions[dim.raw] || [])
    : (summary.distributions[dim.key] || []);
  const total = summary.total || 0;
  const max = Math.max(1, ...rows.map((r) => r.count));
  const sum = rows.reduce((n, r) => n + r.count, 0);

  return (
    <div>
      <div className="switcher" role="group" aria-label="Distribution dimension">
        {dims.map((d) => (
          <button key={d.key} aria-pressed={active === d.key}
            onClick={() => setActive(d.key)}>{d.label}</button>
        ))}
      </div>
      <p className="rule-line">
        {total
          ? <>{dim.label}: {sum} of {total} cases accounted for
              {sum === total ? ' — the distribution sums to the total, as proved in Lean (Pratichar.distribution_sum).'
                : ' — WARNING: rows do not sum to the total; do not quote this chart.'}
              {' '}Detected cases only; see survivorship bias above.</>
          : 'No cases ingested yet — distributions appear with the data, not before it.'}
      </p>
      <div className="dist">
        {rows.map((r) => (
          <div key={r.value}
            className={`dist-row${r.label === NOT_ESTABLISHED ? ' ne' : ''}`}>
            <span>{r.label}</span>
            <span className="bar">
              <i style={{ width: `${(r.count / max) * 100}%` }} />
            </span>
            <span className="n">
              {r.count}{total ? ` · ${((r.count / total) * 100).toFixed(1)}%` : ''}
            </span>
          </div>
        ))}
      </div>
      <div className="pending-box" style={{ marginTop: 30 }}>
        <span className="label">Lean status</span>
        <p style={{ margin: '10px 0 0', fontSize: 17 }}>
          {status?.placeholder
            ? 'Formalisation status not ingested yet (placeholder).'
            : <>Toolchain <span className="mono">{status.toolchain}</span> ·{' '}
              {status.total_cases} cases in the Lean record ·{' '}
              {(status.theorems || []).length} theorems recorded ·{' '}
              {status.checked
                ? 'kernel-checked by lake build (no sorry, no admit, no native_decide, no Mathlib).'
                : 'NOT yet recorded as kernel-checked — run lake build, then generate.py --checked.'}
              {' '}Lean checks the counting, never the truth of a case.</>}
        </p>
      </div>
    </div>
  );
}
