import { describe, expect, it } from 'vitest';
import { terms } from '../data/terms';
import { buildQuestions, buildRedFlagQuestions, buildScenarioQuestions, scoreConfidenceQuiz, scoreQuiz } from './quiz';

describe('quiz helpers', () => {
  it('builds answerable multiple-choice questions', () => {
    const questions = buildQuestions(terms, 5);
    expect(questions).toHaveLength(5);
    for (const question of questions) {
      expect(question.options).toContain(question.answer);
      expect(new Set(question.options).size).toBe(question.options.length);
    }
  });

  it('builds scenario questions from terms with field scenarios', () => {
    const questions = buildScenarioQuestions(terms, 6);
    expect(questions).toHaveLength(6);
    expect(questions.every((question) => question.mode === 'scenario')).toBe(true);
    expect(questions.every((question) => question.prompt.startsWith('Field scenario:'))).toBe(true);
    for (const question of questions) {
      expect(question.options).toContain(question.answer);
    }
  });

  it('builds red flag questions from common pitfalls', () => {
    const questions = buildRedFlagQuestions(terms, 6);
    expect(questions).toHaveLength(6);
    expect(questions.every((question) => question.mode === 'red-flag')).toBe(true);
    expect(questions.every((question) => question.prompt.startsWith('Red flag:'))).toBe(true);
  });

  it('scores completed answers', () => {
    const questions = buildQuestions(terms, 3);
    const answers = Object.fromEntries(questions.map((question) => [question.term.id, question.answer]));
    expect(scoreQuiz(answers, questions)).toEqual({ correct: 3, total: 3, percent: 100 });
  });

  it('identifies confidence-based mastery and misconception signals', () => {
    const questions = buildQuestions(terms, 2);
    const answers = {
      [questions[0].term.id]: questions[0].answer,
      [questions[1].term.id]: 'wrong answer',
    };
    const confidence = {
      [questions[0].term.id]: 'high' as const,
      [questions[1].term.id]: 'high' as const,
    };
    expect(scoreConfidenceQuiz(answers, confidence, questions)).toMatchObject({
      mastered: 1,
      dangerousMisconceptions: 1,
      learningGaps: 0,
    });
  });
});
