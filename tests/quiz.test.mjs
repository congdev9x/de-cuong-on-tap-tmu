import test from 'node:test';
import assert from 'node:assert/strict';
import * as quiz from '../quiz.mjs';
const { pickQuestions, createSession, displayOptions, restore, grade, checkAnswer } = quiz;

const questions = new Map([
  ['q1', { id: 'q1', answer: 'B', options: { A: 'One', B: 'Two', C: 'Three' } }],
  ['q2', { id: 'q2', answer: 'B', options: { A: 'One', B: 'Two', C: 'Three', D: 'Four' } }],
  ['q3', { id: 'q3', answer: 'B', options: { A: 'One', B: 'Two', C: 'Three' }, keepOptionOrder: true }],
]);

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
  const session = {
    courseId: 'course', mode: 'exam', ids: ['q2', 'removed', 'q1'], position: 2,
    answers: { q1: 'C', removed: 'B' }, checked: [],
  };
  const saved = restore(JSON.stringify({ session, wrong: { course: ['removed', 'q3'] } }), questions);
  assert.deepEqual(saved.session.ids, ['q2', 'q1']);
  assert.equal(saved.session.position, 1);
  assert.deepEqual(saved.session.answers, { q1: 'C' });
  assert.deepEqual(displayOptions(questions.get('q1'), saved.session).map(option => option.key), ['A', 'B', 'C']);
  assert.deepEqual(saved.wrong, { course: ['q3'] });
  assert.equal(restore('{', questions).session, null);
});

test('new sessions shuffle questions and options while retaining the source answer keys', t => {
  t.mock.method(Math, 'random', () => 0.9);
  const ids = ['q1', 'q2', 'q3'];
  const exam = createSession('course', 'exam', ids, questions);
  assert.deepEqual(exam.ids, ids);
  assert.deepEqual(exam.optionOrder.q2, ['D', 'A', 'B', 'C']);
  for (const mode of ['practice', 'review']) {
    const session = createSession('course', mode, ids, questions);
    assert.deepEqual(session.ids, ['q3', 'q1', 'q2']);
    assert.deepEqual(ids, ['q1', 'q2', 'q3']);
    const question = questions.get('q1');
    const options = displayOptions(question, session);
    assert.deepEqual(options, [
      { key: 'C', letter: 'A', text: 'Three' },
      { key: 'A', letter: 'B', text: 'One' },
      { key: 'B', letter: 'C', text: 'Two' },
    ]);
    assert.deepEqual(displayOptions(questions.get('q3'), session).map(option => option.key), ['A', 'B', 'C']);
    session.answers.q1 = options[2].key;
    assert.equal(grade(session, questions).correct, 1);
    const saved = restore(JSON.stringify({ session }), questions).session;
    assert.deepEqual(saved, session);
    assert.deepEqual(displayOptions(question, saved), options);
  }
});

test('grading counts skipped separately and adds only wrong choices to review', () => {
  const session = createSession('course', 'exam', ['q1', 'q2', 'q3'], questions);
  session.answers = { q1: 'B', q2: 'C' };
  assert.deepEqual(grade(session, questions), { correct: 1, wrong: 1, skipped: 1, wrongIds: ['q2'] });
});

test('question and option shuffling can each be disabled before starting a session', t => {
  t.mock.method(Math, 'random', () => 0.9);
  const ids = ['q1', 'q2', 'q3'];
  const chapters = [{ id: 'one', questions: [...questions.values()] }];
  for (const shuffleQuestions of [false, true]) {
    for (const shuffleOptions of [false, true]) {
      const settings = { shuffleQuestions, shuffleOptions };
      assert.deepEqual(pickQuestions(chapters, ['one'], 2, settings), shuffleQuestions ? ['q3', 'q1'] : ['q1', 'q2']);
      for (const mode of ['practice', 'review', 'exam']) {
        const selected = mode === 'exam' ? pickQuestions(chapters, ['one'], 3, settings) : ids;
        const session = createSession('course', mode, selected, questions, settings);
        assert.deepEqual(session.ids, shuffleQuestions ? ['q3', 'q1', 'q2'] : ids);
        const saved = restore(JSON.stringify({ session }), questions).session;
        assert.deepEqual(displayOptions(questions.get('q1'), saved).map(option => option.key),
          shuffleOptions ? ['C', 'A', 'B'] : ['A', 'B', 'C']);
      }
    }
  }
});

test('checking locks each answer and only successful review clears a wrong question', () => {
  const practice = createSession('course', 'practice', ['q1'], questions);
  assert.deepEqual(checkAnswer(practice, questions.get('q1'), ['q2']), ['q2']);
  assert.deepEqual(practice.checked, []);
  practice.answers.q1 = 'A';
  assert.deepEqual(checkAnswer(practice, questions.get('q1'), ['q2']), ['q2', 'q1']);
  assert.deepEqual(practice.checked, ['q1']);
  const review = createSession('course', 'review', ['q1'], questions);
  review.answers.q1 = 'B';
  assert.deepEqual(checkAnswer(review, questions.get('q1'), ['q1', 'q2']), ['q2']);
});

test('live progress keeps unchecked and exam choices separate from disclosed results', t => {
  t.mock.method(Math, 'random', () => 0);
  const practice = createSession('course', 'practice', ['q1', 'q2', 'q3'], questions);
  practice.answers = { q1: 'B', q2: 'A', q3: 'B' };
  practice.checked = ['q1', 'q2'];
  assert.deepEqual(quiz.progress(practice, questions), {
    statuses: ['correct', 'wrong', 'selected'], counts: { correct: 1, wrong: 1, selected: 1, pending: 0 },
  });
  assert.deepEqual(quiz.progress({ ...practice, mode: 'exam' }, questions), {
    statuses: ['selected', 'selected', 'selected'], counts: { correct: 0, wrong: 0, selected: 3, pending: 0 },
  });
});
