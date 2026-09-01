import { describe, expect, it } from 'vitest';
import { terms } from '../data/terms';
import { buildQuestions, scoreQuiz } from './quiz';

describe('quiz helpers', () => {
  it('builds answerable multiple-choice questions', () => {
    const questions = buildQuestions(terms, 5);
    expect(questions).toHaveLength(5);
    for (const question of questions) {
      expect(question.options).toContain(question.answer);
      expect(new Set(question.options).size).toBe(question.options.length);
    }
  });

  it('scores completed answers', () => {
    const questions = buildQuestions(terms, 3);
    const answers = Object.fromEntries(questions.map((question) => [question.term.id, question.answer]));
    expect(scoreQuiz(answers, questions)).toEqual({ correct: 3, total: 3, percent: 100 });
  });
});
