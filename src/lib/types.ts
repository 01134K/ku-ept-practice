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

export type Chapter = {
  id: string;
  order: number;
  title: string;
  titleTh?: string;
  source?: string;
  directions?: string;
  directionsTh?: string;
  /** false = ไม่สลับลำดับข้อในบทนี้ */
  shuffle?: boolean;
  questions?: Question[];
  passages?: Passage[];
};

export type ChapterSummary = {
  id: string;
  title: string;
  titleTh?: string;
  source?: string;
  questionCount: number;
  file: string;
};

/** ข้อสอบหนึ่งชุดที่สุ่มลำดับแล้ว */
export type ExamPlan = {
  id: string;
  name: string;
  createdAt: number;
  chapterIds: string[];
  shuffleChoices: boolean;
  timeLimitMin: number;
  sections: {
    chapterId: string;
    units: {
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

export type Attempt = {
  plan: ExamPlan;
  answers: Answers;
  startedAt: number;
  finishedAt: number;
  score: Score;
  byChapter: Record<string, Score & { title: string }>;
};
