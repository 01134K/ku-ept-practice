"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { buildPlan, formatDate, formatDuration, percent, storage } from "@/lib/exam";
import type { Attempt, Chapter, ChapterSummary, InProgress } from "@/lib/types";

// KU-EPT จริง: 80 ข้อ 180 นาที
const REAL_MIN_PER_QUESTION = 180 / 80;

type TimeMode = "none" | "real" | "custom";

export function StartScreen({ chapters, summaries }: { chapters: Chapter[]; summaries: ChapterSummary[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>(() => summaries.map((s) => s.id));
  const [name, setName] = useState("");
  const [shuffleChoices, setShuffleChoices] = useState(false);
  const [timeMode, setTimeMode] = useState<TimeMode>("real");
  const [customMin, setCustomMin] = useState(30);
  const [current, setCurrent] = useState<InProgress | null>(null);
  const [history, setHistory] = useState<Attempt[]>([]);

  useEffect(() => {
    // อ่าน localStorage หลัง mount เท่านั้น (ฝั่ง server ไม่มี)
    /* eslint-disable react-hooks/set-state-in-effect */
    setName(storage.getName());
    setCurrent(storage.getCurrent());
    setHistory(storage.getHistory());
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const total = summaries.filter((s) => selected.includes(s.id)).reduce((n, s) => n + s.questionCount, 0);
  const realMin = Math.ceil(total * REAL_MIN_PER_QUESTION);
  const timeLimitMin = timeMode === "none" ? 0 : timeMode === "real" ? realMin : Math.max(1, customMin);

  const best = useMemo(() => history.reduce((b, a) => Math.max(b, percent(a.score)), 0), [history]);

  function toggle(id: string) {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  function start() {
    if (current && !confirm("มีข้อสอบที่ทำค้างไว้อยู่ ต้องการทิ้งแล้วเริ่มชุดใหม่ใช่ไหม?")) return;
    storage.setName(name.trim());
    const plan = buildPlan(chapters, { chapterIds: selected, name: name.trim(), shuffleChoices, timeLimitMin });
    storage.setCurrent({ plan, answers: {}, startedAt: Date.now() });
    router.push("/exam");
  }

  function discard() {
    storage.setCurrent(null);
    setCurrent(null);
  }

  function removeAttempt(id: string) {
    if (!confirm("ลบผลสอบครั้งนี้ออกจากประวัติ?")) return;
    storage.removeAttempt(id);
    setHistory(storage.getHistory());
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-12">
      <header className="mb-8">
        <p className="text-sm font-semibold tracking-wide text-brand">KU-EPT PRACTICE</p>
        <h1 className="mt-1 text-3xl font-bold sm:text-4xl">แบบฝึกทำข้อสอบ KU-EPT</h1>
        <p className="mt-2 text-muted">
          ทำข้อสอบให้ครบ ส่งคำตอบ แล้วดูเฉลยพร้อมเหตุผลของทุกข้อ ผลคะแนนจะถูกบันทึกไว้ในเครื่องนี้
        </p>
      </header>

      {current && (
        <section className="mb-6 flex flex-col gap-3 rounded-2xl border border-warn bg-warn-soft p-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="font-semibold">มีข้อสอบที่ทำค้างไว้</p>
            <p className="text-sm text-muted">
              เริ่มเมื่อ {formatDate(current.startedAt)} · ตอบไปแล้ว {Object.keys(current.answers).length} ข้อ
            </p>
          </div>
          <div className="flex gap-2">
            <button onClick={discard} className="rounded-lg border border-line bg-surface px-4 py-2 text-sm">
              ทิ้ง
            </button>
            <Link href="/exam" className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-on-brand">
              ทำต่อ
            </Link>
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <h2 className="text-xl font-semibold">ก่อนเริ่มทำข้อสอบ</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-muted">
          <li>
            ข้อสอบจริงมี 80 ข้อ เวลา 3 ชั่วโมง: Structure 25 ข้อ · Cloze 15 ข้อ · Reading 40 ข้อ
          </li>
          <li>ลำดับบทจะเรียงเหมือนข้อสอบจริงเสมอ แต่ลำดับข้อภายในแต่ละบทจะสลับใหม่ทุกครั้ง</li>
          <li>ข้อ Cloze จะเรียงตามช่องว่างในบทความ เพื่อให้อ่านต่อเนื่องได้</li>
          <li>ถ้าปิดหน้าเว็บระหว่างทำ กลับมาทำต่อได้จากหน้านี้</li>
        </ul>

        <h3 className="mt-6 font-semibold">1. เลือกบทที่จะทำ</h3>
        <div className="mt-2 space-y-2">
          {summaries.map((s) => (
            <label
              key={s.id}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 has-checked:border-brand has-checked:bg-brand-soft"
            >
              <input
                type="checkbox"
                checked={selected.includes(s.id)}
                onChange={() => toggle(s.id)}
                className="mt-1.5 size-4 accent-(--brand)"
              />
              <span className="flex-1">
                <span className="font-medium">{s.title}</span>
                {s.titleTh && <span className="text-muted"> — {s.titleTh}</span>}
                <span className="block text-sm text-muted">
                  {s.questionCount} ข้อ{s.source ? ` · ${s.source}` : ""}
                </span>
              </span>
            </label>
          ))}
          {summaries.length === 0 && (
            <p className="text-muted">ยังไม่มีไฟล์ข้อสอบใน data/chapters</p>
          )}
        </div>

        <h3 className="mt-6 font-semibold">2. ตั้งค่า</h3>
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm text-muted">ชื่อผู้สอบ (ไม่ใส่ก็ได้)</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="เช่น ต้น"
              className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2"
            />
          </label>
          <label className="block">
            <span className="text-sm text-muted">เวลา</span>
            <select
              value={timeMode}
              onChange={(e) => setTimeMode(e.target.value as TimeMode)}
              className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2"
            >
              <option value="real">เทียบเวลาสอบจริง ({realMin} นาที)</option>
              <option value="custom">กำหนดเอง</option>
              <option value="none">ไม่จำกัดเวลา (จับเวลาอย่างเดียว)</option>
            </select>
          </label>
          {timeMode === "custom" && (
            <label className="block">
              <span className="text-sm text-muted">จำนวนนาที</span>
              <input
                type="number"
                min={1}
                value={customMin}
                onChange={(e) => setCustomMin(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2"
              />
            </label>
          )}
          <label className="flex items-center gap-2 sm:col-span-2">
            <input
              type="checkbox"
              checked={shuffleChoices}
              onChange={(e) => setShuffleChoices(e.target.checked)}
              className="size-4 accent-(--brand)"
            />
            <span>สลับลำดับตัวเลือก 1–4 ด้วย (กันการจำตำแหน่งคำตอบ)</span>
          </label>
        </div>

        <div className="mt-6 flex flex-col items-stretch gap-3 border-t border-line pt-5 sm:flex-row sm:items-center">
          <p className="flex-1 text-muted">
            รวม <strong className="text-ink">{total}</strong> ข้อ
            {timeLimitMin > 0 && (
              <>
                {" "}
                · เวลา <strong className="text-ink">{timeLimitMin}</strong> นาที (หมดเวลาจะส่งให้อัตโนมัติ)
              </>
            )}
          </p>
          <button
            onClick={start}
            disabled={total === 0}
            className="rounded-xl bg-brand px-6 py-3 font-semibold text-on-brand hover:bg-brand-strong disabled:opacity-40"
          >
            เริ่มทำข้อสอบ
          </button>
        </div>
      </section>

      <section className="mt-8">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-xl font-semibold">ประวัติคะแนน</h2>
          {history.length > 0 && (
            <p className="text-sm text-muted">
              ทำไปแล้ว {history.length} ครั้ง · ดีที่สุด {best}%
            </p>
          )}
        </div>
        {history.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-line p-6 text-center text-muted">
            ยังไม่มีผลสอบ ทำชุดแรกแล้วคะแนนจะมาแสดงที่นี่
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {history.map((a) => {
              const p = percent(a.score);
              return (
                <li key={a.plan.id} className="flex items-center gap-3 p-4">
                  <div
                    className={`grid size-14 shrink-0 place-items-center rounded-xl text-lg font-bold tabular-nums ${
                      p >= 60 ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad"
                    }`}
                  >
                    {p}%
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {a.score.correct}/{a.score.total} ข้อ
                      {a.plan.name && <span className="text-muted"> · {a.plan.name}</span>}
                    </p>
                    <p className="truncate text-sm text-muted">
                      {formatDate(a.finishedAt)} · ใช้เวลา {formatDuration(a.finishedAt - a.startedAt)} ·{" "}
                      {Object.values(a.byChapter)
                        .map((c) => `${c.title.replace(/^Part [IVX]+:\s*/, "")} ${c.correct}/${c.total}`)
                        .join(", ")}
                    </p>
                  </div>
                  <Link
                    href={`/result?id=${a.plan.id}`}
                    className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium hover:bg-surface-2"
                  >
                    ดูเฉลย
                  </Link>
                  <button
                    onClick={() => removeAttempt(a.plan.id)}
                    aria-label="ลบ"
                    className="rounded-lg px-2 py-1.5 text-sm text-muted hover:text-bad"
                  >
                    ลบ
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
