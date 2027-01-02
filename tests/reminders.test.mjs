import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync(new URL("../bundle/reminders.js", import.meta.url), "utf8");

test("lembretes diários usam exatamente os sete horários definidos", () => {
  const match = source.match(/const TIMES = (\[[^\]]+\]);/);
  assert.ok(match, "lista de horários ausente");
  assert.deepEqual(JSON.parse(match[1]), ["06:00", "13:00", "16:00", "18:00", "20:00", "21:00", "21:30"]);
});

test("a ativação exige ação explícita e permissão do navegador", () => {
  assert.match(source, /Notification\.requestPermission\(\)/);
  assert.match(source, /getElementById\("reminderEnable"\)/);
  assert.match(source, /Notification\.permission !== "granted"/);
  assert.match(source, /requestPermissionAndActivate/);
});

test("o convite personalizado aparece depois que existe um perfil ativo", () => {
  assert.match(source, /currentProfile\(\)/);
  assert.match(source, /showPermissionPrompt/);
  assert.match(source, /permissionPromptResolved/);
  assert.match(source, /cwp:profile-ready/);
  assert.match(source, /cwpReminderAccept/);
  assert.match(source, /cwpReminderLater/);
});

test("a escolha do convite é lembrada e não reaparece em toda visita", () => {
  assert.match(source, /permissionPromptResolved: false/);
  assert.match(source, /state\.permissionPromptResolved\) return/);
  assert.match(source, /state\.permissionPromptResolved = true/);
});

test("cada horário gera no máximo uma notificação por dia", () => {
  assert.match(source, /const key = date \+ "@" \+ time/);
  assert.match(source, /state\.last === key/);
  assert.match(source, /setInterval\(checkTime, 15000\)/);
});

test("notificações usam a identidade visual do Caminho da Palavra", () => {
  assert.match(source, /icon: "\.\/assets\/icon-192\.png"/);
  assert.match(source, /cwp:daily-reminders:v1/);
});

test("após limpar os dados, reconhece a permissão já concedida pelo Chrome e permite reativar", () => {
  assert.match(source, /Notification\.permission === "denied" \|\| state\.permissionPromptResolved/);
  assert.match(source, /o Chrome já permite notificações neste aparelho/);
  assert.match(source, /if \(permission === "default"\) permission = await Notification\.requestPermission\(\)/);
});

test("preserva a escolha de quem já ativou lembretes na versão anterior", () => {
  assert.match(source, /typeof saved\.permissionPromptResolved !== "boolean"/);
  assert.match(source, /restored\.permissionPromptResolved = saved\.enabled === true/);
  assert.match(source, /state\.permissionPromptResolved = true/);
  assert.match(source, /Notification\.permission !== "granted"/);
});
