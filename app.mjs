import { checkAnswer, createSession, displayOptions, grade, pickQuestions, progress, restore, verified } from './quiz.mjs';

const main = document.querySelector('#main');
const storageKey = 'tmu-study-v1';
const labels = { practice: 'Luyện chương', exam: 'Đề tổng hợp', review: 'Ôn câu sai' };
const statusLabels = { correct: 'Đúng', wrong: 'Sai', selected: 'Đã chọn đáp án', pending: 'Chưa chọn đáp án', skipped: 'Bỏ qua' };
const escape = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const arrow = '<span aria-hidden="true">→</span>';

let courses;
let questions;
let state;
let course;
let completed;
let page = 'home';

function storageWarning() {
  document.querySelector('#storage-warning').hidden = false;
}

function remember() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    storageWarning();
  }
}

async function json(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.json();
}

function render({ focus = true } = {}) {
  const screens = { home: homeScreen, course: courseScreen, quiz: quizScreen, result: resultScreen };
  main.innerHTML = screens[page]();
  if (focus) main.querySelector('h1')?.focus();
}

function courseQuestions(item) {
  return item.chapters.flatMap(chapter => chapter.questions);
}

function homeScreen() {
  const session = state.session;
  const activeCourse = courses.find(item => item.id === session?.courseId);
  const total = courses.flatMap(courseQuestions).filter(verified).length;
  const shelves = courses.map(item => `
    <button class="course-card" data-action="course" data-id="${escape(item.id)}">
      <span class="book-tab" aria-hidden="true"><span></span></span>
      <span class="course-summary"><strong>${escape(item.title)}</strong>
        <span>${item.chapters.length} chương <span class="dot">·</span> ${courseQuestions(item).filter(verified).length} câu luyện tập</span>
      </span>
      <span class="card-arrow">${arrow}</span>
    </button>`).join('');
  return `
    <section class="hero" aria-labelledby="home-title">
      <div class="hero-copy"><h1 id="home-title" tabindex="-1">Góc ôn tập</h1>
        <p>Chọn chương bạn muốn học, thử sức với đề tổng hợp và luyện lại những câu còn vướng.</p>
        <div class="hero-actions">
          ${activeCourse ? `<button class="button primary" data-action="resume">Học tiếp ${arrow}</button>
            <a class="button hero-link" href="#hoc-phan">Chọn học phần</a>` :
            `<a class="button primary" href="#hoc-phan">Chọn học phần ${arrow}</a>`}
        </div>
        <div class="hero-meta"><span>${total} câu luyện tập</span>${activeCourse ? `<span>Bài đang làm: câu ${session.position + 1}/${session.ids.length}</span>` : ''}</div>
      </div>
      <div class="hero-photo"><img src="assets/study-desk.webp" alt="" width="768" height="960" fetchpriority="high"></div>
    </section>
    <div class="home-grid">
      <section class="shelf" id="hoc-phan" aria-labelledby="shelf-heading">
        <div class="section-heading"><h2 id="shelf-heading">Học phần</h2><span>${courses.length} học phần</span></div>
        <div class="course-list">${shelves}</div>
      </section>
      <section class="study-guide" aria-labelledby="study-guide-heading">
        <h2 id="study-guide-heading">Ba cách ôn tập</h2>
        <dl>
          <div><dt>Luyện chương</dt><dd>Kiểm tra đáp án ngay sau mỗi câu.</dd></div>
          <div><dt>Đề tổng hợp</dt><dd>Chọn chương, số câu và xem điểm khi nộp.</dd></div>
          <div><dt>Ôn câu sai</dt><dd>Làm lại các câu bạn từng trả lời sai.</dd></div>
        </dl>
      </section>
    </div>`;
}

function courseScreen() {
  const all = courseQuestions(course);
  const review = all.filter(question => question.review);
  const wrong = all.filter(question => (state.wrong[course.id] ?? []).includes(question.id));
  const wrongCount = wrong.length;
  const current = state.session?.courseId === course.id;
  return `
    <button class="back" data-action="home"><span aria-hidden="true">←</span> Học phần</button>
    <section class="course-header"><div><h1 tabindex="-1">${escape(course.title)}</h1>
      <p>${course.chapters.length} chương <span class="dot">·</span> ${all.filter(verified).length} câu luyện tập</p></div>
      <span class="book-tab course-cover" aria-hidden="true"><span></span></span></section>
    <div class="course-layout">
      <section class="panel chapter-panel" aria-labelledby="chapters-heading">
        <h2 id="chapters-heading">Các chương</h2>
        ${course.chapters.map((chapter, index) => `
          <div class="chapter-row"><span class="chapter-index" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>
            <div><h3>${escape(chapter.title)}</h3><span>${chapter.questions.filter(verified).length} câu luyện tập</span></div>
            <button class="button primary" data-action="practice" data-id="${escape(chapter.id)}" ${chapter.questions.some(verified) ? '' : 'disabled'}>Luyện chương ${arrow}</button>
          </div>`).join('')}
        ${review.length ? `<details class="review-note"><summary>${review.length} câu cần đối chiếu đáp án</summary>
          <ul>${review.map(question => `<li><strong>${escape(question.source)}</strong> — ${escape(question.text)}<br>${escape(question.review)}</li>`).join('')}</ul>
          <a href="${escape(course.source)}" target="_blank" rel="noopener">Mở đề cương gốc</a></details>` : ''}
      </section>
      <aside class="panel tools-panel" aria-label="Cách ôn tập">
        <h2>Cách ôn tập</h2>
        ${current ? '<button class="button primary" data-action="resume">Học tiếp ' + arrow + '</button>' : ''}
        <button class="button secondary" data-action="exam" ${all.some(verified) ? '' : 'disabled'}>Làm đề tổng hợp ${arrow}</button>
        <button class="button secondary" data-action="review" ${wrongCount ? '' : 'disabled'}>Ôn câu sai <span class="badge">${wrongCount}</span></button>
        ${wrongCount ? '<a class="button secondary" href="#wrong-review">Xem lại câu sai ' + arrow + '</a>' : '<p>Các câu trả lời sai sẽ xuất hiện ở đây.</p>'}
      </aside>
    </div>
    ${wrongCount ? `<section id="wrong-review" class="panel result-list" aria-labelledby="wrong-review-heading">
      <h2 id="wrong-review-heading">Câu sai cần ôn (${wrongCount})</h2>
      ${wrong.map(question => `<details class="result-item"><summary><span>${escape(question.source)}. ${escape(question.text)}</span></summary>
        ${reviewOptions(question)}</details>`).join('')}
    </section>` : ''}
    ${startDialog(all.filter(verified).length)}`;
}

function startDialog(examCount = 0) {
  return `<dialog id="start-dialog" aria-labelledby="start-heading">
      <form id="start-form">
        <h2 id="start-heading"></h2>
        <fieldset class="shuffle-settings"><legend>Xáo trộn</legend>
          <label class="check-row"><input type="checkbox" name="shuffleQuestions" checked> Xáo trộn câu hỏi</label>
          <label class="check-row"><input type="checkbox" name="shuffleOptions" checked> Xáo trộn phương án trả lời</label>
        </fieldset>
        ${examCount ? `<fieldset id="exam-settings" hidden disabled>
          <fieldset><legend>Chọn chương</legend>${course.chapters.filter(chapter => chapter.questions.some(verified)).map(chapter => `
            <label class="check-row"><input type="checkbox" name="chapters" value="${escape(chapter.id)}" checked> ${escape(chapter.title)}</label>`).join('')}</fieldset>
          <label for="question-count" class="count-label">Số câu</label>
          <input id="question-count" type="number" name="count" required min="1" value="${Math.min(10, examCount)}">
          <p class="form-hint" id="exam-limit" role="status"></p>
        </fieldset>` : ''}
        <div class="dialog-actions"><button type="button" class="button secondary" data-action="close-start">Đóng</button>
          <button type="submit" class="button primary">Bắt đầu ${arrow}</button></div>
      </form>
    </dialog>`;
}

function liveScore(session, { counts }) {
  const total = session.ids.length;
  if (session.mode === 'exam') {
    return `<div><dt>Đã trả lời</dt><dd>${total - counts.pending}/${total}</dd></div>
      <div><dt>Chưa trả lời</dt><dd>${counts.pending}</dd></div>`;
  }
  return `<div class="score-correct"><dt>Đúng</dt><dd>${counts.correct}</dd></div>
    <div class="score-wrong"><dt>Sai</dt><dd>${counts.wrong}</dd></div>
    <div><dt>Chưa kiểm tra</dt><dd>${counts.selected + counts.pending}</dd></div>`;
}

function quizProgress(session, { statuses, counts }) {
  const answered = session.ids.length - counts.pending;
  return `<aside class="panel quiz-progress" aria-labelledby="quiz-progress-heading">
    <h2 id="quiz-progress-heading">Tiến độ bài làm</h2>
    <p class="progress-count">Đã chọn ${answered}/${session.ids.length} câu</p>
    <ol class="question-map">${statuses.map((status, index) => {
      const current = index === session.position;
      const available = session.mode === 'exam' || status === 'correct' || status === 'wrong';
      const label = `Câu ${index + 1}, ${statusLabels[status].toLowerCase()}`;
      const mark = status === 'correct' ? '✓' : status === 'wrong' ? '×' : '';
      return `<li class="map-${status}"><button type="button" data-action="jump" data-id="${index}" aria-label="${label}" ${current ? 'aria-current="step"' : ''} ${available && !current ? '' : 'disabled'}>
        ${index + 1}${mark ? `<span class="map-mark" aria-hidden="true">${mark}</span>` : ''}</button></li>`;
    }).join('')}</ol>
  </aside>`;
}

function quizScreen() {
  const session = state.session;
  const question = questions.get(session.ids[session.position]);
  const chapter = session.mode === 'practice'
    ? course.chapters.find(item => item.questions.includes(question))
    : null;
  const modeLabel = chapter ? `${labels[session.mode]} · ${chapter.title}` : labels[session.mode];
  const exam = session.mode === 'exam';
  const checked = session.checked.includes(question.id);
  const choice = session.answers[question.id];
  const last = session.position === session.ids.length - 1;
  const heading = `Câu ${session.position + 1} / ${session.ids.length}`;
  const metrics = progress(session, questions);
  const displayedOptions = displayOptions(question, session);
  const correctLetter = displayedOptions.find(option => option.key === question.answer)?.letter;
  const options = displayedOptions.map(({ key, letter, text }) => {
    const style = checked && key === question.answer ? 'is-correct' : checked && key === choice ? 'is-wrong' : '';
    return `<label class="option ${style}">
      <input type="radio" name="answer" value="${key}" ${choice === key ? 'checked' : ''} ${checked ? 'disabled' : ''}>
      <span class="option-letter">${letter}</span><span>${escape(text)}</span>
    </label>`;
  }).join('');
  return `
    <section class="quiz-shell">
      <button class="back" data-action="back-course"><span aria-hidden="true">←</span> ${escape(course.title)}</button>
      <div class="quiz-layout"><div class="quiz-content">
        <div class="quiz-top"><span>${escape(modeLabel)}</span><span>${session.position + 1}/${session.ids.length}</span></div>
        <progress max="${session.ids.length}" value="${session.position + 1}" aria-label="Vị trí trong bài"></progress>
        <dl class="score live-score ${exam ? 'exam-score' : ''}" aria-label="Thống kê bài làm">${liveScore(session, metrics)}</dl>
        <article class="panel question-panel">
          <h1 tabindex="-1" class="question-number">${heading}</h1>
          <fieldset><legend>${escape(question.text)}</legend>${options}</fieldset>
          ${checked ? `<div class="feedback ${choice === question.answer ? 'success' : 'error'}" tabindex="-1" role="status">
            <strong>${choice === question.answer ? 'Chính xác!' : `Chưa đúng. Đáp án đúng là ${correctLetter}.`}</strong>
            ${question.explanation ? `<p>${escape(question.explanation)}</p>` : ''}</div>` : ''}
        </article>
        <div class="quiz-actions">
          <button class="button secondary" data-action="prev" ${session.position === 0 ? 'disabled' : ''}><span aria-hidden="true">←</span> Câu trước</button>
          ${exam && !last ? '<button class="button secondary" data-action="finish">Nộp bài</button>' : ''}
        ${exam || checked ? `<button class="button primary" data-action="${last ? 'finish' : 'next'}">${last ? exam ? 'Nộp bài' : 'Xem kết quả' : 'Câu tiếp'} ${arrow}</button>` :
            `<button class="button primary" data-action="check" ${choice ? '' : 'disabled'}>Kiểm tra ${arrow}</button>`}
        </div>
      </div>${quizProgress(session, metrics)}</div>
    </section>`;
}

function reviewOptions(question, choice, session) {
  return `<ul class="review-options">${displayOptions(question, session).map(({ key, letter, text }) => {
    const correct = key === question.answer;
    const picked = key === choice;
    return `<li class="${correct ? 'option-right' : picked ? 'option-missed' : ''}"><strong>${letter}.</strong> ${escape(text)}
      ${correct || picked ? `<span class="answer-note">${correct ? 'Đáp án đúng' : 'Bạn đã chọn'}${correct && picked ? ' · Bạn đã chọn' : ''}</span>` : ''}</li>`;
  }).join('')}</ul>${question.explanation ? `<p>${escape(question.explanation)}</p>` : ''}`;
}

function resultScreen() {
  const { session, summary } = completed;
  const notes = session.ids.map((id, index) => {
    const question = questions.get(id);
    const choice = session.answers[id];
    const status = !choice ? 'skipped' : choice === question.answer ? 'correct' : 'wrong';
    return `<details class="result-item" data-result-status="${status}"><summary><span>Câu ${index + 1}. ${escape(question.text)}</span>
      <strong class="result-status result-${status}">${statusLabels[status]}</strong></summary>${reviewOptions(question, choice, session)}</details>`;
  }).join('');
  const filters = [
    ['all', `Tất cả (${session.ids.length})`], ['wrong', `Câu sai (${summary.wrong})`],
    ['correct', `Câu đúng (${summary.correct})`], ['skipped', `Bỏ qua (${summary.skipped})`],
  ];
  return `<section class="quiz-shell">
    <button class="back" data-action="back-course"><span aria-hidden="true">←</span> ${escape(course.title)}</button>
    <div class="panel result-head"><h1 tabindex="-1">Kết quả ${session.mode === 'exam' ? 'đề tổng hợp' : 'luyện tập'}</h1>
      <dl class="score"><div class="score-correct"><dt>Đúng</dt><dd>${summary.correct}</dd></div><div class="score-wrong"><dt>Sai</dt><dd>${summary.wrong}</dd></div><div><dt>Bỏ qua</dt><dd>${summary.skipped}</dd></div></dl>
      ${(state.wrong[course.id] ?? []).length ? '<button class="button primary" data-action="review">Ôn câu sai ' + arrow + '</button>' : ''}
    </div>
    <section class="panel result-list" aria-labelledby="result-questions"><h2 id="result-questions">Xem lại đáp án</h2>
      <div class="result-filters" role="group" aria-label="Lọc theo kết quả">
        ${filters.map(([id, label]) => `<button class="button secondary" data-action="filter-results" data-id="${id}" aria-pressed="${id === 'all'}">${label}</button>`).join('')}
      </div>
      <p id="result-filter-status" class="visually-hidden" role="status"></p>
      <p id="result-empty" hidden>Không có câu nào trong mục này.</p>${notes}</section>
  </section>${startDialog()}`;
}

function start(mode, ids, settings) {
  if (!ids.length) return;
  if (state.session && !window.confirm('Bắt đầu bài mới sẽ thay thế bài đang làm. Bạn muốn tiếp tục?')) return;
  document.querySelector('#start-dialog').close();
  state.session = createSession(course.id, mode, ids, questions, settings);
  remember();
  page = 'quiz';
  render();
}

function examLimit(form) {
  const chapters = new FormData(form).getAll('chapters');
  const limit = course.chapters.filter(chapter => chapters.includes(chapter.id))
    .flatMap(chapter => chapter.questions).filter(verified).length;
  const input = form.elements.count;
  input.max = limit;
  input.disabled = limit === 0;
  form.querySelector('button[type="submit"]').disabled = limit === 0;
  form.querySelector('#exam-limit').textContent = limit ? `Có ${limit} câu trong các chương đã chọn.` : 'Chọn ít nhất một chương.';
}

function openStart(mode, chapterId = '') {
  const dialog = document.querySelector('#start-dialog');
  const form = dialog.querySelector('form');
  form.dataset.mode = mode;
  form.dataset.chapter = chapterId;
  dialog.querySelector('#start-heading').textContent = mode === 'exam' ? 'Làm đề tổng hợp' : labels[mode];
  const exam = mode === 'exam';
  const examSettings = form.querySelector('#exam-settings');
  if (examSettings) {
    examSettings.hidden = !exam;
    examSettings.disabled = !exam;
  }
  form.querySelector('button[type="submit"]').disabled = false;
  if (exam) examLimit(form);
  dialog.showModal();
}

const actions = {
  home(event) { event.preventDefault(); page = 'home'; render(); },
  course(_event, button) { course = courses.find(item => item.id === button.dataset.id); page = 'course'; render(); },
  'back-course'() { page = 'course'; render(); },
  resume() { course = courses.find(item => item.id === state.session.courseId); page = 'quiz'; render(); },
  practice(_event, button) { openStart('practice', button.dataset.id); },
  review() { openStart('review'); },
  exam() { openStart('exam'); },
  'close-start'() { document.querySelector('#start-dialog').close(); },
  prev() { state.session.position--; remember(); render(); },
  next() { state.session.position++; remember(); render(); },
  jump(_event, button) { state.session.position = Number(button.dataset.id); remember(); render(); },
  'filter-results'(_event, button) {
    const filter = button.dataset.id;
    main.querySelectorAll('[data-action="filter-results"]').forEach(item => {
      item.setAttribute('aria-pressed', String(item === button));
    });
    let visible = 0;
    for (const item of main.querySelectorAll('[data-result-status]')) {
      item.hidden = filter !== 'all' && item.dataset.resultStatus !== filter;
      if (!item.hidden) visible++;
    }
    main.querySelector('#result-empty').hidden = visible > 0;
    main.querySelector('#result-filter-status').textContent = `Hiển thị ${visible} câu.`;
  },
  check() {
    const session = state.session;
    const question = questions.get(session.ids[session.position]);
    state.wrong[course.id] = checkAnswer(session, question, state.wrong[course.id] ?? []);
    remember();
    render({ focus: false });
    main.querySelector('.feedback')?.focus();
  },
  finish() {
    const session = state.session;
    const summary = grade(session, questions);
    if (session.mode === 'exam' && summary.skipped &&
        !window.confirm(`Còn ${summary.skipped} câu chưa chọn đáp án. Bạn muốn nộp bài?`)) return;
    state.wrong[course.id] = [...new Set([...(state.wrong[course.id] ?? []), ...summary.wrongIds])];
    completed = { session, summary };
    state.session = null;
    remember();
    page = 'result';
    render();
  },
};

async function init() {
  const catalog = await json('data/catalog.json');
  courses = await Promise.all(catalog.courses.map(json));
  questions = new Map(courses.flatMap(courseQuestions).map(question => [question.id, question]));
  let raw = null;
  try { raw = localStorage.getItem(storageKey); } catch { storageWarning(); }
  state = restore(raw, questions);
  if (!courses.some(item => item.id === state.session?.courseId)) state.session = null;
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (button && !button.disabled) actions[button.dataset.action]?.(event, button);
  });
  main.addEventListener('change', event => {
    const input = event.target;
    if (input.name === 'chapters') examLimit(input.form);
    if (input.name === 'answer') {
      const session = state.session;
      session.answers[session.ids[session.position]] = input.value;
      remember();
      const metrics = progress(session, questions);
      main.querySelector('.live-score').innerHTML = liveScore(session, metrics);
      main.querySelector('.quiz-progress').outerHTML = quizProgress(session, metrics);
      const check = main.querySelector('[data-action="check"]');
      if (check) check.disabled = false;
    }
  });
  main.addEventListener('submit', event => {
    const form = event.target;
    if (form.id !== 'start-form') return;
    event.preventDefault();
    const values = new FormData(form);
    const { mode, chapter } = form.dataset;
    const settings = { shuffleQuestions: values.has('shuffleQuestions'), shuffleOptions: values.has('shuffleOptions') };
    let ids;
    if (mode === 'exam') {
      ids = pickQuestions(course.chapters, values.getAll('chapters'), Number(values.get('count')), settings);
    } else if (mode === 'practice') {
      ids = course.chapters.find(item => item.id === chapter).questions.filter(verified).map(question => question.id);
    } else {
      const wrong = new Set(state.wrong[course.id] ?? []);
      ids = courseQuestions(course).filter(question => wrong.has(question.id)).map(question => question.id);
    }
    start(mode, ids, settings);
  });
  render({ focus: false });
}

init().catch(error => {
  console.error(error);
  main.innerHTML = '<h1>Chưa tải được đề cương</h1><p>Mở web qua máy chủ tĩnh rồi tải lại trang.</p>';
});
