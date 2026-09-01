import type { Term } from '../data/terms';

export type QuizQuestion = {
  term: Term;
  prompt: string;
  options: string[];
  answer: string;
};

export function buildQuestions(terms: Term[], count = 8): QuizQuestion[] {
  if (terms.length < 4) return [];
  const selected = [...terms].sort((a, b) => a.title.localeCompare(b.title)).slice(0, Math.min(count, terms.length));

  return selected.map((term, index) => {
    const distractors = terms
      .filter((candidate) => candidate.id !== term.id)
      .sort((a, b) => {
        const categoryWeight = Number(b.category === term.category) - Number(a.category === term.category);
        return categoryWeight || a.title.localeCompare(b.title);
      })
      .slice(0, 3)
      .map((candidate) => candidate.title);

    return {
      term,
      prompt: term.definition,
      options: rotate([term.title, ...distractors], index % 4),
      answer: term.title,
    };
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

function rotate<T>(items: T[], by: number): T[] {
  const normalized = by % items.length;
  return [...items.slice(normalized), ...items.slice(0, normalized)];
}
