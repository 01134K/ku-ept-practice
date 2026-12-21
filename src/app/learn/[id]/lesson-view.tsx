"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpenCheck, CheckCircle2, Clock, ListChecks, PlayCircle, Target } from "lucide-react";
import { LessonBlock } from "@/components/lesson-blocks";
import { PracticeQuestion } from "@/components/practice-question";
import { inline } from "@/components/text";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { learnStorage } from "@/lib/learn";
import type { Lesson, LessonMeta, LessonProgress } from "@/lib/lesson-types";
import type { Question } from "@/lib/types";

export function LessonView({
  lesson: l,
  partTitle,
  prev,
  next,
}: {
  lesson: Lesson;
  partTitle: string;
  prev: LessonMeta | null;
  next: LessonMeta | null;
}) {
  const [progress, setProgress] = useState<LessonProgress | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProgress(learnStorage.get(l.id));
  }, [l.id]);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 text-[17px] sm:py-10">
      <header className="mb-6">
        <Link href="/" className="text-sm text-muted-foreground">
          ← บทเรียนทั้งหมด
        </Link>
        <p className="mt-3 text-sm font-medium text-primary">
          ภาค {l.part} {partTitle} · {l.unit}
        </p>
        <h1 className="mt-1 text-3xl font-bold">
          <span className="mr-2 text-muted-foreground tabular-nums">{l.id}</span>
          {l.title}
        </h1>
        {l.titleEn && <p className="mt-1 text-lg text-muted-foreground">{l.titleEn}</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge variant="outline">
            <Clock /> อ่านประมาณ {l.minutes} นาที
          </Badge>
          <Badge variant="outline">
            <ListChecks /> แบบทดสอบ {l.quiz.pick} ข้อ (คลัง {l.quiz.questions.length} ข้อ)
          </Badge>
          {progress?.passedAt && (
            <Badge className="bg-ok-soft text-ok">
              <CheckCircle2 /> ผ่านแล้ว · ดีสุด {progress.best}%
            </Badge>
          )}
        </div>
      </header>

      {l.goals.length > 0 && (
        <Card className="mb-6 gap-2 p-5">
          <p className="flex items-center gap-2 font-semibold">
            <Target className="size-5 text-primary" />
            เรียนบทนี้จบแล้วจะ…
          </p>
          <ul className="list-disc space-y-1 pl-6">
            {l.goals.map((g, i) => (
              <li key={i}>{inline(g)}</li>
            ))}
          </ul>
        </Card>
      )}

      <nav aria-label="หัวข้อในบทนี้" className="mb-8 rounded-xl border bg-card p-4">
        <p className="mb-2 text-sm font-semibold text-muted-foreground">หัวข้อในบทนี้</p>
        <ol className="space-y-1">
          {l.sections.map((s, i) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="text-foreground no-underline! hover:text-primary">
                <span className="mr-2 text-muted-foreground tabular-nums">{i + 1}.</span>
                {s.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="space-y-12">
        {l.sections.map((s, i) => (
          <section key={s.id} id={s.id} className="space-y-4">
            <h2 className="flex gap-2 text-2xl font-bold">
              <span className="text-primary tabular-nums">{i + 1}.</span>
              {s.title}
            </h2>
            {s.blocks.map((b, j) => (
              <LessonBlock key={j} block={b} />
            ))}
            {s.check?.map((q) => (
              <CheckCard key={q.id} question={q} />
            ))}
          </section>
        ))}
      </div>

      {l.recap.length > 0 && (
        <Card className="mt-12 gap-2 border-primary/40 bg-brand-soft p-5">
          <p className="flex items-center gap-2 text-lg font-semibold">
            <BookOpenCheck className="size-5 text-primary" />
            สรุปบทนี้
          </p>
          <ul className="list-disc space-y-1 pl-6">
            {l.recap.map((r, i) => (
              <li key={i}>{inline(r)}</li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="mt-6 gap-3 p-5">
        <p className="text-lg font-semibold">แบบทดสอบท้ายบท</p>
        <p className="text-muted-foreground">
          สุ่ม {l.quiz.pick} ข้อจากคลัง {l.quiz.questions.length} ข้อ ต้องได้ {l.quiz.pass}% ขึ้นไปถึงจะผ่าน
          ทำซ้ำได้ไม่จำกัด ครั้งต่อไปจะได้ข้อที่ยังไม่เคยเจอก่อน
        </p>
        {progress && progress.attempts.length > 0 && (
          <p className="text-sm">
            ทำไปแล้ว {progress.attempts.length} ครั้ง · ดีสุด {progress.best}%
          </p>
        )}
        <Button asChild size="lg" className="h-11 self-start text-base">
          <Link href={`/learn/${l.id}/quiz/`} className="no-underline!" onClick={() => learnStorage.markRead(l.id)}>
            <PlayCircle className="size-5!" />
            ทำแบบทดสอบ
          </Link>
        </Button>
      </Card>

      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        {prev ? (
          <Button asChild variant="outline" className="h-auto justify-start py-3 text-left whitespace-normal">
            <Link href={`/learn/${prev.id}/`} className="no-underline!">
              <ArrowLeft />
              <span>
                <span className="block text-xs text-muted-foreground">บทก่อนหน้า</span>
                {prev.id} {prev.title}
              </span>
            </Link>
          </Button>
        ) : (
          <span />
        )}
        {next && (
          <Button asChild variant="outline" className="h-auto justify-end py-3 text-right whitespace-normal">
            <Link href={`/learn/${next.id}/`} className="no-underline!">
              <span>
                <span className="block text-xs text-muted-foreground">บทถัดไป</span>
                {next.id} {next.title}
              </span>
              <ArrowRight />
            </Link>
          </Button>
        )}
      </div>
    </main>
  );
}

/** คำถามเช็กความเข้าใจระหว่างบท ตอบแล้วเห็นเฉลยทันที */
function CheckCard({ question }: { question: Question }) {
  const [chosen, setChosen] = useState<number>();
  const [revealed, setRevealed] = useState(false);
  const order = question.choices.map((_, i) => i + 1);
  return (
    <Card className="gap-3 border-dashed p-4 sm:p-5">
      <p className="text-sm font-semibold text-primary">เช็กความเข้าใจ</p>
      <PracticeQuestion
        question={question}
        choiceOrder={order}
        chosen={chosen}
        onChoose={setChosen}
        revealed={revealed}
        name={`check-${question.id}`}
      />
      <div className="flex gap-2">
        {!revealed ? (
          <Button disabled={chosen === undefined} onClick={() => setRevealed(true)}>
            ตรวจคำตอบ
          </Button>
        ) : (
          <Button
            variant="outline"
            onClick={() => {
              setChosen(undefined);
              setRevealed(false);
            }}
          >
            ลองใหม่
          </Button>
        )}
      </div>
    </Card>
  );
}
