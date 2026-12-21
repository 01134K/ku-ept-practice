"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, BookOpen, CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { PracticeQuestion } from "@/components/practice-question";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { shuffled } from "@/lib/exam";
import { learnStorage, lessonPercent, pickQuestions } from "@/lib/learn";
import type { Lesson, LessonMeta } from "@/lib/lesson-types";
import type { Question } from "@/lib/types";

type Item = { q: Question; order: number[]; chosen?: number };

export function QuizRunner({
  id,
  title,
  quiz,
  next,
}: {
  id: string;
  title: string;
  quiz: Lesson["quiz"];
  next: LessonMeta | null;
}) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState(false);
  const [round, setRound] = useState(0);

  const start = useCallback(() => {
    const qs = pickQuestions(quiz.questions, learnStorage.get(id), quiz.pick);
    setItems(qs.map((q) => ({ q, order: shuffled(q.choices.map((_, i) => i + 1)) })));
    setIndex(0);
    setRevealed(false);
    setDone(false);
    setRound((r) => r + 1);
  }, [id, quiz]);

  useEffect(() => {
    // สุ่มข้อหลัง mount เท่านั้น เพราะต้องอ่านข้อที่เคยเจอจาก localStorage
    // eslint-disable-next-line react-hooks/set-state-in-effect
    start();
  }, [start]);

  if (!items) return <main className="mx-auto w-full max-w-3xl px-4 py-10 text-muted-foreground">กำลังเตรียมข้อสอบ…</main>;

  const item = items[index];
  const correct = items.filter((it) => it.chosen === it.q.answer).length;

  function choose(c: number) {
    setItems((its) => its!.map((it, i) => (i === index ? { ...it, chosen: c } : it)));
  }

  function nextQuestion() {
    if (index < items!.length - 1) {
      setIndex(index + 1);
      setRevealed(false);
      window.scrollTo({ top: 0 });
      return;
    }
    learnStorage.markRead(id);
    learnStorage.addAttempt(
      id,
      {
        correct,
        total: items!.length,
        wrong: items!.filter((it) => it.chosen !== it.q.answer).map((it) => it.q.id),
      },
      items!.map((it) => it.q.id),
      quiz.questions.map((q) => q.id),
      quiz.pass,
    );
    setDone(true);
    window.scrollTo({ top: 0 });
  }

  if (done) {
    const pct = lessonPercent({ correct, total: items.length });
    const passed = pct >= quiz.pass;
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-10">
        <Card className={`items-center gap-3 p-6 text-center ${passed ? "border-ok/50" : "border-bad/40"}`}>
          {passed ? <CheckCircle2 className="size-12 text-ok" /> : <XCircle className="size-12 text-bad" />}
          <p className="text-sm text-muted-foreground">
            แบบทดสอบบท {id} {title}
          </p>
          <p className={`text-5xl font-bold tabular-nums ${passed ? "text-ok" : "text-bad"}`}>{pct}%</p>
          <p className="text-lg">
            ถูก {correct} จาก {items.length} ข้อ ·{" "}
            {passed ? "ผ่านแล้ว เก่งมาก!" : `ต้องได้ ${quiz.pass}% ขึ้นไป ลองอ่านทวนแล้วทำใหม่นะ`}
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button size="lg" variant={passed ? "outline" : "default"} onClick={start}>
              <RotateCcw /> ทำใหม่ (สุ่มข้อใหม่)
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href={`/learn/${id}/`} className="no-underline!">
                <BookOpen /> กลับไปอ่านบทเรียน
              </Link>
            </Button>
            {passed && next && (
              <Button size="lg" asChild>
                <Link href={`/learn/${next.id}/`} className="no-underline!">
                  บทถัดไป <ArrowRight />
                </Link>
              </Button>
            )}
          </div>
        </Card>

        <h2 className="mt-10 mb-3 text-xl font-semibold">ทวนทุกข้อ</h2>
        <div className="space-y-4">
          {items.map((it, i) => (
            <Card key={`${round}-${it.q.id}`} className="p-5">
              <PracticeQuestion
                question={it.q}
                number={i + 1}
                choiceOrder={it.order}
                chosen={it.chosen}
                onChoose={() => {}}
                revealed
                name={`review-${it.q.id}`}
              />
            </Card>
          ))}
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-10">
      <div className="mb-4 flex items-center justify-between gap-3 text-sm text-muted-foreground">
        <Link href={`/learn/${id}/`}>← บท {id}</Link>
        <span className="tabular-nums">
          ข้อ {index + 1}/{items.length} · ถูกแล้ว {items.slice(0, index + (revealed ? 1 : 0)).filter((it) => it.chosen === it.q.answer).length}
        </span>
      </div>
      <Progress value={((index + (revealed ? 1 : 0)) / items.length) * 100} className="mb-6" />

      <Card className="p-5">
        <PracticeQuestion
          key={`${round}-${item.q.id}`}
          question={item.q}
          number={index + 1}
          choiceOrder={item.order}
          chosen={item.chosen}
          onChoose={choose}
          revealed={revealed}
          name={`quiz-${item.q.id}`}
        />
      </Card>

      <div className="mt-4 flex justify-end">
        {!revealed ? (
          <Button size="lg" className="h-11 px-6 text-base" disabled={item.chosen === undefined} onClick={() => setRevealed(true)}>
            ตรวจคำตอบ
          </Button>
        ) : (
          <Button size="lg" className="h-11 px-6 text-base" onClick={nextQuestion}>
            {index < items.length - 1 ? "ข้อต่อไป" : "ดูผลรวม"} <ArrowRight />
          </Button>
        )}
      </div>
    </main>
  );
}
