import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const app = fs.readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const profile = fs.readFileSync(new URL("../bundle/profile.js", import.meta.url), "utf8");

test("cada perfil guarda a modalidade escolhida e o progresso em espaços próprios", () => {
  assert.match(profile, /const mapKey = key =>/);
  assert.match(profile, /key\.startsWith\(APP_KEY \+ ':'\)/);
  assert.match(app, /:selected-mode/);
  assert.match(app, /:plan-365/);
  assert.match(app, /:plan-dynamic/);
});

test("o estado conserva a posição de leitura e a etapa da Lectio Divina", () => {
  assert.match(app, /readingResume: null/);
  assert.match(app, /lectioResume: null/);
  assert.match(app, /resumeTarget: null/);
  assert.match(app, /normalizeReadingResume/);
  assert.match(app, /normalizeLectioResume/);
});

test("ao marcar um capítulo, o próximo capítulo pendente vira o ponto de retomada", () => {
  assert.match(app, /const nextChapter = completed\.has\(chapterKey\) \? keys\.find\(key => !completed\.has\(key\)\) : chapterKey/);
  assert.match(app, /state\.readingResume = nextChapter \? \{ day: dayNumber, chapterKey: nextChapter \} : null/);
  assert.match(app, /data-resume-current=/);
  assert.match(app, /scrollIntoView\(\{ block: 'center', behavior: 'auto' \}\)/);
});

test("a Lectio Divina persiste o passo e pode retomá-lo após reabrir o site", () => {
  assert.match(app, /state\.lectioResume = \{ step: lectioStep \}/);
  assert.match(app, /lectioStep = state\.lectioResume\?\.step \?\? 0/);
  assert.match(app, /resumeTarget\?\.type === 'lectio'/);
});

test("o site restaura automaticamente a última leitura ou oração interrompida", () => {
  assert.match(app, /function resolveResumeTarget\(\)/);
  assert.match(app, /resumeTarget\?\.type === 'reading'/);
  assert.match(app, /renderDaySheet\(resumeTarget\.day\)/);
  assert.match(app, /setActiveView\('oracao'\)/);
});
