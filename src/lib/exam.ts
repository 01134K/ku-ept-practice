import type {
  Answers,
  Attempt,
  Chapter,
  ExamPlan,
  InProgress,
  PartInfo,
  Passage,
  Question,
  Score,
  SetInfo,
  StartSettings,
} from "./types";

export function shuffled<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const qidOf = (chapterId: string, questionId: string) => `${chapterId}/${questionId}`;

/** จำนวนข้อในข้อสอบ KU-EPT จริง */
export const REAL_COUNTS: Record<string, number> = { structure: 25, cloze: 15, reading: 40 };

export function countQuestions(c: Chapter) {
  return (c.questions?.length ?? 0) + (c.passages ?? []).reduce((n, p) => n + p.questions.length, 0);
}

/** รวมไฟล์เป็นพาร์ต เรียงตาม order (ใช้ชื่อ/คำสั่งจากไฟล์แรกของพาร์ตนั้น) */
export function partsOf(chapters: Chapter[]): PartInfo[] {
  const parts = new Map<string, PartInfo>();
  for (const c of [...chapters].sort((a, b) => a.order - b.order)) {
    if (parts.has(c.part)) continue;
    parts.set(c.part, {
      id: c.part,
      order: c.order,
      title: c.title,
      titleTh: c.titleTh,
      directions: c.directions,
      directionsTh: c.directionsTh,
      realCount: REAL_COUNTS[c.part],
    });
  }
  return [...parts.values()];
}

export function setsOf(chapters: Chapter[]): SetInfo[] {
  const sets = new Map<string, SetInfo>();
  for (const c of chapters) {
    const s = sets.get(c.set) ?? { id: c.set, name: c.setName || c.set, counts: {}, total: 0 };
    const n = countQuestions(c);
    s.counts[c.part] = (s.counts[c.part] ?? 0) + n;
    s.total += n;
    sets.set(c.set, s);
  }
  return [...sets.values()];
}

/** สุ่ม k ตัวจาก arr โดยคงลำดับเดิม */
function sampleInOrder<T>(arr: T[], k: number): T[] {
  const keep = new Set(shuffled(arr.map((_, i) => i)).slice(0, k));
  return arr.filter((_, i) => keep.has(i));
}

/**
 * สร้างข้อสอบหนึ่งรอบ: พาร์ตเรียงตามลำดับเสมอ ภายในพาร์ตสุ่มเลือกข้อจากชุดที่เลือกตามจำนวนที่ขอ
 * แล้วสลับลำดับ ข้อในบทความที่ shuffleQuestions: false (เช่น Cloze) จะคงลำดับตามบทความ
 */
export function buildPlan(
  chapters: Chapter[],
  opts: {
    setIds: string[];
    counts: Record<string, number>;
    name: string;
    shuffleChoices: boolean;
    timeLimitMin: number;
  },
): ExamPlan {
  const item = (c: Chapter, q: Question) => {
    const order = q.choices.map((_, i) => i + 1);
    return { qid: qidOf(c.id, q.id), choiceOrder: opts.shuffleChoices ? shuffled(order) : order };
  };

  const sections: ExamPlan["sections"] = [];
  for (const part of partsOf(chapters)) {
    let remaining = opts.counts[part.id] ?? 0;
    if (remaining <= 0) continue;
    const files = chapters.filter((c) => c.part === part.id && opts.setIds.includes(c.set));
    const pool = files.flatMap((c) => [
      ...(c.questions ?? []).map((q) => ({ c, passage: null as Passage | null, qs: [q] })),
      ...(c.passages ?? []).map((p) => ({ c, passage: p as Passage | null, qs: p.questions })),
    ]);

    const units: ExamPlan["sections"][number]["units"] = [];
    for (const u of shuffled(pool)) {
      if (remaining <= 0) break;
      const fixed = u.passage?.shuffleQuestions === false;
      const qs = fixed ? sampleInOrder(u.qs, remaining) : shuffled(u.qs).slice(0, remaining);
      units.push({ chapterId: u.c.id, passageId: u.passage?.id ?? null, items: qs.map((q) => item(u.c, q)) });
      remaining -= qs.length;
    }
    if (units.length) sections.push({ part: part.id, units });
  }

  return {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    name: opts.name,
    createdAt: Date.now(),
    setIds: opts.setIds,
    counts: opts.counts,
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
  setName: string;
};

export type ResolvedUnit = { passage: Passage | null; items: ResolvedItem[] };

export type ResolvedSection = { part: PartInfo; units: ResolvedUnit[] };

/** แปลงแผนข้อสอบกลับเป็นข้อมูลข้อจริง พร้อมเลขข้อที่แสดงบนจอ (ข้อที่หาไม่เจอจะถูกข้าม) */
export function resolvePlan(plan: ExamPlan, chapters: Chapter[]): ResolvedSection[] {
  const parts = partsOf(chapters);
  let n = 0;
  const out: ResolvedSection[] = [];
  for (const s of plan.sections) {
    // แผนรุ่นแรกเก็บ chapterId ไว้ที่ section แทนที่จะอยู่ใน unit
    const legacyChapterId = (s as { chapterId?: string }).chapterId;
    const partId = s.part ?? chapters.find((c) => c.id === legacyChapterId)?.part;
    const part = parts.find((p) => p.id === partId);
    if (!part) continue;
    const units: ResolvedUnit[] = [];
    for (const u of s.units) {
      const chapter = chapters.find((c) => c.id === (u.chapterId ?? legacyChapterId));
      if (!chapter) continue;
      const passage = u.passageId ? (chapter.passages ?? []).find((p) => p.id === u.passageId) ?? null : null;
      if (u.passageId && !passage) continue;
      const qs = passage ? passage.questions : chapter.questions ?? [];
      const items: ResolvedItem[] = [];
      for (const it of u.items) {
        const qId = it.qid.slice(chapter.id.length + 1);
        const question = qs.find((q) => q.id === qId);
        if (question)
          items.push({
            qid: it.qid,
            number: ++n,
            question,
            choiceOrder: it.choiceOrder,
            setName: chapter.setName || chapter.set,
          });
      }
      if (items.length) units.push({ passage, items });
    }
    if (units.length) out.push({ part, units });
  }
  return out;
}

export function scoreAttempt(sections: ResolvedSection[], answers: Answers) {
  const score: Score = { correct: 0, total: 0 };
  const byChapter: Attempt["byChapter"] = {};
  for (const s of sections) {
    const cs = { correct: 0, total: 0, title: s.part.title };
    for (const u of s.units)
      for (const it of u.items) {
        cs.total++;
        if (answers[it.qid] === it.question.answer) cs.correct++;
      }
    byChapter[s.part.id] = cs;
    score.correct += cs.correct;
    score.total += cs.total;
  }
  return { score, byChapter };
}

// ---------- localStorage ----------

const CURRENT_KEY = "ku-ept:current";
const HISTORY_KEY = "ku-ept:history";
const NAME_KEY = "ku-ept:name";
const SETTINGS_KEY = "ku-ept:settings";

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
  getSettings: () => read<StartSettings | null>(SETTINGS_KEY, null),
  setSettings: (v: StartSettings) => write(SETTINGS_KEY, v),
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
