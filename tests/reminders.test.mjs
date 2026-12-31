import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync(new URL("../bundle/reminders.js", import.meta.url), "utf8");

test("lembretes diários usam exatamente os seis horários solicitados", () => {
  const match = source.match(/const TIMES = (\[[^\]]+\]);/);
  assert.ok(match, "lista de horários ausente");
  assert.deepEqual(JSON.parse(match[1]), ["12:50", "16:00", "18:00", "20:00", "21:00", "21:30"]);
});

test("lembretes exigem permissão e oferecem ativação explícita", () => {
  assert.match(source, /Notification\.requestPermission\(\)/);
  assert.match(source, /getElementById\("reminderEnable"\)/);
  assert.match(source, /Notification\.permission !== "granted"/);
});

test("cada horário gera no máximo um aviso por dia e horário", () => {
  assert.match(source, /const key = date \+ "@" \+ time/);
  assert.match(source, /state\.last === key/);
  assert.match(source, /setInterval\(checkTime, 15000\)/);
});

test("notificações usam a identidade visual do Caminho da Palavra", () => {
  assert.match(source, /icon: "\.\/assets\/icon-192\.png"/);
  assert.match(source, /cwp:daily-reminders:v1/);
});
