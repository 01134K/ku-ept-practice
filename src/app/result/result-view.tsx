"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, ChevronRight, Lightbulb, ListChecks, RotateCcw, TimerOff, X } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { PassageView } from "@/components/passage";
import { Prompt, RichText } from "@/components/text";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  buildPlan,
  formatDate,
  formatDuration,
  overtimeMs,
  partsOf,
  percent,
  resolvePlan,
  setsOf,
  storage,
  type ResolvedItem,
} from "@/lib/exam";
import type { Attempt, Chapter } from "@/lib/types";

type Filter = "all" | "wrong" | "right";

export function ResultView({ chapters }: { chapters: Chapter[] }) {
  const router = useRouter();
  const [attempt, setAttempt] = useState<Attempt | null | undefined>(undefined);
  const [filter, setFilter] = useState<Filter>("all");
  const [confirmRetry, setConfirmRetry] = useState(false);

  useEffect(() => {
    // อ่าน id จาก URL ฝั่ง client (ผลสอบเก็บอยู่ใน localStorage)
    const id = new URLSearchParams(window.location.search).get("id");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAttempt(storage.getHistory().find((a) => a.plan.id === id) ?? null);
  }, []);

  const sections = useMemo(() => (attempt ? resolvePlan(attempt.plan, chapters) : []), [attempt, chapters]);

  if (attempt === undefined) return <p className="p-8 text-center text-muted-foreground">กำลังโหลด…</p>;
  if (attempt === null)
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-lg">ไม่พบผลสอบนี้ในเครื่อง</p>
        <p className="mt-1 text-sm text-muted-foreground">
          ผลสอบเก็บในเบราว์เซอร์ของเครื่องที่ใช้ทำเท่านั้น อาจถูกลบไปแล้วหรือเปิดจากเครื่องอื่น
        </p>
        <Button asChild size="lg" className="mt-4">
          <Link href="/mock/">กลับหน้าแรก</Link>
        </Button>
      </main>
    );

  const p = percent(attempt.score);
  const over = overtimeMs(attempt);
  const isRight = (it: ResolvedItem) => attempt.answers[it.qid] === it.question.answer;
  const visible = (it: ResolvedItem) => filter === "all" || (filter === "right" ? isRight(it) : !isRight(it));
  const wrongCount = attempt.score.total - attempt.score.correct;

  function retry() {
    const prev = attempt!.plan;
    const plan = buildPlan(chapters, {
      // ผลสอบรุ่นแรกไม่ได้เก็บ setIds/counts ไว้ — ใช้ทุกชุด ทุกข้อแทน
      setIds: prev.setIds ?? setsOf(chapters).map((s) => s.id),
      counts: prev.counts ?? Object.fromEntries(partsOf(chapters).map((p) => [p.id, 9999])),
      name: attempt!.plan.name,
      shuffleChoices: attempt!.plan.shuffleChoices,
      timeLimitMin: attempt!.plan.timeLimitMin,
    });
    storage.setCurrent({ plan, answers: {}, startedAt: Date.now() });
    router.push("/exam/");
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <Button asChild variant="ghost" className="-ml-2.5 text-primary">
        <Link href="/mock/">
          <ArrowLeft /> หน้าแรก
        </Link>
      </Button>

      <Card className="mt-3 gap-0 py-0">
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
          <div
            className={`grid size-28 shrink-0 place-items-center rounded-2xl ${
              p >= 60 ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad"
            }`}
          >
            <div className="text-center">
              <div className="text-3xl font-bold tabular-nums">{p}%</div>
              <div className="text-sm font-medium tabular-nums">
                {attempt.score.correct}/{attempt.score.total} ข้อ
              </div>
            </div>
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold">ผลการสอบ{attempt.plan.name && ` — ${attempt.plan.name}`}</h1>
            <p className="flex flex-wrap items-center gap-x-2 text-muted-foreground">
              {formatDate(attempt.finishedAt)} · ใช้เวลา {formatDuration(attempt.finishedAt - attempt.startedAt)}
              {attempt.plan.timeLimitMin > 0 && ` (กำหนด ${attempt.plan.timeLimitMin} นาที)`}
              {over > 0 && (
                <Badge variant="outline" className="border-warn/50 text-warn">
                  <TimerOff /> เกินเวลา {formatDuration(over)}
                </Badge>
              )}
            </p>
            <div className="mt-3 space-y-2">
              {Object.entries(attempt.byChapter).map(([id, c]) => (
                <div key={id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-sm">
                  <span>{c.title}</span>
                  <span className="font-semibold tabular-nums">
                    {c.correct}/{c.total}
                  </span>
                  <Progress value={percent(c)} className="col-span-2" />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 border-t bg-muted/40 px-5 py-4">
          <Button
            size="lg"
            onClick={() => (storage.getCurrent() ? setConfirmRetry(true) : retry())}
          >
            <RotateCcw /> ทำชุดนี้อีกครั้ง (สลับข้อใหม่)
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/mock/">
              <ListChecks /> เลือกบทใหม่
            </Link>
          </Button>
        </div>
      </Card>

      <div className="sticky top-0 z-10 -mx-4 mt-8 flex flex-wrap items-center gap-2 bg-background/95 px-4 py-3 backdrop-blur">
        <h2 className="mr-auto text-xl font-semibold">เฉลยและเหตุผล</h2>
        <ToggleGroup
          type="single"
          variant="outline"
          value={filter}
          onValueChange={(v) => v && setFilter(v as Filter)}
        >
          <ToggleGroupItem value="all" className="px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
            ทั้งหมด {attempt.score.total}
          </ToggleGroupItem>
          <ToggleGroupItem value="wrong" className="px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
            ข้อที่ผิด {wrongCount}
          </ToggleGroupItem>
          <ToggleGroupItem value="right" className="px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
            ข้อที่ถูก {attempt.score.correct}
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      <div className="mt-4 space-y-10">
        {sections.map((s) => {
          const units = s.units.filter((u) => u.items.some(visible));
          if (!units.length) return null;
          return (
            <section key={s.part.id}>
              <h3 className="mb-4 border-l-4 border-primary pl-3 text-lg font-bold">{s.part.title}</h3>
              <div className="space-y-6">
                {units.map((u, i) => (
                  <div key={u.passage?.id ?? i} className="space-y-4">
                    {u.passage && (
                      <details className="group" open>
                        <summary className="flex cursor-pointer list-none items-center gap-1 text-sm font-medium text-primary">
                          <ChevronRight className="size-4 transition-transform group-open:rotate-90" />
                          บทความ{u.passage.title ? `: ${u.passage.title}` : ""}
                        </summary>
                        <div className="mt-2">
                          <PassageView
                            passage={u.passage}
                            numberOf={Object.fromEntries(u.items.map((it) => [it.question.id, it.number]))}
                            stateOf={(id) => (isRight(u.items.find((it) => it.question.id === id)!) ? "ok" : "bad")}
                          />
                        </div>
                      </details>
                    )}
                    {u.items.filter(visible).map((it) => (
                      <ReviewCard key={it.qid} item={it} chosen={attempt.answers[it.qid]} />
                    ))}
                  </div>
                ))}
              </div>
            </section>
          );
        })}
        {sections.every((s) => s.units.every((u) => !u.items.some(visible))) && (
          <p className="rounded-2xl border border-dashed p-6 text-center text-muted-foreground">
            {filter === "wrong" ? "ไม่มีข้อที่ผิดเลย เก่งมาก!" : "ไม่มีข้อในหมวดนี้"}
          </p>
        )}
      </div>

      <ConfirmDialog
        open={confirmRetry}
        onOpenChange={setConfirmRetry}
        icon={<RotateCcw />}
        title="เริ่มชุดใหม่เลยไหม?"
        description="ยังมีข้อสอบที่ทำค้างไว้อยู่ ถ้าเริ่มชุดใหม่ ชุดเดิมจะถูกทิ้งโดยไม่บันทึกคะแนน"
        confirmLabel="ทิ้งชุดเดิมแล้วเริ่มใหม่"
        destructive
        onConfirm={retry}
      />
    </main>
  );
}

function ReviewCard({ item, chosen }: { item: ResolvedItem; chosen: number | undefined }) {
  const q = item.question;
  const right = chosen === q.answer;
  const status = chosen === undefined ? "ไม่ได้ตอบ" : right ? "ถูก" : "ผิด";

  return (
    <Card id={`q-${item.number}`} className={`gap-4 p-5 text-base ${right ? "" : "ring-bad/40"}`}>
      <div className="flex gap-3">
        <span
          className={`grid size-8 shrink-0 place-items-center rounded-lg text-sm font-bold tabular-nums ${
            right ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad"
          }`}
        >
          {item.number}
        </span>
        <div className="flex-1 pt-0.5">
          {q.prompt ? <Prompt text={q.prompt} /> : <span className="text-muted-foreground">ช่องว่าง ({item.number})</span>}
        </div>
        <Badge variant="outline" className="hidden text-muted-foreground sm:inline-flex">
          {item.setName}
        </Badge>
        <Badge className={right ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad"}>
          {right ? <Check /> : <X />}
          {status}
        </Badge>
      </div>

      <ul className="grid gap-2 sm:pl-11">
        {item.choiceOrder.map((orig, i) => {
          const isAnswer = orig === q.answer;
          const isChosen = orig === chosen;
          const tone = isAnswer ? "border-ok bg-ok-soft" : isChosen ? "border-bad bg-bad-soft" : "";
          return (
            <li key={orig} className={`rounded-xl border px-3 py-2.5 ${tone}`}>
              <div className="flex items-start gap-3">
                <span
                  className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-sm font-semibold ${
                    isAnswer ? "bg-ok text-card" : isChosen ? "bg-bad text-card" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {i + 1}
                </span>
                <div className="flex-1">
                  <span>{q.choices[orig - 1]}</span>
                  {(isAnswer || isChosen) && (
                    <span className={`ml-2 text-sm font-semibold ${isAnswer ? "text-ok" : "text-bad"}`}>
                      {isAnswer ? "✓ คำตอบที่ถูก" : "✗ ที่คุณเลือก"}
                    </span>
                  )}
                  {q.choiceNotes?.[orig - 1] && (
                    <p className="mt-1 text-sm text-muted-foreground">{q.choiceNotes[orig - 1]}</p>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="rounded-xl bg-muted p-4 sm:ml-11">
        <p className="mb-2 text-sm font-semibold text-primary">เหตุผล</p>
        <RichText text={q.explanation} />
      </div>
      {q.tip && (
        <div className="flex gap-2 rounded-xl border border-warn/40 bg-warn-soft p-4 text-sm sm:ml-11">
          <Lightbulb className="mt-0.5 size-4 shrink-0 text-warn" />
          <p>
            <span className="font-semibold text-warn">เทคนิค: </span>
            {q.tip}
          </p>
        </div>
      )}
    </Card>
  );
}
