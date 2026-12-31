import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const root = new URL("../", import.meta.url);
const read = path => fs.readFileSync(new URL(path, root), "utf8");
const profile = read("bundle/profile.js");
const reminders = read("bundle/reminders.js");
const style = read("bundle/plan-style.js");
const css = read("bundle/profile.css");
const build = read("scripts/prepare-site.mjs");

test("o primeiro acesso pede o nome antes de criar o perfil local", () => {
  assert.match(profile, /Quem está lendo\?/);
  assert.match(profile, /cwpProfileName/);
  assert.match(profile, /saveAndOpen\(\{ id: makeId\(\), name/);
  assert.match(profile, /window\.location\.reload\(\)/);
});

test("o convite de notificações só aparece depois de existir um perfil", () => {
  assert.match(reminders, /!currentProfile\(\)/);
  assert.match(reminders, /cwpReminderAccept/);
  assert.match(reminders, /cwpReminderLater/);
  assert.match(reminders, /cwp:reminder-prompt-resolved/);
});

test("a escolha da modalidade oferece as três opções válidas", () => {
  for (const mode of ["sequential", "interleaved", "dynamic"]) assert.ok(style.includes("'" + mode + "'"));
  assert.match(style, /Do início ao fim/);
  assert.match(style, /Plano de 365 dias/);
  assert.match(style, /Leitura dinâmica/);
  assert.match(style, /cwpPlanStylePrompt/);
});

test("não pergunta novamente quando o perfil já tem modalidade salva", () => {
  assert.match(style, /localStorage\.getItem\(MODE_KEY\)/);
  assert.match(style, /MODES\.some\(item => item\.id === savedMode\)/);
  assert.match(style, /localStorage\.setItem\(MODE_KEY, mode\)/);
});

test("perfis antigos com progresso continuam no modo sequencial sem perder dados", () => {
  assert.match(style, /hasExistingProgress/);
  assert.match(style, /localStorage\.setItem\(MODE_KEY, 'sequential'\)/);
  assert.match(style, /completedChapters/);
  assert.match(style, /completedDays/);
  assert.match(style, /journals/);
});

test("a escolha posterior não grava uma modalidade e permite decidir em outra visita", () => {
  assert.match(style, /cwpPlanStyleLater/);
  assert.match(style, /addEventListener\('click', closePrompt\)/);
});

test("a pergunta de modalidade é executada depois da resposta ao convite de notificações", () => {
  assert.match(style, /cwp:reminder-prompt-resolved/);
  assert.match(reminders, /window\.dispatchEvent\(new CustomEvent\('cwp:reminder-prompt-resolved'\)\)/);
  assert.match(style, /profileOverlay && !profileOverlay\.hidden/);
});

test("a nova interface se adapta a celulares e respeita movimento reduzido", () => {
  assert.match(css, /\.cwp-plan-style-options\{[^}]*grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(css, /@media\(max-width:720px\)/);
  assert.match(css, /\.cwp-plan-style-options\{grid-template-columns:1fr;gap:8px\}/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});

test("o build incorpora o sistema de escolha de modalidade no HTML publicado", () => {
  assert.match(build, /bundle\/plan-style\.js/);
  assert.match(build, /caminho-plan-style-onboarding/);
});

\n