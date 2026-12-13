'use client';

import { useMemo, useState } from 'react';
import { DIMENSIONS, NOT_ESTABLISHED, classLabel } from '../lib/taxonomy';
import { selectionLabel, selectionPredicate } from '../lib/flows';

// Filters required by the brief, plus claim status. Jurisdiction and
// service filter on the recorded label (Austria, SVR…), the rest on the
// taxonomy class — `other` never hides what the record actually named.
const FILTERS = [
  { key: 'jurisdiction', label: 'Jurisdiction', raw: true },
  { key: 'service', label: 'Service', raw: true },
  { key: 'decade', label: 'Decade', raw: true },
  { key: 'cover', label: 'Cover' },
  { key: 'detection', label: 'Detection' },
  { key: 'outcome', label: 'Outcome' },
  { key: 'claimStatus', label: 'Claim status' },
];

function optionsFor(cases, filter) {
  if (filter.raw) {
    return [...new Set(cases.map((c) => c[filter.key]))].sort((a, b) =>
      a === NOT_ESTABLISHED ? 1 : b === NOT_ESTABLISHED ? -1
        : a.localeCompare(b, undefined, { numeric: true }));
  }
  const dim = DIMENSIONS.find((d) => d.key === filter.key);
  const present = new Set(cases.map((c) => c[`${filter.key}Class`]));
  return dim.values.filter(([v]) => present.has(v)).map(([v]) => v);
}

function Fact({ label, children }) {
  if (children === null || children === undefined || children === '') return null;
  return (<><dt>{label}</dt><dd>{children}</dd></>);
}

export function CaseModal({ c, onClose }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true"
      aria-label={c.title} onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="close" onClick={onClose}>Close</button>
        <span className="label">{c.id} · {c.year ?? NOT_ESTABLISHED}</span>
        <h3>{c.title}</h3>
        {c.summary && <p>{c.summary}</p>}
        <dl className="facts">
          <Fact label="Accused (public record)">{c.accused}</Fact>
          <Fact label="Court / agency">{c.court}</Fact>
          {DIMENSIONS.map((dim) => (
            <Fact key={dim.key} label={dim.label}>
              {c[dim.key] === NOT_ESTABLISHED
                ? <span className="badge ne">{NOT_ESTABLISHED}</span>
                : <>{c[dim.key]}
                    {classLabel(dim.key, c[`${dim.key}Class`]) !== c[dim.key] &&
                      <span className="mono" style={{ color: 'var(--muted)' }}>
                        {' '}· class: {classLabel(dim.key, c[`${dim.key}Class`])}
                      </span>}</>}
            </Fact>
          ))}
          <Fact label="Service status">{c.serviceStatus}</Fact>
          <Fact label="Target">{[c.targetCountry, c.targetSector]
            .filter(Boolean).join(' · ') || null}</Fact>
          <Fact label="Sentence">{c.sentence}</Fact>
          <Fact label="Offence">{[c.dates.offenceStart, c.dates.offenceEnd]
            .filter(Boolean).join(' → ') || null}</Fact>
          <Fact label="Arrest">{c.dates.arrest}</Fact>
          <Fact label="Outcome date">{c.dates.outcome}</Fact>
          <Fact label="Notes">{c.notes}</Fact>
        </dl>
        {c.notEstablished.length > 0 && (
          <p className="ne-list">
            <span className="label" style={{ color: 'var(--accent)' }}>
              Not established on this record
            </span><br />{c.notEstablished.join(' · ')}
          </p>
        )}
        <span className="label">Sources</span>
        {c.sources.length ? (
          <ul className="sources">
            {c.sources.map((s, i) => (
              <li key={i}>
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.label || s.url}</a>
                {c.sourceHashes[i] && (
                  <span className="mono" style={{ color: 'var(--muted)' }}>
                    {' '}· sha256 {c.sourceHashes[i].slice(0, 12)}…</span>)}
              </li>
            ))}
          </ul>
        ) : <p>No source link ingested for this case — treat accordingly.</p>}
      </div>
    </div>
  );
}

export default function CaseLibrary({ cases, placeholder, selection, onClearSelection }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState({});
  const [open, setOpen] = useState(null);

  const options = useMemo(() => Object.fromEntries(
    FILTERS.map((f) => [f.key, optionsFor(cases, f)])), [cases]);

  const riverPredicate = useMemo(
    () => selectionPredicate(selection), [selection]);
  const filtered = useMemo(() => cases.filter((c) => {
    if (riverPredicate && !riverPredicate(c)) return false;
    for (const f of FILTERS) {
      const want = selected[f.key];
      if (!want) continue;
      const got = f.raw ? c[f.key] : c[`${f.key}Class`];
      if (got !== want) return false;
    }
    if (query) {
      const hay = [c.title, c.id, c.accused, c.jurisdiction, c.service,
        c.cover, c.outcome, c.notes, c.summary, c.targetSector]
        .filter(Boolean).join(' ').toLowerCase();
      if (!query.toLowerCase().split(/\s+/).every((w) => hay.includes(w))) {
        return false;
      }
    }
    return true;
  }), [cases, query, selected, riverPredicate]);

  if (placeholder || !cases.length) {
    return (
      <div className="empty-box">
        <span className="label">Placeholder — no cases ingested yet</span>
        <p style={{ fontSize: 19, margin: '10px 0 0' }}>
          The library is empty because <span className="mono">data/cases-*.json</span>{' '}
          has not landed yet. Nothing is shown rather than something invented:
          run <span className="mono">npm run ingest</span> once the shards arrive
          and every case appears here, classified, with its sources.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="filters">
        <label>
          <span className="label">Search</span>
          <input type="search" value={query} placeholder="name, place, service…"
            onChange={(e) => setQuery(e.target.value)} />
        </label>
        {FILTERS.map((f) => (
          <label key={f.key}>
            <span className="label">{f.label}</span>
            <select value={selected[f.key] || ''}
              onChange={(e) => setSelected(
                { ...selected, [f.key]: e.target.value })}>
              <option value="">All</option>
              {options[f.key].map((v) => (
                <option key={v} value={v}>
                  {f.raw ? v : classLabel(f.key, v)}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <p className="result-count">
        {filtered.length} of {cases.length} cases
        {selection && (
          <> · river filter: <strong>{selectionLabel(selection)}</strong>{' '}
            <button className="badge" style={{ cursor: 'pointer' }}
              onClick={onClearSelection}>clear river filter</button></>)}
        {(query || Object.values(selected).some(Boolean)) && (
          <> · <button className="badge" style={{ cursor: 'pointer' }}
            onClick={() => { setQuery(''); setSelected({}); }}>
            clear filters</button></>)}
      </p>
      <div className="case-grid">
        {filtered.map((c) => (
          <button key={c.id} className="case-card" onClick={() => setOpen(c)}>
            <span className="label">
              {c.year ?? NOT_ESTABLISHED} · {c.jurisdiction}
            </span>
            <h3>{c.title}</h3>
            <p className="meta">
              {[c.service !== NOT_ESTABLISHED ? c.service : null,
                c.cover !== NOT_ESTABLISHED ? `cover: ${c.cover}` : null,
                c.outcome !== NOT_ESTABLISHED ? c.outcome : null]
                .filter(Boolean).join(' · ') || NOT_ESTABLISHED}
            </p>
            <span className="tags">
              <span className={`badge status-${c.claimStatusClass}`}>
                {classLabel('claimStatus', c.claimStatusClass)}
              </span>
              {c.notEstablished.length > 0 && (
                <span className="badge ne">
                  {c.notEstablished.length} field{c.notEstablished.length > 1 ? 's' : ''} NOT ESTABLISHED
                </span>)}
              <span className="badge">
                {c.sources.length} source{c.sources.length === 1 ? '' : 's'}
              </span>
            </span>
          </button>
        ))}
      </div>
      {filtered.length === 0 && (
        <p className="result-count">No case matches. The record is what it is —
          widen the filters rather than the claims.</p>
      )}
      {open && <CaseModal c={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
