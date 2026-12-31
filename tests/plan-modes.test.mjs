import test from "node:test";
import assert from "node:assert/strict";
import { BOOKS } from "../public/books.js";
import {
  SEQUENTIAL_PLAN,
  INTERLEAVED_PLAN,
  INTERLEAVED_TRACK_SUMMARY
} from "../public/plan.js";

function chapterKeys(plan) {
  return plan.flatMap(day => day.readings.flatMap(reading =>
    Array.from({ length: reading.chapters }, (_, index) =>
      reading.bookId + ":" + (reading.start + index)
    )
  ));
}

const expected = new Set(
  BOOKS.flatMap(book =>
    Array.from({ length: book.chapters }, (_, index) => book.id + ":" + (index + 1))
  )
);

test("as duas modalidades têm 365 dias e cobrem os 73 livros católicos", () => {
  assert.equal(BOOKS.length, 73);
  assert.equal(SEQUENTIAL_PLAN.length, 365);
  assert.equal(INTERLEAVED_PLAN.length, 365);
  assert.equal(BOOKS.reduce((sum, book) => sum + book.chapters, 0), 1334);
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

test("as referências diárias e os totais de capítulo são coerentes", () => {
  for (const day of INTERLEAVED_PLAN) {
    assert.ok(day.readings.length > 0, "dia sem leituras: " + day.day);
    assert.equal(day.chapters, day.readings.reduce((sum, reading) => sum + reading.chapters, 0));
    assert.deepEqual(day.references, day.readings.map(reading => reading.reference));
    for (const reading of day.readings) {
      assert.ok(reading.trackLabel);
      assert.equal(reading.chapters, reading.end - reading.start + 1);
    }
  }
});
