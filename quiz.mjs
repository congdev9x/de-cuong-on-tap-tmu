const letters = ['A', 'B', 'C', 'D'];

export function verified(question) {
  return letters.includes(question.answer) && !question.review;
}

function shuffled(items, count = items.length) {
  const order = [...items];
  for (let index = 0; index < count; index++) {
    const swap = index + Math.floor(Math.random() * (order.length - index));
    [order[index], order[swap]] = [order[swap], order[index]];
  }
  return order.slice(0, count);
}

export function pickQuestions(chapters, chapterIds, count, { shuffleQuestions = true } = {}) {
  const pool = [...new Set(chapters.filter(chapter => chapterIds.includes(chapter.id))
    .flatMap(chapter => chapter.questions.filter(verified).map(question => question.id)))];
  if (!Number.isInteger(count) || count < 1 || count > pool.length) {
    throw new RangeError('Số câu vượt phạm vi đã chọn.');
  }
  return shuffleQuestions ? shuffled(pool, count) : pool.slice(0, count);
}

export function createSession(courseId, mode, ids, questions, { shuffleQuestions = true, shuffleOptions = true } = {}) {
  // pickQuestions already determines the order for exams.
  const order = shuffleQuestions && mode !== 'exam' ? shuffled(ids) : [...ids];
  const optionOrder = shuffleOptions ? Object.fromEntries(order.map(id => questions.get(id))
    .filter(question => !question.keepOptionOrder)
    .map(question => [question.id, shuffled(Object.keys(question.options))])) : {};
  return { courseId, mode, ids: order, optionOrder, position: 0, answers: {}, checked: [] };
}

export function displayOptions(question, session) {
  const order = session?.optionOrder?.[question.id];
  return (order ?? Object.keys(question.options)).map((key, index) => ({
    key,
    letter: order ? letters[index] : key,
    text: question.options[key],
  }));
}

export function restore(raw, questions) {
  const saved = { session: null, wrong: {} };
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return saved;
  }
  const available = id => questions.has(id) && verified(questions.get(id));
  for (const [course, ids] of Object.entries(data?.wrong ?? {})) {
    if (Array.isArray(ids)) saved.wrong[course] = [...new Set(ids.filter(available))];
  }
  const session = data?.session;
  if (!Array.isArray(session?.ids) || !['practice', 'exam', 'review'].includes(session.mode)) return saved;
  const ids = session.ids.filter(available);
  if (!ids.length) return saved;
  const position = Math.max(0, Math.min(session.position || 0, session.ids.length - 1));
  const answers = Object.fromEntries(ids.filter(id => Object.hasOwn(questions.get(id).options, session.answers?.[id]))
    .map(id => [id, session.answers[id]]));
  const optionOrder = Object.fromEntries(ids.flatMap(id => {
    const question = questions.get(id);
    const order = session.optionOrder?.[id];
    const keys = Object.keys(question.options);
    if (question.keepOptionOrder || !Array.isArray(order) || order.length !== keys.length ||
        !keys.every(key => order.includes(key))) return [];
    return [[id, order]];
  }));
  saved.session = {
    ...session, ids, answers, optionOrder,
    position: Math.min(session.ids.slice(0, position).filter(available).length, ids.length - 1),
    checked: (session.checked ?? []).filter(id => answers[id]),
  };
  return saved;
}

export function grade(session, questions) {
  const result = { correct: 0, wrong: 0, skipped: 0, wrongIds: [] };
  for (const id of session.ids) {
    const choice = session.answers[id];
    if (!choice) {
      result.skipped++;
    } else if (choice === questions.get(id).answer) {
      result.correct++;
    } else {
      result.wrong++;
      result.wrongIds.push(id);
    }
  }
  return result;
}

export function progress(session, questions) {
  const counts = { correct: 0, wrong: 0, selected: 0, pending: 0 };
  const checked = new Set(session.checked);
  const statuses = session.ids.map(id => {
    const choice = session.answers[id];
    let status = 'pending';
    if (choice) {
      status = 'selected';
      if (session.mode !== 'exam' && checked.has(id)) {
        status = choice === questions.get(id).answer ? 'correct' : 'wrong';
      }
    }
    counts[status]++;
    return status;
  });
  return { statuses, counts };
}

export function checkAnswer(session, question, wrong) {
  const choice = session.answers[question.id];
  if (!choice || session.checked.includes(question.id)) return wrong;
  session.checked.push(question.id);
  if (choice !== question.answer) return [...new Set([...wrong, question.id])];
  return session.mode === 'review' ? wrong.filter(id => id !== question.id) : wrong;
}
