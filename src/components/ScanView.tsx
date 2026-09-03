import { useMemo, useState } from 'react';
import { terms } from '../data/terms';
import type { Term } from '../data/types';
import { buildAliasIndex, scanText, type ScanHit } from '../lib/scan';
import { bandOf, masteryOf, type ReviewRecord } from '../lib/srs';
import { BandPill, Empty } from './primitives';

/**
 * Your own material, read against the catalog.
 *
 * The rest of the app studies somebody else's curriculum. This studies the pull
 * request you are about to review. Matching is local string work, so the pasted
 * text never leaves the tab — which is the only reason pasting work material in
 * here is a reasonable thing to do, and the panel says so.
 *
 * Ambient words like "function" match too, but land in a separate list that
 * starts unchecked: the scan proposes, the learner decides.
 */
export function ScanView({
  records,
  onSelectTerm,
  onStartDrill,
}: {
  records: Record<string, ReviewRecord>;
  onSelectTerm: (id: string) => void;
  onStartDrill: (focus: Term[], label: string) => void;
}) {
  const [text, setText] = useState('');
  const [dropped, setDropped] = useState<Set<string>>(new Set());
  const [added, setAdded] = useState<Set<string>>(new Set());

  const index = useMemo(() => buildAliasIndex(terms), []);
  const result = useMemo(() => scanText(text, terms, index), [text, index]);

  const strong = result.hits.filter((hit) => hit.strength === 'strong');
  const possible = result.hits.filter((hit) => hit.strength === 'possible');

  const isSelected = (hit: ScanHit) =>
    hit.strength === 'strong' ? !dropped.has(hit.term.id) : added.has(hit.term.id);

  const toggle = (hit: ScanHit) => {
    const setter = hit.strength === 'strong' ? setDropped : setAdded;
    setter((current) => {
      const next = new Set(current);
      if (next.has(hit.term.id)) next.delete(hit.term.id);
      else next.add(hit.term.id);
      return next;
    });
  };

  const selected = result.hits.filter(isSelected).map((hit) => hit.term);
  // Worth calling out separately: the concepts in front of them that they are
  // weakest on are the ones this paste should actually send them to.
  const weakest = [...selected]
    .filter((term) => masteryOf(records[term.id]) < 0.6)
    .sort((a, b) => masteryOf(records[a.id]) - masteryOf(records[b.id]));

  return (
    <div className="scanView">
      <section className="panel">
        <div className="panelHeader">
          <h3>Paste something you are actually working on</h3>
          {text.length > 0 && <small className="panelCount">{result.tokens} words</small>}
        </div>
        <p className="panelNote">
          A pull request description, a ticket, an incident write-up, a stack trace, a job posting. Matching happens in
          this tab with no network call, so nothing you paste is sent anywhere.
        </p>
        <textarea
          className="scanInput"
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={10}
          spellCheck={false}
          placeholder={
            'Adds a retry policy around webhook delivery. Made the handler idempotent so a duplicate is safe, and put failures on a dead letter queue.'
          }
          aria-label="Text to scan for concepts"
        />
        {text.length > 0 && (
          <div className="dataActions">
            <button type="button" className="secondary" onClick={() => { setText(''); setDropped(new Set()); setAdded(new Set()); }}>
              Clear
            </button>
          </div>
        )}
      </section>

      {text.trim().length > 0 && result.hits.length === 0 && (
        <Empty
          title="No concepts from the catalog in that text"
          body="Either it is about something the catalog does not cover yet, or it is written in language the scan does not recognise. Both are worth knowing."
        />
      )}

      {selected.length > 0 && (
        <section className="panel scanActions">
          <div className="panelHeader">
            <h3>{selected.length} concept{selected.length === 1 ? '' : 's'} selected</h3>
            <div className="scanButtons">
              {weakest.length > 0 && (
                <button type="button" className="secondary" onClick={() => onStartDrill(weakest, 'Weak spots in your pasted text')}>
                  Drill the {weakest.length} you are weakest on
                </button>
              )}
              <button type="button" className="primary" onClick={() => onStartDrill(selected, 'Concepts from your pasted text')}>
                Drill all {selected.length}
              </button>
            </div>
          </div>
          {weakest.length > 0 && (
            <p className="panelNote">
              This text leans on {weakest.length} concept{weakest.length === 1 ? '' : 's'} you have not got solid yet,
              starting with <strong>{weakest[0].title}</strong>.
            </p>
          )}
        </section>
      )}

      {strong.length > 0 && (
        <HitList
          title="Found in your text"
          note="Selected by default. Uncheck anything the scan got wrong."
          hits={strong}
          records={records}
          isSelected={isSelected}
          onToggle={toggle}
          onSelectTerm={onSelectTerm}
        />
      )}

      {possible.length > 0 && (
        <HitList
          title="Possible mentions"
          note="Ordinary words that are also concept names. Check any the text really is about."
          hits={possible}
          records={records}
          isSelected={isSelected}
          onToggle={toggle}
          onSelectTerm={onSelectTerm}
        />
      )}
    </div>
  );
}

function HitList({
  title,
  note,
  hits,
  records,
  isSelected,
  onToggle,
  onSelectTerm,
}: {
  title: string;
  note: string;
  hits: ScanHit[];
  records: Record<string, ReviewRecord>;
  isSelected: (hit: ScanHit) => boolean;
  onToggle: (hit: ScanHit) => void;
  onSelectTerm: (id: string) => void;
}) {
  return (
    <section className="panel">
      <div className="panelHeader">
        <h3>{title}</h3>
        <small className="panelCount">{hits.length}</small>
      </div>
      <p className="panelNote">{note}</p>
      <div className="scanHits">
        {hits.map((hit) => (
          <div key={hit.term.id} className="scanHit">
            <label className="scanCheck">
              <input type="checkbox" checked={isSelected(hit)} onChange={() => onToggle(hit)} />
              <span className="srOnly">Include {hit.term.title}</span>
            </label>
            <div className="scanHitBody">
              <div className="scanHitHead">
                <button type="button" className="linkButton" onClick={() => onSelectTerm(hit.term.id)}>
                  {hit.term.title}
                </button>
                <BandPill band={bandOf(records[hit.term.id])} />
                <small>
                  {hit.count}&times; as {hit.matched.slice(0, 2).map((form) => `"${form}"`).join(', ')}
                </small>
              </div>
              {hit.snippets.map((snippet) => (
                <p key={snippet} className="scanSnippet">
                  {snippet}
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
