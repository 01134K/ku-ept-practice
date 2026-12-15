import type { Answers, Attempt, Chapter, ExamPlan, InProgress, Passage, Question, Score } from "./types";

export function shuffled<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const qidOf = (chapterId: string, questionId: string) => `${chapterId}/${questionId}`;

/** สร้างชุดข้อสอบ: คงลำดับบท แต่สลับข้อ (และบทความ) ภายในแต่ละบท */
export function buildPlan(
  chapters: Chapter[],
  opts: { chapterIds: string[]; name: string; shuffleChoices: boolean; timeLimitMin: number },
): ExamPlan {
  const picked = chapters.filter((c) => opts.chapterIds.includes(c.id));
  const item = (c: Chapter, q: Question) => {
    const order = q.choices.map((_, i) => i + 1);
    return { qid: qidOf(c.id, q.id), choiceOrder: opts.shuffleChoices ? shuffled(order) : order };
  };

  const sections = picked.map((c) => {
    const shuffle = c.shuffle !== false;
    const singles = (c.questions ?? []).map((q) => ({ passageId: null, items: [item(c, q)] }));
    const passages = (c.passages ?? []).map((p) => {
      const qs = shuffle && p.shuffleQuestions !== false ? shuffled(p.questions) : p.questions;
      return { passageId: p.id, items: qs.map((q) => item(c, q)) };
    });
    const units = [...singles, ...passages];
    return { chapterId: c.id, units: shuffle ? shuffled(units) : units };
  });

  return {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    name: opts.name,
    createdAt: Date.now(),
    chapterIds: picked.map((c) => c.id),
    shuffleChoices: opts.shuffleChoices,
    timeLimitMin: opts.timeLimitMin,
    sections,
  };
}

export type ResolvedItem = {
  qid: string;
  number: number;
  question: Question;
  choiceOrder: number[];
};

export type ResolvedUnit = { passage: Passage | null; items: ResolvedItem[] };

export type ResolvedSection = { chapter: Chapter; units: ResolvedUnit[] };

/** แปลงแผนข้อสอบกลับเป็นข้อมูลข้อจริง พร้อมเลขข้อที่แสดงบนจอ (ข้อที่หาไม่เจอจะถูกข้าม) */
export function resolvePlan(plan: ExamPlan, chapters: Chapter[]): ResolvedSection[] {
  let n = 0;
  const out: ResolvedSection[] = [];
  for (const s of plan.sections) {
    const chapter = chapters.find((c) => c.id === s.chapterId);
    if (!chapter) continue;
    const units: ResolvedUnit[] = [];
    for (const u of s.units) {
      const passage = u.passageId ? (chapter.passages ?? []).find((p) => p.id === u.passageId) ?? null : null;
      if (u.passageId && !passage) continue;
      const pool = passage ? passage.questions : chapter.questions ?? [];
      const items: ResolvedItem[] = [];
      for (const it of u.items) {
        const qId = it.qid.slice(chapter.id.length + 1);
        const question = pool.find((q) => q.id === qId);
        if (question) items.push({ qid: it.qid, number: ++n, question, choiceOrder: it.choiceOrder });
      }
      if (items.length) units.push({ passage, items });
    }
    if (units.length) out.push({ chapter, units });
  }
  return out;
}

export function scoreAttempt(sections: ResolvedSection[], answers: Answers) {
  const score: Score = { correct: 0, total: 0 };
  const byChapter: Attempt["byChapter"] = {};
  for (const s of sections) {
    const cs = { correct: 0, total: 0, title: s.chapter.title };
    for (const u of s.units)
      for (const it of u.items) {
        cs.total++;
        if (answers[it.qid] === it.question.answer) cs.correct++;
      }
    byChapter[s.chapter.id] = cs;
    score.correct += cs.correct;
    score.total += cs.total;
  }
  return { score, byChapter };
}

// ---------- localStorage ----------

const CURRENT_KEY = "ku-ept:current";
const HISTORY_KEY = "ku-ept:history";
const NAME_KEY = "ku-ept:name";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // พื้นที่เต็มหรือเบราว์เซอร์ปิด storage — ข้ามไป
  }
}

export const storage = {
  getCurrent: () => read<InProgress | null>(CURRENT_KEY, null),
  setCurrent: (v: InProgress | null) => write(CURRENT_KEY, v),
  getHistory: () => read<Attempt[]>(HISTORY_KEY, []),
  addAttempt: (a: Attempt) => write(HISTORY_KEY, [a, ...read<Attempt[]>(HISTORY_KEY, [])]),
  removeAttempt: (id: string) =>
    write(HISTORY_KEY, read<Attempt[]>(HISTORY_KEY, []).filter((a) => a.plan.id !== id)),
  clearHistory: () => write(HISTORY_KEY, null),
  /** รวมประวัติจากไฟล์สำรอง (ข้ามรายการที่มีอยู่แล้ว) คืนจำนวนที่เพิ่มเข้ามา */
  importHistory: (list: Attempt[]) => {
    const current = read<Attempt[]>(HISTORY_KEY, []);
    const ids = new Set(current.map((a) => a.plan.id));
    const added = list.filter((a) => a?.plan?.id && a.score && !ids.has(a.plan.id));
    write(HISTORY_KEY, [...current, ...added].sort((a, b) => b.finishedAt - a.finishedAt));
    return added.length;
  },
  getName: () => read<string>(NAME_KEY, ""),
  setName: (n: string) => write(NAME_KEY, n),
};

export function formatDuration(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (x: number) => String(x).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

export function formatDate(ts: number) {
  return new Date(ts).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" });
}

/** เวลาที่ใช้เกินเวลาที่กำหนด (0 ถ้าไม่เกินหรือไม่ได้จำกัดเวลา) */
export function overtimeMs(a: Pick<Attempt, "plan" | "startedAt" | "finishedAt">) {
  if (!a.plan.timeLimitMin) return 0;
  return Math.max(0, a.finishedAt - a.startedAt - a.plan.timeLimitMin * 60_000);
}

export const percent = (s: Score) => (s.total ? Math.round((s.correct / s.total) * 100) : 0);
