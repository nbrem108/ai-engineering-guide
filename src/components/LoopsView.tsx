import { useMemo, useState } from 'react';
import { fallingLinks, loopKindCopy, loopKindTermId, type CausalLoop, type LoopEffect, type LoopKind } from '../data/loops';
import { termById } from '../data/terms';
import type { Term } from '../data/types';
import { buildLoopPuzzle, gradedTerms, gradeLoop, loopStandings, suggestLoop } from '../lib/loops';
import { bandOf, type ReviewRecord } from '../lib/srs';
import { confidenceLabels, confidenceOrder, type Confidence } from '../lib/types';
import { LoopFigure } from './LoopFigure';
import { BandPill, Meter } from './primitives';

const effectLabels: Record<LoopEffect, string> = { rises: 'rises', falls: 'falls' };
const kinds: LoopKind[] = ['reinforcing', 'balancing'];

/**
 * Trace a circle of cause and effect.
 *
 * Its own section, like Screens, because one answer here moves several
 * records: each link grades the concept it exercises, and classifying the
 * circle grades the loop concept. The layout and the sidebar deliberately
 * reuse the Screens classes, so the two read as the same kind of exercise.
 *
 * The method is the point. Each link is asked on its own — if the first one
 * rises, does the next rise or fall? — and only then is the circle classified,
 * so the learner practices counting inversions rather than recognizing a
 * situation they have seen before.
 */
export function LoopsView({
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
  const standings = useMemo(() => loopStandings(records), [records]);
  const [openId, setOpenId] = useState(() => suggestLoop(records)?.id ?? standings[0]?.loop.id ?? '');
  const active = standings.find((standing) => standing.loop.id === openId) ?? standings[0];

  if (!active) return null;

  return (
    <div className="screensView">
      <aside className="screensSidebar" aria-label="Loops">
        <p className="panelNote">
          Follow each link round the circle, then say what the whole circle does. Every link you trace updates the
          schedule of the concept behind it.
        </p>
        <ul className="screenList">
          {standings.map((standing) => (
            <li key={standing.loop.id}>
              <button
                type="button"
                className={`screenListItem ${standing.loop.id === active.loop.id ? 'active' : ''}`}
                onClick={() => setOpenId(standing.loop.id)}
                aria-current={standing.loop.id === active.loop.id ? 'true' : undefined}
              >
                <span className="screenListTitle">{standing.loop.title}</span>
                <span className="screenListCount">
                  {standing.known}/{standing.total} known
                </span>
                <Meter value={standing.known / standing.total} label={standing.loop.title} />
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <main className="screenStage">
        {/* On a narrow screen the list moves below the puzzle, so this is how
            you switch without scrolling past it. */}
        <label className="stagePicker">
          <span>Loop</span>
          <select value={active.loop.id} onChange={(event) => setOpenId(event.target.value)}>
            {standings.map((standing) => (
              <option key={standing.loop.id} value={standing.loop.id}>
                {standing.loop.title} · {standing.known}/{standing.total} known
              </option>
            ))}
          </select>
        </label>
        <Trace
          key={active.loop.id}
          loop={active.loop}
          records={records}
          onSelectTerm={onSelectTerm}
          onAnswer={onAnswer}
          onStartDrill={onStartDrill}
          onNext={() => {
            const index = standings.findIndex((standing) => standing.loop.id === active.loop.id);
            setOpenId(standings[(index + 1) % standings.length].loop.id);
          }}
        />
      </main>
    </div>
  );
}

function Trace({
  loop,
  records,
  onSelectTerm,
  onAnswer,
  onStartDrill,
  onNext,
}: {
  loop: CausalLoop;
  records: Record<string, ReviewRecord>;
  onSelectTerm: (id: string) => void;
  onAnswer: (termId: string, correct: boolean, confidence: Confidence) => void;
  onStartDrill: (focus: Term[], label: string) => void;
  onNext: () => void;
}) {
  // Re-seeded per attempt, so a retry starts somewhere else on the circle.
  const [attempt, setAttempt] = useState(0);
  const puzzle = useMemo(() => buildLoopPuzzle(loop, `${loop.id}-${attempt}`), [loop, attempt]);
  const [effects, setEffects] = useState<(LoopEffect | undefined)[]>(() => loop.links.map(() => undefined));
  const [kind, setKind] = useState<LoopKind | undefined>(undefined);
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [committed, setCommitted] = useState(false);
  const [highlighted, setHighlighted] = useState<number | null>(null);

  if (!puzzle) return null;

  const order = loop.links.map((_, index) => puzzle.steps.findIndex((step) => step.link === index) + 1);
  const complete = effects.every((effect) => effect !== undefined) && kind !== undefined;
  const linksRight = committed ? loop.links.filter((link, index) => effects[index] === link.effect).length : 0;
  const falls = fallingLinks(loop);

  const choose = (link: number, effect: LoopEffect) => {
    if (committed) return;
    const next = [...effects];
    next[link] = effect;
    setEffects(next);
  };

  const commit = () => {
    if (committed || !complete || confidence === null) return;
    setCommitted(true);
    for (const outcome of gradeLoop(puzzle, { effects, kind })) onAnswer(outcome.termId, outcome.correct, confidence);
  };

  const retry = () => {
    setAttempt(attempt + 1);
    setEffects(loop.links.map(() => undefined));
    setKind(undefined);
    setConfidence(null);
    setCommitted(false);
    setHighlighted(null);
  };

  const kindTerm = termById.get(loopKindTermId[puzzle.kind]);

  return (
    <>
      <header className="screenHeader">
        <div>
          <h2>{loop.title}</h2>
          <p className="screenCaption">{loop.setting}</p>
        </div>
        {committed && (
          <div className="screenScore">
            <strong>
              {linksRight}/{loop.links.length}
            </strong>
            <small>links traced</small>
          </div>
        )}
      </header>

      <div className="screenBoard">
        <LoopFigure
          loop={loop}
          order={order}
          chosen={effects}
          committed={committed}
          highlighted={highlighted}
          onHover={setHighlighted}
        />

        <ol className="screenSlots">
          {puzzle.steps.map((step, position) => {
            const link = loop.links[step.link];
            const chosen = effects[step.link];
            const correct = committed && chosen === link.effect;
            const wrong = committed && !correct;
            const term = termById.get(link.termId);
            return (
              <li
                key={step.link}
                className={`screenSlot ${correct ? 'correct' : ''} ${wrong ? 'wrong' : ''} ${
                  highlighted === step.link ? 'highlighted' : ''
                }`}
                onMouseEnter={() => setHighlighted(step.link)}
                onMouseLeave={() => setHighlighted(null)}
              >
                <div className="loopLinkRow">
                  <span className="slotMarker">{position + 1}</span>
                  <span className="loopLinkText">
                    As <strong>{step.from.toLowerCase()}</strong> rises, <strong>{step.to.toLowerCase()}</strong>…
                  </span>
                </div>
                <div className="loopEffectChoice" role="group" aria-label={`Link ${position + 1}`}>
                  {(['rises', 'falls'] as LoopEffect[]).map((effect) => (
                    <button
                      key={effect}
                      type="button"
                      className={`confidenceOption ${chosen === effect ? 'chosen' : ''}`}
                      disabled={committed}
                      aria-pressed={chosen === effect}
                      onClick={() => choose(step.link, effect)}
                      onFocus={() => setHighlighted(step.link)}
                      onBlur={() => setHighlighted(null)}
                    >
                      {effectLabels[effect]}
                    </button>
                  ))}
                </div>

                {committed && (
                  <div className="slotReveal">
                    {wrong && <span className="slotActual">actually: {effectLabels[link.effect]}</span>}
                    <span className="slotNote">{link.why}</span>
                    {term && (
                      <button type="button" className="slotLink" onClick={() => onSelectTerm(term.id)}>
                        Read {term.title}
                        {bandOf(records[term.id]) !== 'unseen' && <BandPill band={bandOf(records[term.id])} />}
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      {!committed ? (
        <div className="screenControls">
          <fieldset className="loopKindChoice">
            <legend>Follow it all the way round. What does this circle do?</legend>
            {kinds.map((option) => (
              <button
                key={option}
                type="button"
                className={`loopKindOption ${kind === option ? 'chosen' : ''}`}
                aria-pressed={kind === option}
                onClick={() => setKind(option)}
              >
                <strong>{loopKindCopy[option].label}</strong>
                <span>{loopKindCopy[option].meaning}</span>
              </button>
            ))}
          </fieldset>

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
            <button type="button" className="primary" disabled={!complete || confidence === null} onClick={commit}>
              Lock in
            </button>
          </div>
        </div>
      ) : (
        <div className="screenControls">
          <div className={`loopVerdict ${kind === puzzle.kind ? 'correct' : 'wrong'}`}>
            <p>
              <strong>{loopKindCopy[puzzle.kind].label}.</strong>{' '}
              {falls === 0
                ? 'No link falls, so every change comes back the same way, only bigger.'
                : `${falls} of ${loop.links.length} links fall. ${
                    falls % 2 === 0 ? 'An even number of inversions cancels out' : 'An odd number of inversions turns the change around'
                  }.`}{' '}
              {kind !== puzzle.kind && <span className="slotActual">You said {loopKindCopy[kind ?? 'reinforcing'].label.toLowerCase()}.</span>}
            </p>
            <p className="screenCaption">{loop.note}</p>
            {kindTerm && (
              <button type="button" className="slotLink" onClick={() => onSelectTerm(kindTerm.id)}>
                Read {kindTerm.title}
                {bandOf(records[kindTerm.id]) !== 'unseen' && <BandPill band={bandOf(records[kindTerm.id])} />}
              </button>
            )}
          </div>

          <section className="loopLevers" aria-label="Where to intervene">
            <h3>Where to intervene</h3>
            <ul>
              {loop.levers.map((lever) => {
                const term = termById.get(lever.termId);
                return (
                  <li key={lever.termId}>
                    {term && (
                      <button type="button" className="slotLink" onClick={() => onSelectTerm(term.id)}>
                        {term.title}
                      </button>
                    )}
                    <span className="slotNote">{lever.note}</span>
                  </li>
                );
              })}
            </ul>
          </section>

          <div className="dataActions">
            <button type="button" className="primary" onClick={onNext}>
              Next loop
            </button>
            <button type="button" className="secondary" onClick={retry}>
              Trace this one again
            </button>
            <button type="button" className="secondary" onClick={() => onStartDrill(gradedTerms(loop), loop.title)}>
              Drill these concepts
            </button>
          </div>
        </div>
      )}
    </>
  );
}
