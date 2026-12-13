'use client';

// Visualisation layer + case library sharing one selection state:
// clicking a river node/ribbon filters the library below.

import { useState } from 'react';
import River from './River';
import Survival from './Survival';
import Wall from './Wall';
import CaseLibrary from './CaseLibrary';

export default function Explorer({ cases, placeholder }) {
  const [selection, setSelection] = useState(null);
  if (placeholder || !cases.length) {
    return <CaseLibrary cases={cases} placeholder={placeholder} />;
  }
  return (
    <>
      <section className="block" id="river">
        <div className="wrap wide">
          <span className="label">The flow of how networks die</span>
          <h2>Service, cover, detection, outcome — one river.</h2>
          <p>
            Every detected case flows left to right: the sponsoring
            service, the cover it ran under, the trigger that broke it,
            the outcome in court or at the airport. Ribbon width is
            counted cases; NOT ESTABLISHED flows hatched at every stage
            rather than being dropped, and acquittals and dropped
            charges leave the river in green. Read the structure, not
            just the totals: diplomatic cover flows overwhelmingly to
            expulsion with detection not established, because expulsion
            waves disclose no trigger; surveillance is the stream that
            ends in conviction; the financial-trail stream is two cases
            wide in {cases.length}. Every ribbon count is kernel-checked
            in Lean against the corpus encoding
            (<span className="mono">Pratichar.Flows</span>).
          </p>
          <River cases={cases} selection={selection} onSelect={setSelection} />
        </div>
      </section>

      <section className="block" id="survival">
        <div className="wrap">
          <span className="label">How long networks run</span>
          <h2>Half detected within four years. One ran fifty.</h2>
          <Survival cases={cases} />
        </div>
      </section>

      <section className="block" id="wall">
        <div className="wrap wide">
          <span className="label">The wall</span>
          <h2>{cases.length} cases. {cases.length} tiles.</h2>
          <p>
            One tile per case, coloured by outcome. Filter by service,
            jurisdiction, outcome or decade; open any tile for the full
            record. Aggregates are tiles too, labelled as what they are
            in the record they open.
          </p>
          <Wall cases={cases} />
        </div>
      </section>

      <section className="block" id="library">
        <div className="wrap wide">
          <span className="label">The case library</span>
          <h2>Every case, its classification, its sources.</h2>
          <p>
            Search and filter by jurisdiction, service, decade, cover,
            detection and outcome — or click a stream in the river above
            and the library narrows to those cases. Jurisdiction and
            service filter on the label as recorded — Austria stays
            Austria, an aggregate &ldquo;Russian intelligence
            services&rdquo; stays aggregate — while the taxonomy class
            rides alongside. Open a case for the full record: every
            dimension, the fields not established, and the source links
            (with hashes where the shard carries them).
          </p>
          <CaseLibrary cases={cases} placeholder={placeholder}
            selection={selection} onClearSelection={() => setSelection(null)} />
        </div>
      </section>
    </>
  );
}
