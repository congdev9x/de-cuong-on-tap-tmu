import test from 'node:test';
import assert from 'node:assert/strict';
import * as quiz from '../quiz.mjs';
const { pickQuestions, createSession, restore, grade, checkAnswer } = quiz;

const questions = new Map(['q1', 'q2', 'q3'].map(id => [id, { id, answer: 'B' }]));

test('only selects verified questions from selected chapters without duplicates', () => {
  const chapters = [
    { id: 'one', questions: [{ id: 'q1', answer: 'A' }, { id: 'review', answer: null }] },
    { id: 'two', questions: [{ id: 'q2', answer: 'D' }] },
    { id: 'three', questions: [{ id: 'q3', answer: 'B' }] },
  ];
  assert.deepEqual(new Set(pickQuestions(chapters, ['one', 'two'], 2)), new Set(['q1', 'q2']));
  assert.throws(() => pickQuestions(chapters, ['one'], 2), RangeError);
});

test('a restored session retains order, location and choices and excludes stale questions', () => {
  const session = createSession('course', 'exam', ['q2', 'removed', 'q1']);
  session.position = 2;
  session.answers = { q1: 'D', removed: 'B' };
  const saved = restore(JSON.stringify({ session, wrong: { course: ['removed', 'q3'] } }), questions);
  assert.deepEqual(saved.session.ids, ['q2', 'q1']);
  assert.equal(saved.session.position, 1);
  assert.deepEqual(saved.session.answers, { q1: 'D' });
  assert.deepEqual(saved.wrong, { course: ['q3'] });
  assert.equal(restore('{', questions).session, null);
});

test('grading counts skipped separately and adds only wrong choices to review', () => {
  const session = createSession('course', 'exam', ['q1', 'q2', 'q3']);
  session.answers = { q1: 'B', q2: 'C' };
  assert.deepEqual(grade(session, questions), { correct: 1, wrong: 1, skipped: 1, wrongIds: ['q2'] });
});

test('checking locks each answer and only successful review clears a wrong question', () => {
  const practice = createSession('course', 'practice', ['q1']);
  assert.deepEqual(checkAnswer(practice, questions.get('q1'), ['q2']), ['q2']);
  assert.deepEqual(practice.checked, []);
  practice.answers.q1 = 'A';
  assert.deepEqual(checkAnswer(practice, questions.get('q1'), ['q2']), ['q2', 'q1']);
  assert.deepEqual(practice.checked, ['q1']);
  const review = createSession('course', 'review', ['q1']);
  review.answers.q1 = 'B';
  assert.deepEqual(checkAnswer(review, questions.get('q1'), ['q1', 'q2']), ['q2']);
});

test('live progress keeps unchecked and exam choices separate from disclosed results', () => {
  const practice = createSession('course', 'practice', ['q1', 'q2', 'q3']);
  practice.answers = { q1: 'B', q2: 'A', q3: 'B' };
  practice.checked = ['q1', 'q2'];
  assert.deepEqual(quiz.progress(practice, questions), {
    statuses: ['correct', 'wrong', 'selected'], counts: { correct: 1, wrong: 1, selected: 1, pending: 0 },
  });
  assert.deepEqual(quiz.progress({ ...practice, mode: 'exam' }, questions), {
    statuses: ['selected', 'selected', 'selected'], counts: { correct: 0, wrong: 0, selected: 3, pending: 0 },
  });
});
