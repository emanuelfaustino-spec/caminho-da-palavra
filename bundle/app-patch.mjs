import fs from "node:fs";
import path from "node:path";

const appPath = path.resolve("public/app.js");
let app = fs.readFileSync(appPath, "utf8");

function replaceOnce(needle, replacement, label) {
  const first = app.indexOf(needle);
  if (first < 0 || app.indexOf(needle, first + needle.length) >= 0) {
    throw new Error("Patch do app não aplicado com segurança: " + label);
  }
  app = app.slice(0, first) + replacement + app.slice(first + needle.length);
}

replaceOnce(
  "const formatShortDate = key => new Intl.DateTimeFormat('pt-BR', { day:'2-digit', month:'short', timeZone:'UTC' }).format(new Date(\`\${key}T00:00:00Z\`)).replace('.', '').toUpperCase();",
  "const formatShortDate = key => new Intl.DateTimeFormat('pt-BR', { day:'2-digit', month:'short', timeZone:'UTC' }).format(new Date(key + 'T00:00:00Z')).replace('.', '').toUpperCase();\nfunction getLocalPlanDay(now = new Date()) {\n  const localDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());\n  const start = new Date(2027, 0, 1);\n  const nextYear = new Date(2028, 0, 1);\n  if (localDate < start) return 1;\n  if (localDate >= nextYear) return 365;\n  const elapsed = Date.UTC(localDate.getFullYear(), localDate.getMonth(), localDate.getDate()) - Date.UTC(2027, 0, 1);\n  return Math.floor(elapsed / 86400000) + 1;\n}",
  "date-local-helper"
);

replaceOnce(
  "function defaultState() {\n  return { version: 1, completedDays: [], journals: {}, theme: 'light', welcomeDismissed: false };\n}\n\nfunction loadState() {\n  try {\n    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');\n    if (!saved || saved.version !== 1) return defaultState();\n    const completedDays = Array.isArray(saved.completedDays)\n      ? [...new Set(saved.completedDays.filter(day => Number.isInteger(day) && day >= 1 && day <= 365))].sort((a,b) => a-b)\n      : [];\n    const journals = saved.journals && typeof saved.journals === 'object' && !Array.isArray(saved.journals) ? saved.journals : {};\n    return { ...defaultState(), ...saved, completedDays, journals };\n  } catch {\n    return defaultState();\n  }\n}",
  "function defaultState() {\n  return { version: 2, completedDays: [], completedChapters: [], journals: {}, theme: 'light', welcomeDismissed: false };\n}\n\nfunction chapterNumberFromKey(key) {\n  const suffix = String(key).slice(String(key).lastIndexOf(':') + 1).split('@')[0];\n  return Number(suffix);\n}\n\nfunction chapterKeyForDay(bookId, chapter, dayNumber) {\n  return planMode === 'dynamic' ? bookId + ':' + chapter + '@' + dayNumber : bookId + ':' + chapter;\n}\n\nfunction isValidChapterKey(key) {\n  if (typeof key !== 'string') return false;\n  const split = key.lastIndexOf(':');\n  if (split < 1) return false;\n  const book = BOOKS.find(item => item.id === key.slice(0, split));\n  const [chapterValue, dayValue] = key.slice(split + 1).split('@');\n  const chapter = Number(chapterValue);\n  const day = dayValue === undefined ? null : Number(dayValue);\n  return Boolean(book && Number.isInteger(chapter) && chapter >= 1 && chapter <= book.chapters && (day === null || (Number.isInteger(day) && day >= 1 && day <= 365)));\n}\n\nfunction chapterKeysForDay(dayNumber) {\n  const day = getDay(dayNumber);\n  return day.readings.flatMap(item => Array.from({ length: item.end - item.start + 1 }, (_, index) => chapterKeyForDay(item.bookId, item.start + index, dayNumber)));\n}\n\nfunction completedDaysFromChapters(chapters) {\n  const completed = new Set(chapters);\n  return READING_PLAN.filter(day => chapterKeysForDay(day.day).every(key => completed.has(key))).map(day => day.day);\n}\n\nfunction syncCompletedDays() {\n  state.completedDays = completedDaysFromChapters(state.completedChapters);\n}\n\nfunction loadState() {\n  try {\n    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');\n    if (!saved || ![1, 2].includes(saved.version)) return defaultState();\n    const journals = saved.journals && typeof saved.journals === 'object' && !Array.isArray(saved.journals) ? saved.journals : {};\n    const chapters = new Set(Array.isArray(saved.completedChapters) ? saved.completedChapters.filter(isValidChapterKey) : []);\n    const legacyDays = Array.isArray(saved.completedDays) ? [...new Set(saved.completedDays.filter(day => Number.isInteger(day) && day >= 1 && day <= 365))] : [];\n    legacyDays.forEach(day => chapterKeysForDay(day).forEach(key => chapters.add(key)));\n    const completedChapters = [...chapters];\n    return { ...defaultState(), ...saved, version: 2, completedChapters, completedDays: completedDaysFromChapters(completedChapters), journals };\n  } catch {\n    return defaultState();\n  }\n}",
  "state-v2-and-migration"
);

replaceOnce(
  "let activeDay = getCurrentDayIndex(new Date()) + 1;",
  "let activeDay = getLocalPlanDay(new Date());\nlet recommendedDay = getLocalPlanDay(new Date());",
  "local-day-selection"
);

replaceOnce(
  "function getDay(dayNumber) {\n  return READING_PLAN[Math.max(1, Math.min(365, dayNumber)) - 1];\n}\n",
  "function getDay(dayNumber) {\n  return READING_PLAN[Math.max(1, Math.min(365, dayNumber)) - 1];\n}\n",
  "day-lookup-anchor"
);

replaceOnce(
  "function isDayCompleted(dayNumber) {\n  return state.completedDays.includes(dayNumber);\n}\n\nfunction chapterCountCompleted() {\n  return state.completedDays.reduce((sum, dayNumber) => sum + getDay(dayNumber).chapters, 0);\n}",
  "function isDayCompleted(dayNumber) {\n  const chapters = chapterKeysForDay(dayNumber);\n  const completed = new Set(state.completedChapters);\n  return chapters.length > 0 && chapters.every(key => completed.has(key));\n}\n\nfunction chapterCountCompleted() {\n  return state.completedChapters.length;\n}",
  "chapter-progress-calculation"
);

replaceOnce(
  "function toggleCompleted(dayNumber) {\n  const exists = isDayCompleted(dayNumber);\n  if (exists) state.completedDays = state.completedDays.filter(number => number !== dayNumber);\n  else state.completedDays = [...state.completedDays, dayNumber].sort((a,b) => a-b);\n  saveState();\n  renderHome();\n  if ($('#view-plano').classList.contains('active')) renderPlan();\n  if (!$('#daySheet').hidden && Number($('#daySheet').dataset.day) === dayNumber) renderDaySheet(dayNumber);\n  showToast(exists ? 'Leitura removida do progresso.' : 'Leitura concluída. Que a Palavra dê frutos!');\n}",
  "function toggleCompleted(dayNumber) {\n  const keys = chapterKeysForDay(dayNumber);\n  const exists = isDayCompleted(dayNumber);\n  const completed = new Set(state.completedChapters);\n  keys.forEach(key => exists ? completed.delete(key) : completed.add(key));\n  state.completedChapters = [...completed];\n  syncCompletedDays();\n  saveState();\n  renderHome();\n  if ($('#view-plano').classList.contains('active')) renderPlan();\n  if (!$('#daySheet').hidden && Number($('#daySheet').dataset.day) === dayNumber) renderDaySheet(dayNumber);\n  showToast(exists ? 'Leitura removida do progresso.' : 'Leitura concluída. Que a Palavra dê frutos!');\n}\n\nfunction toggleChapter(chapterKey, dayNumber) {\n  if (!chapterKeysForDay(dayNumber).includes(chapterKey)) return;\n  const completed = new Set(state.completedChapters);\n  if (completed.has(chapterKey)) completed.delete(chapterKey);\n  else completed.add(chapterKey);\n  state.completedChapters = [...completed];\n  syncCompletedDays();\n  saveState();\n  renderHome();\n  if ($('#view-plano').classList.contains('active')) renderPlan();\n  if (!$('#daySheet').hidden && Number($('#daySheet').dataset.day) === dayNumber) renderDaySheet(dayNumber);\n  showToast(completed.has(chapterKey) ? 'Capítulo marcado como lido.' : 'Capítulo voltou para a lista.');\n}",
  "chapter-toggle"
);

replaceOnce(
  "  $('#todayReadingDescription').textContent = book.about;\n  const isOld = BOOKS.findIndex(item => item.id === book.id) < 46;\n  $('#todayReadingTags').innerHTML = \`<span>\${isOld ? 'Antigo Testamento' : 'Novo Testamento'}</span><span>\${day.isWeekend ? 'Ritmo leve' : \`\${day.chapters} capítulos\`}</span>\`;",
  "  $('#todayReadingDescription').textContent = book.about;\n  const isOld = BOOKS.findIndex(item => item.id === book.id) < 46;\n  $('#todayReadingTags').innerHTML = \`<span>\${isOld ? 'Antigo Testamento' : 'Novo Testamento'}</span><span>\${day.isWeekend ? 'Ritmo leve' : \`\${day.chapters} capítulos\`}</span>\`;",
  "home-does-not-count-backlog"
);

replaceOnce(
  "  $('#sheetReadingList').innerHTML = day.readings.map(item => \`<span>\${escapeHtml(item.reference)}</span>\`).join('');",
  "  const chapterRows = day.readings.flatMap(item => Array.from({ length: item.end - item.start + 1 }, (_, index) => ({ key: item.bookId + ':' + (item.start + index), label: item.short + ' ' + (item.start + index) })));\n  const completedSet = new Set(state.completedChapters);\n  const completedCount = chapterRows.filter(item => completedSet.has(item.key)).length;\n  let progress = $('#sheetChapterProgress');\n  if (!progress) {\n    progress = document.createElement('div');\n    progress.id = 'sheetChapterProgress';\n    progress.className = 'chapter-progress';\n    $('#sheetReadingList').parentNode.insertBefore(progress, $('#sheetReadingList'));\n  }\n  progress.innerHTML = '<span>' + completedCount + ' de ' + chapterRows.length + ' capítulos</span><span class=\"chapter-progress-track\"><i style=\"width:' + Math.round((completedCount / chapterRows.length) * 100) + '%\"></i></span>';\n  $('#sheetReadingList').classList.add('chapter-checklist');\n  $('#sheetReadingList').innerHTML = chapterRows.map(item => {\n    const done = completedSet.has(item.key);\n    return '<button type=\"button\" class=\"chapter-check-item' + (done ? ' done' : '') + '\" data-toggle-chapter=\"' + escapeHtml(item.key) + '\" aria-pressed=\"' + done + '\"><span class=\"chapter-check-mark\" aria-hidden=\"true\">' + (done ? '✓' : '') + '</span><span class=\"chapter-check-label\">' + escapeHtml(item.label) + '</span><span class=\"chapter-check-state\">' + (done ? 'Lido' : 'Ler') + '</span></button>';\n  }).join('');",
  "chapter-checklist-render"
);

replaceOnce(
  "  $('#sheetMarkComplete').textContent = isDayCompleted(dayNumber) ? 'Desmarcar leitura concluída' : 'Marcar leitura como concluída';",
  "  $('#sheetMarkComplete').textContent = isDayCompleted(dayNumber) ? 'Desmarcar dia completo' : 'Marcar todos como lidos';",
  "day-complete-label"
);

replaceOnce(
  "  const progressByBook = new Map(getBookProgress(state.completedDays).map(book => [book.id, book]));",
  "  const progressByBook = new Map(BOOKS.map(book => [book.id, { id: book.id, completed: new Set(state.completedChapters.filter(key => key.startsWith(book.id + ':')).map(chapterNumberFromKey)).size }]));",
  "library-chapter-progress"
);

replaceOnce(
  "    if (parsed.version !== 1 || !Array.isArray(parsed.completedDays) || !parsed.journals || typeof parsed.journals !== 'object') {",
  "    if (![1, 2].includes(parsed.version) || !Array.isArray(parsed.completedDays) || !parsed.journals || typeof parsed.journals !== 'object') {",
  "backup-version-compat"
);

replaceOnce(
  "    state = {\n      ...defaultState(),\n      completedDays: [...new Set(parsed.completedDays.filter(day => Number.isInteger(day) && day >= 1 && day <= 365))].sort((a,b) => a-b),\n      journals: parsed.journals,\n      theme: parsed.theme === 'dark' ? 'dark' : 'light',\n      welcomeDismissed: Boolean(parsed.welcomeDismissed)\n    };",
  "    const restoredChapters = new Set(Array.isArray(parsed.completedChapters) ? parsed.completedChapters.filter(isValidChapterKey) : []);\n    const restoredDays = [...new Set(parsed.completedDays.filter(day => Number.isInteger(day) && day >= 1 && day <= 365))];\n    restoredDays.forEach(day => chapterKeysForDay(day).forEach(key => restoredChapters.add(key)));\n    state = {\n      ...defaultState(),\n      completedChapters: [...restoredChapters],\n      completedDays: [],\n      journals: parsed.journals,\n      theme: parsed.theme === 'dark' ? 'dark' : 'light',\n      welcomeDismissed: Boolean(parsed.welcomeDismissed)\n    };\n    syncCompletedDays();",
  "backup-chapter-restore"
);

replaceOnce(
  "  document.addEventListener('click', event => {\n    const nav = event.target.closest('[data-nav]');",
  "  document.addEventListener('click', event => {\n    const chapter = event.target.closest('[data-toggle-chapter]');\n    if (chapter) {\n      const dayNumber = Number($('#daySheet').dataset.day);\n      toggleChapter(chapter.dataset.toggleChapter, dayNumber);\n      return;\n    }\n    const nav = event.target.closest('[data-nav]');",
  "chapter-event-delegation"
);

replaceOnce(
  "  activeDay = now < start ? 1 : now > end ? 365 : getCurrentDayIndex(now) + 1;",
  "  activeDay = getLocalPlanDay(now);\n  recommendedDay = activeDay;",
  "init-local-date"
);

replaceOnce(
  "    completeDay: day => toggleCompleted(day),\n    selectView: setActiveView",
  "    completeDay: day => toggleCompleted(day),\n    completeChapter: (day, key) => toggleChapter(key, day),\n    isChapterCompleted: key => state.completedChapters.includes(key),\n    getChapterKeysForDay: chapterKeysForDay,\n    getLocalPlanDay,\n    selectView: setActiveView",
  "browser-test-api"
);

replaceOnce(
  "    check('marcação pode ser desfeita', !isDayCompleted(1));\n    state.journals[1] = { text: 'teste', action: '', prayer: '' };",
  "    check('marcação pode ser desfeita', !isDayCompleted(1));\n    const firstDayKeys = chapterKeysForDay(1);\n    toggleChapter(firstDayKeys[0], 1);\n    check('capítulo pode ser marcado individualmente', state.completedChapters.includes(firstDayKeys[0]));\n    check('marcar capítulos não muda a leitura recomendada', $('#todayReadingTitle').textContent === 'Gn 1–4');\n    check('dia permanece parcial até todos os capítulos serem lidos', !isDayCompleted(1));\n    firstDayKeys.slice(1).forEach(key => toggleChapter(key, 1));\n    check('dia é concluído ao marcar o último capítulo', isDayCompleted(1));\n    check('31 de janeiro corresponde ao dia 31', getLocalPlanDay(new Date(2027, 0, 31, 12, 0)) === 31);\n    check('1º de fevereiro avança para o dia 32', getLocalPlanDay(new Date(2027, 1, 1, 12, 0)) === 32);\n    check('progresso conta capítulos individualmente', chapterCountCompleted() === firstDayKeys.length);\n    toggleCompleted(1);\n    check('dia pode ser desmarcado sem deixar capítulos presos', !isDayCompleted(1) && chapterCountCompleted() === 0);\n    check('data local identifica 1º de janeiro', getLocalPlanDay(new Date(2027, 0, 1, 23, 59)) === 1);\n    check('virada da meia-noite avança para o dia seguinte', getLocalPlanDay(new Date(2027, 0, 2, 0, 1)) === 2);\n    check('plano termina no dia 365', getLocalPlanDay(new Date(2028, 0, 1, 0, 1)) === 365);\n    const priorStorage = localStorage.getItem(STORAGE_KEY);\n    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, completedDays: [1], journals: {}, theme: 'light', welcomeDismissed: false }));\n    const migrated = loadState();\n    check('progresso antigo migra para capítulos individuais', migrated.version === 2 && migrated.completedChapters.length === chapterKeysForDay(1).length && migrated.completedDays.includes(1));\n    if (priorStorage === null) localStorage.removeItem(STORAGE_KEY); else localStorage.setItem(STORAGE_KEY, priorStorage);\n    state.journals[1] = { text: 'teste', action: '', prayer: '' };",
  "chapter-browser-selftests"
);

replaceOnce("function chapterKeysForDay(dayNumber) {\n  const day = getDay(dayNumber);\n  return day.readings.flatMap(item => Array.from({ length: item.end - item.start + 1 }, (_, index) => chapterKeyForDay(item.bookId, item.start + index, dayNumber)));\n}\n\nfunction completedDaysFromChapters(chapters) {","function chapterKeysForDay(dayNumber) {\n  const day = getDay(dayNumber);\n  return day.readings.flatMap(item => Array.from({ length: item.end - item.start + 1 }, (_, index) => chapterKeyForDay(item.bookId, item.start + index, dayNumber)));\n}\n\nfunction remainingReadingReferences(dayNumber) {\n  const day = getDay(dayNumber);\n  const completed = new Set(state.completedChapters);\n  const references = [];\n  day.readings.forEach(item => {\n    let start = null;\n    let previous = null;\n    for (let chapter = item.start; chapter <= item.end + 1; chapter += 1) {\n      const remaining = chapter <= item.end && !completed.has(chapterKeyForDay(item.bookId, chapter, dayNumber));\n      if (remaining) {\n        if (start === null) start = chapter;\n        previous = chapter;\n      } else if (start !== null) {\n        references.push(item.short + ' ' + (start === previous ? start : start + '–' + previous));\n        start = null;\n        previous = null;\n      }\n    }\n  });\n  return references;\n}\n\nfunction isDayInProgress(dayNumber) {\n  const keys = chapterKeysForDay(dayNumber);\n  const completed = new Set(state.completedChapters);\n  return keys.some(key => completed.has(key)) && !keys.every(key => completed.has(key));\n}\n\nfunction completedDaysFromChapters(chapters) {","remaining-reading-helpers");
replaceOnce("  $('#todayReadingTitle').textContent = day.references.join(' · ');","  $('#todayReadingTitle').textContent = day.references.join(' · ');","home-always-shows-full-day-reading");
replaceOnce("const classes = ['week-day', item.isWeekend ? 'weekend' : '', isDayCompleted(item.day) ? 'done' : '', item.day === activeDay ? 'current' : ''].filter(Boolean).join(' ');","const classes = ['week-day', item.isWeekend ? 'weekend' : '', isDayCompleted(item.day) ? 'done' : '', isDayInProgress(item.day) ? 'partial' : '', item.day === recommendedDay ? 'current' : ''].filter(Boolean).join(' ');","week-partial-progress");
replaceOnce("const classes = ['calendar-day', day.isWeekend ? 'weekend' : '', isDayCompleted(day.day) ? 'done' : '', day.day === activeDay ? 'selected' : '', day.day === getCurrentDayIndex(new Date()) + 1 ? 'today' : ''].filter(Boolean).join(' ');","const classes = ['calendar-day', day.isWeekend ? 'weekend' : '', isDayCompleted(day.day) ? 'done' : '', isDayInProgress(day.day) ? 'partial' : '', day.day === activeDay ? 'selected' : '', day.day === getLocalPlanDay(new Date()) ? 'today' : ''].filter(Boolean).join(' ');","calendar-local-day-and-partial-progress");
replaceOnce("const classes = `day-list-item${isDayCompleted(day.day) ? ' done' : ''}`;","const classes = `day-list-item${isDayCompleted(day.day) ? ' done' : isDayInProgress(day.day) ? ' partial' : ''}`;","day-list-partial-progress");

replaceOnce(
  "function renderHome() {\n  const day = getDay(activeDay);",
  "function renderPersonalGreeting() {\n  const profile = window.caminhoProfile?.getCurrent?.();\n  const firstName = profile?.name?.trim().split(/\\s+/)[0] || '';\n  const hour = new Date().getHours();\n  const greeting = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';\n  $('#heroGreeting').textContent = firstName ? greeting + ', ' + firstName + '.' : 'Sua caminhada começa aqui.';\n  $('#sheetWelcomeTitle').textContent = firstName ? 'Um encontro com a Palavra, ' + firstName + '.' : 'Um encontro com a Palavra.';\n}\nwindow.addEventListener('cwp:profile-ready', renderPersonalGreeting);\n\nfunction renderHome() {\n  recommendedDay = getLocalPlanDay(new Date());\n  renderPersonalGreeting();\n  const day = getDay(recommendedDay);",
  "profile-and-calendar-driven-home"
);
replaceOnce(
  "  $('#streakCount').textContent = getStreak(state.completedDays, activeDay - 1);",
  "  $('#streakCount').textContent = getStreak(state.completedDays, recommendedDay - 1);",
  "streak-follows-calendar-recommendation"
);
replaceOnce(
  "function renderDaySheet(dayNumber) {\n  const day = getDay(dayNumber);",
  "function renderDaySheet(dayNumber) {\n  const day = getDay(dayNumber);\n  renderPersonalGreeting();\n  $('#daySheet').dataset.planMode = planMode;\n  $('#sheetOpeningPrayerText').textContent = PLAN_OPENING_PRAYERS[planMode];\n  const isTodayRecommendation = dayNumber === getLocalPlanDay(new Date());\n  $('#sheetWelcomeSub').textContent = isTodayRecommendation ? 'A leitura sugerida para hoje' : 'Leitura escolhida no calendário';\n  $('#sheetDayOrdinal').textContent = isTodayRecommendation ? 'HOJE' : 'DIA ' + String(day.day).padStart(2, '0');",
  "personalized-day-sheet"
);
replaceOnce(
  "  $('#openToday').addEventListener('click', () => renderDaySheet(activeDay));",
  "  $('#openToday').addEventListener('click', () => renderDaySheet(getLocalPlanDay(new Date())));",
  "open-today-uses-current-date"
);
replaceOnce(
  "  $('#markToday').addEventListener('click', () => toggleCompleted(activeDay));",
  "  $('#markToday').addEventListener('click', () => toggleCompleted(getLocalPlanDay(new Date())));",
  "mark-today-uses-current-date"
);


replaceOnce(
  "import { READING_PLAN, getCurrentDayIndex, getStreak, getBookProgress, getMonthStats } from './plan.js';",
  "import { READING_PLAN as SEQUENTIAL_PLAN, INTERLEAVED_PLAN, DYNAMIC_PLAN, DYNAMIC_PLAN_REPEAT_SLOTS, PLAN_OPENING_PRAYERS, getStreak } from './plan.js';",
  "import-plan-modes"
);
replaceOnce(
  "const STORAGE_KEY = 'caminho-da-palavra-2027-v1';",
  "const BASE_STORAGE_KEY = 'caminho-da-palavra-2027-v1';\nconst PLAN_MODE_KEY = BASE_STORAGE_KEY + ':selected-mode';\nconst savedPlanMode = localStorage.getItem(PLAN_MODE_KEY);\nlet planMode = ['sequential', 'interleaved', 'dynamic'].includes(savedPlanMode) ? savedPlanMode : 'sequential';\nlet STORAGE_KEY = planMode === 'interleaved' ? BASE_STORAGE_KEY + ':plan-365' : planMode === 'dynamic' ? BASE_STORAGE_KEY + ':plan-dynamic' : BASE_STORAGE_KEY;\nlet READING_PLAN = planMode === 'interleaved' ? INTERLEAVED_PLAN : planMode === 'dynamic' ? DYNAMIC_PLAN : SEQUENTIAL_PLAN;",
  "plan-mode-storage"
);
replaceOnce(
  "let installPrompt = null;",
  "let installPrompt = null;\n\nfunction planModeLabel(mode = planMode) {\n  return mode === 'interleaved' ? '365 dias' : mode === 'dynamic' ? 'Leitura dinâmica' : 'Do início ao fim';\n}\n\nfunction updatePlanModeUI() {\n  $$('button[data-plan-mode]').forEach(button => {\n    const selected = button.dataset.planMode === planMode;\n    button.classList.toggle('active', selected);\n    button.setAttribute('aria-pressed', String(selected));\n  });\n  const planView = $('#view-plano');\n  planView.dataset.planMode = planMode;\n  const interleaved = planMode === 'interleaved';\n  const dynamic = planMode === 'dynamic';\n  $('#planIntroDescription').textContent = dynamic\n    ? 'Cinco capítulos por dia durante a semana, três no sábado e dois no domingo. Uma jornada variada por toda a Bíblia.'\n    : interleaved\n      ? 'Um percurso de 365 dias com leituras intercaladas do Antigo Testamento, dos livros de Sabedoria e oração e do Novo Testamento.'\n      : 'Percorra a Bíblia livro por livro, na ordem canônica, de Gênesis a Apocalipse.';\n  $('#planModeCaption').textContent = dynamic\n    ? 'Cinco trilhas bíblicas se alternam ao longo do dia. Cada capítulo é único dentro da leitura diária; as revisitas só começam depois de percorrer todos os 1.334 capítulos.'\n    : interleaved\n      ? 'As três trilhas avançam em paralelo. Em um mesmo dia, você pode ler partes diferentes da Bíblia.'\n      : 'Uma trilha contínua, livro por livro. A leitura avança na ordem da Bíblia, sem alternar entre livros distantes.';\n  $('#planNoteText').innerHTML = dynamic\n    ? '<strong>Como funciona a leitura dinâmica</strong> De segunda a sexta são cinco capítulos; aos sábados, três; aos domingos, dois. Primeiro, o plano percorre os 1.334 capítulos do cânon católico sem repetir nenhum. Depois, há ' + DYNAMIC_PLAN_REPEAT_SLOTS + ' posições de releitura distribuídas nos últimos ' + DYNAMIC_PLAN.filter(day => day.hasReleitura).length + ' dias, sempre sinalizadas. Nenhum capítulo se repete dentro do mesmo dia.'\n    : interleaved\n      ? '<strong>Como funciona o plano de 365 dias</strong> Cada dia combina trechos de até três trilhas: Antigo Testamento, Sabedoria e oração, e Novo Testamento. As 1.334 passagens de capítulo do cânon católico são distribuídas ao longo do ano, sem repetir nem deixar capítulos de fora.'\n      : '<strong>Como funciona a leitura sequencial</strong> Os capítulos seguem a ordem dos livros, de Gênesis até Apocalipse. O ritmo é distribuído ao longo do ano, com leituras menores nos fins de semana e sem alternar entre livros distantes.';\n  $('#calendarLegendWeekend').textContent = dynamic ? 'Ritmo especial no fim de semana' : 'Fim de semana';\n}\n\nfunction switchReadingPlan(nextMode) {\n  if (!['sequential', 'interleaved', 'dynamic'].includes(nextMode) || nextMode === planMode) return;\n  const previousTheme = state.theme;\n  if (!saveState()) return;\n  planMode = nextMode;\n  localStorage.setItem(PLAN_MODE_KEY, planMode);\n  STORAGE_KEY = planMode === 'interleaved' ? BASE_STORAGE_KEY + ':plan-365' : planMode === 'dynamic' ? BASE_STORAGE_KEY + ':plan-dynamic' : BASE_STORAGE_KEY;\n  READING_PLAN = planMode === 'interleaved' ? INTERLEAVED_PLAN : planMode === 'dynamic' ? DYNAMIC_PLAN : SEQUENTIAL_PLAN;\n  state = loadState();\n  state.theme = previousTheme;\n  activeDay = getLocalPlanDay(new Date());\n  recommendedDay = activeDay;\n  displayedMonth = Number(getDay(activeDay).date.slice(5,7)) - 1;\n  updatePlanModeUI();\n  closeDaySheet();\n  renderHome();\n  renderPlan();\n  renderLibrary();\n  renderJournal();\n  applyTheme();\n  saveState();\n  showToast('Plano alterado para ' + planModeLabel() + '. Seu progresso anterior foi preservado.');\n}",
  "plan-mode-switcher"
);
replaceOnce(
  "  $('#todayReadingTitle').textContent = day.references.join(' · ');\n  $('#todayReadingDescription').textContent = book.about;\n  const isOld = BOOKS.findIndex(item => item.id === book.id) < 46;\n  $('#todayReadingTags').innerHTML = `<span>${isOld ? 'Antigo Testamento' : 'Novo Testamento'}</span><span>${day.isWeekend ? 'Ritmo leve' : `${day.chapters} capítulos`}</span>`;",
  "  $('#todayReadingTitle').textContent = day.references.join(' · ');\n  const tracksToday = [...new Set(day.readings.map(item => item.trackLabel).filter(Boolean))];\n  $('#todayReadingDescription').textContent = planMode === 'interleaved' || planMode === 'dynamic'\n    ? 'Hoje: ' + tracksToday.join(', ') + (day.repeatChapters ? '. Também há ' + day.repeatChapters + ' releituras sinalizadas.' : '.')\n    : book.about;\n  const isOld = BOOKS.findIndex(item => item.id === book.id) < 46;\n  $('#todayReadingTags').innerHTML = planMode === 'dynamic'\n    ? `<span>Leitura dinâmica</span><span>${day.chapters} capítulos</span>`\n    : planMode === 'interleaved'\n      ? `<span>Plano intercalado</span><span>${day.chapters} capítulos</span>`\n      : `<span>${isOld ? 'Antigo Testamento' : 'Novo Testamento'}</span><span>${day.isWeekend ? 'Ritmo leve' : `${day.chapters} capítulos`}</span>`;",
  "daily-reading-mode-labels"
);
replaceOnce(
  "  const stats = getMonthStats(displayedMonth);\n  $('#monthTitle').textContent = `${monthNames[displayedMonth]} 2027`;\n  $('#monthSummary').textContent = `${stats.days} dias · ${stats.chapters} capítulos`;\n  const firstWeekday = new Date(Date.UTC(2027, displayedMonth, 1)).getUTCDay();\n  const monthDays = READING_PLAN.filter(day => Number(day.date.slice(5,7)) === displayedMonth + 1);",
  "  const monthDays = READING_PLAN.filter(day => Number(day.date.slice(5,7)) === displayedMonth + 1);\n  const stats = { days: monthDays.length, chapters: monthDays.reduce((sum, day) => sum + day.chapters, 0) };\n  $('#monthTitle').textContent = `${monthNames[displayedMonth]} 2027`;\n  $('#monthSummary').textContent = `${stats.days} dias · ${stats.chapters} capítulos`;\n  const firstWeekday = new Date(Date.UTC(2027, displayedMonth, 1)).getUTCDay();",
  "month-stats-follow-active-plan"
);

replaceOnce(
  "  if (selector.options.length === 365) return;\n  selector.innerHTML = READING_PLAN.map",
  "  if (selector.dataset.planMode === planMode && selector.options.length === 365) return;\n  selector.dataset.planMode = planMode;\n  selector.innerHTML = READING_PLAN.map",
  "journal-follows-plan-mode"
);
replaceOnce(
  "  document.addEventListener('click', event => {\n    const chapter = event.target.closest('[data-toggle-chapter]');",
  "  document.addEventListener('click', event => {\n    const modeButton = event.target.closest('[data-plan-mode]');\n    if (modeButton) { switchReadingPlan(modeButton.dataset.planMode); return; }\n    const chapter = event.target.closest('[data-toggle-chapter]');",
  "plan-mode-event"
);
replaceOnce(
  "    plan: READING_PLAN,",
  "    plan: READING_PLAN,\n    sequentialPlan: SEQUENTIAL_PLAN,\n    interleavedPlan: INTERLEAVED_PLAN,\n    dynamicPlan: DYNAMIC_PLAN,\n    planMode: () => planMode,\n    selectPlanMode: switchReadingPlan,\n    chapterKeyForDay,\n    chapterNumberFromKey,",
  "plan-mode-test-api"
);
replaceOnce(
  "  displayedMonth = Number(getDay(activeDay).date.slice(5,7)) - 1;\n  applyTheme();",
  "  displayedMonth = Number(getDay(activeDay).date.slice(5,7)) - 1;\n  updatePlanModeUI();\n  applyTheme();",
  "initial-plan-mode-ui"
);
replaceOnce(
  "    check('calendário mostra dias do mês', $('#calendarGrid').querySelectorAll('[data-open-day]').length === 31);",
  "    check('calendário mostra dias do mês', $('#calendarGrid').querySelectorAll('[data-open-day]').length === 31);\n    check('as três modalidades têm 365 dias', SEQUENTIAL_PLAN.length === 365 && INTERLEAVED_PLAN.length === 365 && DYNAMIC_PLAN.length === 365);\n    check('três opções de leitura aparecem no seletor', document.querySelectorAll('button[data-plan-mode]').length === 3);\n    const interleavedKeys = INTERLEAVED_PLAN.flatMap(day => day.readings.flatMap(item => Array.from({ length: item.chapters }, (_, index) => item.bookId + ':' + (item.start + index))));\n    check('plano intercalado percorre os 1.334 capítulos sem repetição', interleavedKeys.length === 1334 && new Set(interleavedKeys).size === 1334);\n    check('primeiro dia intercalado apresenta três trilhas', new Set(INTERLEAVED_PLAN[0].readings.map(item => item.trackId)).size === 3);\n    check('oração inicial pede a presença do Espírito Santo nos três modos', Object.values(PLAN_OPENING_PRAYERS).length === 3 && Object.values(PLAN_OPENING_PRAYERS).every(prayer => prayer.includes('Espírito Santo')));\n    check('primeira leitura dinâmica apresenta cinco capítulos diferentes', DYNAMIC_PLAN[0].chapters === 5 && new Set(DYNAMIC_PLAN[0].readings.map(item => item.bookId + ':' + item.start)).size === 5);\n    check('fim de semana dinâmico tem três capítulos no sábado e dois no domingo', DYNAMIC_PLAN[1].chapters === 3 && DYNAMIC_PLAN[2].chapters === 2);",
  "plan-mode-selftests"
);

replaceOnce(
  "  const chapterRows = day.readings.flatMap(item => Array.from({ length: item.end - item.start + 1 }, (_, index) => ({ key: item.bookId + ':' + (item.start + index), label: item.short + ' ' + (item.start + index) })));",
  "  let previousTrackLabel = '';\n  const chapterRows = day.readings.flatMap(item => Array.from({ length: item.end - item.start + 1 }, (_, index) => ({ key: chapterKeyForDay(item.bookId, item.start + index, dayNumber), label: item.short + ' ' + (item.start + index), trackLabel: item.trackLabel || 'Leitura sequencial', trackId: item.trackId || '', isRepeat: Boolean(item.isRepeat) }))).map(item => {\n    const showTrackLabel = item.trackLabel !== previousTrackLabel;\n    previousTrackLabel = item.trackLabel;\n    return { ...item, showTrackLabel };\n  });",
  "day-sheet-track-metadata"
);
replaceOnce(
  "    return '<button type=\"button\" class=\"chapter-check-item' + (done ? ' done' : '') + '\" data-toggle-chapter=\"' + escapeHtml(item.key) + '\" aria-pressed=\"' + done + '\"><span class=\"chapter-check-mark\" aria-hidden=\"true\">' + (done ? '✓' : '') + '</span><span class=\"chapter-check-label\">' + escapeHtml(item.label) + '</span><span class=\"chapter-check-state\">' + (done ? 'Lido' : 'Ler') + '</span></button>';",
  "    return '<button type=\"button\" class=\"chapter-check-item' + (done ? ' done' : '') + (item.isRepeat ? ' is-repeat' : '') + '\" data-toggle-chapter=\"' + escapeHtml(item.key) + '\" aria-pressed=\"' + done + '\"><span class=\"chapter-check-mark\" aria-hidden=\"true\">' + (done ? '✓' : '') + '</span><span class=\"chapter-check-copy\">' + (item.showTrackLabel ? '<small class=\"chapter-check-track\" data-track=\"' + escapeHtml(item.trackId) + '\">' + escapeHtml(item.trackLabel) + '</small>' : '') + (item.isRepeat ? '<small class=\"chapter-check-repeat\">RELEITURA</small>' : '') + '<span class=\"chapter-check-label\">' + escapeHtml(item.label) + '</span></span><span class=\"chapter-check-state\">' + (done ? 'Lido' : 'Ler') + '</span></button>';",
  "day-sheet-track-labels"
);


replaceOnce(
  "${day.chapters} capítulos${day.isWeekend ? ' · ritmo leve' : ''}",
  "${day.chapters} capítulos${planMode === 'dynamic' ? (day.repeatChapters ? ' · ' + day.repeatChapters + ' releituras' : day.isWeekend ? ' · ritmo especial' : ' · ritmo dinâmico') : planMode === 'interleaved' ? ' · leituras intercaladas' : day.isWeekend ? ' · ritmo leve' : ''}",
  "plan-day-list-mode"
);
replaceOnce(
  "  const headers = ['Dia','Data','Dia da semana','Capítulos','Leitura bíblica','Tempo estimado'];",
  "  const headers = ['Dia','Data','Dia da semana','Capítulos','Leitura bíblica','Releituras','Tempo estimado'];",
  "csv-repeat-header"
);
replaceOnce(
  "    day.references.join(' | '),\n    day.estimatedMinutes",
  "    day.references.join(' | '),\n    day.repeatChapters || 0,\n    day.estimatedMinutes",
  "csv-repeat-count"
);
replaceOnce(
  "  link.download = 'cronograma-biblia-2027.csv';",
  "  link.download = planMode === 'interleaved' ? 'plano-intercalado-365-dias.csv' : planMode === 'dynamic' ? 'leitura-dinamica-2027.csv' : 'leitura-biblica-do-inicio-ao-fim.csv';",
  "csv-export-mode"
);
replaceOnce(
  "  const backup = { ...state, exportedAt: new Date().toISOString(), planYear: 2027 };",
  "  const backup = { ...state, planMode, exportedAt: new Date().toISOString(), planYear: 2027 };",
  "backup-includes-plan-mode"
);
replaceOnce(
  "    const parsed = JSON.parse(await file.text());",
  "    const parsed = JSON.parse(await file.text());\n    if ((parsed.planMode || 'sequential') !== planMode) throw new Error('Este backup pertence ao plano ' + (parsed.planMode === 'interleaved' ? '365 dias' : parsed.planMode === 'dynamic' ? 'Leitura dinâmica' : 'Do início ao fim') + '. Selecione essa modalidade antes de importar.');",
  "backup-validates-plan-mode"
);
fs.writeFileSync(appPath, app, "utf8");
console.log("App atualizado: data local, progresso por capítulo, migração do progresso antigo e backup compatível.");
