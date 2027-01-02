import fs from "node:fs";
import path from "node:path";

const file = path.resolve("public/app.js");
let app = fs.readFileSync(file, "utf8");

function replaceOnce(needle, replacement, label) {
  const first = app.indexOf(needle);
  if (first < 0 || app.indexOf(needle, first + needle.length) >= 0) {
    throw new Error("Patch de retomada não aplicado com segurança: " + label);
  }
  app = app.slice(0, first) + replacement + app.slice(first + needle.length);
}

replaceOnce(
  "return { version: 2, completedDays: [], completedChapters: [], journals: {}, theme: 'light', welcomeDismissed: false };",
  "return { version: 2, completedDays: [], completedChapters: [], journals: {}, theme: 'light', welcomeDismissed: false, readingResume: null, lectioResume: null, resumeTarget: null };",
  "resume-default-state"
);

replaceOnce(
  "function completedDaysFromChapters(chapters) {",
  `function normalizeReadingResume(value) {
  if (!value || typeof value !== 'object' || !Number.isInteger(value.day) || value.day < 1 || value.day > 365) return null;
  const keys = chapterKeysForDay(value.day);
  return typeof value.chapterKey === 'string' && keys.includes(value.chapterKey)
    ? { day: value.day, chapterKey: value.chapterKey }
    : null;
}

function normalizeLectioResume(value) {
  if (!value || typeof value !== 'object' || !Number.isInteger(value.step) || value.step < 0 || value.step > 3) return null;
  return { step: value.step };
}

function firstRemainingChapter(dayNumber) {
  const completed = new Set(state.completedChapters);
  return chapterKeysForDay(dayNumber).find(key => !completed.has(key)) || null;
}

function resolveResumeTarget() {
  if (state.resumeTarget === 'lectio' && state.lectioResume) {
    return { type: 'lectio', step: state.lectioResume.step };
  }
  if (state.resumeTarget === 'reading' && state.readingResume) {
    const key = firstRemainingChapter(state.readingResume.day);
    if (key) return { type: 'reading', day: state.readingResume.day, chapterKey: state.readingResume.chapterKey && !state.completedChapters.includes(state.readingResume.chapterKey) ? state.readingResume.chapterKey : key };
  }
  const partialDay = READING_PLAN.find(day => isDayInProgress(day.day));
  if (partialDay) {
    const chapterKey = firstRemainingChapter(partialDay.day);
    if (chapterKey) return { type: 'reading', day: partialDay.day, chapterKey };
  }
  return null;
}

function completedDaysFromChapters(chapters) {`,
  "resume-state-helpers"
);

replaceOnce(
  "return { ...defaultState(), ...saved, version: 2, completedChapters, completedDays: completedDaysFromChapters(completedChapters), journals };",
  `const restored = { ...defaultState(), ...saved, version: 2, completedChapters, completedDays: completedDaysFromChapters(completedChapters), journals };
    restored.readingResume = normalizeReadingResume(saved.readingResume);
    restored.lectioResume = normalizeLectioResume(saved.lectioResume);
    restored.resumeTarget = ['reading', 'lectio'].includes(saved.resumeTarget) ? saved.resumeTarget : null;
    return restored;`,
  "resume-state-validation"
);

replaceOnce(
  `function toggleChapter(chapterKey, dayNumber) {
  if (!chapterKeysForDay(dayNumber).includes(chapterKey)) return;
  const completed = new Set(state.completedChapters);
  if (completed.has(chapterKey)) completed.delete(chapterKey);
  else completed.add(chapterKey);
  state.completedChapters = [...completed];
  syncCompletedDays();
  saveState();
  renderHome();
  if ($('#view-plano').classList.contains('active')) renderPlan();
  if (!$('#daySheet').hidden && Number($('#daySheet').dataset.day) === dayNumber) renderDaySheet(dayNumber);
  showToast(completed.has(chapterKey) ? 'Capítulo marcado como lido.' : 'Capítulo voltou para a lista.');
}`,
  `function toggleChapter(chapterKey, dayNumber) {
  const keys = chapterKeysForDay(dayNumber);
  if (!keys.includes(chapterKey)) return;
  const completed = new Set(state.completedChapters);
  if (completed.has(chapterKey)) completed.delete(chapterKey);
  else completed.add(chapterKey);
  state.completedChapters = [...completed];
  const nextChapter = completed.has(chapterKey) ? keys.find(key => !completed.has(key)) : chapterKey;
  state.readingResume = nextChapter ? { day: dayNumber, chapterKey: nextChapter } : null;
  state.resumeTarget = nextChapter ? 'reading' : (state.resumeTarget === 'reading' ? null : state.resumeTarget);
  syncCompletedDays();
  saveState();
  renderHome();
  if ($('#view-plano').classList.contains('active')) renderPlan();
  if (!$('#daySheet').hidden && Number($('#daySheet').dataset.day) === dayNumber) renderDaySheet(dayNumber);
  showToast(completed.has(chapterKey) ? 'Capítulo marcado como lido.' : 'Capítulo voltou para a lista.');
}`,
  "resume-next-chapter-after-toggle"
);

replaceOnce(
  `function renderDaySheet(dayNumber) {
  const day = getDay(dayNumber);
  renderPersonalGreeting();`,
  `function renderDaySheet(dayNumber) {
  const day = getDay(dayNumber);
  const completedForResume = new Set(state.completedChapters);
  const previousResume = state.readingResume?.day === dayNumber ? state.readingResume.chapterKey : null;
  const firstRemaining = chapterKeysForDay(dayNumber).find(key => !completedForResume.has(key)) || null;
  const resumeChapter = previousResume && !completedForResume.has(previousResume) ? previousResume : firstRemaining;
  state.readingResume = resumeChapter ? { day: dayNumber, chapterKey: resumeChapter } : null;
  state.resumeTarget = resumeChapter ? 'reading' : (state.resumeTarget === 'reading' ? null : state.resumeTarget);
  saveState();
  renderPersonalGreeting();`,
  "save-reading-position-on-open"
);

replaceOnce(
  `return '<button type="button" class="chapter-check-item' + (done ? ' done' : '') + (item.isRepeat ? ' is-repeat' : '') + '" data-toggle-chapter="' + escapeHtml(item.key) + '" aria-pressed="' + done + '"><span class="chapter-check-mark" aria-hidden="true">' + (done ? '✓' : '') + '</span><span class="chapter-check-copy">' + (item.showTrackLabel ? '<small class="chapter-check-track" data-track="' + escapeHtml(item.trackId) + '">' + escapeHtml(item.trackLabel) + '</small>' : '') + (item.isRepeat ? '<small class="chapter-check-repeat">RELEITURA</small>' : '') + '<span class="chapter-check-label">' + escapeHtml(item.label) + '</span></span><span class="chapter-check-state">' + (done ? 'Lido' : 'Ler') + '</span></button>';`,
  `const current = !done && state.readingResume?.day === Number(dayNumber) && state.readingResume.chapterKey === item.key;
    return '<button type="button" class="chapter-check-item' + (done ? ' done' : '') + (current ? ' resume-current' : '') + (item.isRepeat ? ' is-repeat' : '') + '" data-toggle-chapter="' + escapeHtml(item.key) + '" data-resume-current="' + current + '" aria-pressed="' + done + '"><span class="chapter-check-mark" aria-hidden="true">' + (done ? '✓' : current ? '→' : '') + '</span><span class="chapter-check-copy">' + (item.showTrackLabel ? '<small class="chapter-check-track" data-track="' + escapeHtml(item.trackId) + '">' + escapeHtml(item.trackLabel) + '</small>' : '') + (item.isRepeat ? '<small class="chapter-check-repeat">RELEITURA</small>' : '') + '<span class="chapter-check-label">' + escapeHtml(item.label) + '</span></span><span class="chapter-check-state">' + (done ? 'Lido' : current ? 'Continuar' : 'Ler') + '</span></button>';`,
  "highlight-current-chapter"
);

replaceOnce(
  `  document.body.classList.add('modal-open');
}

function closeDaySheet()`,
  `  document.body.classList.add('modal-open');
  const resumeRow = $('#sheetReadingList').querySelector('[data-resume-current="true"]');
  if (resumeRow) requestAnimationFrame(() => resumeRow.scrollIntoView({ block: 'center', behavior: 'auto' }));
}

function closeDaySheet()`,
  "scroll-to-current-chapter"
);

replaceOnce(
  `function renderLectioStep() {
  const step = lectioSteps[lectioStep];`,
  `function renderLectioStep() {
  const step = lectioSteps[lectioStep];
  state.lectioResume = { step: lectioStep };
  state.resumeTarget = 'lectio';
  saveState();`,
  "persist-lectio-stage"
);

replaceOnce(
  `function startLectio() {
  lectioStep = 0;`,
  `function startLectio() {
  lectioStep = state.lectioResume?.step ?? 0;`,
  "resume-lectio-stage"
);

replaceOnce(
  `else { closeLectio(); showToast('Momento de oração concluído. Que a Palavra permaneça em você.'); }`,
  `else {
      state.lectioResume = null;
      state.resumeTarget = state.readingResume ? 'reading' : null;
      saveState();
      closeLectio();
      showToast('Momento de oração concluído. Que a Palavra permaneça em você.');
    }`,
  "clear-lectio-resume-on-completion"
);

replaceOnce(
  `  activeDay = getLocalPlanDay(now);
  recommendedDay = activeDay;`,
  `  const resumeTarget = resolveResumeTarget();
  activeDay = resumeTarget?.type === 'reading' ? resumeTarget.day : getLocalPlanDay(now);
  recommendedDay = getLocalPlanDay(now);`,
  "restore-last-active-reading-day"
);

replaceOnce(
  `  renderJournal();
  updateOnlineStatus();
  if (state.welcomeDismissed)`,
  `  renderJournal();
  updateOnlineStatus();
  if (!new URLSearchParams(location.search).has('selftest')) {
    if (resumeTarget?.type === 'reading') {
      renderDaySheet(resumeTarget.day);
    } else if (resumeTarget?.type === 'lectio') {
      setActiveView('oracao');
      lectioStep = resumeTarget.step;
      $('#lectioOverlay').hidden = false;
      document.body.classList.add('modal-open');
      renderLectioStep();
    }
  }
  if (state.welcomeDismissed)`,
  "restore-reading-or-prayer-on-start"
);

replaceOnce(
  `    getLocalPlanDay,
    selectView: setActiveView`,
  `    getLocalPlanDay,
    resolveResumeTarget,
    selectView: setActiveView`,
  "resume-test-api"
);

fs.writeFileSync(file, app, "utf8");
console.log("Retomada adicionada: próximo capítulo pendente, etapa da Lectio Divina e restauração automática por perfil e modalidade.");
