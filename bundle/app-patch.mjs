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
  "function defaultState() {\n  return { version: 2, completedDays: [], completedChapters: [], journals: {}, theme: 'light', welcomeDismissed: false };\n}\n\nfunction isValidChapterKey(key) {\n  if (typeof key !== 'string') return false;\n  const split = key.lastIndexOf(':');\n  if (split < 1) return false;\n  const book = BOOKS.find(item => item.id === key.slice(0, split));\n  const chapter = Number(key.slice(split + 1));\n  return Boolean(book && Number.isInteger(chapter) && chapter >= 1 && chapter <= book.chapters);\n}\n\nfunction chapterKeysForDay(dayNumber) {\n  const day = getDay(dayNumber);\n  return day.readings.flatMap(item => Array.from({ length: item.end - item.start + 1 }, (_, index) => item.bookId + ':' + (item.start + index)));\n}\n\nfunction completedDaysFromChapters(chapters) {\n  const completed = new Set(chapters);\n  return READING_PLAN.filter(day => chapterKeysForDay(day.day).every(key => completed.has(key))).map(day => day.day);\n}\n\nfunction syncCompletedDays() {\n  state.completedDays = completedDaysFromChapters(state.completedChapters);\n}\n\nfunction loadState() {\n  try {\n    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');\n    if (!saved || ![1, 2].includes(saved.version)) return defaultState();\n    const journals = saved.journals && typeof saved.journals === 'object' && !Array.isArray(saved.journals) ? saved.journals : {};\n    const chapters = new Set(Array.isArray(saved.completedChapters) ? saved.completedChapters.filter(isValidChapterKey) : []);\n    const legacyDays = Array.isArray(saved.completedDays) ? [...new Set(saved.completedDays.filter(day => Number.isInteger(day) && day >= 1 && day <= 365))] : [];\n    legacyDays.forEach(day => chapterKeysForDay(day).forEach(key => chapters.add(key)));\n    const completedChapters = [...chapters];\n    return { ...defaultState(), ...saved, version: 2, completedChapters, completedDays: completedDaysFromChapters(completedChapters), journals };\n  } catch {\n    return defaultState();\n  }\n}",
  "state-v2-and-migration"
);

replaceOnce(
  "let activeDay = getCurrentDayIndex(new Date()) + 1;",
  "let activeDay = getLocalPlanDay(new Date());\\nlet recommendedDay = getLocalPlanDay(new Date());",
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
  "  const todayKeys = chapterKeysForDay(day.day);\n  const todayDone = todayKeys.filter(key => state.completedChapters.includes(key)).length;\n  const todayRemaining = todayKeys.length - todayDone;\n  $('#todayReadingDescription').textContent = todayRemaining === 0 ? 'Leitura de hoje concluída.' : todayDone > 0 ? todayDone + ' de ' + todayKeys.length + ' capítulos lidos · faltam ' + todayRemaining + '.' : todayKeys.length + ' capítulos para hoje.';\n  const isOld = BOOKS.findIndex(item => item.id === book.id) < 46;\n  $('#todayReadingTags').innerHTML = '<span>' + (isOld ? 'Antigo Testamento' : 'Novo Testamento') + '</span><span>' + (todayRemaining === 0 ? 'Concluído' : todayRemaining + ' restantes') + '</span>';",
  "home-today-status"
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
  "  const progressByBook = new Map(BOOKS.map(book => [book.id, { id: book.id, completed: state.completedChapters.filter(key => key.startsWith(book.id + ':')).length }]));",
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
  "  activeDay = getLocalPlanDay(now);",
  "init-local-date"
);

replaceOnce(
  "    completeDay: day => toggleCompleted(day),\n    selectView: setActiveView",
  "    completeDay: day => toggleCompleted(day),\n    completeChapter: (day, key) => toggleChapter(key, day),\n    isChapterCompleted: key => state.completedChapters.includes(key),\n    getChapterKeysForDay: chapterKeysForDay,\n    getLocalPlanDay,\n    selectView: setActiveView",
  "browser-test-api"
);

replaceOnce(
  "    check('marcação pode ser desfeita', !isDayCompleted(1));\n    state.journals[1] = { text: 'teste', action: '', prayer: '' };",
  "    check('marcação pode ser desfeita', !isDayCompleted(1));\n    const firstDayKeys = chapterKeysForDay(1);\n    toggleChapter(firstDayKeys[0], 1);\n    check('capítulo pode ser marcado individualmente', state.completedChapters.includes(firstDayKeys[0]));\n    check('home mostra somente os capítulos restantes', $('#todayReadingTitle').textContent === 'Gn 2–4');\n    check('dia permanece parcial até todos os capítulos serem lidos', !isDayCompleted(1));\n    firstDayKeys.slice(1).forEach(key => toggleChapter(key, 1));\n    check('dia é concluído ao marcar o último capítulo', isDayCompleted(1));\n    check('progresso conta capítulos individualmente', chapterCountCompleted() === firstDayKeys.length);\n    toggleCompleted(1);\n    check('dia pode ser desmarcado sem deixar capítulos presos', !isDayCompleted(1) && chapterCountCompleted() === 0);\n    check('data local identifica 1º de janeiro', getLocalPlanDay(new Date(2027, 0, 1, 23, 59)) === 1);\n    check('virada da meia-noite avança para o dia seguinte', getLocalPlanDay(new Date(2027, 0, 2, 0, 1)) === 2);\n    check('plano termina no dia 365', getLocalPlanDay(new Date(2028, 0, 1, 0, 1)) === 365);\n    const priorStorage = localStorage.getItem(STORAGE_KEY);\n    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, completedDays: [1], journals: {}, theme: 'light', welcomeDismissed: false }));\n    const migrated = loadState();\n    check('progresso antigo migra para capítulos individuais', migrated.version === 2 && migrated.completedChapters.length === chapterKeysForDay(1).length && migrated.completedDays.includes(1));\n    if (priorStorage === null) localStorage.removeItem(STORAGE_KEY); else localStorage.setItem(STORAGE_KEY, priorStorage);\n    state.journals[1] = { text: 'teste', action: '', prayer: '' };",
  "chapter-browser-selftests"
);

replaceOnce("function chapterKeysForDay(dayNumber) {\n  const day = getDay(dayNumber);\n  return day.readings.flatMap(item => Array.from({ length: item.end - item.start + 1 }, (_, index) => item.bookId + ':' + (item.start + index)));\n}\n\nfunction completedDaysFromChapters(chapters) {","function chapterKeysForDay(dayNumber) {\n  const day = getDay(dayNumber);\n  return day.readings.flatMap(item => Array.from({ length: item.end - item.start + 1 }, (_, index) => item.bookId + ':' + (item.start + index)));\n}\n\nfunction remainingReadingReferences(dayNumber) {\n  const day = getDay(dayNumber);\n  const completed = new Set(state.completedChapters);\n  const references = [];\n  day.readings.forEach(item => {\n    let start = null;\n    let previous = null;\n    for (let chapter = item.start; chapter <= item.end + 1; chapter += 1) {\n      const remaining = chapter <= item.end && !completed.has(item.bookId + ':' + chapter);\n      if (remaining) {\n        if (start === null) start = chapter;\n        previous = chapter;\n      } else if (start !== null) {\n        references.push(item.short + ' ' + (start === previous ? start : start + '–' + previous));\n        start = null;\n        previous = null;\n      }\n    }\n  });\n  return references;\n}\n\nfunction isDayInProgress(dayNumber) {\n  const keys = chapterKeysForDay(dayNumber);\n  const completed = new Set(state.completedChapters);\n  return keys.some(key => completed.has(key)) && !keys.every(key => completed.has(key));\n}\n\nfunction completedDaysFromChapters(chapters) {","remaining-reading-helpers");
replaceOnce("  $('#todayReadingTitle').textContent = day.references.join(' · ');","  const remainingReferences = remainingReadingReferences(day.day);\n  $('#todayReadingTitle').textContent = remainingReferences.length ? remainingReferences.join(' · ') : 'Leitura concluída';","home-shows-only-unread-chapters");
replaceOnce("const classes = ['week-day', item.isWeekend ? 'weekend' : '', isDayCompleted(item.day) ? 'done' : '', item.day === activeDay ? 'current' : ''].filter(Boolean).join(' ');","const classes = ['week-day', item.isWeekend ? 'weekend' : '', isDayCompleted(item.day) ? 'done' : '', isDayInProgress(item.day) ? 'partial' : '', item.day === activeDay ? 'current' : ''].filter(Boolean).join(' ');","week-partial-progress");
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
  "function renderDaySheet(dayNumber) {\n  const day = getDay(dayNumber);\n  renderPersonalGreeting();\n  const isTodayRecommendation = dayNumber === getLocalPlanDay(new Date());\n  $('#sheetWelcomeSub').textContent = isTodayRecommendation ? 'A leitura sugerida para hoje' : 'Leitura escolhida no calendário';\n  $('#sheetDayOrdinal').textContent = isTodayRecommendation ? 'HOJE' : 'DIA ' + String(day.day).padStart(2, '0');",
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

fs.writeFileSync(appPath, app, "utf8");
console.log("App atualizado: data local, progresso por capítulo, migração do progresso antigo e backup compatível.");
