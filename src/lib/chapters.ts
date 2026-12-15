import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { Chapter, ChapterSummary, Question } from "./types";

const DATA_DIR = path.join(process.cwd(), "data", "chapters");

type Loaded = { chapter: Chapter; file: string };

function fail(file: string, msg: string): never {
  throw new Error(`[data/chapters/${file}] ${msg}`);
}

function checkQuestion(file: string, q: Question, where: string, seen: Set<string>) {
  const at = `${where} ข้อ id="${q?.id}"`;
  if (!q || typeof q.id !== "string" || !q.id) fail(file, `${where}: ทุกข้อต้องมี "id"`);
  if (seen.has(q.id)) fail(file, `${at}: id ซ้ำกับข้ออื่นในไฟล์เดียวกัน`);
  seen.add(q.id);
  if (!Array.isArray(q.choices) || q.choices.length < 2)
    fail(file, `${at}: "choices" ต้องเป็น array ที่มีอย่างน้อย 2 ตัวเลือก`);
  if (!Number.isInteger(q.answer) || q.answer < 1 || q.answer > q.choices.length)
    fail(file, `${at}: "answer" ต้องเป็นเลข 1–${q.choices.length}`);
  if (typeof q.explanation !== "string" || !q.explanation.trim())
    fail(file, `${at}: ต้องมี "explanation" (เหตุผลของคำตอบ)`);
  if (q.choiceNotes && q.choiceNotes.length !== q.choices.length)
    fail(file, `${at}: "choiceNotes" ต้องมีจำนวนเท่ากับ "choices"`);
}

function loadAll(): Loaded[] {
  if (!fs.existsSync(DATA_DIR)) return [];
  const files = fs
    .readdirSync(DATA_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort();

  const ids = new Map<string, string>();
  const loaded = files.map((file) => {
    let chapter: Chapter;
    try {
      chapter = JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), "utf-8"));
    } catch (e) {
      fail(file, `อ่าน JSON ไม่ได้ (เช็กเครื่องหมาย , " { } ): ${(e as Error).message}`);
    }
    if (!chapter.id) fail(file, `ต้องมี "id" ของบท`);
    if (ids.has(chapter.id)) fail(file, `id บท "${chapter.id}" ซ้ำกับไฟล์ ${ids.get(chapter.id)}`);
    ids.set(chapter.id, file);
    if (!chapter.title) fail(file, `ต้องมี "title"`);

    const seen = new Set<string>();
    (chapter.questions ?? []).forEach((q) => checkQuestion(file, q, "questions", seen));
    (chapter.passages ?? []).forEach((p) => {
      if (!p.id || !Array.isArray(p.paragraphs) || !Array.isArray(p.questions))
        fail(file, `passage ทุกอันต้องมี "id", "paragraphs" และ "questions"`);
      p.questions.forEach((q) => checkQuestion(file, q, `passage "${p.id}"`, seen));
    });
    if (seen.size === 0) fail(file, `ไม่มีข้อสอบเลย`);
    return { chapter, file };
  });

  return loaded.sort(
    (a, b) => (a.chapter.order ?? 0) - (b.chapter.order ?? 0) || a.file.localeCompare(b.file),
  );
}

export function countQuestions(c: Chapter) {
  return (c.questions?.length ?? 0) + (c.passages ?? []).reduce((n, p) => n + p.questions.length, 0);
}

export function getChapters(): Chapter[] {
  return loadAll().map((l) => l.chapter);
}

export function getChapterSummaries(): ChapterSummary[] {
  return loadAll().map(({ chapter, file }) => ({
    id: chapter.id,
    title: chapter.title,
    titleTh: chapter.titleTh,
    source: chapter.source,
    questionCount: countQuestions(chapter),
    file,
  }));
}
