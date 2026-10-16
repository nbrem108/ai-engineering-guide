import { useEffect, useRef } from 'react';
import { getTerm, type Term } from '../data/terms';
import { relationLabelFor } from '../data/relations';
import { neighboursOf, type ConceptGraph } from '../lib/graph';
import type { Position } from '../lib/library';
import { bandOf, masteryOf, type ReviewRecord } from '../lib/srs';
import { BandPill, Meter } from './primitives';

/**
 * One concept, whole, on one page.
 *
 * Everything a concept carries is visible together: the definition, the
 * situation it shows up in, an example, why it matters, how it goes wrong, the
 * walkthrough and its connections. On a wide screen the explanation and the
 * structure sit side by side so none of it is below the fold; on a phone it is
 * one column. `related` renders as navigation, not text, so the catalog can be
 * explored by following connections.
 *
 * Previous and next step through the list the concept was opened from. The
 * buttons are the control; the arrow keys and a horizontal swipe on a phone
 * are shortcuts for the same thing.
 */
export function TermDetail({
  term,
  graph,
  records,
  bookmarked,
  position,
  listLabel,
  onNavigate,
  onBack,
  onToggleBookmark,
  onStartDrill,
}: {
  term: Term;
  graph: ConceptGraph;
  records: Record<string, ReviewRecord>;
  bookmarked: boolean;
  position: Position;
  listLabel: string;
  onNavigate: (id: string) => void;
  onBack: () => void;
  onToggleBookmark: (id: string) => void;
  onStartDrill: (focus: Term[], label: string) => void;
}) {
  const record = records[term.id];
  const neighbours = neighboursOf(graph, term.id)
    .map((id) => getTerm(id))
    .filter((item): item is Term => Boolean(item));
  const { previous, next } = position;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === 'ArrowLeft' && previous) onNavigate(previous.id);
      else if (event.key === 'ArrowRight' && next) onNavigate(next.id);
      else if (event.key === 'Escape') onBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [previous, next, onNavigate, onBack]);

  // A clearly horizontal swipe steps; anything else is left to scrolling.
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (event: React.TouchEvent) => {
    const point = event.touches[0];
    touch.current = { x: point.clientX, y: point.clientY };
  };
  const onTouchEnd = (event: React.TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const point = event.changedTouches[0];
    const dx = point.clientX - start.x;
    const dy = point.clientY - start.y;
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
    if (dx < 0 && next) onNavigate(next.id);
    if (dx > 0 && previous) onNavigate(previous.id);
  };

  return (
    <article className="conceptPage" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <nav className="conceptBar" aria-label="Concept navigation">
        <button type="button" className="conceptBack" onClick={onBack}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" />
          </svg>
          {listLabel}
        </button>
        {position.index >= 0 && (
          <span className="conceptPos">
            {position.index + 1} / {position.total}
          </span>
        )}
        <div className="conceptStep">
          <button type="button" aria-label="Previous concept" disabled={!previous} onClick={() => previous && onNavigate(previous.id)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M15 6l-6 6 6 6" />
            </svg>
          </button>
          <button type="button" aria-label="Next concept" disabled={!next} onClick={() => next && onNavigate(next.id)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      </nav>

      <header className="conceptHeader">
        <div className="conceptMeta">
          <span className="metaCategory">{term.category}</span>
          <span>{term.difficulty}</span>
          {term.fdeTrack && <span>{term.fdeTrack}</span>}
          <BandPill band={bandOf(record)} />
        </div>
        <h2>{term.title}</h2>
        <p className="conceptDefinition">{term.definition}</p>
        <div className="conceptActions">
          <button
            type="button"
            className="primary"
            onClick={() => onStartDrill([term, ...neighbours], `${term.title} and its connections`)}
          >
            Practise this
          </button>
          <button
            type="button"
            className={`secondary ${bookmarked ? 'on' : ''}`}
            onClick={() => onToggleBookmark(term.id)}
            aria-pressed={bookmarked}
          >
            {bookmarked ? 'Saved' : 'Save'}
          </button>
          {record && record.seen > 0 && (
            <div className="conceptMastery">
              <Meter value={masteryOf(record)} label={`${term.title} mastery`} />
              <span>
                {record.correct}/{record.seen} correct
                {record.intervalDays >= 1 && ` · next review in ${Math.round(record.intervalDays)}d`}
                {record.misconception && ' · a confident miss'}
              </span>
            </div>
          )}
        </div>
      </header>

      <div className="conceptBody">
        <div className="conceptMain">
          {term.scenario && (
            <section className="conceptSection field">
              <h3>In the field</h3>
              <p>{term.scenario}</p>
            </section>
          )}
          <section className="conceptSection">
            <h3>Example</h3>
            <p>{term.example}</p>
          </section>
          <section className="conceptSection">
            <h3>Why it matters</h3>
            <p>{term.whyItMatters}</p>
          </section>
          <section className="conceptSection pitfall">
            <h3>How it goes wrong</h3>
            <p>{term.pitfall}</p>
          </section>
        </div>

        <aside className="conceptSide">
          {term.visual && (
            <section className="conceptSection" aria-label={`Walkthrough: ${term.visual.title}`}>
              <h3>{term.visual.title}</h3>
              <ol className="conceptSteps">
                {term.visual.steps.map((step, index) => (
                  <li key={`${step}-${index}`}>
                    <span aria-hidden="true">{index + 1}</span>
                    <p>{step}</p>
                  </li>
                ))}
              </ol>
              <p className="conceptCaption">{term.visual.caption}</p>
            </section>
          )}

          {neighbours.length > 0 && (
            <section className="conceptSection">
              <h3>Connected concepts</h3>
              <ul className="conceptLinks">
                {neighbours.map((neighbour) => {
                  // Where the link has been typed, say what it does rather than
                  // just that it exists. Direction is easy to render backwards,
                  // so the phrasing lives in `relations.ts` with a test on it.
                  const verb = relationLabelFor(term.id, neighbour.id);
                  return (
                    <li key={neighbour.id}>
                      <button type="button" onClick={() => onNavigate(neighbour.id)}>
                        <strong>{neighbour.title}</strong>
                        <span>{verb ?? neighbour.category}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <div className="tagRow">
            {term.tags.map((tag) => (
              <span key={tag}>#{tag}</span>
            ))}
          </div>
        </aside>
      </div>

      <footer className="conceptFooter">
        {previous ? (
          <button type="button" className="conceptNeighbour" onClick={() => onNavigate(previous.id)}>
            <span>Previous</span>
            <strong>{previous.title}</strong>
          </button>
        ) : (
          <span />
        )}
        {next && (
          <button type="button" className="conceptNeighbour next" onClick={() => onNavigate(next.id)}>
            <span>Next</span>
            <strong>{next.title}</strong>
          </button>
        )}
      </footer>
    </article>
  );
}
