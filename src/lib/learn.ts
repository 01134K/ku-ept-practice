import { shuffled, storage } from "./exam";
import type { LearnProgress, LessonAttempt, LessonProgress } from "./lesson-types";
import type { Attempt, Question } from "./types";

const LEARN_KEY = "ku-ept:learn";

const empty = (): LessonProgress => ({ seen: [], attempts: [], best: 0 });

function readAll(): LearnProgress {
  try {
    const raw = localStorage.getItem(LEARN_KEY);
    return raw ? (JSON.parse(raw) as LearnProgress) : {};
  } catch {
    return {};
  }
}

function writeAll(v: LearnProgress) {
  try {
    localStorage.setItem(LEARN_KEY, JSON.stringify(v));
  } catch {
    // พื้นที่เต็มหรือเบราว์เซอร์ปิด storage — ข้ามไป
  }
}

function update(id: string, fn: (p: LessonProgress) => LessonProgress) {
  const all = readAll();
  all[id] = fn(all[id] ?? empty());
  writeAll(all);
  return all[id];
}

export const learnStorage = {
  getAll: readAll,
  get: (id: string) => readAll()[id] ?? empty(),
  markRead: (id: string) => update(id, (p) => ({ ...p, readAt: p.readAt ?? Date.now() })),
  /** บันทึกผลแบบทดสอบหนึ่งรอบ และจำว่าข้อไหนเคยเจอแล้ว */
  addAttempt: (id: string, result: Omit<LessonAttempt, "at">, shownIds: string[], poolIds: string[], pass: number) =>
    update(id, (p) => {
      const a: LessonAttempt = { ...result, at: Date.now() };
      const pct = a.total ? Math.round((a.correct / a.total) * 100) : 0;
      let seen = [...new Set([...p.seen, ...shownIds])].filter((x) => poolIds.includes(x));
      if (seen.length >= poolIds.length) seen = [];
      return {
        ...p,
        seen,
        attempts: [a, ...p.attempts].slice(0, 50),
        best: Math.max(p.best, pct),
        passedAt: p.passedAt ?? (pct >= pass ? a.at : undefined),
      };
    }),
  reset: (id: string) => {
    const all = readAll();
    delete all[id];
    writeAll(all);
  },
  clear: () => writeAll({}),
  /** รวมผลจากไฟล์สำรอง: ต่อบท เก็บประวัติรวมกันโดยไม่ซ้ำ */
  merge: (incoming: LearnProgress) => {
    const all = readAll();
    let n = 0;
    for (const [id, p] of Object.entries(incoming ?? {})) {
      if (!p || !Array.isArray(p.attempts)) continue;
      const cur = all[id] ?? empty();
      const times = new Set(cur.attempts.map((a) => a.at));
      const added = p.attempts.filter((a) => !times.has(a.at));
      if (!added.length && (cur.readAt || !p.readAt)) continue;
      n++;
      all[id] = {
        readAt: cur.readAt ?? p.readAt,
        seen: cur.seen.length ? cur.seen : p.seen ?? [],
        attempts: [...cur.attempts, ...added].sort((a, b) => b.at - a.at).slice(0, 50),
        best: Math.max(cur.best, p.best ?? 0),
        passedAt: [cur.passedAt, p.passedAt].filter(Boolean).sort()[0],
      };
    }
    writeAll(all);
    return n;
  },
};

/**
 * เลือกข้อสำหรับแบบทดสอบหนึ่งรอบ: เอาข้อที่ยังไม่เคยเจอก่อน
 * ถ้าไม่พอ เติมด้วยข้อที่เคยทำผิดล่าสุด แล้วจึงข้อที่เคยเจอแล้ว
 */
export function pickQuestions(pool: Question[], progress: LessonProgress, n: number): Question[] {
  const seen = new Set(progress.seen);
  const lastWrong = new Set(progress.attempts[0]?.wrong ?? []);
  const fresh = shuffled(pool.filter((q) => !seen.has(q.id)));
  const wrong = shuffled(pool.filter((q) => seen.has(q.id) && lastWrong.has(q.id)));
  const rest = shuffled(pool.filter((q) => seen.has(q.id) && !lastWrong.has(q.id)));
  return [...fresh, ...wrong, ...rest].slice(0, Math.min(n, pool.length));
}

export const lessonPercent = (a: Pick<LessonAttempt, "correct" | "total">) =>
  a.total ? Math.round((a.correct / a.total) * 100) : 0;

// ---------- ไฟล์สำรองรวม (ผลเรียน + ผลสอบ) ----------

type Backup = { app: "ku-ept"; version: 2; exportedAt: number; learn: LearnProgress; exams: Attempt[] };

export function downloadBackup() {
  const data: Backup = {
    app: "ku-ept",
    version: 2,
    exportedAt: Date.now(),
    learn: learnStorage.getAll(),
    exams: storage.getHistory(),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `ku-ept-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

/** รับทั้งไฟล์รูปแบบใหม่ และไฟล์สำรองคะแนนสอบรุ่นเก่า (array ของผลสอบ) */
export async function importBackup(file: File) {
  const data = JSON.parse(await file.text());
  if (Array.isArray(data)) return { lessons: 0, exams: storage.importHistory(data) };
  if (data?.app !== "ku-ept") throw new Error("not a backup");
  return {
    lessons: learnStorage.merge(data.learn ?? {}),
    exams: storage.importHistory(Array.isArray(data.exams) ? data.exams : []),
  };
}
