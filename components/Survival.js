'use client';

// How long networks run before detection: offence-start year to arrest
// year, where both are recorded. Empirical step curve (share of the
// span set detected by year t), sqrt x-scale so the early years — where
// most detections land — stay legible against the 50-year tail.
// Pending cases inside the span set are censored ticks: arrested,
// outcome unresolved. Survivorship caveat on the chart, not under it.

import { useMemo } from 'react';
import { survivalData } from '../lib/flows';

const W = 880; const H = 380;
const L = 56; const R = 24; const T = 30; const B = 52;

export default function Survival({ cases }) {
  const d = useMemo(() => survivalData(cases), [cases]);
  if (!d.n) return null;
  const x = (t) => L + (W - L - R) * Math.sqrt(t / d.max);
  const y = (frac) => T + (H - T - B) * (1 - frac);
  let path = `M ${x(0)} ${y(0)}`;
  let prev = 0;
  for (const s of d.steps) {
    const frac = s.detected / d.n;
    path += ` L ${x(s.t)} ${y(prev)} L ${x(s.t)} ${y(frac)}`;
    prev = frac;
  }
  path += ` L ${x(d.max)} ${y(1)}`;
  const ticks = [0, 1, 2, 3, 4, 5, 7, 10, 15, 20, 30, 50]
    .filter((t) => t <= d.max);
  return (
    <div>
      <div className="river-scroll">
        <svg className="survival" viewBox={`0 0 ${W} ${H}`} role="img"
          aria-label={`Step chart: of ${d.n} cases with offence and arrest years recorded, half were detected within ${d.median} years, mean ${d.mean.toFixed(1)}, maximum ${d.max}.`}>
          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <g key={f}>
              <line x1={L} x2={W - R} y1={y(f)} y2={y(f)} className="surv-grid" />
              <text x={L - 8} y={y(f) + 4} textAnchor="end" className="surv-axis">
                {Math.round(f * 100)}%</text>
            </g>
          ))}
          <path d={path} className="surv-line" fill="none" />
          <line x1={x(d.median)} x2={x(d.median)} y1={y(0.5)} y2={y(0)}
            className="surv-mark" />
          <text x={x(d.median) + 6} y={y(0.5) - 8} className="surv-note">
            median {d.median} years</text>
          <line x1={x(d.mean)} x2={x(d.mean)} y1={y(0.62)} y2={y(0)}
            className="surv-mark mean" />
          <text x={x(d.mean) + 6} y={y(0.62) - 8} className="surv-note">
            mean {d.mean.toFixed(1)}</text>
          {d.spans.filter((s) => s.pending).map((s, i) => (
            <line key={i} x1={x(s.years)} x2={x(s.years)}
              y1={y(0)} y2={y(0) - 9} className="surv-censored" />
          ))}
          {ticks.map((t) => (
            <text key={t} x={x(t)} y={H - B + 22} textAnchor="middle"
              className="surv-axis">{t}</text>
          ))}
          <text x={(L + W - R) / 2} y={H - 8} textAnchor="middle"
            className="surv-axis">years from offence start to arrest (√ scale)</text>
          <text x={L} y={18} className="surv-title">
            Detected by year t — of the {d.n} cases with both years recorded
          </text>
        </svg>
      </div>
      <p className="rule-line">
        Method: offence-start year to arrest year, whole years, only where
        the record establishes both ({d.n} of {cases.length} cases;{' '}
        {d.withoutBothYears} without both years are excluded, not estimated).
        Median {d.median} years, mean {d.mean.toFixed(1)}, maximum {d.max}.
        Ticks on the axis are the {d.pendingInSpans} charged/pending cases
        inside the span set — censored: arrested, outcome unresolved
        ({d.pendingTotal} pending in the corpus). Survivorship applies with
        full force: this is how long <em>detected</em> networks ran. The ones
        still running are not on this chart, and the tail is exactly where
        they would be.
      </p>
    </div>
  );
}
