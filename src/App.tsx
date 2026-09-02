import { useMemo, useState } from 'react';
import { categories, difficulties, fdeTerms, fdeTracks, fdeTrackStats, terms, type Category, type Difficulty, type FdeTrack } from './data/terms';
import { buildQuestions, buildRedFlagQuestions, buildScenarioQuestions, scoreConfidenceQuiz, type Confidence, type QuizMode } from './lib/quiz';

type Mode = 'study' | 'quiz';
const allCategories = 'All categories';
const allDifficulties = 'All levels';
const allFdeTracks = 'All FDE tracks';

const quizModeCopy: Record<QuizMode, { label: string; title: string; description: string }> = {
  definition: {
    label: 'Definition',
    title: 'Match each definition to the right term.',
    description: 'Build vocabulary recall from precise definitions.',
  },
  scenario: {
    label: 'Scenario',
    title: 'Translate field situations into engineering concepts.',
    description: 'Practice the FDE move: messy customer language → technical diagnosis.',
  },
  'red-flag': {
    label: 'Red flag',
    title: 'Spot the risky assumption before it becomes a bug.',
    description: 'Identify the concept behind common implementation, reliability, and UX pitfalls.',
  },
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
      <section className="hero">
        <p className="eyebrow">Interactive learning repo</p>
        <h1>AI Engineering Field Guide</h1>
        <p>
          Study practical engineering terminology across APIs, hooks, LLMs, RAG, context engineering,
          evals, deployment, and agentic systems. Then use simulator-style quizzes to practice applying concepts in realistic FDE situations.
        </p>
        <div className="heroStats" aria-label="Content stats">
          <span><strong>{terms.length}</strong> terms</span>
          <span><strong>{fdeTerms.length}</strong> FDE terms</span>
          <span><strong>{categories.length}</strong> categories</span>
          <span><strong>3</strong> quiz modes</span>
        </div>
      </section>

      <section className="simulatorBanner" aria-label="Field simulator learning modes">
        <div>
          <p className="eyebrow">FDE field simulator</p>
          <h2>Practice recognition, diagnosis, and red-flag detection.</h2>
        </div>
        <p>Instead of memorizing terms in isolation, use scenario and red-flag modes to translate ambiguous product situations into engineering language.</p>
      </section>

      <section className="toolbar" aria-label="Guide filters">
        <div className="modeToggle" role="tablist" aria-label="Study or quiz mode">
          <button className={mode === 'study' ? 'active' : ''} onClick={() => setMode('study')}>Study guide</button>
          <button className={mode === 'quiz' ? 'active' : ''} onClick={() => { setMode('quiz'); resetQuiz(); }}>Quiz me</button>
        </div>
        <label>Search<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try RAG, hooks, latency…" /></label>
        <label>Category<select value={category} onChange={(event) => setCategory(event.target.value as Category | typeof allCategories)}><option>{allCategories}</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Level<select value={difficulty} onChange={(event) => setDifficulty(event.target.value as Difficulty | typeof allDifficulties)}><option>{allDifficulties}</option>{difficulties.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>FDE Track<select value={fdeTrack} onChange={(event) => { setFdeTrack(event.target.value as FdeTrack | typeof allFdeTracks); setFdeOnly(event.target.value !== allFdeTracks || fdeOnly); }}><option>{allFdeTracks}</option>{fdeTracks.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="toggleLabel"><input type="checkbox" checked={fdeOnly} onChange={(event) => setFdeOnly(event.target.checked)} /> FDE catalog only</label>
      </section>

      {fdeOnly && (
        <section className="pathBanner">
          <span>FDE readiness path</span>
          <p>Focus on discovery, architecture, integration, data trust, AI system safety, security, delivery, microservices, and frontend language needed to operate in the field.</p>
          <div className="trackStats" aria-label="FDE track coverage">
            {fdeTrackStats.map((item) => <button key={item.track} className={fdeTrack === item.track ? 'activeTrack' : ''} onClick={() => setFdeTrack(item.track)}>{item.track}<strong>{item.count}</strong></button>)}
          </div>
        </section>
      )}

      {mode === 'study' ? (
        <section className="studyGrid">
          <aside className="termList" aria-label="Terminology list">
            <div className="listHeader">{filteredTerms.length} matching terms</div>
            {filteredTerms.map((term) => (
              <button key={term.id} className={term.id === selectedTerm.id ? 'termButton selected' : 'termButton'} onClick={() => setSelectedTermId(term.id)}>
                <span>{term.title}</span><small>{term.category} · {term.fdeTrack ? `${term.fdeTrack} · ` : ''}{term.difficulty}</small>
              </button>
            ))}
          </aside>
          <article className="termCard">
            <div className="cardMeta"><span>{selectedTerm.category}</span><span>{selectedTerm.difficulty}</span></div>
            <h2>{selectedTerm.title}</h2>
            <p className="definition">{selectedTerm.definition}</p>
            {selectedTerm.fdeTrack && <div className="scenarioCard"><h3>FDE track</h3><p><strong>{selectedTerm.fdeTrack}</strong>{selectedTerm.scenario ? ` · ${selectedTerm.scenario}` : ''}</p></div>}
            {selectedTerm.visual && <VisualExplanation visual={selectedTerm.visual} />}
            <div className="detailGrid">
              <InfoBlock title="Example" body={selectedTerm.example} />
              <InfoBlock title="Why it matters" body={selectedTerm.whyItMatters} />
              <InfoBlock title="Common pitfall / red flag" body={selectedTerm.pitfall} />
              <InfoBlock title="Related" body={selectedTerm.related.join(', ')} />
            </div>
            <div className="tagRow">{selectedTerm.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div>
          </article>
        </section>
      ) : (
        <section className="quizPanel">
          <div className="quizHeader">
            <div><p className="eyebrow">Quiz mode</p><h2>{quizModeCopy[quizMode].title}</h2><p>{quizModeCopy[quizMode].description}</p></div>
            <div className="scoreBox"><strong>{submitted ? `${score.percent}%` : `${answeredCount}/${questions.length}`}</strong><span>{submitted ? `${score.correct} correct` : 'answered'}</span></div>
          </div>
          <div className="quizModeGrid" aria-label="Quiz type selector">
            {(Object.keys(quizModeCopy) as QuizMode[]).map((item) => (
              <button key={item} className={quizMode === item ? 'activeQuizMode' : ''} onClick={() => switchQuizMode(item)}>
                <strong>{quizModeCopy[item].label}</strong>
                <span>{quizModeCopy[item].description}</span>
              </button>
            ))}
          </div>
          {submitted && <ConfidenceSummary score={score} />}
          {questions.map((question, index) => (
            <fieldset key={`${question.mode}-${question.term.id}`} className="questionCard">
              <legend>{index + 1}. {question.prompt}</legend>
              <div className="optionGrid">
                {question.options.map((option) => {
                  const isChosen = answers[question.term.id] === option;
                  const isCorrect = submitted && option === question.answer;
                  const isWrong = submitted && isChosen && option !== question.answer;
                  return (
                    <label key={option} className={`option ${isChosen ? 'chosen' : ''} ${isCorrect ? 'correct' : ''} ${isWrong ? 'wrong' : ''}`}>
                      <input type="radio" name={question.term.id} checked={isChosen} disabled={submitted} onChange={() => setAnswers((current) => ({ ...current, [question.term.id]: option }))} />
                      {option}
                    </label>
                  );
                })}
              </div>
              <div className="confidenceGrid" aria-label={`Confidence for ${question.term.title}`}>
                {(['low', 'medium', 'high'] as Confidence[]).map((level) => (
                  <label key={level} className={`confidenceOption ${confidence[question.term.id] === level ? 'chosen' : ''}`}>
                    <input type="radio" name={`${question.term.id}-confidence`} checked={confidence[question.term.id] === level} disabled={submitted} onChange={() => setConfidence((current) => ({ ...current, [question.term.id]: level }))} />
                    {level === 'low' ? 'Guessing' : level === 'medium' ? 'Somewhat sure' : 'Very sure'}
                  </label>
                ))}
              </div>
              {submitted && <p className="feedback">Answer: <strong>{question.answer}</strong>. {question.term.whyItMatters}</p>}
            </fieldset>
          ))}
          <div className="quizActions"><button onClick={() => setSubmitted(true)} disabled={!readyToSubmit || submitted}>Submit quiz</button><button className="secondary" onClick={resetQuiz}>Reset</button></div>
        </section>
      )}
    </main>
  );
}

function InfoBlock({ title, body }: { title: string; body: string }) {
  return <section className="infoBlock"><h3>{title}</h3><p>{body}</p></section>;
}

function ConfidenceSummary({ score }: { score: ReturnType<typeof scoreConfidenceQuiz> }) {
  return (
    <section className="confidenceSummary" aria-label="Confidence summary">
      <div><strong>{score.mastered}</strong><span>mastered</span></div>
      <div><strong>{score.needsReinforcement}</strong><span>correct but unsure</span></div>
      <div><strong>{score.learningGaps}</strong><span>learning gaps</span></div>
      <div><strong>{score.dangerousMisconceptions}</strong><span>overconfident misses</span></div>
    </section>
  );
}

function VisualExplanation({ visual }: { visual: { title: string; steps: string[]; caption: string } }) {
  return (
    <section className="visualCard" aria-label={`Visual explanation: ${visual.title}`}>
      <div className="visualHeader">
        <span className="visualBadge">Visual explanation</span>
        <h3>{visual.title}</h3>
      </div>
      <div className="visualFlow">
        {visual.steps.map((step, index) => (
          <div className="visualStep" key={`${step}-${index}`}>
            <span className="stepNumber">{index + 1}</span>
            <span>{step}</span>
          </div>
        ))}
      </div>
      <p>{visual.caption}</p>
    </section>
  );
}

export default App;
