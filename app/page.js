import CaseLibrary from '../components/CaseLibrary';
import PatternExplorer from '../components/PatternExplorer';
import baked from '../data/baked-cases.json';
import summary from '../data/summary.json';
import status from '../data/status-baked.json';
import { DIMENSIONS } from '../lib/taxonomy';

export default function Home() {
  const cases = baked.cases || [];
  const theorems = Array.isArray(status.theorems) ? status.theorems : [];
  const span = summary.yearMin && summary.yearMax
    ? `${summary.yearMin}–${summary.yearMax}` : '—';
  return (
    <main>
      <section className="hero">
        <div className="wrap">
          <div className="hero-grid">
            <div>
              <span className="label">
                प्रतिचर · counter-intelligence, on the record · Snapshot {summary.snapshotDate}
              </span>
              <h1>Espionage case law, <em>made checkable.</em></h1>
              <p className="lede">
                Every publicly documented espionage case we can source,
                classified on one taxonomy — service, cover, recruitment,
                comms, payment, exfiltration, detection, outcome — with a
                claim-strength label on the whole case and{' '}
                <strong>NOT ESTABLISHED</strong> wherever the public record
                does not establish a field. Distributions are computed from
                the ingested record and their arithmetic is proved in Lean 4:
                every chart sums to the total, contested and alleged cases
                counted, never dropped. And the limit is stated where the
                numbers are: these are <em>detected</em> cases. The ones that
                worked are not here, and no chart on this page can see them.
              </p>
              {summary.placeholder && (
                <div className="empty-box">
                  <span className="label">Placeholder snapshot</span>
                  <p style={{ margin: '8px 0 0' }}>
                    No <span className="mono">data/cases-*.json</span> shard has
                    been ingested yet. The scaffold — taxonomy, Lean counting,
                    library, patterns — is complete and builds clean; the
                    cases arrive by ingestion, not invention.
                  </p>
                </div>
              )}
            </div>
            <figure>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/featured.png" alt="PRATICHAR — espionage case law, made checkable" />
              <figcaption>
                <span className="label">Espionage case law · made checkable</span>
                <span className="label">Lean 4 · MIT</span>
              </figcaption>
            </figure>
          </div>
          <div className="numbers">
            <div><span className="bignum">{summary.total}</span>
              <p>publicly documented cases ingested{summary.placeholder ? ' (placeholder)' : ''}</p></div>
            <div><span className="bignum">{summary.jurisdictionsNamed}</span>
              <p>jurisdictions named in the record</p></div>
            <div><span className="bignum bignum-span">{span}</span>
              <p>span of the ingested record, by year</p></div>
            <div><span className="bignum">{summary.withSources}</span>
              <p>cases carrying at least one source link</p></div>
            <div><span className="bignum">{summary.notEstablishedFields}</span>
              <p>fields NOT ESTABLISHED — shown, counted, not filled in</p></div>
            <div><span className="bignum">{theorems.length}</span>
              <p>Lean theorems recorded{status.checked ? ', kernel-checked' : ''}</p></div>
          </div>
        </div>
      </section>

      <section className="block" id="bias">
        <div className="wrap">
          <span className="label">Survivorship bias · read before any chart</span>
          <h2>Detected cases only. That is the whole caveat, and it is structural.</h2>
          <div className="bias-box">
            <span className="label" style={{ color: 'var(--accent)' }}>
              The denominator does not exist
            </span>
            <p>
              A case enters PRATICHAR only if it was detected, prosecuted,
              expelled, leaked or otherwise entered the public record. Every
              distribution here — cover, comms, payment, detection trigger —
              therefore describes <strong>how espionage fails</strong>, not how
              espionage works. A channel that never gets caught has a count of
              zero here and may be the most effective channel in the world.
              Detection-trigger shares measure counter-intelligence success
              and disclosure politics at least as much as tradecraft. Quote
              these numbers as &ldquo;of detected, publicly documented cases&rdquo;
              or do not quote them.
            </p>
          </div>
          <div className="cols" style={{ marginTop: 34 }}>
            <div>
              <h3>Disclosure is a filter too</h3>
              <p>
                States publicise the cases that serve them — expulsions after
                an invasion, trials before an election — and bury the ones
                that embarrass them. Aggregate waves (a count of expelled
                diplomats, names not established) sit in the same library as
                named, tried individuals, labelled as what they are. The
                library never silently converts one kind into the other.
              </p>
            </div>
            <div>
              <h3>Allegation is not fact</h3>
              <p>
                Claim status is carried on every case: <strong>CONFIRMED</strong>{' '}
                (court record or official primary document),{' '}
                <strong>REPORTED</strong>, <strong>ALLEGED</strong>,{' '}
                <strong>CONTESTED</strong> — denials are first-class rows, counted
                as contested, never promoted. Where a shard records an
                outcome word in place of a claim status, the status is
                derived mechanically from the recorded service status and
                outcome (proved → CONFIRMED, alleged → ALLEGED, denied →
                CONTESTED; convicted → CONFIRMED, charged → ALLEGED,
                expelled → REPORTED, acquitted/dropped → CONTESTED), with
                the raw fields preserved on the case. Where the record
                does not establish a status, the case says NOT ESTABLISHED
                rather than borrowing confidence from its neighbours.
              </p>
            </div>
            <div>
              <h3>NOT ESTABLISHED is data</h3>
              <p>
                Recruitment, comms and payment are exactly the fields states
                disclose least. Their NOT ESTABLISHED rows are usually the
                largest in the chart, hatched and counted like any other
                value — in Lean, <span className="mono">notEstablished</span> is
                a constructor, so a distribution that dropped it would not
                sum to the total and would not compile as proved.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="block" id="library">
        <div className="wrap wide">
          <span className="label">The case library</span>
          <h2>Every case, its classification, its sources.</h2>
          <p>
            Search and filter by jurisdiction, service, decade, cover,
            detection and outcome. Jurisdiction and service filter on the
            label as recorded — Austria stays Austria, an aggregate
            &ldquo;Russian intelligence services&rdquo; stays aggregate — while
            the taxonomy class rides alongside. Open a case for the full
            record: every dimension, the fields not established, and the
            source links (with hashes where the shard carries them).
          </p>
          <CaseLibrary cases={cases} placeholder={summary.placeholder} />
        </div>
      </section>

      <section className="block" id="patterns">
        <div className="wrap">
          <span className="label">Pattern explorer</span>
          <h2>Distributions that sum — proved, not asserted.</h2>
          <p>
            Each dimension&rsquo;s distribution over the ingested record.
            The Lean formalisation proves the generic statement once — a
            distribution over a complete, duplicate-free value list sums to
            the total (<span className="mono">Pratichar.distribution_sum</span>) —
            and instantiates it for service, jurisdiction, cover, recruitment,
            comms, payment, exfiltration, detection, outcome and claim
            status. Recorded-label views are offered where the class{' '}
            <span className="mono">other</span> would hide the name.
          </p>
          <PatternExplorer summary={summary} status={status} />
        </div>
      </section>

      <section className="block" id="taxonomy">
        <div className="wrap">
          <span className="label">The taxonomy</span>
          <h2>One vocabulary, closed on purpose.</h2>
          <p>
            A closed vocabulary is what makes counting checkable: every case
            takes exactly one value per dimension, including{' '}
            <span className="mono">other</span> (the record establishes
            something the vocabulary does not name; the raw label is kept)
            and <span className="mono">notEstablished</span>. The same types
            exist in Lean (<span className="mono">formalisation/Pratichar/Taxonomy.lean</span>)
            and in the app (<span className="mono">lib/taxonomy.js</span>),
            in the same order.
          </p>
          <div className="cols">
            {DIMENSIONS.map((dim) => (
              <div key={dim.key}>
                <h3>{dim.label}</h3>
                <p>{dim.values.map(([, label]) => label).join(' · ')}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="block" id="formalisation">
        <div className="wrap">
          <span className="label">Proved, not asserted</span>
          <h2>The counting is checked in Lean 4.</h2>
          <p>
            {status.checked
              ? <>Kernel-checked by <span className="mono">lake build</span> on{' '}
                  <span className="mono">{status.toolchain}</span> — no sorry, no
                  admit, no native_decide, no Mathlib. </>
              : <>Formalised on <span className="mono">{status.toolchain}</span>;
                  the status file does not yet record a clean{' '}
                  <span className="mono">lake build</span> for this snapshot, and
                  the site says so rather than assuming it. </>}
            Lean checks the arithmetic of the record — distributions sum,
            predicates partition, shards add, distinct values are disjoint —
            never the truth of any individual case. That remains the
            sources&rsquo; job, linked on every case.
          </p>
          {theorems.length > 0 && (
            <div className="table-scroll">
              <table className="account">
                <thead><tr><th>Theorem</th><th>Statement</th><th>Status</th></tr></thead>
                <tbody>
                  {theorems.map((t, i) => (
                    <tr key={i}>
                      <td className="mono">{t.name}</td>
                      <td>{t.statement}</td>
                      <td className="mono">{t.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <pre className="code">{`git clone https://github.com/williamtheconqueror48-art/pratichar
cd pratichar/formalisation && lake build   # kernel-checks every proved theorem`}</pre>
        </div>
      </section>

      <section className="block" id="method">
        <div className="wrap">
          <span className="label">Method · limits · sources</span>
          <h2>How to check this — and where it stops.</h2>
          <div className="cols">
            <div>
              <h3>Method</h3>
              <p>
                Case shards (<span className="mono">data/cases-*.json</span>) are
                ingested twice from the same files: by{' '}
                <span className="mono">scripts/ingest.mjs</span> into the baked
                JSON this page renders, and by{' '}
                <span className="mono">formalisation/scripts/generate.py</span>{' '}
                into the Lean data module. Classification is exact or
                segment matching against the taxonomy — never substring, so
                &ldquo;SVR/GRU/FSB not individually established&rdquo; cannot
                classify as FSB — and the two ingestions&rsquo; counts are
                cross-checked against each other. Every original field is
                preserved in the baked case record; nothing is normalised away.
              </p>
            </div>
            <div>
              <h3>Limits</h3>
              <ul className="plain">
                <li>Detected, publicly documented cases only. Survivorship and disclosure bias are structural; no distribution here estimates undetected espionage.</li>
                <li>Classification follows the public record as ingested. An expulsion is an allegation with a plane ticket, not a conviction; claim status says which.</li>
                <li>Aggregate cases (counts without names) and named individual cases coexist, labelled; they are not commensurable units and totals mixing them should be quoted with that said.</li>
                <li>Year is the year of detection / arrest / outcome as recorded in the shard; offence spans live on the case record.</li>
                <li>Snapshot {summary.snapshotDate}
                  {summary.shards?.length
                    ? <> · shards: <span className="mono">{summary.shards.join(', ')}</span></>
                    : ' · no shards ingested yet (placeholder)'}.</li>
              </ul>
            </div>
            <div>
              <h3>Sources</h3>
              <p>
                Sources are per-case, linked in the library, with SHA-256
                hashes where the shard carries them. There is no global
                bibliography to hide behind: a case with no source link says
                so on its face, and a field with no source says NOT
                ESTABLISHED.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
