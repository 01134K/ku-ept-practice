"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PassageView } from "@/components/passage";
import { Prompt } from "@/components/text";
import { formatDuration, resolvePlan, scoreAttempt, storage, type ResolvedItem } from "@/lib/exam";
import type { Answers, Chapter, InProgress } from "@/lib/types";

export function ExamRunner({ chapters }: { chapters: Chapter[] }) {
  const router = useRouter();
  const [state, setState] = useState<InProgress | null | undefined>(undefined);
  const [now, setNow] = useState(0);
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

  const answer = useCallback((qid: string, choice: number) => {
    setState((s) => {
      if (!s) return s;
      const next = { ...s, answers: { ...s.answers, [qid]: choice } };
      storage.setCurrent(next);
      return next;
    });
  }, []);

  const submit = useCallback(
    (answers: Answers) => {
      if (!state || submitted.current) return;
      submitted.current = true;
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

  const limitMs = state ? state.plan.timeLimitMin * 60_000 : 0;
  const elapsed = state ? now - state.startedAt : 0;
  const remaining = limitMs ? limitMs - elapsed : null;

  useEffect(() => {
    if (state && remaining !== null && remaining <= 0) submit(state.answers);
  }, [remaining, state, submit]);

  if (state === undefined) return <p className="p-8 text-center text-muted">กำลังโหลด…</p>;

  if (state === null)
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-lg">ยังไม่ได้เริ่มชุดข้อสอบ</p>
        <Link href="/" className="mt-4 inline-block rounded-xl bg-brand px-5 py-2.5 font-semibold text-on-brand">
          ไปหน้าเริ่มสอบ
        </Link>
      </main>
    );

  const answeredCount = items.filter((it) => state.answers[it.qid] !== undefined).length;

  function confirmSubmit() {
    const left = items.length - answeredCount;
    const msg = left
      ? `ยังไม่ได้ตอบอีก ${left} ข้อ ต้องการส่งคำตอบเลยใช่ไหม?`
      : "ส่งคำตอบและดูผลคะแนน?";
    if (confirm(msg)) submit(state!.answers);
  }

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link href="/" className="hidden text-sm font-semibold text-brand sm:block">
            KU-EPT
          </Link>
          <div className="flex-1">
            <div className="flex items-baseline gap-2 text-sm">
              <span className="font-semibold tabular-nums">
                {answeredCount}/{items.length}
              </span>
              <span className="text-muted">ข้อที่ตอบแล้ว</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-brand transition-all"
                style={{ width: `${items.length ? (answeredCount / items.length) * 100 : 0}%` }}
              />
            </div>
          </div>
          <div
            className={`rounded-lg px-3 py-1.5 text-center font-semibold tabular-nums ${
              remaining !== null && remaining < 5 * 60_000 ? "bg-bad-soft text-bad" : "bg-surface-2"
            }`}
            title={remaining !== null ? "เวลาที่เหลือ" : "เวลาที่ใช้ไป"}
          >
            {remaining !== null ? formatDuration(remaining) : formatDuration(elapsed)}
          </div>
          <button
            onClick={confirmSubmit}
            className="rounded-lg bg-brand px-4 py-2 font-semibold text-on-brand hover:bg-brand-strong"
          >
            ส่งคำตอบ
          </button>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-6 lg:grid-cols-[1fr_15rem]">
        <main className="min-w-0 space-y-12">
          {sections.map((s) => (
            <section key={s.chapter.id}>
              <div className="mb-5 border-l-4 border-brand pl-4">
                <h2 className="text-2xl font-bold">{s.chapter.title}</h2>
                {s.chapter.titleTh && <p className="text-muted">{s.chapter.titleTh}</p>}
                {s.chapter.directions && (
                  <p className="mt-2 text-sm">
                    <strong>Directions:</strong> {s.chapter.directions}
                    {s.chapter.directionsTh && <span className="block text-muted">{s.chapter.directionsTh}</span>}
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

          <div className="rounded-2xl border border-line bg-surface p-6 text-center">
            <p className="text-muted">
              ตอบแล้ว {answeredCount} จาก {items.length} ข้อ
            </p>
            <button
              onClick={confirmSubmit}
              className="mt-3 rounded-xl bg-brand px-6 py-3 font-semibold text-on-brand hover:bg-brand-strong"
            >
              ส่งคำตอบและดูเฉลย
            </button>
          </div>
        </main>

        <aside className="hidden lg:block">
          <nav className="sticky top-24 rounded-2xl border border-line bg-surface p-4">
            {sections.map((s) => (
              <div key={s.chapter.id} className="mb-4 last:mb-0">
                <p className="mb-2 text-xs font-semibold text-muted">{s.chapter.title}</p>
                <div className="grid grid-cols-5 gap-1.5">
                  {s.units.flatMap((u) => u.items).map((it) => (
                    <a
                      key={it.qid}
                      href={`#q-${it.number}`}
                      className={`grid h-8 place-items-center rounded-md text-sm tabular-nums ${
                        state.answers[it.qid] !== undefined
                          ? "bg-brand font-semibold text-on-brand"
                          : "border border-line hover:bg-surface-2"
                      }`}
                    >
                      {it.number}
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </nav>
        </aside>
      </div>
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
    <div id={`q-${item.number}`} className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-sm font-bold tabular-nums">
          {item.number}
        </span>
        <div className="flex-1 pt-0.5">
          {q.prompt ? <Prompt text={q.prompt} /> : <span className="text-muted">เลือกคำตอบสำหรับช่องว่าง ({item.number})</span>}
        </div>
      </div>
      <div className="mt-4 grid gap-2 sm:pl-11">
        {item.choiceOrder.map((orig, i) => {
          const active = chosen === orig;
          return (
            <button
              key={orig}
              onClick={() => onChoose(item.qid, orig)}
              aria-pressed={active}
              className={`flex items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                active ? "border-brand bg-brand-soft" : "border-line hover:bg-surface-2"
              }`}
            >
              <span
                className={`grid size-6 shrink-0 place-items-center rounded-full text-sm font-semibold ${
                  active ? "bg-brand text-on-brand" : "bg-surface-2 text-muted"
                }`}
              >
                {i + 1}
              </span>
              <span>{q.choices[orig - 1]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
