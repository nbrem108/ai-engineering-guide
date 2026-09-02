import type { Term } from '../data/terms';

export type QuizMode = 'definition' | 'scenario' | 'red-flag';
export type Confidence = 'low' | 'medium' | 'high';

export type QuizQuestion = {
  term: Term;
  prompt: string;
  options: string[];
  answer: string;
  mode: QuizMode;
};

export function buildQuestions(terms: Term[], count = 8): QuizQuestion[] {
  return buildTermQuestions({
    terms,
    count,
    mode: 'definition',
    candidateFilter: () => true,
    promptFor: (term) => term.definition,
  });
}

export function buildScenarioQuestions(terms: Term[], count = 8): QuizQuestion[] {
  return buildTermQuestions({
    terms,
    count,
    mode: 'scenario',
    candidateFilter: (term) => Boolean(term.scenario),
    promptFor: (term) => `Field scenario: ${term.scenario}`,
  });
}

export function buildRedFlagQuestions(terms: Term[], count = 8): QuizQuestion[] {
  return buildTermQuestions({
    terms,
    count,
    mode: 'red-flag',
    candidateFilter: (term) => term.pitfall.trim().length > 0,
    promptFor: (term) => `Red flag: ${term.pitfall} Which concept helps you recognize or prevent this?`,
  });
}

export function scoreQuiz(answers: Record<string, string>, questions: QuizQuestion[]) {
  const correct = questions.filter((question) => answers[question.term.id] === question.answer).length;
  return {
    correct,
    total: questions.length,
    percent: questions.length === 0 ? 0 : Math.round((correct / questions.length) * 100),
  };
}

export function scoreConfidenceQuiz(
  answers: Record<string, string>,
  confidence: Record<string, Confidence>,
  questions: QuizQuestion[],
) {
  const base = scoreQuiz(answers, questions);
  let mastered = 0;
  let needsReinforcement = 0;
  let learningGaps = 0;
  let dangerousMisconceptions = 0;

  for (const question of questions) {
    const questionConfidence = confidence[question.term.id] ?? 'low';
    const isCorrect = answers[question.term.id] === question.answer;
    if (isCorrect && questionConfidence === 'high') mastered += 1;
    if (isCorrect && questionConfidence !== 'high') needsReinforcement += 1;
    if (!isCorrect && questionConfidence === 'high') dangerousMisconceptions += 1;
    if (!isCorrect && questionConfidence !== 'high') learningGaps += 1;
  }

  return { ...base, mastered, needsReinforcement, learningGaps, dangerousMisconceptions };
}

function buildTermQuestions({
  terms,
  count,
  mode,
  candidateFilter,
  promptFor,
}: {
  terms: Term[];
  count: number;
  mode: QuizMode;
  candidateFilter: (term: Term) => boolean;
  promptFor: (term: Term) => string;
}): QuizQuestion[] {
  const candidates = terms.filter(candidateFilter);
  const source = candidates.length >= 4 ? candidates : terms;
  if (source.length < 4) return [];

  const selected = [...source].sort((a, b) => a.title.localeCompare(b.title)).slice(0, Math.min(count, source.length));

  return selected.map((term, index) => {
    const distractors = terms
      .filter((candidate) => candidate.id !== term.id)
      .sort((a, b) => {
        const categoryWeight = Number(b.category === term.category) - Number(a.category === term.category);
        const trackWeight = Number(b.fdeTrack === term.fdeTrack) - Number(a.fdeTrack === term.fdeTrack);
        return categoryWeight || trackWeight || a.title.localeCompare(b.title);
      })
      .slice(0, 3)
      .map((candidate) => candidate.title);

    return {
      term,
      prompt: promptFor(term),
      options: rotate([term.title, ...distractors], index % 4),
      answer: term.title,
      mode,
    };
  });
}

function rotate<T>(items: T[], by: number): T[] {
  const normalized = by % items.length;
  return [...items.slice(normalized), ...items.slice(0, normalized)];
}
