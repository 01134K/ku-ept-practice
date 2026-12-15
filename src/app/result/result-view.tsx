"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { PassageView } from "@/components/passage";
import { Prompt, RichText } from "@/components/text";
import {
  buildPlan,
  formatDate,
  formatDuration,
  percent,
  resolvePlan,
  storage,
  type ResolvedItem,
} from "@/lib/exam";
import type { Attempt, Chapter } from "@/lib/types";

type Filter = "all" | "wrong" | "right";

export function ResultView({ chapters }: { chapters: Chapter[] }) {
  const router = useRouter();
  const [attempt, setAttempt] = useState<Attempt | null | undefined>(undefined);
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    // อ่าน id จาก URL ฝั่ง client (ผลสอบเก็บอยู่ใน localStorage)
    const id = new URLSearchParams(window.location.search).get("id");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAttempt(storage.getHistory().find((a) => a.plan.id === id) ?? null);
  }, []);

  const sections = useMemo(() => (attempt ? resolvePlan(attempt.plan, chapters) : []), [attempt, chapters]);

  if (attempt === undefined) return <p className="p-8 text-center text-muted">กำลังโหลด…</p>;
  if (attempt === null)
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-lg">ไม่พบผลสอบนี้ในเครื่อง</p>
        <Link href="/" className="mt-4 inline-block rounded-xl bg-brand px-5 py-2.5 font-semibold text-on-brand">
          กลับหน้าแรก
        </Link>
      </main>
    );

  const p = percent(attempt.score);
  const isRight = (it: ResolvedItem) => attempt.answers[it.qid] === it.question.answer;
  const visible = (it: ResolvedItem) =>
    filter === "all" || (filter === "right" ? isRight(it) : !isRight(it));

  function retry() {
    const plan = buildPlan(chapters, {
      chapterIds: attempt!.plan.chapterIds,
      name: attempt!.plan.name,
      shuffleChoices: attempt!.plan.shuffleChoices,
      timeLimitMin: attempt!.plan.timeLimitMin,
    });
    if (storage.getCurrent() && !confirm("มีข้อสอบที่ทำค้างไว้อยู่ ต้องการทิ้งแล้วเริ่มชุดใหม่ใช่ไหม?")) return;
    storage.setCurrent({ plan, answers: {}, startedAt: Date.now() });
    router.push("/exam");
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8">
      <Link href="/" className="text-sm font-semibold text-brand">
        ← หน้าแรก
      </Link>

      <section className="mt-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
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
            <p className="text-muted">
              {formatDate(attempt.finishedAt)} · ใช้เวลา {formatDuration(attempt.finishedAt - attempt.startedAt)}
            </p>
            <div className="mt-3 space-y-2">
              {Object.entries(attempt.byChapter).map(([id, c]) => (
                <div key={id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 text-sm">
                  <span>{c.title}</span>
                  <span className="font-semibold tabular-nums">
                    {c.correct}/{c.total}
                  </span>
                  <div className="col-span-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <div className="h-full rounded-full bg-brand" style={{ width: `${percent(c)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
          <button
            onClick={retry}
            className="rounded-lg bg-brand px-4 py-2 font-semibold text-on-brand hover:bg-brand-strong"
          >
            ทำชุดนี้อีกครั้ง (สลับข้อใหม่)
          </button>
          <Link href="/" className="rounded-lg border border-line px-4 py-2 font-medium hover:bg-surface-2">
            เลือกบทใหม่
          </Link>
        </div>
      </section>

      <div className="sticky top-0 z-10 -mx-4 mt-8 flex items-center gap-2 bg-bg/95 px-4 py-3 backdrop-blur">
        <h2 className="mr-auto text-xl font-semibold">เฉลยและเหตุผล</h2>
        {(
          [
            ["all", "ทั้งหมด"],
            ["wrong", "ข้อที่ผิด"],
            ["right", "ข้อที่ถูก"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={`rounded-full px-3 py-1 text-sm ${
              filter === k ? "bg-ink text-bg" : "border border-line bg-surface"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-10">
        {sections.map((s) => {
          const units = s.units.filter((u) => u.items.some(visible));
          if (!units.length) return null;
          return (
            <section key={s.chapter.id}>
              <h3 className="mb-4 border-l-4 border-brand pl-3 text-lg font-bold">{s.chapter.title}</h3>
              <div className="space-y-6">
                {units.map((u, i) => (
                  <div key={u.passage?.id ?? i} className="space-y-4">
                    {u.passage && (
                      <details className="group" open={i === 0}>
                        <summary className="cursor-pointer text-sm font-medium text-brand">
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
          <p className="rounded-2xl border border-dashed border-line p-6 text-center text-muted">
            {filter === "wrong" ? "ไม่มีข้อที่ผิดเลย เก่งมาก!" : "ไม่มีข้อในหมวดนี้"}
          </p>
        )}
      </div>
    </main>
  );
}

function ReviewCard({ item, chosen }: { item: ResolvedItem; chosen: number | undefined }) {
  const q = item.question;
  const right = chosen === q.answer;
  const status = chosen === undefined ? "ไม่ได้ตอบ" : right ? "ถูก" : "ผิด";

  return (
    <article
      id={`q-${item.number}`}
      className={`rounded-2xl border bg-surface p-5 ${right ? "border-line" : "border-bad/50"}`}
    >
      <div className="flex gap-3">
        <span
          className={`grid size-8 shrink-0 place-items-center rounded-lg text-sm font-bold tabular-nums ${
            right ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad"
          }`}
        >
          {item.number}
        </span>
        <div className="flex-1 pt-0.5">
          {q.prompt ? <Prompt text={q.prompt} /> : <span className="text-muted">ช่องว่าง ({item.number})</span>}
        </div>
        <span
          className={`h-fit shrink-0 rounded-full px-2.5 py-0.5 text-sm font-semibold ${
            right ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad"
          }`}
        >
          {status}
        </span>
      </div>

      <ul className="mt-4 grid gap-2 sm:pl-11">
        {item.choiceOrder.map((orig, i) => {
          const isAnswer = orig === q.answer;
          const isChosen = orig === chosen;
          const tone = isAnswer
            ? "border-ok bg-ok-soft"
            : isChosen
              ? "border-bad bg-bad-soft"
              : "border-line";
          return (
            <li key={orig} className={`rounded-xl border px-3 py-2.5 ${tone}`}>
              <div className="flex items-start gap-3">
                <span
                  className={`grid size-6 shrink-0 place-items-center rounded-full text-sm font-semibold ${
                    isAnswer ? "bg-ok text-surface" : isChosen ? "bg-bad text-surface" : "bg-surface-2 text-muted"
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
                    <p className="mt-1 text-sm text-muted">{q.choiceNotes[orig - 1]}</p>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 rounded-xl bg-surface-2 p-4 sm:ml-11">
        <p className="mb-2 text-sm font-semibold text-brand">เหตุผล</p>
        <RichText text={q.explanation} />
      </div>
      {q.tip && (
        <div className="mt-3 rounded-xl border border-warn/40 bg-warn-soft p-4 text-sm sm:ml-11">
          <span className="font-semibold text-warn">เทคนิค: </span>
          {q.tip}
        </div>
      )}
    </article>
  );
}
