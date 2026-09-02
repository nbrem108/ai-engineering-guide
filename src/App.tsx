import { useMemo, useState } from 'react';
import {
  categories,
  difficulties,
  fdeTerms,
  fdeTracks,
  fdeTrackStats,
  terms,
  type Category,
  type Difficulty,
  type FdeTrack,
} from './data/terms';
import {
  buildQuestions,
  buildRedFlagQuestions,
  buildScenarioQuestions,
  scoreConfidenceQuiz,
  type Confidence,
  type QuizMode,
} from './lib/quiz';

type Mode = 'study' | 'quiz';
const allCategories = 'All categories';
const allDifficulties = 'All levels';
const allFdeTracks = 'All FDE tracks';

const quizModeCopy: Record<QuizMode, { label: string; title: string; description: string }> = {
  definition: {
    label: 'Definition',
    title: 'Definition recall',
    description: 'Match precise definitions to the right engineering term.',
  },
  scenario: {
    label: 'Scenario',
    title: 'Field diagnosis',
    description: 'Translate ambiguous customer and product situations into engineering concepts.',
  },
  'red-flag': {
    label: 'Red flag',
    title: 'Risk detection',
    description: 'Spot the implementation pitfall before it becomes a production issue.',
  },
};

const confidenceLabels: Record<Confidence, string> = {
  low: 'Guessing',
  medium: 'Somewhat sure',
  high: 'Very sure',
};

function App() {
  const [mode, setMode] = useState<Mode>('study');
  const [quizMode, setQuizMode] = useState<QuizMode>('definition');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | typeof allCategories>(allCategories);
  const [difficulty, setDifficulty] = useState<Difficulty | typeof allDifficulties>(allDifficulties);
  const [fdeOnly, setFdeOnly] = useState(false);
  const [fdeTrack, setFdeTrack] = useState<FdeTrack | typeof allFdeTracks>(allFdeTracks);
  const [selectedTermId, setSelectedTermId] = useState(terms[0]?.id ?? '');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [confidence, setConfidence] = useState<Record<string, Confidence>>({});
  const [submitted, setSubmitted] = useState(false);

  const filteredTerms = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return terms.filter((term) => {
      const matchesQuery = !normalized || [term.title, term.definition, term.example, term.whyItMatters, term.pitfall, term.scenario ?? '', ...term.tags]
        .join(' ')
        .toLowerCase()
        .includes(normalized);
      const matchesCategory = category === allCategories || term.category === category;
      const matchesDifficulty = difficulty === allDifficulties || term.difficulty === difficulty;
      const matchesFdeOnly = !fdeOnly || term.fdeTrack || term.tags.includes('fde');
      const matchesFdeTrack = fdeTrack === allFdeTracks || term.fdeTrack === fdeTrack;
      return matchesQuery && matchesCategory && matchesDifficulty && matchesFdeOnly && matchesFdeTrack;
    });
  }, [query, category, difficulty, fdeOnly, fdeTrack]);

  const selectedTerm = filteredTerms.find((term) => term.id === selectedTermId) ?? filteredTerms[0] ?? terms[0];
  const questions = useMemo(() => {
    const quizTerms = filteredTerms.length >= 4 ? filteredTerms : terms;
    if (quizMode === 'scenario') return buildScenarioQuestions(quizTerms, 8);
    if (quizMode === 'red-flag') return buildRedFlagQuestions(quizTerms, 8);
    return buildQuestions(quizTerms, 8);
  }, [filteredTerms, quizMode]);
  const score = scoreConfidenceQuiz(answers, confidence, questions);
  const answeredCount = questions.filter((question) => answers[question.term.id]).length;
  const confidenceCount = questions.filter((question) => confidence[question.term.id]).length;
  const readyToSubmit = answeredCount === questions.length && confidenceCount === questions.length;

  function resetQuiz() {
    setAnswers({});
    setConfidence({});
    setSubmitted(false);
  }

  function switchQuizMode(nextMode: QuizMode) {
    setQuizMode(nextMode);
    resetQuiz();
  }

  return (
    <main className="shell">
      <header className="topBar">
        <div>
          <p className="eyebrow">FDE readiness trainer</p>
          <h1>AI Engineering Field Guide</h1>
          <p className="lede">A focused study workbench for engineering terms, field scenarios, and red-flag recognition.</p>
        </div>
        <div className="topStats" aria-label="Content stats">
          <Stat label="terms" value={terms.length} />
          <Stat label="FDE" value={fdeTerms.length} />
          <Stat label="tracks" value={fdeTracks.length} />
        </div>
      </header>

      <section className="controlPanel" aria-label="Guide controls">
        <div className="viewTabs" role="tablist" aria-label="Study or quiz mode">
          <button type="button" className={mode === 'study' ? 'active' : ''} onClick={() => setMode('study')}>Study</button>
          <button type="button" className={mode === 'quiz' ? 'active' : ''} onClick={() => { setMode('quiz'); resetQuiz(); }}>Simulator</button>
        </div>
        <label className="searchField">Search<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search RAG, cascade, tracing…" /></label>
        <label>Category<select value={category} onChange={(event) => setCategory(event.target.value as Category | typeof allCategories)}><option>{allCategories}</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Level<select value={difficulty} onChange={(event) => setDifficulty(event.target.value as Difficulty | typeof allDifficulties)}><option>{allDifficulties}</option>{difficulties.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Track<select value={fdeTrack} onChange={(event) => { setFdeTrack(event.target.value as FdeTrack | typeof allFdeTracks); setFdeOnly(event.target.value !== allFdeTracks || fdeOnly); }}><option>{allFdeTracks}</option>{fdeTracks.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="toggleLabel"><input type="checkbox" checked={fdeOnly} onChange={(event) => setFdeOnly(event.target.checked)} /> FDE only</label>
      </section>

      {fdeOnly && (
        <section className="trackPanel">
          <div>
            <p className="eyebrow">Readiness path</p>
            <p>Filter by the language FDEs use to discover, design, integrate, debug, secure, and ship real systems.</p>
          </div>
          <div className="trackStats" aria-label="FDE track coverage">
            {fdeTrackStats.map((item) => (
              <button key={item.track} type="button" className={fdeTrack === item.track ? 'activeTrack' : ''} onClick={() => setFdeTrack(item.track)}>
                <span>{item.track}</span>
                <strong>{item.count}</strong>
              </button>
            ))}
          </div>
        </section>
      )}

      {mode === 'study' ? (
        <section className="studyGrid">
          <aside className="termList" aria-label="Terminology list">
            <div className="listHeader">
              <strong>{filteredTerms.length}</strong>
              <span>matching terms</span>
            </div>
            {filteredTerms.map((term) => (
              <button key={term.id} type="button" className={term.id === selectedTerm.id ? 'termButton selected' : 'termButton'} onClick={() => setSelectedTermId(term.id)}>
                <span>{term.title}</span>
                <small>{term.fdeTrack ? `${term.fdeTrack} · ` : ''}{term.category}</small>
              </button>
            ))}
          </aside>

          <article className="termCard">
            <div className="cardMeta"><span>{selectedTerm.category}</span><span>{selectedTerm.difficulty}</span>{selectedTerm.fdeTrack && <span>{selectedTerm.fdeTrack}</span>}</div>
            <h2>{selectedTerm.title}</h2>
            <p className="definition">{selectedTerm.definition}</p>
            {selectedTerm.fdeTrack && <FieldNote track={selectedTerm.fdeTrack} scenario={selectedTerm.scenario} />}
            {selectedTerm.visual && <VisualExplanation visual={selectedTerm.visual} />}
            <div className="detailGrid">
              <InfoBlock title="Example" body={selectedTerm.example} />
              <InfoBlock title="Why it matters" body={selectedTerm.whyItMatters} />
              <InfoBlock title="Red flag" body={selectedTerm.pitfall} />
              <InfoBlock title="Related" body={selectedTerm.related.join(', ')} />
            </div>
            <div className="tagRow">{selectedTerm.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div>
          </article>
        </section>
      ) : (
        <section className="quizShell">
          <aside className="quizSidebar" aria-label="Simulator settings">
            <div>
              <p className="eyebrow">Simulator</p>
              <h2>{quizModeCopy[quizMode].title}</h2>
              <p>{quizModeCopy[quizMode].description}</p>
            </div>
            <div className="quizModeGrid" aria-label="Quiz type selector">
              {(Object.keys(quizModeCopy) as QuizMode[]).map((item) => (
                <button key={item} type="button" className={quizMode === item ? 'activeQuizMode' : ''} onClick={() => switchQuizMode(item)}>
                  <strong>{quizModeCopy[item].label}</strong>
                  <span>{quizModeCopy[item].description}</span>
                </button>
              ))}
            </div>
            <div className="scoreCard">
              <span>{submitted ? 'Score' : 'Progress'}</span>
              <strong>{submitted ? `${score.percent}%` : `${answeredCount}/${questions.length}`}</strong>
              <small>{submitted ? `${score.correct} correct answers` : `${confidenceCount}/${questions.length} confidence ratings`}</small>
            </div>
            {submitted && <ConfidenceSummary score={score} />}
            <div className="quizActions"><button type="button" onClick={() => setSubmitted(true)} disabled={!readyToSubmit || submitted}>Submit</button><button type="button" className="secondary" onClick={resetQuiz}>Reset</button></div>
          </aside>

          <div className="questionStack">
            {questions.map((question, index) => (
              <fieldset key={`${question.mode}-${question.term.id}`} className="questionCard">
                <legend><span>{index + 1}</span>{question.prompt}</legend>
                <div className="optionGrid">
                  {question.options.map((option) => {
                    const isChosen = answers[question.term.id] === option;
                    const isCorrect = submitted && option === question.answer;
                    const isWrong = submitted && isChosen && option !== question.answer;
                    return (
                      <label key={option} className={`option ${isChosen ? 'chosen' : ''} ${isCorrect ? 'correct' : ''} ${isWrong ? 'wrong' : ''}`}>
                        <input type="radio" name={question.term.id} checked={isChosen} disabled={submitted} onChange={() => setAnswers((current) => ({ ...current, [question.term.id]: option }))} />
                        <span className="choiceMark" aria-hidden="true" />
                        <span className="choiceText">{option}</span>
                      </label>
                    );
                  })}
                </div>
                <div className="confidenceGrid" aria-label={`Confidence for ${question.term.title}`}>
                  {(['low', 'medium', 'high'] as Confidence[]).map((level) => (
                    <label key={level} className={`confidenceOption ${confidence[question.term.id] === level ? 'chosen' : ''}`}>
                      <input type="radio" name={`${question.term.id}-confidence`} checked={confidence[question.term.id] === level} disabled={submitted} onChange={() => setConfidence((current) => ({ ...current, [question.term.id]: level }))} />
                      <span>{confidenceLabels[level]}</span>
                    </label>
                  ))}
                </div>
                {submitted && <p className="feedback">Answer: <strong>{question.answer}</strong>. {question.term.whyItMatters}</p>}
              </fieldset>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return <div><strong>{value}</strong><span>{label}</span></div>;
}

function FieldNote({ track, scenario }: { track: FdeTrack; scenario?: string }) {
  return <section className="fieldNote"><strong>{track} field note</strong><p>{scenario ?? 'Use this concept to connect technical decisions to customer-facing outcomes.'}</p></section>;
}

function InfoBlock({ title, body }: { title: string; body: string }) {
  return <section className="infoBlock"><h3>{title}</h3><p>{body}</p></section>;
}

function ConfidenceSummary({ score }: { score: ReturnType<typeof scoreConfidenceQuiz> }) {
  return (
    <section className="confidenceSummary" aria-label="Confidence summary">
      <div><strong>{score.mastered}</strong><span>mastered</span></div>
      <div><strong>{score.needsReinforcement}</strong><span>unsure wins</span></div>
      <div><strong>{score.learningGaps}</strong><span>learning gaps</span></div>
      <div><strong>{score.dangerousMisconceptions}</strong><span>overconfident misses</span></div>
    </section>
  );
}

function VisualExplanation({ visual }: { visual: { title: string; steps: string[]; caption: string } }) {
  return (
    <section className="visualCard" aria-label={`Visual explanation: ${visual.title}`}>
      <div className="visualHeader">
        <span>Visual</span>
        <h3>{visual.title}</h3>
      </div>
      <div className="visualFlow">
        {visual.steps.map((step, index) => (
          <div className="visualStep" key={`${step}-${index}`}>
            <span>{index + 1}</span>
            <p>{step}</p>
          </div>
        ))}
      </div>
      <p>{visual.caption}</p>
    </section>
  );
}

export default App;
