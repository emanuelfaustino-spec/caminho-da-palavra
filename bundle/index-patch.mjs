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

fs.writeFileSync(file, html, "utf8");
console.log("Textos da interface simplificados.");
