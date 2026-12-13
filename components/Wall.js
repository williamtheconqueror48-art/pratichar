'use client';

// The wall: every case a tile, coloured by outcome, filterable by
// service / jurisdiction / outcome / decade. No case hides inside an
// aggregate; the count on the wall is the corpus count.

import { useMemo, useState } from 'react';
import { OUTCOME_ORDER, valueColor } from '../lib/flows';
import { NOT_ESTABLISHED, classLabel } from '../lib/taxonomy';
import { CaseModal } from './CaseLibrary';

const FILTERS = [
  { key: 'service', label: 'Service', raw: true },
  { key: 'jurisdiction', label: 'Jurisdiction', raw: true },
  { key: 'outcome', label: 'Outcome' },
  { key: 'decade', label: 'Decade', raw: true },
];

export default function Wall({ cases }) {
  const [selected, setSelected] = useState({});
  const [open, setOpen] = useState(null);

  const options = useMemo(() => Object.fromEntries(FILTERS.map((f) => {
    const vals = [...new Set(cases.map(
      (c) => (f.raw ? c[f.key] : c[`${f.key}Class`])))];
    vals.sort((a, b) => (a === NOT_ESTABLISHED) - (b === NOT_ESTABLISHED)
      || String(a).localeCompare(String(b), undefined, { numeric: true }));
    return [f.key, vals];
  })), [cases]);

  const filtered = useMemo(() => cases.filter((c) => FILTERS.every((f) => {
    const want = selected[f.key];
    return !want || (f.raw ? c[f.key] : c[`${f.key}Class`]) === want;
  })), [cases, selected]);

  const byOutcome = useMemo(() => {
    const m = new Map();
    for (const c of cases) m.set(c.outcomeClass, (m.get(c.outcomeClass) || 0) + 1);
    return OUTCOME_ORDER.filter((o) => m.has(o)).map((o) => [o, m.get(o)]);
  }, [cases]);

  return (
    <div>
      <div className="filters">
        {FILTERS.map((f) => (
          <label key={f.key}>
            <span className="label">{f.label}</span>
            <select value={selected[f.key] || ''}
              onChange={(e) => setSelected({ ...selected, [f.key]: e.target.value })}>
              <option value="">All</option>
              {options[f.key].map((v) => (
                <option key={v} value={v}>
                  {f.raw ? v : classLabel(f.key, v)}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <p className="result-count">
        {filtered.length} of {cases.length} tiles
        {Object.values(selected).some(Boolean) && (
          <> · <button className="badge" style={{ cursor: 'pointer' }}
            onClick={() => setSelected({})}>clear filters</button></>)}
      </p>
      <div className="legend">
        {byOutcome.map(([o, n]) => (
          <span key={o}>
            <span className="sw" style={{ background: valueColor(o) }} />
            {classLabel('outcome', o)} {n}</span>
        ))}
      </div>
      <div className="wall">
        {filtered.map((c) => (
          <button key={c.id} className="wall-tile"
            style={{ background: valueColor(c.outcomeClass) }}
            title={`${c.title} — ${c.year ?? NOT_ESTABLISHED} · ${c.jurisdiction} · ${classLabel('outcome', c.outcomeClass)}`}
            aria-label={`${c.title}, ${classLabel('outcome', c.outcomeClass)}. Open case.`}
            onClick={() => setOpen(c)} />
        ))}
      </div>
      {filtered.length === 0 && (
        <p className="result-count">No tile matches. Widen the filters rather
          than the claims.</p>
      )}
      {open && <CaseModal c={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
