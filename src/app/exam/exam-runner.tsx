"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlarmClock, Send, Timer, TimerOff } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { PassageView } from "@/components/passage";
import { Prompt } from "@/components/text";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { formatDuration, resolvePlan, scoreAttempt, storage, type ResolvedItem } from "@/lib/exam";
import type { Answers, Chapter, InProgress } from "@/lib/types";

export function ExamRunner({ chapters }: { chapters: Chapter[] }) {
  const router = useRouter();
  const [state, setState] = useState<InProgress | null | undefined>(undefined);
  const [now, setNow] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submitted = useRef(false);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setState(storage.getCurrent());
    setNow(Date.now());
    /* eslint-enable react-hooks/set-state-in-effect */
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const sections = useMemo(() => (state ? resolvePlan(state.plan, chapters) : []), [state, chapters]);
  const items = useMemo(() => sections.flatMap((s) => s.units.flatMap((u) => u.items)), [sections]);

  const update = useCallback((fn: (s: InProgress) => InProgress) => {
    setState((s) => {
      if (!s) return s;
      const next = fn(s);
      storage.setCurrent(next);
      return next;
    });
  }, []);

  const answer = useCallback(
    (qid: string, choice: number) => update((s) => ({ ...s, answers: { ...s.answers, [qid]: choice } })),
    [update],
  );

  const submit = useCallback(
    (answers: Answers) => {
      if (!state || submitted.current) return;
      submitted.current = true;
      setSubmitting(true);
      const { score, byChapter } = scoreAttempt(sections, answers);
      storage.addAttempt({
        plan: state.plan,
        answers,
        startedAt: state.startedAt,
        finishedAt: Date.now(),
        score,
        byChapter,
      });
      storage.setCurrent(null);
      router.push(`/result?id=${state.plan.id}`);
    },
    [state, sections, router],
  );

  if (state === undefined) return <p className="p-8 text-center text-muted-foreground">กำลังโหลด…</p>;

  if (state === null)
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-lg">ยังไม่ได้เริ่มชุดข้อสอบ</p>
        <Button asChild size="lg" className="mt-4">
          <Link href="/">ไปหน้าเริ่มสอบ</Link>
        </Button>
      </main>
    );

  const limitMs = state.plan.timeLimitMin * 60_000;
  const elapsed = Math.max(0, now - state.startedAt);
  const timeUp = limitMs > 0 && elapsed >= limitMs;
  const answeredCount = items.filter((it) => state.answers[it.qid] !== undefined).length;
  const unanswered = items.length - answeredCount;

  let clock: { text: string; tone: string; label: string; icon: typeof Timer };
  if (!limitMs) clock = { text: formatDuration(elapsed), tone: "bg-muted", label: "เวลาที่ใช้ไป", icon: Timer };
  else if (!timeUp)
    clock = {
      text: formatDuration(limitMs - elapsed),
      tone: limitMs - elapsed < 5 * 60_000 ? "bg-bad-soft text-bad" : "bg-muted",
      label: "เวลาที่เหลือ",
      icon: Timer,
    };
  else
    clock = {
      text: `+${formatDuration(elapsed - limitMs)}`,
      tone: "bg-bad-soft text-bad",
      label: "เกินเวลา",
      icon: TimerOff,
    };
  const ClockIcon = clock.icon;

  return (
    <>
      <header className="sticky top-0 z-20 border-b bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link href="/" className="hidden text-sm font-semibold text-primary sm:block">
            KU-EPT
          </Link>
          <div className="flex-1">
            <div className="flex items-baseline gap-2 text-sm">
              <span className="font-semibold tabular-nums">
                {answeredCount}/{items.length}
              </span>
              <span className="text-muted-foreground">ข้อที่ตอบแล้ว</span>
            </div>
            <Progress value={items.length ? (answeredCount / items.length) * 100 : 0} className="mt-1" />
          </div>
          <div className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${clock.tone}`} title={clock.label}>
            <ClockIcon className="size-4" />
            <span className="font-semibold tabular-nums">{clock.text}</span>
            <span className="hidden text-xs sm:inline">{clock.label}</span>
          </div>
          <Button size="lg" onClick={() => setConfirmOpen(true)}>
            <Send /> ส่งคำตอบ
          </Button>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-6 lg:grid-cols-[1fr_15rem]">
        <main className="min-w-0 space-y-12">
          {sections.map((s) => (
            <section key={s.chapter.id}>
              <div className="mb-5 border-l-4 border-primary pl-4">
                <h2 className="text-2xl font-bold">{s.chapter.title}</h2>
                {s.chapter.titleTh && <p className="text-muted-foreground">{s.chapter.titleTh}</p>}
                {s.chapter.directions && (
                  <p className="mt-2 text-sm">
                    <strong>Directions:</strong> {s.chapter.directions}
                    {s.chapter.directionsTh && (
                      <span className="block text-muted-foreground">{s.chapter.directionsTh}</span>
                    )}
                  </p>
                )}
              </div>
              <div className="space-y-6">
                {s.units.map((u, i) =>
                  u.passage ? (
                    <div key={u.passage.id} className="grid gap-4 xl:grid-cols-2 xl:items-start">
                      <div className="xl:sticky xl:top-24 xl:max-h-[calc(100vh-7rem)] xl:overflow-y-auto">
                        <PassageView
                          passage={u.passage}
                          numberOf={Object.fromEntries(u.items.map((it) => [it.question.id, it.number]))}
                          stateOf={(id) =>
                            state.answers[u.items.find((it) => it.question.id === id)!.qid] !== undefined
                              ? "answered"
                              : "empty"
                          }
                        />
                      </div>
                      <div className="space-y-4">
                        {u.items.map((it) => (
                          <QuestionCard key={it.qid} item={it} chosen={state.answers[it.qid]} onChoose={answer} />
                        ))}
                      </div>
                    </div>
                  ) : (
                    u.items.map((it) => (
                      <QuestionCard key={`${i}-${it.qid}`} item={it} chosen={state.answers[it.qid]} onChoose={answer} />
                    ))
                  ),
                )}
              </div>
            </section>
          ))}

          <Card className="items-center p-6 text-center text-base">
            <p className="text-muted-foreground">
              ตอบแล้ว {answeredCount} จาก {items.length} ข้อ
            </p>
            <Button size="lg" className="h-11 px-6 text-base" onClick={() => setConfirmOpen(true)}>
              <Send /> ส่งคำตอบและดูเฉลย
            </Button>
          </Card>
        </main>

        <aside className="hidden lg:block">
          <Card className="sticky top-24 gap-4 p-4">
            {sections.map((s) => (
              <div key={s.chapter.id}>
                <p className="mb-2 text-xs font-semibold text-muted-foreground">{s.chapter.title}</p>
                <div className="grid grid-cols-5 gap-1.5">
                  {s.units
                    .flatMap((u) => u.items)
                    .map((it) => (
                      <Button
                        key={it.qid}
                        asChild
                        size="sm"
                        variant={state.answers[it.qid] !== undefined ? "default" : "outline"}
                        className="tabular-nums"
                      >
                        <a href={`#q-${it.number}`}>{it.number}</a>
                      </Button>
                    ))}
                </div>
              </div>
            ))}
          </Card>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        icon={<Send className="text-primary" />}
        title="ส่งคำตอบ?"
        description={
          unanswered
            ? `ยังไม่ได้ตอบอีก ${unanswered} ข้อ ข้อที่ไม่ได้ตอบจะนับเป็นผิด`
            : `ตอบครบทั้ง ${items.length} ข้อแล้ว ส่งเพื่อดูคะแนนและเฉลย`
        }
        cancelLabel="กลับไปทำต่อ"
        confirmLabel="ส่งคำตอบ"
        onConfirm={() => submit(state.answers)}
      />

      {/* หมดเวลา: ให้ผู้สอบเลือกเองว่าจะส่งเลยหรือทำต่อ (จับเวลาเกินต่อไป) */}
      <AlertDialog open={timeUp && !state.overtime && !submitting}>
        <AlertDialogContent onEscapeKeyDown={(e) => e.preventDefault()}>
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-bad-soft text-bad">
              <AlarmClock />
            </AlertDialogMedia>
            <AlertDialogTitle className="text-lg font-semibold">หมดเวลาแล้ว</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              ครบ {state.plan.timeLimitMin} นาทีแล้ว ตอบไป {answeredCount}/{items.length} ข้อ
              <br />
              ถ้าอยากทำให้เสร็จ เลือก “ทำต่อ” ได้ ระบบจะจับเวลาต่อ และบันทึกไว้ว่าใช้เวลาเกินไปเท่าไร
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              size="lg"
              variant="outline"
              onClick={() => update((s) => ({ ...s, overtime: true }))}
            >
              <Timer /> ทำต่อ (จับเวลาต่อ)
            </AlertDialogAction>
            <AlertDialogAction size="lg" onClick={() => submit(state.answers)}>
              <Send /> ส่งคำตอบเลย
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function QuestionCard({
  item,
  chosen,
  onChoose,
}: {
  item: ResolvedItem;
  chosen: number | undefined;
  onChoose: (qid: string, choice: number) => void;
}) {
  const { question: q } = item;
  return (
    <Card id={`q-${item.number}`} className="gap-4 p-5 text-base">
      <div className="flex gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-sm font-bold tabular-nums">
          {item.number}
        </span>
        <div className="flex-1 pt-0.5">
          {q.prompt ? (
            <Prompt text={q.prompt} />
          ) : (
            <span className="text-muted-foreground">เลือกคำตอบสำหรับช่องว่าง ({item.number})</span>
          )}
        </div>
      </div>
      <RadioGroup
        value={chosen !== undefined ? String(chosen) : ""}
        onValueChange={(v) => onChoose(item.qid, Number(v))}
        className="gap-2 sm:pl-11"
        aria-label={`ตัวเลือกข้อ ${item.number}`}
      >
        {item.choiceOrder.map((orig, i) => {
          const id = `${item.qid}-${orig}`;
          return (
            <Label
              key={orig}
              htmlFor={id}
              className="flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-base font-normal transition-colors hover:bg-muted/60 has-data-[state=checked]:border-primary has-data-[state=checked]:bg-brand-soft"
            >
              <RadioGroupItem id={id} value={String(orig)} />
              <span className="w-4 text-sm font-semibold text-muted-foreground tabular-nums">{i + 1}.</span>
              <span className="flex-1">{q.choices[orig - 1]}</span>
            </Label>
          );
        })}
      </RadioGroup>
    </Card>
  );
}
