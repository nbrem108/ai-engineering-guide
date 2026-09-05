import { useCallback, useEffect, useMemo, useState } from 'react';
import { terms as allTerms, categories, type Category } from '../data/terms';
import type { Term } from '../data/types';
import { relationCopy } from '../data/relations';
import {
  buildChallengeDrill,
  decodeChallenge,
  encodeChallenge,
  newChallenge,
  type Challenge,
} from '../lib/challenge';
import { buildDrill, gradedOutcomes, isCorrect, quizModeCopy, quizModes, type Question, type QuizMode } from '../lib/quiz';
import { useTeachBack } from '../hooks/useTeachBack';
import type { ReviewRecord } from '../lib/srs';
import { confidenceLabels, confidenceOrder, type Confidence } from '../lib/types';
import { Empty } from './primitives';
import { ScreenFigure } from './ScreenFigure';

type Response = { value: unknown; confidence?: Confidence; committed: boolean };

const ALL_CATEGORIES = 'All categories';

export function DrillView({
  records,
  focusTerms,
  focusLabel,
  onAnswer,
  onClearFocus,
}: {
  records: Record<string, ReviewRecord>;
  focusTerms: Term[] | null;
  focusLabel: string | null;
  onAnswer: (termId: string, correct: boolean, confidence: Confidence) => void;
  onClearFocus: () => void;
}) {
  const [modes, setModes] = useState<QuizMode[]>(quizModes);
  const [category, setCategory] = useState<Category | typeof ALL_CATEGORIES>(ALL_CATEGORIES);
  const [length, setLength] = useState(10);
  const [seed, setSeed] = useState(() => `${Date.now()}`);
  const [responses, setResponses] = useState<Record<string, Response>>({});
  // When set, the drill comes from a shared code instead of the sidebar.
  const [challenge, setChallenge] = useState<Challenge | null>(null);

  const pool = useMemo(() => {
    const base = focusTerms ?? allTerms;
    return category === ALL_CATEGORIES ? base : base.filter((term) => term.category === category);
  }, [focusTerms, category]);

  const questions = useMemo(
    () =>
      challenge
        ? buildChallengeDrill(challenge, allTerms)
        : buildDrill({ terms: pool, count: length, modes, seed, records }),
    // `records` is deliberately excluded: re-weighting mid-drill would rebuild
    // the questions under the learner as they answer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pool, length, modes, seed, challenge],
  );

  useEffect(() => {
    setResponses({});
  }, [questions]);

  const newDrill = useCallback(() => {
    setChallenge(null);
    setSeed(`${Date.now()}-${Math.random()}`);
  }, []);

  const toggleMode = (mode: QuizMode) => {
    setModes((current) => {
      const next = current.includes(mode) ? current.filter((item) => item !== mode) : [...current, mode];
      return next.length === 0 ? [mode] : next;
    });
  };

  const commit = (question: Question, value: unknown, confidence: Confidence) => {
    if (responses[question.id]?.committed) return;
    setResponses((current) => ({ ...current, [question.id]: { value, confidence, committed: true } }));
    // A labelled screen tests several concepts at once, so one answer can move
    // several review records. Every other mode returns exactly one outcome.
    for (const outcome of gradedOutcomes(question, value)) onAnswer(outcome.termId, outcome.correct, confidence);
  };

  const answered = questions.filter((question) => responses[question.id]?.committed);
  const correctCount = answered.filter((question) => isCorrect(question, responses[question.id]?.value)).length;
  const finished = questions.length > 0 && answered.length === questions.length;

  return (
    <div className="drillView">
      <aside className="drillSidebar" aria-label="Drill settings">
        <div className="drillProgress">
          <span>{finished ? 'Drill complete' : 'Progress'}</span>
          <strong>
            {answered.length}/{questions.length}
          </strong>
          <small>
            {answered.length === 0
              ? 'Answer to see your score'
              : finished
                ? `${correctCount} correct`
                : `${correctCount} correct so far`}
          </small>
        </div>

        {challenge && (
          <div className="focusBanner">
            <strong>Challenge drill</strong>
            <p>
              Built from a shared code, so these are the same {challenge.length} questions in everyone's browser. Your
              own review history is not used to pick them.
            </p>
            <button type="button" className="linkButton" onClick={newDrill}>
              Back to your own drill
            </button>
          </div>
        )}

        {focusTerms && !challenge && (
          <div className="focusBanner">
            <strong>Focused drill</strong>
            <p>{focusLabel}</p>
            <button type="button" className="linkButton" onClick={onClearFocus}>
              Drill the whole catalog instead
            </button>
          </div>
        )}

        <fieldset className="modeGrid">
          <legend>Question types</legend>
          {quizModes.map((mode) => (
            <label key={mode} className={`modeOption ${modes.includes(mode) ? 'on' : ''}`}>
              <input type="checkbox" checked={modes.includes(mode)} onChange={() => toggleMode(mode)} />
              <span>
                <strong>{quizModeCopy[mode].label}</strong>
                <small>{quizModeCopy[mode].description}</small>
              </span>
            </label>
          ))}
        </fieldset>

        <label className="sidebarField">
          Focus area
          <select value={category} onChange={(event) => setCategory(event.target.value as Category)}>
            <option>{ALL_CATEGORIES}</option>
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>

        <label className="sidebarField">
          Questions: {length}
          <input type="range" min={5} max={25} step={5} value={length} onChange={(event) => setLength(Number(event.target.value))} />
        </label>

        <button type="button" className="primary" onClick={newDrill}>
          New drill
        </button>

        <ChallengePanel
          challenge={challenge}
          modes={modes}
          category={category === ALL_CATEGORIES ? null : category}
          length={length}
          onChallenge={setChallenge}
        />
      </aside>

      <div className="questionStack">
        {questions.length === 0 ? (
          <Empty
            title="No questions can be built from these settings"
            body="That combination of question types and focus area has too little material. Widen the focus or enable more question types."
          />
        ) : (
          questions.map((question, index) => (
            <QuestionCard
              key={question.id}
              index={index}
              question={question}
              response={responses[question.id]}
              onCommit={commit}
            />
          ))
        )}

        {finished && (
          <div className="drillSummary">
            <strong>
              {correctCount}/{questions.length} correct
            </strong>
            <p>Every answer has been folded into your review schedule. Weak concepts will come back sooner.</p>
            <button type="button" className="primary" onClick={newDrill}>
              Another drill
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function QuestionCard({
  index,
  question,
  response,
  onCommit,
}: {
  index: number;
  question: Question;
  response?: Response;
  onCommit: (question: Question, value: unknown, confidence: Confidence) => void;
}) {
  const [draft, setDraft] = useState<unknown>(undefined);
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  // Free recall: confidence is locked once the answer is on screen.
  const [revealed, setRevealed] = useState(false);
  const committed = response?.committed ?? false;
  const value = committed ? response?.value : draft;
  const correct = committed ? isCorrect(question, response?.value) : false;

  return (
    <section className={`questionCard ${committed ? (correct ? 'answered correct' : 'answered wrong') : ''}`}>
      <header className="questionHeader">
        <span className="questionIndex">{index + 1}</span>
        <span className="questionMode">{quizModeCopy[question.mode].label}</span>
        {committed && <span className="verdict">{correct ? 'Correct' : 'Missed'}</span>}
      </header>

      <p className="questionLead">{question.lead}</p>

      {question.kind === 'choice' && (
        <>
          <p className="questionPrompt">{question.prompt}</p>
          <div className="optionGrid">
            {question.options.map((option) => {
              const chosen = value === option;
              const isAnswer = committed && option === question.answer;
              const isWrongPick = committed && chosen && option !== question.answer;
              return (
                <button
                  key={option}
                  type="button"
                  className={`option ${chosen ? 'chosen' : ''} ${isAnswer ? 'correct' : ''} ${isWrongPick ? 'wrong' : ''}`}
                  disabled={committed}
                  onClick={() => setDraft(option)}
                >
                  <span className="choiceMark" aria-hidden="true" />
                  <span className="choiceText">{option}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {question.kind === 'relation' && (
        <>
          <p className="questionPrompt relationPair">{question.prompt}</p>
          <div className="optionGrid">
            {question.options.map((option) => {
              const chosen = value === option;
              const isAnswer = committed && option === question.answer;
              const isWrongPick = committed && chosen && option !== question.answer;
              return (
                <button
                  key={option}
                  type="button"
                  className={`option ${chosen ? 'chosen' : ''} ${isAnswer ? 'correct' : ''} ${isWrongPick ? 'wrong' : ''}`}
                  disabled={committed}
                  onClick={() => setDraft(option)}
                >
                  <span className="choiceMark" aria-hidden="true" />
                  <span className="choiceText">{relationCopy[option].sentence(question.fromTitle, question.toTitle)}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {question.kind === 'sequence' && (
        <SequenceInput question={question} committed={committed} value={value as string[] | undefined} onChange={setDraft} />
      )}

      {question.kind === 'annotate' && (
        <AnnotateInput question={question} committed={committed} value={value as (string | undefined)[] | undefined} onChange={setDraft} />
      )}

      {question.kind === 'recall' && (
        <RecallInput
          question={question}
          committed={committed}
          value={value as boolean | undefined}
          onChange={setDraft}
          canReveal={confidence !== null}
          onReveal={() => setRevealed(true)}
        />
      )}

      {!committed && (
        <div className="commitRow">
          <fieldset className="confidenceGrid" disabled={revealed}>
            <legend>{question.kind === 'recall' ? 'How sure are you that you can explain it? Pick before revealing.' : 'How sure are you?'}</legend>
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
          <button
            type="button"
            className="primary"
            disabled={draft === undefined || confidence === null}
            onClick={() => onCommit(question, draft, confidence as Confidence)}
          >
            Lock in
          </button>
        </div>
      )}

      {committed && <Feedback question={question} correct={correct} confidence={response?.confidence} response={response?.value} />}
    </section>
  );
}

/** Click steps in the order you believe is correct; click again to unpick. */
function SequenceInput({
  question,
  committed,
  value,
  onChange,
}: {
  question: Extract<Question, { kind: 'sequence' }>;
  committed: boolean;
  value?: string[];
  onChange: (next: string[]) => void;
}) {
  const order = value ?? [];
  const toggle = (step: string) => {
    if (committed) return;
    onChange(order.includes(step) ? order.filter((item) => item !== step) : [...order, step]);
  };

  return (
    <div className="sequenceBlock">
      <p className="questionPrompt">{question.prompt}</p>
      <ol className="sequenceSlots">
        {question.answer.map((_, slot) => {
          const step = order[slot];
          const rightHere = committed && step === question.answer[slot];
          const wrongHere = committed && step !== undefined && step !== question.answer[slot];
          return (
            <li key={slot} className={`sequenceSlot ${rightHere ? 'correct' : ''} ${wrongHere ? 'wrong' : ''}`}>
              <span className="slotNumber">{slot + 1}</span>
              <span className="slotText">{step ?? <em>empty</em>}</span>
              {committed && wrongHere && <span className="slotActual">should be: {question.answer[slot]}</span>}
              {committed && question.notes?.[slot] && <span className="slotNote">{question.notes[slot]}</span>}
            </li>
          );
        })}
      </ol>
      <div className="sequenceChoices">
        {question.shuffled.map((step) => (
          <button
            key={step}
            type="button"
            className={`sequenceChip ${order.includes(step) ? 'used' : ''}`}
            disabled={committed}
            onClick={() => toggle(step)}
          >
            {order.includes(step) && <span className="chipOrder">{order.indexOf(step) + 1}</span>}
            {step}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Click a marker on the screen, then click a name to put it there.
 *
 * Same click-to-place idiom as the sequence drill rather than drag and drop,
 * which keeps it operable from a keyboard and on a touch screen. With no
 * marker selected a name goes to the first empty one, so the fast path is just
 * clicking names in order.
 */
function AnnotateInput({
  question,
  committed,
  value,
  onChange,
}: {
  question: Extract<Question, { kind: 'annotate' }>;
  committed: boolean;
  value?: (string | undefined)[];
  onChange: (next: (string | undefined)[]) => void;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const placed = value ?? question.targets.map(() => undefined);
  const filled = placed.filter(Boolean).length;

  const place = (title: string) => {
    if (committed) return;
    const next = [...placed];
    const already = next.indexOf(title);
    // A name can only sit in one place, so moving it clears where it was.
    if (already !== -1) next[already] = undefined;
    const slot = selected ?? next.findIndex((entry) => entry === undefined);
    if (slot === -1 || slot === undefined) return;
    next[slot] = title;
    onChange(next);
    setSelected(null);
  };

  const clear = (index: number) => {
    if (committed) return;
    if (placed[index] === undefined) {
      setSelected(selected === index ? null : index);
      return;
    }
    const next = [...placed];
    next[index] = undefined;
    onChange(next);
    setSelected(index);
  };

  return (
    <div className="annotateBlock">
      <p className="questionPrompt">{question.prompt}</p>

      <div className="annotateStage">
        <ScreenFigure
          screen={question.screen}
          placed={placed}
          selected={selected}
          committed={committed}
          answer={question.answer}
          onSelect={(index) => (committed ? undefined : setSelected(selected === index ? null : index))}
        />

        <ol className="annotateSlots">
          {question.targets.map((target, index) => {
            const chosen = placed[index];
            const right = committed && chosen === target.title;
            const wrong = committed && chosen !== target.title;
            return (
              <li key={target.termId} className={`annotateSlot ${right ? 'correct' : ''} ${wrong ? 'wrong' : ''} ${selected === index ? 'selected' : ''}`}>
                <button type="button" className="slotButton" disabled={committed} onClick={() => clear(index)}>
                  <span className="slotNumber">{index + 1}</span>
                  <span className="slotText">{chosen ?? <em>{selected === index ? 'pick a name' : 'empty'}</em>}</span>
                </button>
                {committed && wrong && <span className="slotActual">actually: {target.title}</span>}
                {committed && <span className="slotNote">{target.region.note}</span>}
              </li>
            );
          })}
        </ol>
      </div>

      {!committed && (
        <div className="sequenceChoices annotateNames">
          {question.options.map((title) => (
            <button
              key={title}
              type="button"
              className={`sequenceChip ${placed.includes(title) ? 'used' : ''}`}
              disabled={committed || (filled === placed.length && !placed.includes(title))}
              onClick={() => place(title)}
            >
              {title}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Free recall: attempt first, reveal second, grade yourself third. */
function RecallInput({
  question,
  committed,
  value,
  onChange,
  canReveal,
  onReveal,
}: {
  question: Extract<Question, { kind: 'recall' }>;
  committed: boolean;
  value?: boolean;
  onChange: (next: boolean) => void;
  canReveal: boolean;
  onReveal: () => void;
}) {
  const [revealed, setRevealedLocal] = useState(false);
  const setRevealed = (next: boolean) => {
    setRevealedLocal(next);
    if (next) onReveal();
  };

  return (
    <div className="recallBlock">
      <p className="recallTerm">{question.prompt}</p>
      <p className="recallHint">Say or write your own definition, an example, and how it goes wrong. Then reveal.</p>

      <TeachBack termId={question.term.id} revealed={revealed || committed} />

      {!revealed && !committed ? (
        <button type="button" className="secondary" onClick={() => setRevealed(true)} disabled={!canReveal} title={canReveal ? undefined : 'Say how sure you are first'}>
          Reveal the answer
        </button>
      ) : (
        <div className="recallReveal">
          <p>
            <strong>Definition</strong> {question.reveal.definition}
          </p>
          <p>
            <strong>Example</strong> {question.reveal.example}
          </p>
          <p>
            <strong>Goes wrong</strong> {question.reveal.pitfall}
          </p>
        </div>
      )}

      {(revealed || committed) && (
        <div className="selfGrade">
          <span>Did you have it?</span>
          <button
            type="button"
            className={`option ${value === true ? 'chosen' : ''} ${committed && value === true ? 'correct' : ''}`}
            disabled={committed}
            onClick={() => onChange(true)}
          >
            I had it
          </button>
          <button
            type="button"
            className={`option ${value === false ? 'chosen' : ''} ${committed && value === false ? 'wrong' : ''}`}
            disabled={committed}
            onClick={() => onChange(false)}
          >
            Not really
          </button>
        </div>
      )}
    </div>
  );
}

function Feedback({
  question,
  correct,
  confidence,
  response,
}: {
  question: Question;
  correct: boolean;
  confidence?: Confidence;
  response?: unknown;
}) {
  const dangerous = !correct && confidence === 'high';

  // A labelled screen grades several concepts, so singling one out to explain
  // would be arbitrary — and the per-marker notes have already explained each
  // of them. Report the tally instead, which is the part the markers cannot
  // show: how much of this actually went into the schedule as known.
  if (question.kind === 'annotate') {
    const outcomes = gradedOutcomes(question, response);
    const right = outcomes.filter((outcome) => outcome.correct).length;
    return (
      <div className={`feedback ${dangerous ? 'dangerous' : ''}`}>
        {dangerous && <strong>You were certain and wrong. Those come back today.</strong>}
        <p>
          <strong>
            {right} of {outcomes.length} placed correctly.
          </strong>{' '}
          Each one is scheduled on its own, so the parts you named right are not held back by the parts you did not.
        </p>
      </div>
    );
  }

  return (
    <div className={`feedback ${dangerous ? 'dangerous' : ''}`}>
      {dangerous && <strong>You were certain and wrong. This one comes back today.</strong>}
      {question.kind === 'choice' && !correct && (
        <p>
          {question.mode === 'false-claim' ? 'The false one was: ' : 'Answer: '}
          <strong>{question.answer}</strong>
        </p>
      )}
      {question.kind === 'relation' && !correct && (
        <p>
          Answer: <strong>{relationCopy[question.answer].sentence(question.fromTitle, question.toTitle)}</strong>
        </p>
      )}
      <p>
        <strong>{question.term.title}.</strong> {question.term.whyItMatters}
      </p>
      {!correct && <p className="feedbackPitfall">Watch for: {question.term.pitfall}</p>}
    </div>
  );
}

/**
 * Share a drill as a code.
 *
 * The builder is already seeded and deterministic, so a seed *is* a drill —
 * which means two people can answer identical questions with no account, no
 * server and nothing to sync. Minting a challenge deliberately starts a new
 * seed rather than encoding the drill already on screen: the one on screen was
 * weighted by this learner's review history and would not survive the trip.
 */
function ChallengePanel({
  challenge,
  modes,
  category,
  length,
  onChallenge,
}: {
  challenge: Challenge | null;
  modes: QuizMode[];
  category: string | null;
  length: number;
  onChallenge: (challenge: Challenge | null) => void;
}) {
  const [minted, setMinted] = useState<string | null>(null);
  const [entry, setEntry] = useState('');
  const [rejected, setRejected] = useState(false);
  const [copied, setCopied] = useState(false);

  const code = challenge ? encodeChallenge(challenge) : minted;

  const mint = () => {
    const next = newChallenge(modes, category, length);
    setMinted(encodeChallenge(next));
    setCopied(false);
    onChallenge(next);
  };

  const open = () => {
    const decoded = decodeChallenge(entry, categories);
    setRejected(!decoded);
    if (decoded) {
      setMinted(null);
      setEntry('');
      onChallenge(decoded);
    }
  };

  return (
    <section className="challengePanel">
      <h3>Challenge someone</h3>
      <p>Same questions, same order, in any browser. Nothing is uploaded — the code is the drill.</p>

      {code ? (
        <div className="challengeCode">
          <input readOnly value={code} aria-label="Challenge code" onFocus={(event) => event.target.select()} />
          <button
            type="button"
            className="secondary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(code);
                setCopied(true);
              } catch {
                // Clipboard access can be refused; the field is selectable.
                setCopied(false);
              }
            }}
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      ) : (
        <button type="button" className="secondary" onClick={mint}>
          Create a challenge
        </button>
      )}

      <label className="sidebarField">
        Or open one
        <input
          type="text"
          value={entry}
          placeholder="FG1-…"
          spellCheck={false}
          onChange={(event) => {
            setEntry(event.target.value);
            setRejected(false);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') open();
          }}
        />
      </label>
      {entry.trim().length > 0 && (
        <button type="button" className="secondary" onClick={open}>
          Open challenge
        </button>
      )}
      {rejected && <p className="challengeError">That is not a challenge code.</p>}
    </section>
  );
}

/**
 * Record the explanation, then meet the one you gave last time.
 *
 * Self-grading free recall is the weakest signal in the app, because nobody is
 * a fair judge of an explanation they have already forgotten giving. Hearing
 * what you actually said three weeks ago, next to what the definition actually
 * says, is a harsher and more useful referee than a pair of buttons — and it
 * needs no transcription, no scoring and no upload to work.
 *
 * The previous clip stays hidden until the answer is revealed, so it cannot be
 * used as a hint for the attempt in progress.
 */
function TeachBack({ termId, revealed }: { termId: string; revealed: boolean }) {
  const teach = useTeachBack(termId);
  if (!teach.supported) return null;

  return (
    <div className="teachBack">
      <div className="teachControls">
        {teach.recording ? (
          <button type="button" className="secondary recording" onClick={teach.stop}>
            <span className="recordDot" aria-hidden="true" /> Stop recording
          </button>
        ) : (
          <button type="button" className="secondary" onClick={teach.start}>
            {teach.current ? 'Record again' : 'Record your explanation'}
          </button>
        )}
        {teach.current && !teach.recording && (
          <small>
            {teach.current.seconds}s, kept in this browser only
          </small>
        )}
      </div>

      {teach.error && <p className="teachError">{teach.error}</p>}

      {teach.current && !teach.recording && (
        <audio className="teachAudio" controls src={teach.current.url} aria-label="Your explanation just now" />
      )}

      {revealed && teach.previous && teach.previousUrl && (
        <div className="teachPrevious">
          <strong>You explained this {relativeDays(teach.previous.at)}</strong>
          <audio className="teachAudio" controls src={teach.previousUrl} aria-label="Your previous explanation" />
        </div>
      )}
    </div>
  );
}

function relativeDays(at: number, now = Date.now()): string {
  const days = Math.floor((now - at) / 86_400_000);
  if (days <= 0) return 'earlier today';
  if (days === 1) return 'yesterday';
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.round(days / 7)} weeks ago`;
  return `${Math.round(days / 30)} months ago`;
}
