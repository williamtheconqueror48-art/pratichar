'use client';

// The flow of how networks die: service -> cover -> detection -> outcome.
// Custom SVG Sankey; ribbon widths are counted cases from the corpus,
// NOT ESTABLISHED a visible hatched stream at every stage, acquitted /
// charges-dropped ribbons in green. Hover reads count + share; click a
// node or ribbon to filter the case library below. Nodes are keyboard
// focusable; the flow table under the river is the text alternative.

import { useMemo, useState } from 'react';
import { computeFlows, selectionLabel, valueColor } from '../lib/flows';

const W = 1240; const H = 740;
const TOP = 46; const BOTTOM = 16; const GAP = 7; const NODE_W = 15;
const COL_X = [232, 512, 792, 1032];

function layout(flows) {
  const maxNodes = Math.max(...flows.stages.map((s) => s.nodes.length));
  const scale = (H - TOP - BOTTOM - GAP * (maxNodes - 1)) / flows.total;
  const stages = flows.stages.map((stage, i) => {
    let y = TOP;
    const nodes = stage.nodes.map((n) => {
      const h = Math.max(n.count * scale, 2);
      const node = { ...n, x: COL_X[i], y, h, cy: y + h / 2 };
      y += h + GAP;
      return node;
    });
    // Label collision spread: labels keep node order, min 16px apart.
    let ly = TOP - 4;
    for (const node of nodes) {
      ly = Math.max(ly + 16, node.cy);
      node.labelY = ly;
    }
    return { ...stage, nodes, x: COL_X[i] };
  });
  const byKey = new Map();
  stages.forEach((s) => s.nodes.forEach((n) => byKey.set(`${s.key}|${n.value}`, n)));
  const transitions = flows.transitions.map((tr) => {
    const outOff = new Map(); const inOff = new Map();
    const ribbons = tr.ribbons.map((r) => {
      const src = byKey.get(`${r.fromStage}|${r.fromValue}`);
      const dst = byKey.get(`${r.toStage}|${r.toValue}`);
      const h = Math.max(r.count * scale, 1.2);
      const y0 = src.y + (outOff.get(src.value) || 0);
      const y1 = dst.y + (inOff.get(dst.value) || 0);
      outOff.set(src.value, (outOff.get(src.value) || 0) + r.count * scale);
      inOff.set(dst.value, (inOff.get(dst.value) || 0) + r.count * scale);
      const x0 = src.x + NODE_W; const x1 = dst.x;
      const mx = (x0 + x1) / 2;
      const path = `M ${x0} ${y0} C ${mx} ${y0}, ${mx} ${y1}, ${x1} ${y1}`
        + ` L ${x1} ${y1 + h} C ${mx} ${y1 + h}, ${mx} ${y0 + h}, ${x0} ${y0 + h} Z`;
      const green = r.toStage === 'outcome'
        && (r.toValue === 'acquitted' || r.toValue === 'chargesDropped');
      const ne = r.fromValue === 'notEstablished' || r.toValue === 'notEstablished';
      return {
        ...r, path, green, ne,
        fill: green ? valueColor(r.toValue) : valueColor(r.fromValue),
      };
    });
    return { ...tr, ribbons };
  });
  return { stages, transitions, total: flows.total };
}

// Short river labels where the taxonomy label would clip the left margin;
// full label stays in title/aria/table.
const SHORT = {
  russiaAggregate: 'Russian intel. (aggregate)',
  chinaState: 'China / PRC state',
  iran: 'Iran (IRGC / MOIS)',
  israelAllied: 'Israel (allied)',
  otherAllied: 'Other allied',
  notEstablished: 'NOT ESTABLISHED',
};

function pct(n, total) {
  return `${(100 * n / total).toFixed(1)}%`;
}

export default function River({ cases, selection, onSelect }) {
  const flows = useMemo(() => layout(computeFlows(cases)), [cases]);
  const [hover, setHover] = useState(null);

  const active = hover || selection;
  const isRibbonActive = (r) => {
    if (!active) return true;
    if (active.kind === 'ribbon') {
      return r.fromStage === active.fromStage
        && r.fromValue === active.fromValue && r.toValue === active.toValue;
    }
    return (r.fromStage === active.stage && r.fromValue === active.value)
      || (r.toStage === active.stage && r.toValue === active.value);
  };
  const isNodeActive = (stageKey, value) => {
    if (!active) return true;
    if (active.kind === 'node') {
      return active.stage === stageKey && active.value === value;
    }
    return (active.fromStage === stageKey && active.fromValue === value)
      || (active.toStage === stageKey && active.toValue === value);
  };

  const pick = (sel) => {
    onSelect(
      selection && selectionLabel(selection) === selectionLabel(sel)
        && selection.kind === sel.kind ? null : sel);
    document.getElementById('library')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const readout = hover
    ? hover.kind === 'node'
      ? `${hover.label} — ${hover.count} of ${flows.total} cases (${pct(hover.count, flows.total)}). Click to filter the library.`
      : `${hover.fromLabel} → ${hover.toLabel} — ${hover.count} of ${flows.total} cases (${pct(hover.count, flows.total)}). Click to filter the library.`
    : selection
      ? `Filtering the library: ${selectionLabel(selection)}. Click it again, or clear below, to release.`
      : 'Point at a stream or a stage. Click to filter the case library to those cases.';

  return (
    <div>
      <div className="river-scroll">
        <svg className="river" viewBox={`0 0 ${W} ${H}`} role="img"
          aria-label={`Sankey flow of ${flows.total} detected cases from service through cover and detection trigger to outcome. Full counts in the flow table below.`}>
          <defs>
            <pattern id="ne-hatch" width="7" height="7" patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)">
              <rect width="7" height="7" fill="#b8b0a0" fillOpacity="0.35" />
              <line x1="0" y1="0" x2="0" y2="7" stroke="#8d8577" strokeWidth="2" />
            </pattern>
          </defs>
          {flows.stages.map((stage) => (
            <text key={stage.key} className="river-stage" x={stage.x + NODE_W / 2}
              y={24} textAnchor="middle">{stage.label}</text>
          ))}
          {flows.transitions.map((tr) => tr.ribbons.map((r) => (
            <path key={`${r.fromStage}-${r.fromValue}-${r.toValue}`}
              d={r.path}
              fill={r.ne && !r.green ? 'url(#ne-hatch)' : r.fill}
              fillOpacity={isRibbonActive(r) ? (r.green ? 0.85 : 0.55) : 0.07}
              className="river-ribbon"
              onMouseEnter={() => setHover({ kind: 'ribbon', ...r })}
              onMouseLeave={() => setHover(null)}
              onClick={() => pick({ kind: 'ribbon', ...r })}>
              <title>{`${r.fromLabel} → ${r.toLabel}: ${r.count} cases (${pct(r.count, flows.total)})`}</title>
            </path>
          )))}
          {flows.stages.map((stage, si) => stage.nodes.map((n) => (
            <g key={`${stage.key}-${n.value}`} className="river-node"
              tabIndex={0} role="button"
              aria-label={`${stage.label}: ${n.label}, ${n.count} cases. Activate to filter the library.`}
              opacity={isNodeActive(stage.key, n.value) ? 1 : 0.35}
              onMouseEnter={() => setHover({ kind: 'node', stage: stage.key, ...n })}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover({ kind: 'node', stage: stage.key, ...n })}
              onBlur={() => setHover(null)}
              onClick={() => pick({ kind: 'node', stage: stage.key, ...n })}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  pick({ kind: 'node', stage: stage.key, ...n });
                }
              }}>
              <rect x={n.x} y={n.y} width={NODE_W} height={n.h}
                fill={n.value === 'notEstablished'
                  ? 'url(#ne-hatch)' : valueColor(n.value)} />
              <text className="river-label"
                x={si === flows.stages.length - 1 ? n.x + NODE_W + 9 : n.x - 9}
                y={n.labelY + 4}
                textAnchor={si === flows.stages.length - 1 ? 'start' : 'end'}>
                {SHORT[n.value] || n.label} <tspan className="river-count">{n.count}</tspan>
              </text>
              <title>{`${stage.label}: ${n.label} — ${n.count} cases (${pct(n.count, flows.total)})`}</title>
            </g>
          )))}
        </svg>
      </div>
      <p className="hover-readout" aria-live="polite">{readout}</p>
      <div className="legend">
        <span><span className="sw" style={{ background: valueColor('acquitted') }} />
          Acquitted / charges dropped — the state&rsquo;s failures, in green</span>
        <span><span className="sw river-ne-sw" />
          NOT ESTABLISHED — hatched, counted, never dropped</span>
        <span><span className="sw" style={{ background: valueColor('financialTrail') }} />
          Financial trail: 2 cases in {flows.total}</span>
      </div>
      <details className="flow-table-wrap">
        <summary>Flow table — every ribbon, counted (text alternative)</summary>
        {flows.transitions.map((tr) => (
          <div key={tr.label} className="table-scroll">
            <h3 className="flow-table-title">{tr.label}</h3>
            <table className="account">
              <thead><tr><th>From</th><th>To</th>
                <th className="n">Cases</th><th className="n">Share</th><th /></tr></thead>
              <tbody>
                {[...tr.ribbons].sort((a, b) => b.count - a.count).map((r) => (
                  <tr key={`${r.fromValue}-${r.toValue}`}>
                    <td>{r.fromLabel}</td><td>{r.toLabel}</td>
                    <td className="n">{r.count}</td>
                    <td className="n">{pct(r.count, flows.total)}</td>
                    <td className="n">
                      <button className="badge flow-filter"
                        onClick={() => pick({ kind: 'ribbon', ...r })}>
                        filter</button>
                    </td>
                  </tr>
                ))}
                <tr className="total"><td colSpan={2}>Total</td>
                  <td className="n">{tr.ribbons.reduce((s, r) => s + r.count, 0)}</td>
                  <td className="n">100%</td><td /></tr>
              </tbody>
            </table>
          </div>
        ))}
      </details>
    </div>
  );
}
