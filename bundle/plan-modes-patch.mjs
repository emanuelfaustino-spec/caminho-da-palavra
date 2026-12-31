import fs from "node:fs";
import path from "node:path";

const file = path.resolve("public/plan.js");
let source = fs.readFileSync(file, "utf8");
const anchor = "export const READING_PLAN = buildReadingPlan();";
if (source.split(anchor).length !== 2) {
  throw new Error("Não foi possível localizar a exportação única do plano sequencial.");
}

const addition = `
export const SEQUENTIAL_PLAN = READING_PLAN;

const INTERLEAVED_TRACKS = [
  {
    id: "old",
    name: "Antigo Testamento",
    groups: ["Pentateuco", "Livros históricos", "Profetas"]
  },
  {
    id: "wisdom",
    name: "Sabedoria e oração",
    groups: ["Sapienciais e poéticos"]
  },
  {
    id: "new",
    name: "Novo Testamento",
    groups: ["Evangelhos e Atos", "Cartas paulinas", "Cartas do Novo Testamento", "Cartas católicas", "Apocalíptico"]
  }
];

function buildInterleavedTrack(track) {
  const chapters = BOOKS
    .filter(book => track.groups.includes(book.group))
    .flatMap(book => Array.from({ length: book.chapters }, (_, index) => ({
      bookId: book.id,
      book: book.name,
      short: book.short,
      chapter: index + 1
    })));
  if (!chapters.length) throw new Error("Trilha bíblica vazia: " + track.id);
  const days = Array.from({ length: TOTAL_DAYS }, () => []);
  chapters.forEach((chapter, index) => {
    const dayIndex = Math.min(TOTAL_DAYS - 1, Math.floor(index * TOTAL_DAYS / chapters.length));
    days[dayIndex].push(chapter);
  });
  return { ...track, totalChapters: chapters.length, days };
}

function groupTrackChapters(chapters, track) {
  const readings = [];
  for (const item of chapters) {
    const previous = readings.at(-1);
    if (previous && previous.bookId === item.bookId && previous.end + 1 === item.chapter) {
      previous.end = item.chapter;
      previous.chapters += 1;
    } else {
      readings.push({
        bookId: item.bookId,
        book: item.book,
        short: item.short,
        start: item.chapter,
        end: item.chapter,
        chapters: 1,
        trackId: track.id,
        trackLabel: track.name
      });
    }
  }
  return readings.map(item => ({
    ...item,
    reference: item.start === item.end ? item.short + " " + item.start : item.short + " " + item.start + "–" + item.end
  }));
}

export function buildInterleavedReadingPlan(year = PLAN_YEAR) {
  if (year !== PLAN_YEAR) throw new Error("Este plano foi elaborado para 2027.");
  const tracks = INTERLEAVED_TRACKS.map(buildInterleavedTrack);
  const datePrompts = weekdayPrompts;
  return Array.from({ length: TOTAL_DAYS }, (_, index) => {
    const date = new Date(Date.UTC(year, 0, index + 1));
    const weekday = date.getUTCDay();
    const isWeekend = weekday === 0 || weekday === 6;
    const readings = tracks.flatMap(track => groupTrackChapters(track.days[index], track));
    const chapters = readings.reduce((sum, item) => sum + item.chapters, 0);
    const references = readings.map(item => item.reference);
    return {
      day: index + 1,
      date: dateKey(date),
      weekday,
      weekdayName: new Intl.DateTimeFormat("pt-BR", { weekday: "long", timeZone: "UTC" }).format(date),
      dateLabel: formatDate(date),
      isWeekend,
      chapters,
      estimatedMinutes: chapters >= 5 ? "25–30 min" : chapters >= 4 ? "20–25 min" : "15–20 min",
      readings,
      references,
      firstBookId: readings[0]?.bookId || null,
      firstBookName: readings[0]?.book || "",
      prompt: datePrompts[index % datePrompts.length]
    };
  });
}

export const INTERLEAVED_PLAN = buildInterleavedReadingPlan();
export const INTERLEAVED_TRACK_SUMMARY = INTERLEAVED_TRACKS.map(track => ({
  id: track.id,
  name: track.name,
  chapters: buildInterleavedTrack(track).totalChapters
}));
`;

source = source.replace(anchor, anchor + "\n\n" + addition);
fs.writeFileSync(file, source, "utf8");
console.log("Plano intercalado criado: Antigo Testamento, Sabedoria e oração, e Novo Testamento.");
