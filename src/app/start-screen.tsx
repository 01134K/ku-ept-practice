"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpenCheck,
  ChevronDown,
  Clock,
  Download,
  HardDrive,
  History,
  PlayCircle,
  RotateCcw,
  Shuffle,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { buildPlan, formatDate, formatDuration, overtimeMs, partsOf, percent, setsOf, storage } from "@/lib/exam";
import type { Attempt, Chapter, InProgress, StartSettings } from "@/lib/types";

// KU-EPT จริง: 80 ข้อ 180 นาที
const REAL_MIN_PER_QUESTION = 180 / 80;

type TimeMode = StartSettings["timeMode"];
type Pending = { kind: "discard" } | { kind: "start" } | { kind: "remove"; id: string } | { kind: "clear" } | null;

export function StartScreen({ chapters }: { chapters: Chapter[] }) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const sets = useMemo(() => setsOf(chapters), [chapters]);
  const parts = useMemo(() => partsOf(chapters), [chapters]);
  const [setIds, setSetIds] = useState<string[]>(() => sets.map((s) => s.id));
  // จำนวนข้อที่ต้องการต่อพาร์ต: ไม่มีค่า = ทั้งหมดที่มี, 0 = ไม่เอาพาร์ตนี้
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [name, setName] = useState("");
  const [shuffleChoices, setShuffleChoices] = useState(false);
  const [timeMode, setTimeMode] = useState<TimeMode>("real");
  const [customMin, setCustomMin] = useState(30);
  const [current, setCurrent] = useState<InProgress | null>(null);
  const [history, setHistory] = useState<Attempt[]>([]);
  const [pending, setPending] = useState<Pending>(null);
  const [setsOpen, setSetsOpen] = useState(false);

  useEffect(() => {
    // อ่าน localStorage หลัง mount เท่านั้น (ฝั่ง server ไม่มี)
    /* eslint-disable react-hooks/set-state-in-effect */
    setName(storage.getName());
    const saved = storage.getSettings();
    if (saved) {
      const known = saved.setIds.filter((id) => sets.some((s) => s.id === id));
      if (known.length) setSetIds(known);
      setCounts(saved.counts);
      setShuffleChoices(saved.shuffleChoices);
      setTimeMode(saved.timeMode);
      setCustomMin(saved.customMin);
    }
    setCurrent(storage.getCurrent());
    setHistory(storage.getHistory());
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [sets]);

  /** จำนวนข้อที่มีในคลังของแต่ละพาร์ต จากชุดที่เลือก */
  const available = (part: string) =>
    sets.filter((s) => setIds.includes(s.id)).reduce((n, s) => n + (s.counts[part] ?? 0), 0);
  const effective = (part: string) => {
    const avail = available(part);
    return counts[part] === undefined ? avail : Math.min(Math.max(0, counts[part]), avail);
  };
  const plannedCounts = Object.fromEntries(parts.map((p) => [p.id, effective(p.id)]));
  const total = Object.values(plannedCounts).reduce((a, b) => a + b, 0);
  const realMin = Math.ceil(total * REAL_MIN_PER_QUESTION);
  const timeLimitMin = timeMode === "none" ? 0 : timeMode === "real" ? realMin : Math.max(1, customMin || 1);

  const best = useMemo(() => history.reduce((b, a) => Math.max(b, percent(a.score)), 0), [history]);

  function toggleSet(id: string, on: boolean) {
    setSetIds((s) => (on ? [...s, id] : s.filter((x) => x !== id)));
  }

  function setCount(part: string, n: number | undefined) {
    setCounts((c) => {
      const next = { ...c };
      if (n === undefined) delete next[part];
      else next[part] = n;
      return next;
    });
  }

  function start() {
    storage.setName(name.trim());
    storage.setSettings({ setIds, counts, shuffleChoices, timeMode, customMin });
    const plan = buildPlan(chapters, {
      setIds,
      counts: plannedCounts,
      name: name.trim(),
      shuffleChoices,
      timeLimitMin,
    });
    storage.setCurrent({ plan, answers: {}, startedAt: Date.now() });
    router.push("/exam");
  }

  function exportHistory() {
    const blob = new Blob([JSON.stringify(history, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `ku-ept-scores-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function importHistory(file: File) {
    try {
      const list = JSON.parse(await file.text());
      if (!Array.isArray(list)) throw new Error();
      const n = storage.importHistory(list);
      setHistory(storage.getHistory());
      toast.success(n ? `นำเข้าผลสอบ ${n} รายการ` : "ไม่มีรายการใหม่ (มีอยู่แล้วทั้งหมด)");
    } catch {
      toast.error("ไฟล์นี้ไม่ใช่ไฟล์สำรองคะแนนที่ถูกต้อง");
    }
  }

  function confirmPending() {
    if (!pending) return;
    if (pending.kind === "discard") {
      storage.setCurrent(null);
      setCurrent(null);
      toast("ทิ้งข้อสอบที่ทำค้างแล้ว");
    } else if (pending.kind === "start") {
      start();
    } else if (pending.kind === "remove") {
      storage.removeAttempt(pending.id);
      setHistory(storage.getHistory());
      toast("ลบผลสอบแล้ว");
    } else if (pending.kind === "clear") {
      storage.clearHistory();
      setHistory([]);
      toast("ล้างประวัติทั้งหมดแล้ว");
    }
    setPending(null);
  }

  const dialog = {
    discard: {
      title: "ทิ้งข้อสอบที่ทำค้างไว้?",
      description: "คำตอบที่ทำไว้จะหายทั้งหมด และจะไม่ถูกบันทึกเป็นคะแนน",
      confirmLabel: "ทิ้ง",
      destructive: true,
    },
    start: {
      title: "เริ่มชุดใหม่เลยไหม?",
      description: "ยังมีข้อสอบที่ทำค้างไว้อยู่ ถ้าเริ่มชุดใหม่ ชุดเดิมจะถูกทิ้งโดยไม่บันทึกคะแนน",
      confirmLabel: "ทิ้งชุดเดิมแล้วเริ่มใหม่",
      destructive: true,
    },
    remove: {
      title: "ลบผลสอบครั้งนี้?",
      description: "ลบแล้วกู้คืนไม่ได้ (ยกเว้นมีไฟล์สำรองไว้)",
      confirmLabel: "ลบ",
      destructive: true,
    },
    clear: {
      title: "ล้างประวัติคะแนนทั้งหมด?",
      description: "ผลสอบทุกครั้งจะถูกลบออกจากเครื่องนี้ แนะนำให้กด “สำรองคะแนน” ก่อน",
      confirmLabel: "ล้างทั้งหมด",
      destructive: true,
    },
  } as const;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-12">
      <header className="mb-8">
        <Badge variant="secondary" className="mb-3 text-primary">
          KU-EPT PRACTICE
        </Badge>
        <h1 className="text-3xl font-bold sm:text-4xl">แบบฝึกทำข้อสอบ KU-EPT</h1>
        <p className="mt-2 text-muted-foreground">
          ทำข้อสอบให้ครบ ส่งคำตอบ แล้วดูเฉลยพร้อมเหตุผลของทุกข้อ
        </p>
      </header>

      {current && (
        <Alert className="mb-6 border-warn/50 bg-warn-soft px-4 py-3">
          <RotateCcw className="text-warn" />
          <AlertTitle className="font-semibold">มีข้อสอบที่ทำค้างไว้</AlertTitle>
          <AlertDescription>
            <p>
              เริ่มเมื่อ {formatDate(current.startedAt)} · ตอบไปแล้ว {Object.keys(current.answers).length} ข้อ
            </p>
            <div className="mt-2 flex gap-2">
              <Button asChild size="lg">
                <Link href="/exam" className="no-underline!">
                  ทำต่อ
                </Link>
              </Button>
              <Button variant="outline" size="lg" onClick={() => setPending({ kind: "discard" })}>
                ทิ้ง
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      <Card className="gap-0 py-0">
        <CardHeader className="border-b py-5">
          <CardTitle className="flex items-center gap-2 text-xl font-semibold">
            <BookOpenCheck className="size-5 text-primary" />
            ก่อนเริ่มทำข้อสอบ
          </CardTitle>
          <CardDescription className="text-base">
            <ul className="mt-1 list-disc space-y-1 pl-5">
              <li>ข้อสอบจริงมี 80 ข้อ เวลา 3 ชั่วโมง: Structure 25 · Cloze 15 · Reading 40</li>
              <li>ลำดับบทเรียงเหมือนข้อสอบจริงเสมอ แต่ลำดับข้อภายในบทจะสลับใหม่ทุกครั้ง</li>
              <li>ข้อ Cloze เรียงตามช่องว่างในบทความ เพื่อให้อ่านต่อเนื่องได้</li>
              <li>ปิดหน้าเว็บระหว่างทำได้ กลับมาทำต่อจากหน้านี้</li>
            </ul>
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6 py-5 text-base">
          <Collapsible open={setsOpen} onOpenChange={setSetsOpen} className="rounded-xl border">
            <CollapsibleTrigger className="flex w-full items-center gap-3 rounded-xl p-3 text-left hover:bg-muted/60">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">1. เลือกชุดข้อสอบ</span>
                <span
                  className={`block truncate text-sm ${setIds.length ? "text-muted-foreground" : "text-destructive"}`}
                >
                  {setIds.length === 0
                    ? "ยังไม่ได้เลือกชุด — แตะเพื่อเลือก"
                    : `เลือก ${setIds.length}/${sets.length} ชุด · ${sets
                        .filter((x) => setIds.includes(x.id))
                        .map((x) => x.name)
                        .join(", ")}`}
                </span>
              </span>
              <Badge variant="secondary" className="shrink-0 tabular-nums">
                {setIds.length}/{sets.length}
              </Badge>
              <ChevronDown
                className={`size-5 shrink-0 text-muted-foreground transition-transform ${setsOpen ? "rotate-180" : ""}`}
              />
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-2 border-t p-3">
              {sets.length > 1 && (
                <div className="flex justify-end">
                  <Button
                    variant="link"
                    className="h-auto p-0"
                    onClick={() => setSetIds(setIds.length === sets.length ? [] : sets.map((x) => x.id))}
                  >
                    {setIds.length === sets.length ? "ไม่เลือกเลย" : "เลือกทุกชุด"}
                  </Button>
                </div>
              )}
              {sets.map((set) => (
                <Label
                  key={set.id}
                  htmlFor={`set-${set.id}`}
                  className="flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-base font-normal transition-colors hover:bg-muted/60 has-data-[state=checked]:border-primary has-data-[state=checked]:bg-brand-soft"
                >
                  <Checkbox
                    id={`set-${set.id}`}
                    checked={setIds.includes(set.id)}
                    onCheckedChange={(v) => toggleSet(set.id, v === true)}
                    className="mt-1"
                  />
                  <span className="min-w-0 flex-1 leading-snug">
                    <span className="font-medium">{set.name}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">
                      {parts
                        .filter((p) => set.counts[p.id])
                        .map((p) => `${shortTitle(p.title)} ${set.counts[p.id]}`)
                        .join(" · ")}
                    </span>
                  </span>
                  <Badge variant="outline" className="shrink-0 tabular-nums">
                    {set.total} ข้อ
                  </Badge>
                </Label>
              ))}
              {sets.length === 0 && <p className="text-muted-foreground">ยังไม่มีไฟล์ข้อสอบใน data/chapters</p>}
            </CollapsibleContent>
          </Collapsible>

          <section>
            <h3 className="mb-1 font-semibold">2. จำนวนข้อที่ใช้ทดสอบ</h3>
            <p className="mb-2 text-sm text-muted-foreground">
              ถ้าเลือกน้อยกว่าที่มี ระบบจะสุ่มข้อจากชุดที่เลือกให้ใหม่ทุกครั้ง
            </p>
            <div className="space-y-2">
              {parts.map((p) => {
                const avail = available(p.id);
                const n = effective(p.id);
                const from = sets.filter((x) => setIds.includes(x.id) && x.counts[p.id]);
                return (
                  <div
                    key={p.id}
                    className={`flex flex-col gap-3 rounded-xl border p-3 md:flex-row md:items-center ${
                      n > 0 ? "border-primary bg-brand-soft" : ""
                    } ${avail === 0 ? "opacity-60" : ""}`}
                  >
                    <Label
                      htmlFor={`part-${p.id}`}
                      className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-base font-normal"
                    >
                      <Checkbox
                        id={`part-${p.id}`}
                        checked={n > 0}
                        disabled={avail === 0}
                        onCheckedChange={(v) => setCount(p.id, v === true ? undefined : 0)}
                        className="mt-1"
                      />
                      <span className="min-w-0 flex-1 leading-snug">
                        <span className="font-medium">{p.title}</span>
                        {p.titleTh && (
                          <span className="block text-sm text-muted-foreground sm:inline sm:text-base">
                            <span className="hidden sm:inline"> — </span>
                            {p.titleTh}
                          </span>
                        )}
                        <span className="mt-1 block text-sm text-muted-foreground">
                          มีในคลัง <strong className="text-foreground">{avail}</strong> ข้อ
                          {p.realCount && ` · ข้อสอบจริง ${p.realCount} ข้อ`}
                        </span>
                        {from.length > 0 && (
                          <span className="mt-1.5 flex flex-wrap gap-1">
                            {from.map((x) => (
                              <Badge key={x.id} variant="outline" className="bg-card font-normal">
                                {x.name} · {x.counts[p.id]}
                              </Badge>
                            ))}
                          </span>
                        )}
                      </span>
                    </Label>
                    <div className="flex flex-wrap items-center gap-2 pl-7 md:shrink-0 md:pl-0">
                      <span className="text-sm text-muted-foreground">ใช้</span>
                      <Input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={avail}
                        value={n}
                        disabled={avail === 0}
                        onChange={(e) => setCount(p.id, Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                        aria-label={`จำนวนข้อ ${p.title}`}
                        className="h-10 w-20 bg-card text-center text-base tabular-nums"
                      />
                      <span className="text-sm text-muted-foreground tabular-nums">/ {avail} ข้อ</span>
                      {p.realCount !== undefined && avail >= p.realCount && n !== p.realCount && (
                        <Button variant="outline" onClick={() => setCount(p.id, p.realCount)}>
                          เท่าข้อสอบจริง
                        </Button>
                      )}
                      {n !== avail && avail > 0 && (
                        <Button variant="outline" onClick={() => setCount(p.id, undefined)}>
                          ทั้งหมด
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section>
            <h3 className="mb-2 font-semibold">3. ตั้งค่า</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-muted-foreground">
                  ชื่อผู้สอบ (ไม่ใส่ก็ได้)
                </Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="เช่น ต้น"
                  className="h-10 text-base"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-muted-foreground">
                  <Clock className="size-3.5" /> เวลา
                </Label>
                <Select value={timeMode} onValueChange={(v) => setTimeMode(v as TimeMode)}>
                  <SelectTrigger className="h-10! w-full text-base">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="real">เทียบเวลาสอบจริง ({realMin} นาที)</SelectItem>
                    <SelectItem value="custom">กำหนดเอง</SelectItem>
                    <SelectItem value="none">ไม่จำกัดเวลา (จับเวลาอย่างเดียว)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {timeMode === "custom" && (
                <div className="space-y-1.5">
                  <Label htmlFor="minutes" className="text-muted-foreground">
                    จำนวนนาที
                  </Label>
                  <Input
                    id="minutes"
                    type="number"
                    min={1}
                    value={customMin}
                    onChange={(e) => setCustomMin(Number(e.target.value))}
                    className="h-10 text-base"
                  />
                </div>
              )}
              <Label
                htmlFor="shuffle-choices"
                className="flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-base font-normal sm:col-span-2"
              >
                <Shuffle className="size-4 text-muted-foreground" />
                <span className="flex-1">
                  สลับลำดับตัวเลือก 1–4 ด้วย
                  <span className="block text-sm text-muted-foreground">กันการจำตำแหน่งคำตอบเวลาทำซ้ำ</span>
                </span>
                <Switch id="shuffle-choices" checked={shuffleChoices} onCheckedChange={setShuffleChoices} />
              </Label>
            </div>
          </section>
        </CardContent>

        <div className="flex flex-col gap-3 border-t bg-muted/40 px-4 py-4 sm:flex-row sm:items-center">
          <p className="flex-1 text-muted-foreground">
            รวม <strong className="text-foreground">{total}</strong> ข้อ
            {timeLimitMin > 0 && (
              <>
                {" "}
                · เวลา <strong className="text-foreground">{timeLimitMin}</strong> นาที
              </>
            )}
          </p>
          <Button
            size="lg"
            className="h-11 px-6 text-base"
            disabled={total === 0}
            onClick={() => (current ? setPending({ kind: "start" }) : start())}
          >
            <PlayCircle className="size-5!" />
            เริ่มทำข้อสอบ
          </Button>
        </div>
      </Card>

      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <History className="size-5 text-primary" />
            ประวัติคะแนน
          </h2>
          {history.length > 0 && (
            <p className="text-sm text-muted-foreground">
              ทำไปแล้ว {history.length} ครั้ง · ดีที่สุด {best}%
            </p>
          )}
        </div>

        <Alert className="mt-3 px-4 py-3">
          <HardDrive />
          <AlertTitle className="font-semibold">คะแนนเก็บอยู่ในเบราว์เซอร์ของเครื่องนี้เท่านั้น</AlertTitle>
          <AlertDescription>
            <p>
              ไม่ได้ส่งขึ้นเซิร์ฟเวอร์ ประวัติอาจหายได้ถ้าล้างข้อมูลเบราว์เซอร์ (Clear browsing data) ใช้โหมดไม่ระบุตัวตน
              หรือเปลี่ยนเครื่อง/เปลี่ยนเบราว์เซอร์ ควรกด “สำรองคะแนน” เก็บไฟล์ไว้เป็นระยะ
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button variant="outline" onClick={exportHistory} disabled={history.length === 0}>
                <Download /> สำรองคะแนน
              </Button>
              <Button variant="outline" onClick={() => fileInput.current?.click()}>
                <Upload /> นำเข้าจากไฟล์สำรอง
              </Button>
              {history.length > 0 && (
                <Button variant="ghost" className="text-destructive" onClick={() => setPending({ kind: "clear" })}>
                  <Trash2 /> ล้างประวัติ
                </Button>
              )}
              <input
                ref={fileInput}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) importHistory(f);
                  e.target.value = "";
                }}
              />
            </div>
          </AlertDescription>
        </Alert>

        {history.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed p-6 text-center text-muted-foreground">
            ยังไม่มีผลสอบ ทำชุดแรกแล้วคะแนนจะมาแสดงที่นี่
          </p>
        ) : (
          <Card className="mt-3 gap-0 py-0">
            {history.map((a, i) => {
              const p = percent(a.score);
              const over = overtimeMs(a);
              return (
                <div key={a.plan.id}>
                  {i > 0 && <Separator />}
                  <div className="grid grid-cols-[auto_1fr] items-center gap-3 p-4 sm:flex">
                    <div
                      className={`grid size-14 shrink-0 place-items-center rounded-xl text-lg font-bold tabular-nums ${
                        p >= 60 ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad"
                      }`}
                    >
                      {p}%
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-x-2 font-medium">
                        {a.score.correct}/{a.score.total} ข้อ
                        {a.plan.name && <span className="text-muted-foreground">· {a.plan.name}</span>}
                        {over > 0 && (
                          <Badge variant="outline" className="border-warn/50 text-warn">
                            เกินเวลา {formatDuration(over)}
                          </Badge>
                        )}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(a.finishedAt)} · ใช้เวลา {formatDuration(a.finishedAt - a.startedAt)}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {Object.values(a.byChapter)
                          .map((c) => `${shortTitle(c.title)} ${c.correct}/${c.total}`)
                          .join(" · ")}
                      </p>
                    </div>
                    <div className="col-span-2 flex justify-end gap-1 sm:col-span-1 sm:shrink-0">
                      <Button variant="outline" asChild>
                        <Link href={`/result?id=${a.plan.id}`}>ดูเฉลย</Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="ลบผลสอบนี้"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => setPending({ kind: "remove", id: a.plan.id })}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </Card>
        )}
      </section>

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(o) => !o && setPending(null)}
        icon={pending?.kind === "start" ? <RotateCcw /> : <Trash2 className="text-destructive" />}
        {...(pending ? dialog[pending.kind] : dialog.discard)}
        onConfirm={confirmPending}
      />
    </main>
  );
}

/** "Part I: Structure" -> "Structure" */
function shortTitle(title: string) {
  return title.replace(/^Part [IVX]+:\s*/, "");
}
