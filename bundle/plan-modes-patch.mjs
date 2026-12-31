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
      prompt: weekdayPrompts[index % weekdayPrompts.length]
    };
  });
}

export const INTERLEAVED_PLAN = buildInterleavedReadingPlan();
export const INTERLEAVED_TRACK_SUMMARY = INTERLEAVED_TRACKS.map(track => ({
  id: track.id,
  name: track.name,
  chapters: buildInterleavedTrack(track).totalChapters
}));

const DYNAMIC_TRACKS = [
  {
    id: "law-history",
    name: "Lei e história",
    groups: ["Pentateuco", "Livros históricos"]
  },
  {
    id: "wisdom",
    name: "Sabedoria e oração",
    groups: ["Sapienciais e poéticos"]
  },
  {
    id: "prophets",
    name: "Profetas",
    groups: ["Profetas"]
  },
  {
    id: "gospels",
    name: "Evangelhos e Atos",
    groups: ["Evangelhos e Atos"]
  },
  {
    id: "letters",
    name: "Cartas e esperança",
    groups: ["Cartas paulinas", "Cartas do Novo Testamento", "Cartas católicas", "Apocalíptico"]
  }
];

function buildDynamicSequence() {
  const tracks = DYNAMIC_TRACKS.map(track => ({
    ...track,
    chapters: BOOKS
      .filter(book => track.groups.includes(book.group))
      .flatMap(book => Array.from({ length: book.chapters }, (_, index) => ({
        bookId: book.id,
        book: book.name,
        short: book.short,
        chapter: index + 1,
        trackId: track.id,
        trackLabel: track.name
      })))
  }));
  if (tracks.some(track => !track.chapters.length)) {
    throw new Error("A leitura dinâmica possui uma trilha vazia.");
  }

  const sequence = [];
  const longest = Math.max(...tracks.map(track => track.chapters.length));
  for (let round = 0; round < longest; round += 1) {
    for (const track of tracks) {
      const chapter = track.chapters[round];
      if (chapter) sequence.push(chapter);
    }
  }
  return { tracks, sequence };
}

export function buildDynamicReadingPlan(year = PLAN_YEAR) {
  if (year !== PLAN_YEAR) throw new Error("Este plano foi elaborado para 2027.");
  const { sequence } = buildDynamicSequence();
  const days = [];
  let uniqueCursor = 0;
  let repeatCursor = 0;

  for (let index = 0; index < TOTAL_DAYS; index += 1) {
    const date = new Date(Date.UTC(year, 0, index + 1));
    const weekday = date.getUTCDay();
    const isSaturday = weekday === 6;
    const isSunday = weekday === 0;
    const isWeekend = isSaturday || isSunday;
    const targetChapters = isSaturday ? 3 : isSunday ? 2 : 5;
    const usedToday = new Set();
    const readings = [];

    for (let slot = 0; slot < targetChapters; slot += 1) {
      let chapter;
      let isRepeat = false;

      if (uniqueCursor < sequence.length) {
        chapter = sequence[uniqueCursor++];
      } else {
        isRepeat = true;
        let attempts = 0;
        do {
          chapter = sequence[repeatCursor % sequence.length];
          repeatCursor += 1;
          attempts += 1;
          if (attempts > sequence.length) {
            throw new Error("Não foi possível escolher uma releitura sem repetir no mesmo dia.");
          }
        } while (usedToday.has(chapter.bookId + ":" + chapter.chapter));
      }

      const chapterKey = chapter.bookId + ":" + chapter.chapter;
      if (usedToday.has(chapterKey)) {
        throw new Error("A leitura dinâmica repetiu um capítulo no mesmo dia: " + chapterKey);
      }
      usedToday.add(chapterKey);
      readings.push({
        bookId: chapter.bookId,
        book: chapter.book,
        short: chapter.short,
        start: chapter.chapter,
        end: chapter.chapter,
        chapters: 1,
        trackId: chapter.trackId,
        trackLabel: chapter.trackLabel,
        isRepeat,
        reference: chapter.short + " " + chapter.chapter
      });
    }

    const repeatChapters = readings.filter(item => item.isRepeat).length;
    days.push({
      day: index + 1,
      date: dateKey(date),
      weekday,
      weekdayName: new Intl.DateTimeFormat("pt-BR", { weekday: "long", timeZone: "UTC" }).format(date),
      dateLabel: formatDate(date),
      isWeekend,
      chapters: readings.length,
      uniqueChapters: readings.length - repeatChapters,
      repeatChapters,
      hasReleitura: repeatChapters > 0,
      estimatedMinutes: readings.length >= 5 ? "25–35 min" : readings.length === 3 ? "15–20 min" : "10–15 min",
      readings,
      references: readings.map(item => item.reference),
      firstBookId: readings[0]?.bookId || null,
      firstBookName: readings[0]?.book || "",
      prompt: weekdayPrompts[index % weekdayPrompts.length]
    });
  }

  return days;
}

export const DYNAMIC_PLAN = buildDynamicReadingPlan();
export const DYNAMIC_TRACK_SUMMARY = buildDynamicSequence().tracks.map(track => ({
  id: track.id,
  name: track.name,
  chapters: track.chapters.length
}));
export const DYNAMIC_PLAN_TOTAL_SLOTS = DYNAMIC_PLAN.reduce((sum, day) => sum + day.chapters, 0);
export const DYNAMIC_PLAN_REPEAT_SLOTS = DYNAMIC_PLAN.reduce((sum, day) => sum + day.repeatChapters, 0);

export const PLAN_OPENING_PRAYERS = {
  sequential: "Espírito Santo, acompanha meus passos nesta leitura. Dá-me perseverança para seguir a Palavra de Gênesis ao Apocalipse, paciência para compreender cada etapa da história da salvação e fidelidade para colocar em prática o que Deus me revelar. Que eu não leia apenas para terminar, mas para conhecer e amar mais a Jesus. Amém.",
  interleaved: "Vinde, Espírito Santo, conduzi meu olhar por toda a Escritura. Ajudai-me a perceber como a Lei, os Profetas, os Salmos, a Sabedoria e o Evangelho testemunham a ação de Deus. Dai unidade ao que leio em diferentes livros e fazei minha vida permanecer unida em Cristo. Amém.",
  dynamic: "Vinde, Espírito Santo, renovai minha atenção e meu coração. Ajudai-me a acolher cada capítulo com curiosidade, humildade e discernimento. Que as diferentes vozes da Bíblia não se tornem uma corrida, mas muitos caminhos que me conduzam à mesma verdade: o amor de Deus revelado em Jesus. Dai-me força para viver hoje aquilo que eu compreender. Amém."
};
`;

source = source.replace(anchor, anchor + "\n\n" + addition);
fs.writeFileSync(file, source, "utf8");
console.log("Planos sequencial, intercalado e dinâmico criados, com orações próprias para cada modalidade.");
