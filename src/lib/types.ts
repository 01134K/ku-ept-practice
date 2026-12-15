// โครงสร้างข้อมูลของไฟล์ข้อสอบใน data/chapters/*.json

export type Question = {
  id: string;
  /** โจทย์ ใช้ _____ แทนช่องว่าง (ข้อ cloze ที่ช่องว่างอยู่ในบทความไม่ต้องมี) */
  prompt?: string;
  choices: string[];
  /** เลขตัวเลือกที่ถูก เริ่มนับจาก 1 */
  answer: number;
  explanation: string;
  /** เหตุผลของแต่ละตัวเลือก เรียงตาม choices */
  choiceNotes?: string[];
  tip?: string;
};

export type Passage = {
  id: string;
  title?: string;
  /** false = คงลำดับข้อในบทความไว้ (เหมาะกับ cloze) */
  shuffleQuestions?: boolean;
  numberedParagraphs?: boolean;
  /** ใส่ [[id ของข้อ]] ตรงตำแหน่งช่องว่างของข้อนั้น */
  paragraphs: string[];
  questions: Question[];
};

/** ไฟล์ JSON หนึ่งไฟล์ = ข้อสอบของ 1 พาร์ต จาก 1 ชุด */
export type Chapter = {
  id: string;
  /** รหัสชุดข้อสอบ ไฟล์ที่ set เดียวกันคือชุดเดียวกัน */
  set: string;
  setName?: string;
  /** รหัสพาร์ต เช่น structure / cloze / reading ไฟล์ที่ part เดียวกันจะรวมเป็นบทเดียวกันตอนสอบ */
  part: string;
  order: number;
  title: string;
  titleTh?: string;
  directions?: string;
  directionsTh?: string;
  questions?: Question[];
  passages?: Passage[];
};

/** ข้อมูลของพาร์ต (บท) ที่รวมจากหลายไฟล์ */
export type PartInfo = {
  id: string;
  order: number;
  title: string;
  titleTh?: string;
  directions?: string;
  directionsTh?: string;
  /** จำนวนข้อในข้อสอบจริง */
  realCount?: number;
};

export type SetInfo = {
  id: string;
  name: string;
  /** part id -> จำนวนข้อในชุดนี้ */
  counts: Record<string, number>;
  total: number;
};

/** ข้อสอบหนึ่งรอบที่สุ่มข้อและลำดับแล้ว */
export type ExamPlan = {
  id: string;
  name: string;
  createdAt: number;
  /** ชุดที่เลือก */
  setIds: string[];
  /** part id -> จำนวนข้อที่ขอ */
  counts: Record<string, number>;
  shuffleChoices: boolean;
  timeLimitMin: number;
  sections: {
    part: string;
    units: {
      chapterId: string;
      passageId: string | null;
      items: { qid: string; choiceOrder: number[] }[];
    }[];
  }[];
};

/** คำตอบ: qid -> เลขตัวเลือกเดิมใน JSON (เริ่มจาก 1) */
export type Answers = Record<string, number>;

export type InProgress = {
  plan: ExamPlan;
  answers: Answers;
  startedAt: number;
  /** หมดเวลาแล้วแต่ผู้สอบเลือกทำต่อ */
  overtime?: boolean;
};

export type Score = { correct: number; total: number };

/** ค่าที่ตั้งไว้ในหน้าเริ่มสอบ (จำไว้ใช้ครั้งถัดไป) */
export type StartSettings = {
  setIds: string[];
  counts: Record<string, number>;
  shuffleChoices: boolean;
  timeMode: "none" | "real" | "custom";
  customMin: number;
};

export type Attempt = {
  plan: ExamPlan;
  answers: Answers;
  startedAt: number;
  finishedAt: number;
  score: Score;
  /** part id -> คะแนนของพาร์ตนั้น */
  byChapter: Record<string, Score & { title: string }>;
};
