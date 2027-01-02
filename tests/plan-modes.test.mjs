import test from "node:test";
import assert from "node:assert/strict";
import { BOOKS } from "../public/books.js";
import {
  SEQUENTIAL_PLAN,
  INTERLEAVED_PLAN,
  INTERLEAVED_TRACK_SUMMARY,
  DYNAMIC_PLAN,
  DYNAMIC_TRACK_SUMMARY,
  DYNAMIC_PLAN_TOTAL_SLOTS,
  DYNAMIC_PLAN_REPEAT_SLOTS,
  PLAN_OPENING_PRAYERS
} from "../public/plan.js";

function chapterKey(reading, index = 0) {
  return reading.bookId + ":" + (reading.start + index);
}

function chapterKeys(plan) {
  return plan.flatMap(day => day.readings.flatMap(reading =>
    Array.from({ length: reading.chapters }, (_, index) => chapterKey(reading, index))
  ));
}

const expected = new Set(
  BOOKS.flatMap(book =>
    Array.from({ length: book.chapters }, (_, index) => book.id + ":" + (index + 1))
  )
);

test("as três modalidades têm 365 dias e usam o cânon católico completo", () => {
  assert.equal(BOOKS.length, 73);
  assert.equal(BOOKS.reduce((sum, book) => sum + book.chapters, 0), 1334);
  assert.equal(SEQUENTIAL_PLAN.length, 365);
  assert.equal(INTERLEAVED_PLAN.length, 365);
  assert.equal(DYNAMIC_PLAN.length, 365);
});

test("a leitura sequencial percorre cada capítulo exatamente uma vez", () => {
  const keys = chapterKeys(SEQUENTIAL_PLAN);
  assert.equal(keys.length, 1334);
  assert.equal(new Set(keys).size, 1334);
  assert.deepEqual(new Set(keys), expected);
  assert.equal(SEQUENTIAL_PLAN[0].references[0], "Gn 1–4");
  assert.ok(SEQUENTIAL_PLAN.at(-1).references.some(reference => reference.includes("Ap 18–22")));
});

test("o plano de 365 dias intercala três trilhas desde o primeiro dia", () => {
  const firstDayTracks = new Set(INTERLEAVED_PLAN[0].readings.map(reading => reading.trackId));
  assert.deepEqual(firstDayTracks, new Set(["old", "wisdom", "new"]));
  assert.ok(INTERLEAVED_PLAN[0].references.some(reference => reference.startsWith("Gn ")));
  assert.ok(INTERLEAVED_PLAN[0].references.some(reference => reference.startsWith("Jó ")));
  assert.ok(INTERLEAVED_PLAN[0].references.some(reference => reference.startsWith("Mt ")));
});

test("o plano intercalado inclui os 1.334 capítulos sem lacunas nem repetições", () => {
  const keys = chapterKeys(INTERLEAVED_PLAN);
  assert.equal(keys.length, 1334);
  assert.equal(new Set(keys).size, 1334);
  assert.deepEqual(new Set(keys), expected);
  assert.deepEqual(
    INTERLEAVED_TRACK_SUMMARY.map(track => track.chapters),
    [761, 313, 260]
  );
});

test("a leitura dinâmica usa cinco capítulos nos dias úteis, três no sábado e dois no domingo", () => {
  for (const day of DYNAMIC_PLAN) {
    const expectedCount = day.weekday === 6 ? 3 : day.weekday === 0 ? 2 : 5;
    assert.equal(day.chapters, expectedCount, "quantidade incorreta no dia " + day.day);
    assert.equal(day.readings.length, expectedCount);
    assert.equal(day.isWeekend, day.weekday === 0 || day.weekday === 6);
  }
  assert.deepEqual(DYNAMIC_PLAN.slice(0, 3).map(day => day.chapters), [5, 3, 2]);
});

test("a leitura dinâmica oferece cinco trilhas bíblicas diferentes no primeiro dia", () => {
  const firstDay = DYNAMIC_PLAN[0];
  assert.equal(firstDay.date, "2027-01-01");
  assert.deepEqual(firstDay.references, ["Gn 1", "Jó 1", "Is 1", "Mt 1", "Rm 1"]);
  assert.equal(new Set(firstDay.readings.map(reading => reading.trackId)).size, 5);
  assert.deepEqual(
    DYNAMIC_TRACK_SUMMARY.map(track => track.chapters),
    [503, 313, 258, 117, 143]
  );
});

test("a leitura dinâmica percorre todos os 1.334 capítulos únicos antes de qualquer revisita", () => {
  const firstPass = DYNAMIC_PLAN.flatMap(day =>
    day.readings.filter(reading => !reading.isRepeat).map(reading => chapterKey(reading))
  );
  assert.equal(firstPass.length, 1334);
  assert.equal(new Set(firstPass).size, 1334);
  assert.deepEqual(new Set(firstPass), expected);
  const firstRepeatDay = DYNAMIC_PLAN.findIndex(day => day.hasReleitura);
  assert.ok(firstRepeatDay >= 0);
  assert.ok(DYNAMIC_PLAN.slice(0, firstRepeatDay).every(day => day.repeatChapters === 0));
  assert.ok(DYNAMIC_PLAN.slice(firstRepeatDay).some(day => day.repeatChapters > 0));
});

test("as revisitas só reaparecem depois do percurso completo e são identificadas", () => {
  const firstPass = new Set(
    DYNAMIC_PLAN.flatMap(day => day.readings.filter(reading => !reading.isRepeat).map(reading => chapterKey(reading)))
  );
  const repeated = DYNAMIC_PLAN.flatMap(day => day.readings.filter(reading => reading.isRepeat).map(reading => chapterKey(reading)));
  assert.equal(repeated.length, DYNAMIC_PLAN_REPEAT_SLOTS);
  assert.ok(repeated.length > 0);
  for (const key of repeated) assert.ok(firstPass.has(key), "revisita sem leitura original: " + key);
  assert.equal(DYNAMIC_PLAN_TOTAL_SLOTS, 1565);
  assert.equal(DYNAMIC_PLAN_REPEAT_SLOTS, 231);
  assert.ok(DYNAMIC_PLAN.filter(day => day.hasReleitura).every(day => day.repeatChapters > 0));
});

test("nenhum capítulo se repete no mesmo dia da leitura dinâmica, inclusive nas revisitas", () => {
  for (const day of DYNAMIC_PLAN) {
    const keys = day.readings.map(reading => chapterKey(reading));
    assert.equal(new Set(keys).size, keys.length, "capítulo repetido dentro do dia " + day.day);
    assert.equal(day.repeatChapters, day.readings.filter(reading => reading.isRepeat).length);
    assert.equal(day.uniqueChapters + day.repeatChapters, day.chapters);
    assert.deepEqual(day.references, day.readings.map(reading => reading.reference));
  }
});

test("todas as modalidades apresentam uma oração inicial que invoca o Espírito Santo", () => {
  assert.deepEqual(Object.keys(PLAN_OPENING_PRAYERS).sort(), ["dynamic", "interleaved", "sequential"]);
  for (const prayer of Object.values(PLAN_OPENING_PRAYERS)) {
    assert.ok(prayer.includes("Espírito Santo"));
    assert.ok(prayer.endsWith("Amém."));
  }
});
