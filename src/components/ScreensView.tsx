import { useMemo, useState } from 'react';
import type { MockScreen } from '../data/screens';
import { termById } from '../data/terms';
import type { Term } from '../data/types';
import { buildPuzzle, gradePuzzle, screenStandings, suggestScreen } from '../lib/labelling';
import { bandOf, type ReviewRecord } from '../lib/srs';
import { confidenceLabels, confidenceOrder, type Confidence } from '../lib/types';
import { ScreenFigure } from './ScreenFigure';
import { BandPill, Meter } from './primitives';

/**
 * Name the parts of a screen.
 *
 * Its own section rather than a drill mode, because it needs the room: a
 * wireframe wants the width of the page, and grading six concepts at once does
 * not belong inside a card built to grade one.
 *
 * It is not a separate score, though. Every part named right or wrong updates
 * that concept's review record exactly as a drill answer would, and the
 * standing shown against each screen is read back out of those same records —
 * so this asks whether you could name the parts *today*, not whether you once
 * got it right.
 */
export function ScreensView({
  records,
  onSelectTerm,
  onAnswer,
  onStartDrill,
}: {
  records: Record<string, ReviewRecord>;
  onSelectTerm: (id: string) => void;
  onAnswer: (termId: string, correct: boolean, confidence: Confidence) => void;
  onStartDrill: (focus: Term[], label: string) => void;
}) {
  const standings = useMemo(() => screenStandings(records), [records]);
  const [openId, setOpenId] = useState(() => suggestScreen(records)?.id ?? standings[0]?.screen.id ?? '');
  const active = standings.find((standing) => standing.screen.id === openId) ?? standings[0];

  if (!active) return null;

  return (
    <div className="screensView">
      <aside className="screensSidebar" aria-label="Screens">
        <p className="panelNote">
          Name the parts of a plausible product surface. Nothing here is a separate score: every part you name updates
          that concept's schedule, and the count beside each screen is read back out of the same record.
        </p>
        <ul className="screenList">
          {standings.map((standing) => (
            <li key={standing.screen.id}>
              <button
                type="button"
                className={`screenListItem ${standing.screen.id === active.screen.id ? 'active' : ''}`}
                onClick={() => setOpenId(standing.screen.id)}
                aria-current={standing.screen.id === active.screen.id ? 'true' : undefined}
              >
                <span className="screenListTitle">{standing.screen.title}</span>
                <span className="screenListCount">
                  {standing.known}/{standing.total} known
                </span>
                <Meter value={standing.known / standing.total} label={standing.screen.title} />
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <main className="screenStage">
        {/* On a narrow screen the list moves below the puzzle, so this is how
            you switch without scrolling past it. */}
        <label className="stagePicker">
          <span>Screen</span>
          <select value={active.screen.id} onChange={(event) => setOpenId(event.target.value)}>
            {standings.map((standing) => (
              <option key={standing.screen.id} value={standing.screen.id}>
                {standing.screen.title} · {standing.known}/{standing.total} known
              </option>
            ))}
          </select>
        </label>
        <Puzzle
          key={active.screen.id}
          screen={active.screen}
          records={records}
          onSelectTerm={onSelectTerm}
          onAnswer={onAnswer}
          onStartDrill={onStartDrill}
          onNext={() => {
            const index = standings.findIndex((standing) => standing.screen.id === active.screen.id);
            setOpenId(standings[(index + 1) % standings.length].screen.id);
          }}
        />
      </main>
    </div>
  );
}

function Puzzle({
  screen,
  records,
  onSelectTerm,
  onAnswer,
  onStartDrill,
  onNext,
}: {
  screen: MockScreen;
  records: Record<string, ReviewRecord>;
  onSelectTerm: (id: string) => void;
  onAnswer: (termId: string, correct: boolean, confidence: Confidence) => void;
  onStartDrill: (focus: Term[], label: string) => void;
  onNext: () => void;
}) {
  // Re-seeded per attempt, so a second run of the same screen shuffles the bank
  // rather than handing back the arrangement already memorised.
  const [attempt, setAttempt] = useState(0);
  const puzzle = useMemo(() => buildPuzzle(screen, `${screen.id}-${attempt}`), [screen, attempt]);
  const [placed, setPlaced] = useState<(string | undefined)[]>(() => screen.regions.map(() => undefined));
  const [selected, setSelected] = useState<number | null>(null);
  // Which marker the learner is pointing at, from the figure or from the list.
  // Linking the two is what makes a placed name legible: the number alone does
  // not tell you which part of the screen you just named.
  const [highlighted, setHighlighted] = useState<number | null>(null);
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [committed, setCommitted] = useState(false);

  if (!puzzle) return null;

  const puzzleTerms = puzzle.targets
    .map((target) => termById.get(target.termId))
    .filter((term): term is Term => Boolean(term));
  const results = committed ? gradePuzzle(puzzle, placed) : [];
  const right = results.filter((result) => result.correct).length;
  const complete = placed.every((entry) => entry !== undefined);

  const place = (title: string) => {
    if (committed) return;
    const next = [...placed];
    const already = next.indexOf(title);
    // A name can only sit in one place, so moving it clears where it was.
    if (already !== -1) next[already] = undefined;
    const slot = selected ?? next.findIndex((entry) => entry === undefined);
    if (slot === -1) return;
    next[slot] = title;
    setPlaced(next);
    setSelected(null);
  };

  const toggleSlot = (index: number) => {
    if (committed) return;
    if (placed[index] === undefined) {
      setSelected(selected === index ? null : index);
      return;
    }
    const next = [...placed];
    next[index] = undefined;
    setPlaced(next);
    setSelected(index);
  };

  const commit = () => {
    if (committed || !complete || confidence === null) return;
    setCommitted(true);
    for (const outcome of gradePuzzle(puzzle, placed)) onAnswer(outcome.termId, outcome.correct, confidence);
  };

  /** Clear the placements, keeping this arrangement of the same puzzle. */
  const clearAll = () => {
    setPlaced(screen.regions.map(() => undefined));
    setSelected(null);
  };

  /** Start the screen over with a freshly shuffled bank. */
  const retry = () => {
    setAttempt(attempt + 1);
    setPlaced(screen.regions.map(() => undefined));
    setSelected(null);
    setHighlighted(null);
    setConfidence(null);
    setCommitted(false);
  };

  return (
    <>
      <header className="screenHeader">
        <div>
          <h2>{screen.title}</h2>
          <p className="screenCaption">{screen.caption}</p>
        </div>
        {committed && (
          <div className="screenScore">
            <strong>
              {right}/{puzzle.targets.length}
            </strong>
            <small>named correctly</small>
          </div>
        )}
      </header>

      <div className="screenBoard">
        <ScreenFigure
          screen={screen}
          placed={placed}
          selected={selected}
          committed={committed}
          answer={puzzle.answer}
          highlighted={highlighted}
          onSelect={(index) => (committed ? undefined : setSelected(selected === index ? null : index))}
          onHover={setHighlighted}
        />

        <ol className="screenSlots">
          {puzzle.targets.map((target, index) => {
            const chosen = placed[index];
            const correct = committed && chosen === target.title;
            const wrong = committed && !correct;
            return (
              <li
                key={target.termId}
                className={`screenSlot ${correct ? 'correct' : ''} ${wrong ? 'wrong' : ''} ${
                  selected === index ? 'selected' : ''
                } ${highlighted === index ? 'highlighted' : ''}`}
                onMouseEnter={() => setHighlighted(index)}
                onMouseLeave={() => setHighlighted(null)}
              >
                <button
                  type="button"
                  className="slotButton"
                  disabled={committed}
                  onClick={() => toggleSlot(index)}
                  onFocus={() => setHighlighted(index)}
                  onBlur={() => setHighlighted(null)}
                >
                  <span className="slotMarker">{index + 1}</span>
                  <span className="slotText">{chosen ?? <em>{selected === index ? 'pick a name' : 'empty'}</em>}</span>
                </button>

                {committed && (
                  <div className="slotReveal">
                    {wrong && <span className="slotActual">actually: {target.title}</span>}
                    <span className="slotNote">{target.region.note}</span>
                    <button type="button" className="slotLink" onClick={() => onSelectTerm(target.termId)}>
                      Read {target.title}
                      {bandOf(records[target.termId]) !== 'unseen' && <BandPill band={bandOf(records[target.termId])} />}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      {!committed ? (
        <div className="screenControls">
          <div className="sequenceChoices screenNames">
            {puzzle.options.map((title) => {
              const at = placed.indexOf(title);
              return (
                <button
                  key={title}
                  type="button"
                  className={`sequenceChip ${at !== -1 ? 'used' : ''}`}
                  disabled={complete && at === -1}
                  onClick={() => place(title)}
                  onMouseEnter={() => at !== -1 && setHighlighted(at)}
                  onMouseLeave={() => setHighlighted(null)}
                >
                  {at !== -1 && <span className="chipOrder">{at + 1}</span>}
                  {title}
                </button>
              );
            })}
          </div>

          <div className="commitRow">
            <fieldset className="confidenceGrid">
              <legend>How sure are you?</legend>
              {confidenceOrder.map((level) => (
                <button
                  key={level}
                  type="button"
                  className={`confidenceOption ${confidence === level ? 'chosen' : ''}`}
                  onClick={() => setConfidence(level)}
                >
                  {confidenceLabels[level]}
                </button>
              ))}
            </fieldset>
            <button type="button" className="secondary" disabled={placed.every((entry) => entry === undefined)} onClick={clearAll}>
              Clear all
            </button>
            <button type="button" className="primary" disabled={!complete || confidence === null} onClick={commit}>
              Lock in
            </button>
          </div>
        </div>
      ) : (
        <div className="screenControls">
          <p className="screenAfter">
            Each part was scheduled on its own, so the ones you named right are not held back by the ones you did not.
          </p>
          <div className="dataActions">
            <button type="button" className="primary" onClick={onNext}>
              Next screen
            </button>
            <button type="button" className="secondary" onClick={retry}>
              Try this one again
            </button>
            <button type="button" className="secondary" onClick={() => onStartDrill(puzzleTerms, screen.title)}>
              Drill these concepts
            </button>
          </div>
        </div>
      )}
    </>
  );
}
