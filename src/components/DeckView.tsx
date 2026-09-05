import { useCallback, useMemo, useRef, useState } from 'react';
import type { Term } from '../data/types';
import {
  buildDeck,
  decayedConcepts,
  gradeOf,
  outcomesFor,
  swipeCopy,
  type DeckEntry,
  type SwipeAction,
} from '../lib/deck';
import { bandOf, type ReviewRecord } from '../lib/srs';
import type { Confidence } from '../lib/types';
import { BandPill, Empty } from './primitives';

/**
 * The swipe deck: a phone-first way through the same catalog.
 *
 * Every gesture has a button doing exactly the same thing, because the deck
 * has to work on a laptop with a keyboard and for anybody who cannot drag. The
 * gesture is the shortcut, never the only route — the buttons are the control.
 *
 * A concept card is self-reported and reveals its answer the moment you commit,
 * so an over-confident swipe can be taken back. A judgement card is graded like
 * any other answer. Both write to the same review records.
 */

type Source = 'daily' | 'decisions' | 'review';

const sourceCopy: Record<Source, { label: string; blurb: string }> = {
  daily: {
    label: 'Daily deck',
    blurb: 'A mix of decisions and concepts, weighted toward whatever you are weakest on.',
  },
  decisions: {
    label: 'Decisions only',
    blurb: 'Myths, tradeoffs, debugging and shipping calls. No definitions to recognise.',
  },
  review: {
    label: 'Rescue deck',
    blurb: 'Concepts you knew and are losing: answered right at least once, and now past due.',
  },
};

export function DeckView({
  records,
  onSelectTerm,
  onAnswer,
}: {
  records: Record<string, ReviewRecord>;
  onSelectTerm: (id: string) => void;
  onAnswer: (termId: string, correct: boolean, confidence: Confidence) => void;
}) {
  const [source, setSource] = useState<Source>('daily');
  const [round, setRound] = useState(0);
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState<{ entry: DeckEntry; correct: boolean | null }[]>([]);

  const decayed = useMemo(() => decayedConcepts(records), [records]);

  const deck = useMemo(() => {
    const seed = `${source}-${round}`;
    if (source === 'review') {
      const ids = new Set(decayed.map((item) => item.term.id));
      return ids.size === 0 ? [] : buildDeck({ records, count: Math.min(12, ids.size), seed, termIds: ids });
    }
    return buildDeck({ records, count: 12, seed, judgementOnly: source === 'decisions' });
    // `records` is deliberately excluded: rebuilding the deck as the learner
    // answers would shuffle the cards out from under them mid-session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, round, decayed.length]);

  const restart = useCallback((next: Source) => {
    setSource(next);
    setRound((value) => value + 1);
    setIndex(0);
    setDone([]);
  }, []);

  const settle = (entry: DeckEntry, correct: boolean | null) => {
    setDone((current) => [...current, { entry, correct }]);
    setIndex((current) => current + 1);
  };

  const entry = deck[index];
  const finished = deck.length > 0 && index >= deck.length;
  const scored = done.filter((item) => item.correct !== null);
  const right = scored.filter((item) => item.correct).length;

  return (
    <div className="deckView">
      <div className="deckModes" role="tablist" aria-label="Deck">
        {(Object.keys(sourceCopy) as Source[]).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={source === key}
            className={`deckMode ${source === key ? 'active' : ''}`}
            onClick={() => restart(key)}
          >
            {sourceCopy[key].label}
            {key === 'review' && decayed.length > 0 && <span className="deckBadge">{decayed.length}</span>}
          </button>
        ))}
      </div>
      <p className="panelNote deckBlurb">{sourceCopy[source].blurb}</p>

      {deck.length === 0 ? (
        <Empty
          title="Nothing to rescue yet"
          body="This deck holds concepts you answered right at least once and have not seen since they came due. Study a few and come back."
        />
      ) : finished ? (
        <section className="deckSummary">
          <h2>
            {scored.length === 0 ? 'Deck finished' : `${right} of ${scored.length} right`}
          </h2>
          <p className="panelNote">
            {done.length - scored.length > 0
              ? `${done.length - scored.length} skipped, which changed nothing. Everything else went into the schedule.`
              : 'Everything you answered went into the schedule for the concepts behind it.'}
          </p>
          <ul className="deckRecap">
            {done.map(({ entry: item, correct }, position) => (
              <li key={`${item.id}-${position}`} className={correct === null ? 'skipped' : correct ? 'correct' : 'wrong'}>
                <span className="recapMark" aria-hidden="true">
                  {correct === null ? '–' : correct ? '✓' : '✗'}
                </span>
                <span className="recapTitle">{titleOf(item)}</span>
                <span className="recapTerms">
                  {termsOf(item).map((term) => (
                    <button key={term.id} type="button" className="recapTerm" onClick={() => onSelectTerm(term.id)}>
                      {term.title}
                      {bandOf(records[term.id]) !== 'unseen' && <BandPill band={bandOf(records[term.id])} />}
                    </button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
          <button type="button" className="primary" onClick={() => restart(source)}>
            Another deck
          </button>
        </section>
      ) : (
        <>
          <div className="deckProgress">
            <span>
              {index + 1} of {deck.length}
            </span>
            <div className="deckPips" aria-hidden="true">
              {deck.map((item, position) => (
                <span key={item.id} className={`deckPip ${position < index ? 'done' : ''} ${position === index ? 'now' : ''}`} />
              ))}
            </div>
          </div>

          <Card
            key={entry.id}
            entry={entry}
            records={records}
            onSelectTerm={onSelectTerm}
            onAnswer={onAnswer}
            onSettle={settle}
          />
        </>
      )}
    </div>
  );
}

function titleOf(entry: DeckEntry): string {
  return entry.kind === 'concept' ? entry.term.title : entry.card.prompt;
}

function termsOf(entry: DeckEntry): Term[] {
  return entry.kind === 'concept' ? [entry.term] : entry.terms;
}

/** How far a card must be dragged before it counts as a gesture. */
const THRESHOLD = 70;

function Card({
  entry,
  records,
  onSelectTerm,
  onAnswer,
  onSettle,
}: {
  entry: DeckEntry;
  records: Record<string, ReviewRecord>;
  onSelectTerm: (id: string) => void;
  onAnswer: (termId: string, correct: boolean, confidence: Confidence) => void;
  onSettle: (entry: DeckEntry, correct: boolean | null) => void;
}) {
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [revealed, setRevealed] = useState<{ action: SwipeAction; correct: boolean } | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const origin = useRef<{ x: number; y: number } | null>(null);

  const record = (correct: boolean, confidence: Confidence) => {
    for (const outcome of outcomesFor(entry, correct)) onAnswer(outcome.termId, outcome.correct, confidence);
  };

  /** A self-report on a concept card. Reveals the answer so it can be taken back. */
  const swipe = (action: SwipeAction) => {
    if (revealed) return;
    const grade = gradeOf(action);
    if (!grade) {
      onSettle(entry, null);
      return;
    }
    record(grade.correct, grade.confidence);
    setRevealed({ action, correct: grade.correct });
  };

  /** "Actually, I did not know that": undo an over-confident pass. */
  const correctMyself = () => {
    if (!revealed || !revealed.correct) return;
    const grade = gradeOf('teach')!;
    record(grade.correct, grade.confidence);
    setRevealed({ action: 'teach', correct: false });
  };

  const answer = (option: string) => {
    if (picked || entry.kind !== 'judgement') return;
    const correct = option === entry.card.answer;
    setPicked(option);
    // A judgement card is demonstrated rather than asserted, so it grades at
    // full confidence in both directions.
    record(correct, 'high');
  };

  const offset = drag ?? { x: 0, y: 0 };
  const pending = gestureFor(offset);
  const draggable = entry.kind === 'concept' && !revealed;

  return (
    <section
      className={`deckCard kind-${entry.kind} ${pending ? `pending-${pending}` : ''}`}
      style={drag ? { transform: `translate(${drag.x}px, ${drag.y}px) rotate(${drag.x / 30}deg)` } : undefined}
      onPointerDown={(event) => {
        if (!draggable) return;
        // Capturing the pointer on the card steals the event from anything
        // inside it, which silently killed every fallback button. The buttons
        // are the control and the gesture is the shortcut, so the drag only
        // starts on the card itself.
        if ((event.target as HTMLElement).closest('button')) return;
        origin.current = { x: event.clientX, y: event.clientY };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (!origin.current) return;
        setDrag({ x: event.clientX - origin.current.x, y: event.clientY - origin.current.y });
      }}
      onPointerUp={() => {
        const gesture = gestureFor(offset);
        origin.current = null;
        setDrag(null);
        if (gesture) swipe(gesture);
      }}
      onPointerCancel={() => {
        origin.current = null;
        setDrag(null);
      }}
    >
      {entry.kind === 'concept' ? (
        <ConceptBody
          entry={entry}
          revealed={revealed}
          records={records}
          onSelectTerm={onSelectTerm}
          onSwipe={swipe}
          onCorrectMyself={correctMyself}
          onNext={() => onSettle(entry, revealed ? revealed.correct : null)}
        />
      ) : (
        <JudgementBody
          entry={entry}
          picked={picked}
          records={records}
          onSelectTerm={onSelectTerm}
          onAnswer={answer}
          onSkip={() => onSettle(entry, null)}
          onNext={() => onSettle(entry, picked === entry.card.answer)}
        />
      )}
    </section>
  );
}

/** Which gesture a drag has become, if any. Horizontal wins over vertical. */
function gestureFor(offset: { x: number; y: number }): SwipeAction | null {
  if (Math.abs(offset.x) >= Math.abs(offset.y)) {
    if (offset.x > THRESHOLD) return 'know';
    if (offset.x < -THRESHOLD) return 'teach';
    return null;
  }
  if (offset.y < -THRESHOLD) return 'apply';
  if (offset.y > THRESHOLD) return 'later';
  return null;
}

const swipeOrder: SwipeAction[] = ['teach', 'apply', 'know', 'later'];

function ConceptBody({
  entry,
  revealed,
  records,
  onSelectTerm,
  onSwipe,
  onCorrectMyself,
  onNext,
}: {
  entry: Extract<DeckEntry, { kind: 'concept' }>;
  revealed: { action: SwipeAction; correct: boolean } | null;
  records: Record<string, ReviewRecord>;
  onSelectTerm: (id: string) => void;
  onSwipe: (action: SwipeAction) => void;
  onCorrectMyself: () => void;
  onNext: () => void;
}) {
  const { term } = entry;
  return (
    <>
      <div className="cardHead">
        <span className="cardKind">Concept</span>
        {bandOf(records[term.id]) !== 'unseen' && <BandPill band={bandOf(records[term.id])} />}
      </div>

      <h2 className="cardTitle">{term.title}</h2>
      <p className="cardMeta">{term.category}</p>

      {!revealed ? (
        <>
          <p className="cardAsk">Can you say what this is, and one way it goes wrong?</p>
          <div className="swipeActions">
            {swipeOrder.map((action) => (
              <button key={action} type="button" className={`swipeButton swipe-${action}`} onClick={() => onSwipe(action)}>
                <strong>{swipeCopy[action].label}</strong>
                <small>{swipeCopy[action].hint}</small>
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="cardReveal">
            <p className="revealDefinition">{term.definition}</p>
            <p className="revealLine">
              <strong>In the field.</strong> {term.example}
            </p>
            <p className="revealLine">
              <strong>Goes wrong.</strong> {term.pitfall}
            </p>
          </div>
          <div className="cardAfter">
            <span className={`cardVerdict ${revealed.correct ? 'correct' : 'wrong'}`}>
              {swipeCopy[revealed.action].label}
            </span>
            {revealed.correct && (
              <button type="button" className="secondary" onClick={onCorrectMyself}>
                Actually, I did not know that
              </button>
            )}
            <button type="button" className="secondary" onClick={() => onSelectTerm(term.id)}>
              Read the full card
            </button>
            <button type="button" className="primary" onClick={onNext}>
              Next
            </button>
          </div>
        </>
      )}
    </>
  );
}

const kindLabels: Record<string, string> = {
  myth: 'True or false',
  tradeoff: 'Which fits',
  debug: 'What caused it',
  ship: 'Would you ship it',
};

function JudgementBody({
  entry,
  picked,
  records,
  onSelectTerm,
  onAnswer,
  onSkip,
  onNext,
}: {
  entry: Extract<DeckEntry, { kind: 'judgement' }>;
  picked: string | null;
  records: Record<string, ReviewRecord>;
  onSelectTerm: (id: string) => void;
  onAnswer: (option: string) => void;
  onSkip: () => void;
  onNext: () => void;
}) {
  const { card } = entry;
  const correct = picked === card.answer;

  return (
    <>
      <div className="cardHead">
        <span className="cardKind">{kindLabels[card.kind] ?? card.kind}</span>
      </div>

      <p className="cardPrompt">{card.prompt}</p>

      <div className={`cardOptions ${card.kind === 'ship' ? 'stacked' : ''}`}>
        {entry.options.map((option) => {
          const isAnswer = picked !== null && option === card.answer;
          const isWrongPick = picked === option && !correct;
          return (
            <button
              key={option}
              type="button"
              className={`cardOption ${isAnswer ? 'answer' : ''} ${isWrongPick ? 'wrongPick' : ''}`}
              disabled={picked !== null}
              onClick={() => onAnswer(option)}
            >
              {option}
            </button>
          );
        })}
      </div>

      {picked === null ? (
        <div className="cardAfter">
          <button type="button" className="secondary" onClick={onSkip}>
            Skip — nothing recorded
          </button>
        </div>
      ) : (
        <>
          <div className="cardReveal">
            <p className={`cardVerdict ${correct ? 'correct' : 'wrong'}`}>{correct ? 'Right' : 'Not quite'}</p>
            <p className="revealDefinition">{card.because}</p>
            {card.alsoTrue && card.alsoTrue.length > 0 && (
              <ul className="revealAlso">
                {card.alsoTrue.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
          </div>
          <div className="cardAfter">
            <span className="cardTermList">
              {entry.terms.map((term) => (
                <button key={term.id} type="button" className="recapTerm" onClick={() => onSelectTerm(term.id)}>
                  {term.title}
                  {bandOf(records[term.id]) !== 'unseen' && <BandPill band={bandOf(records[term.id])} />}
                </button>
              ))}
            </span>
            <button type="button" className="primary" onClick={onNext}>
              Next
            </button>
          </div>
        </>
      )}
    </>
  );
}
