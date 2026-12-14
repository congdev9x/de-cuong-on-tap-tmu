const letters = ['A', 'B', 'C', 'D'];

export function verified(question) {
  return letters.includes(question.answer) && !question.review;
}

export function pickQuestions(chapters, chapterIds, count) {
  const pool = [...new Set(chapters.filter(chapter => chapterIds.includes(chapter.id))
    .flatMap(chapter => chapter.questions.filter(verified).map(question => question.id)))];
  if (!Number.isInteger(count) || count < 1 || count > pool.length) {
    throw new RangeError('Số câu vượt phạm vi đã chọn.');
  }
  for (let index = 0; index < count; index++) {
    const swap = index + Math.floor(Math.random() * (pool.length - index));
    [pool[index], pool[swap]] = [pool[swap], pool[index]];
  }
  return pool.slice(0, count);
}

export function createSession(courseId, mode, ids) {
  return { courseId, mode, ids, position: 0, answers: {}, checked: [] };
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
  const answers = Object.fromEntries(ids.filter(id => letters.includes(session.answers?.[id]))
    .map(id => [id, session.answers[id]]));
  saved.session = {
    ...session, ids, answers,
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
