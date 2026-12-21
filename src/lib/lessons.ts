import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { Block, Lesson, LessonMeta, LessonPart } from "./lesson-types";
import type { Question } from "./types";

const DIR = path.join(process.cwd(), "data", "lessons");
const PARTS_FILE = "parts.json";

function fail(file: string, msg: string): never {
  throw new Error(`[data/lessons/${file}] ${msg}`);
}

const BLOCK_TYPES = new Set(["p", "list", "terms", "compare", "sentence", "examples", "table", "callout", "steps"]);

function checkQuestion(file: string, q: Question, where: string, seen: Set<string>) {
  const at = `${where} ข้อ id="${q?.id}"`;
  if (!q || typeof q.id !== "string" || !q.id) fail(file, `${where}: ทุกข้อต้องมี "id"`);
  if (seen.has(q.id)) fail(file, `${at}: id ซ้ำ`);
  seen.add(q.id);
  if (!q.prompt) fail(file, `${at}: ต้องมี "prompt"`);
  if (!Array.isArray(q.choices) || q.choices.length < 2) fail(file, `${at}: "choices" ต้องมีอย่างน้อย 2 ตัวเลือก`);
  if (!Number.isInteger(q.answer) || q.answer < 1 || q.answer > q.choices.length)
    fail(file, `${at}: "answer" ต้องเป็นเลข 1–${q.choices.length}`);
  if (!q.explanation?.trim()) fail(file, `${at}: ต้องมี "explanation"`);
  if (q.choiceNotes && q.choiceNotes.length !== q.choices.length)
    fail(file, `${at}: "choiceNotes" ต้องมีจำนวนเท่ากับ "choices"`);
}

function checkBlock(file: string, b: Block, where: string) {
  if (!b || !BLOCK_TYPES.has(b.type)) fail(file, `${where}: ไม่รู้จัก block type "${(b as Block)?.type}"`);
  if (b.type === "table" && b.rows.some((r) => r.length !== b.head.length))
    fail(file, `${where}: ทุกแถวของตารางต้องมี ${b.head.length} ช่องเท่ากับหัวตาราง`);
}

function readLesson(file: string): Lesson {
  let l: Lesson;
  try {
    l = JSON.parse(fs.readFileSync(path.join(DIR, file), "utf-8"));
  } catch (e) {
    fail(file, `อ่าน JSON ไม่ได้: ${(e as Error).message}`);
  }
  for (const k of ["id", "part", "unit", "title", "summary"] as const) if (!l[k]) fail(file, `ต้องมี "${k}"`);
  if (!Array.isArray(l.sections) || !l.sections.length) fail(file, `ต้องมี "sections"`);
  const seen = new Set<string>();
  l.sections.forEach((s, i) => {
    if (!s.id || !s.title) fail(file, `sections[${i}] ต้องมี "id" และ "title"`);
    s.blocks.forEach((b, j) => checkBlock(file, b, `section "${s.id}" block ${j}`));
    (s.check ?? []).forEach((q) => checkQuestion(file, q, `section "${s.id}" check`, seen));
  });
  if (!l.quiz?.questions?.length) fail(file, `ต้องมี "quiz.questions"`);
  l.quiz.questions.forEach((q) => checkQuestion(file, q, "quiz", seen));
  l.quiz.pick ||= 8;
  l.quiz.pass ||= 80;
  l.goals ??= [];
  l.recap ??= [];
  return l;
}

let cache: Lesson[] | null = null;

export function getLessons(): Lesson[] {
  if (cache && process.env.NODE_ENV === "production") return cache;
  if (!fs.existsSync(DIR)) return [];
  const ids = new Map<string, string>();
  const lessons = fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith(".json") && f !== PARTS_FILE)
    .sort()
    .map((file) => {
      const l = readLesson(file);
      if (ids.has(l.id)) fail(file, `id บท "${l.id}" ซ้ำกับไฟล์ ${ids.get(l.id)}`);
      ids.set(l.id, file);
      return l;
    })
    .sort((a, b) => a.part.localeCompare(b.part) || a.order - b.order);
  cache = lessons;
  return lessons;
}

export function getLesson(id: string) {
  return getLessons().find((l) => l.id === id) ?? null;
}

export function getParts(): LessonPart[] {
  const file = path.join(DIR, PARTS_FILE);
  if (!fs.existsSync(file)) return [];
  return JSON.parse(fs.readFileSync(file, "utf-8"));
}

const toMeta = (l: Lesson): LessonMeta => ({
  id: l.id,
  part: l.part,
  unit: l.unit,
  order: l.order,
  title: l.title,
  titleEn: l.titleEn,
  summary: l.summary,
  minutes: l.minutes,
  available: true,
  questionCount: l.quiz.questions.length,
  pass: l.quiz.pass,
});

/** บทเรียนทั้งหมดตามแผน ทั้งที่มีเนื้อหาแล้วและที่ยังไม่มี */
export function getLessonMetas(): LessonMeta[] {
  const lessons = getLessons();
  const metas: LessonMeta[] = [];
  for (const part of getParts()) {
    part.planned.forEach((p, i) => {
      const l = lessons.find((x) => x.id === p.id);
      metas.push(
        l
          ? toMeta(l)
          : {
              id: p.id,
              part: part.id,
              unit: p.unit ?? "",
              order: i + 1,
              title: p.title,
              summary: "",
              minutes: 0,
              available: false,
              questionCount: 0,
              pass: 80,
            },
      );
    });
  }
  // บทที่มีไฟล์แต่ไม่ได้อยู่ในแผน
  for (const l of lessons)
    if (!metas.some((m) => m.id === l.id))
      metas.push(toMeta(l));
  return metas;
}

/** บทก่อนหน้าและบทถัดไปที่มีเนื้อหาแล้ว */
export function neighbours(id: string) {
  const ready = getLessonMetas().filter((m) => m.available);
  const i = ready.findIndex((m) => m.id === id);
  return { prev: ready[i - 1] ?? null, next: ready[i + 1] ?? null };
}
