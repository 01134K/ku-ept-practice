// โครงสร้างข้อมูลของบทเรียนใน data/lessons/*.json

import type { Question } from "./types";

/**
 * หน้าที่หรือชนิดของคำ ใช้ระบายสีในแผนภาพประโยค
 * หน้าที่ในประโยค: S V O C M aux
 * ชนิดของคำ: n pron v adj adv prep conj det
 */
export type Role =
  | "S"
  | "V"
  | "O"
  | "C"
  | "M"
  | "aux"
  | "n"
  | "pron"
  | "v"
  | "adj"
  | "adv"
  | "prep"
  | "conj"
  | "det"
  | "x";

export type SentencePart = { text: string; role?: Role; label?: string };

/** ข้อความในทุก block รองรับ **ตัวหนา**, `ภาษาอังกฤษ` และ \n ขึ้นบรรทัดใหม่ */
export type Block =
  | { type: "p"; text: string }
  | { type: "list"; ordered?: boolean; items: string[] }
  | { type: "terms"; items: { term: string; th: string; meaning: string; example?: string }[] }
  | { type: "compare"; items: { label: string; text: string }[] }
  | { type: "sentence"; parts: SentencePart[]; th?: string; note?: string }
  | { type: "examples"; items: { en: string; th: string; note?: string }[] }
  | { type: "table"; caption?: string; head: string[]; rows: string[][] }
  | { type: "callout"; tone: "key" | "tip" | "warn" | "thai"; title?: string; text: string }
  | { type: "steps"; items: { title: string; text: string }[] };

export type LessonSection = {
  id: string;
  title: string;
  blocks: Block[];
  /** คำถามเช็กความเข้าใจท้ายหัวข้อ ตอบแล้วเห็นเฉลยทันที ไม่นับคะแนน */
  check?: Question[];
};

export type Lesson = {
  /** เช่น "0-01" */
  id: string;
  /** รหัสภาค เช่น "0" */
  part: string;
  /** หน่วยย่อยในภาค เช่น "ชนิดของคำ" */
  unit: string;
  order: number;
  title: string;
  titleEn?: string;
  summary: string;
  minutes: number;
  /** เรียนจบแล้วทำอะไรได้ */
  goals: string[];
  sections: LessonSection[];
  /** สรุปท้ายบท */
  recap: string[];
  quiz: {
    /** จำนวนข้อที่สุ่มมาต่อรอบ */
    pick: number;
    /** ร้อยละที่ถือว่าผ่าน */
    pass: number;
    questions: Question[];
  };
};

/** บทที่วางแผนไว้ (ยังไม่มีไฟล์ก็แสดงเป็น "เร็วๆ นี้") */
export type PlannedLesson = { id: string; title: string; unit?: string };

export type LessonPart = {
  id: string;
  title: string;
  description: string;
  planned: PlannedLesson[];
};

/** ข้อมูลย่อที่หน้ารวมบทใช้ (ไม่ส่งเนื้อหาทั้งหมดไปหน้าเว็บ) */
export type LessonMeta = Pick<Lesson, "id" | "part" | "unit" | "order" | "title" | "titleEn" | "summary" | "minutes"> & {
  available: boolean;
  questionCount: number;
  pass: number;
};

export type LessonAttempt = { at: number; correct: number; total: number; wrong: string[] };

export type LessonProgress = {
  readAt?: number;
  /** id ข้อที่เคยเจอในรอบนี้ของคลัง (ล้างเมื่อเจอครบทุกข้อ) */
  seen: string[];
  attempts: LessonAttempt[];
  /** ร้อยละสูงสุด */
  best: number;
  passedAt?: number;
};

export type LearnProgress = Record<string, LessonProgress>;
