import fs from "node:fs";
import path from "node:path";

const file = path.resolve("public/index.html");
let html = fs.readFileSync(file, "utf8");

function replaceOne(pattern, replacement, label) {
  const before = html;
  html = html.replace(pattern, replacement);
  if (html === before) throw new Error("Trecho do HTML não localizado: " + label);
}

replaceOne(
  /(<div class="hero-copy">)/,
  '$1<p class="hero-greeting" id="heroGreeting"><span class="hero-greeting-mark" aria-hidden="true">✦</span><span>Sua caminhada com a Palavra</span></p>',
  "hero-greeting"
);
replaceOne(
  /(<div class="sheet-handle"><\/div>)/,
  '$1<div class="sheet-welcome" id="sheetWelcome"><span class="sheet-welcome-seal" aria-hidden="true">✦</span><span class="sheet-welcome-copy"><strong id="sheetWelcomeTitle">Um encontro com a Palavra.</strong><small id="sheetWelcomeSub">A leitura sugerida para hoje</small></span><span class="sheet-welcome-ordinal" id="sheetDayOrdinal">HOJE</span></div>',
  "personal-day-sheet"
);
replaceOne(
  /(<p class="hero-lead">)[\s\S]*?(<\/p>)/,
  "$1Um capítulo de cada vez. Uma vida inteira com a Palavra.$2",
  "hero-lead"
);
replaceOne(
  /(<div class="welcome-strip" id="welcomeStrip">[\s\S]*?<div><strong>)[\s\S]*?(<\/div>\s*<button class="text-button")/,
  "$1Comece por hoje.</strong><p>Leia, marque e continue quando voltar.</p>$2",
  "welcome-strip"
);
replaceOne(
  /(<section class="view" id="view-plano"[\s\S]*?<\/h1><p>)[\s\S]*?(<\/p>)/,
  "$1O roteiro de 2027, de Gênesis a Apocalipse.$2",
  "plan-intro"
);
replaceOne(
  /(<section class="view" id="view-biblioteca"[\s\S]*?<\/h1><p>)[\s\S]*?(<\/p>)/,
  "$1Explore os livros e acompanhe seu progresso em cada um.$2",
  "library-intro"
);
replaceOne(
  /(<section class="view" id="view-caderno"[\s\S]*?<\/h1><p>)[\s\S]*?(<\/p>)/,
  "$1Guarde o que a Palavra despertou em você.$2",
  "journal-intro"
);
replaceOne(
  /(<section class="view" id="view-oracao"[\s\S]*?<\/h1><p>)[\s\S]*?(<\/p>)/,
  "$1Quatro movimentos para escutar, meditar e responder.$2",
  "prayer-intro"
);
replaceOne(
  /(<aside class="journal-sidecard">[\s\S]*?<h3>)[\s\S]*?(<\/h3><p>)[\s\S]*?(<\/p>)/,
  "$1Uma palavra basta.$2Guarde o que permaneceu no coração.$3",
  "journal-sidecard"
);

replaceOne(
  /(<section class="view" id="view-plano"[\s\S]*?<h1 id="planTitle">[\s\S]*?<\/h1><p)(>)/,
  '$1 id="planIntroDescription"$2',
  "plan-mode-description-id"
);
replaceOne(
  /(<section class="view" id="view-plano"[\s\S]*?<div class="page-intro">[\s\S]*?<\/div>)/,
  '$1<div class="plan-mode-picker" id="planModePicker" role="group" aria-label="Escolha como deseja ler a Bíblia">' +
    '<button type="button" class="plan-mode-option active" data-plan-mode="sequential" aria-pressed="true">' +
      '<span class="plan-mode-kicker">LEITURA SEQUENCIAL</span>' +
      '<strong>Do início ao fim</strong>' +
      '<span class="plan-mode-copy">Leia livro por livro, na ordem da Bíblia, de Gênesis até Apocalipse.</span>' +
      '<span class="plan-mode-detail">73 livros · 1.334 capítulos</span>' +
    '</button>' +
    '<button type="button" class="plan-mode-option" data-plan-mode="interleaved" aria-pressed="false">' +
      '<span class="plan-mode-kicker">PLANO ANUAL</span>' +
      '<strong>365 dias</strong>' +
      '<span class="plan-mode-copy">Leia partes diferentes da Bíblia no mesmo dia, em três trilhas que avançam juntas.</span>' +
      '<span class="plan-mode-detail">Antigo Testamento · Sabedoria · Novo Testamento</span>' +
    '</button>' +
    '<button type="button" class="plan-mode-option" data-plan-mode="dynamic" aria-pressed="false">' +
      '<span class="plan-mode-kicker">RITMO VARIADO</span>' +
      '<strong>Leitura dinâmica</strong>' +
      '<span class="plan-mode-copy">Cinco capítulos de segunda a sexta, três no sábado e dois no domingo, em uma seleção variada de livros.</span>' +
      '<span class="plan-mode-detail">1.334 capítulos únicos · releituras somente ao final</span>' +
    '</button>' +
  '</div><p class="plan-mode-caption" id="planModeCaption"></p>',
  "plan-mode-picker"
);
replaceOne(
  /(<div class="plan-note"[\s\S]*?<p)(>)/,
  '$1 id="planNoteText"$2',
  "plan-mode-note-id"
);

replaceOne(
  /(Fim de semana leve)(<\/span>)/,
  '<span id="calendarLegendWeekend">Fim de semana</span>$2',
  "calendar-weekend-legend"
);
replaceOne(
  /(<p class="sheet-subtitle" id="sheetDate">[\s\S]*?<\/p>)/,
  '$1<div class="sheet-opening-prayer" id="sheetOpeningPrayer"><div class="sheet-prayer-symbol" aria-hidden="true">✧</div><div><small>ORAÇÃO INICIAL · ESPÍRITO SANTO</small><p id="sheetOpeningPrayerText"></p></div></div>',
  "opening-prayer-before-reading"
);

replaceOne(
  /(<div class="welcome-strip" id="welcomeStrip">[\s\S]*?<\/div>\s*<\/div>)/,
  '$1<section class="reminder-card" aria-labelledby="reminderHeading"><div class="reminder-card-top"><span class="reminder-bell" aria-hidden="true">◷</span><div><p class="eyebrow">UM CARINHO AO LONGO DO DIA</p><h2 id="reminderHeading">Lembretes de leitura</h2><p class="reminder-intro">Pequenos convites para voltar à Palavra e reservar um momento com Deus.</p></div></div><div class="reminder-times" id="reminderTimes" aria-label="Horários dos lembretes"></div><div class="reminder-card-bottom"><button class="button button-primary" id="reminderEnable" type="button">Ativar notificações</button><p id="reminderStatus" role="status" aria-live="polite">Ative os lembretes e permita as notificações para receber os avisos.</p></div><p class="reminder-note">Os avisos funcionam enquanto o site estiver aberto. Para receber notificações com o navegador totalmente fechado, será necessária uma integração de notificações push.</p></section>',
  "daily-reminder-card"
);
replaceOne(
  /<title>[\s\S]*?<\/title>/,
  "<title>Caminho da Palavra — três modos de leitura bíblica</title>",
  "neutral-browser-title"
);
replaceOne(
  /<meta name="description" content="[^"]*">/,
  '<meta name="description" content="Três formas católicas de percorrer os 73 livros da Bíblia: leitura sequencial, plano intercalado de 365 dias e leitura dinâmica, com oração, progresso e Lectio Divina.">',
  "three-mode-meta-description"
);
replaceOne(
  /(<span class="brand-copy"><strong>Caminho da Palavra<\/strong><small>)[\s\S]*?(<\/small><\/span>)/,
  "$1UM ANO COM A PALAVRA · 3 MODOS$2",
  "neutral-brand-tagline"
);

fs.writeFileSync(file, html, "utf8");
const manifestPath = path.resolve("public/manifest.webmanifest");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
manifest.name = "Caminho da Palavra — três modos de leitura bíblica";
manifest.short_name = "Caminho da Palavra";
manifest.description = "Três formas católicas de percorrer a Bíblia em 2027: leitura sequencial, plano intercalado de 365 dias e leitura dinâmica. Com oração, progresso por capítulo e Lectio Divina.";
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");
console.log("Textos da interface atualizados, três modalidades identificadas e seletor de planos adicionado.");
