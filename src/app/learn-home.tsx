"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, CheckCircle2, ChevronDown, Circle, Clock, Download, HardDrive, Lock, PlayCircle, Upload } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Progress } from "@/components/ui/progress";
import { downloadBackup, importBackup, learnStorage } from "@/lib/learn";
import type { LearnProgress, LessonMeta, LessonPart } from "@/lib/lesson-types";

type Status = "passed" | "tried" | "read" | "new" | "soon";

function statusOf(l: LessonMeta, progress: LearnProgress): Status {
  if (!l.available) return "soon";
  const p = progress[l.id];
  if (!p) return "new";
  if (p.passedAt) return "passed";
  if (p.attempts.length) return "tried";
  return p.readAt ? "read" : "new";
}

export function LearnHome({ parts, lessons }: { parts: LessonPart[]; lessons: LessonMeta[] }) {
  const [progress, setProgress] = useState<LearnProgress>({});
  const [openParts, setOpenParts] = useState<string[]>(parts.slice(0, 1).map((p) => p.id));
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProgress(learnStorage.getAll());
  }, []);

  const available = lessons.filter((l) => l.available);
  const passed = available.filter((l) => progress[l.id]?.passedAt).length;
  /** บทถัดไปที่ควรเรียน: บทแรกที่ยังไม่ผ่าน */
  const next = useMemo(() => available.find((l) => !progress[l.id]?.passedAt), [available, progress]);

  async function importFile(file: File) {
    try {
      const n = await importBackup(file);
      setProgress(learnStorage.getAll());
      toast.success(
        n.exams || n.lessons
          ? `นำเข้าผลเรียน ${n.lessons} บท · ผลสอบ ${n.exams} รายการ`
          : "ไม่มีรายการใหม่ (มีอยู่แล้วทั้งหมด)",
      );
    } catch {
      toast.error("ไฟล์นี้ไม่ใช่ไฟล์สำรองที่ถูกต้อง");
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-12">
      <header className="mb-8">
        <Badge variant="secondary" className="mb-3 text-primary">
          เรียนจากศูนย์
        </Badge>
        <h1 className="text-3xl font-bold sm:text-4xl">บทเรียน KU-EPT</h1>
        <p className="mt-2 text-muted-foreground">
          เริ่มจากพื้นฐานที่สุด อ่านทีละบท แล้วทำแบบทดสอบท้ายบทให้ผ่าน 80% ก่อนไปบทต่อไป
          ทำแบบทดสอบซ้ำได้เรื่อยๆ ระบบจะเลือกข้อที่ยังไม่เคยเจอมาให้ก่อน
        </p>
      </header>

      <Card className="mb-8 gap-4 p-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <p className="text-lg font-semibold">
            ผ่านแล้ว {passed}/{available.length} บท
          </p>
          {lessons.length > available.length && (
            <p className="text-sm text-muted-foreground">อีก {lessons.length - available.length} บทกำลังเขียน</p>
          )}
        </div>
        <Progress value={available.length ? (passed / available.length) * 100 : 0} />
        {next && (
          <Button asChild size="lg" className="h-11 self-start text-base">
            <Link href={`/learn/${next.id}/`} className="no-underline!">
              <PlayCircle className="size-5!" />
              {progress[next.id] ? "เรียนต่อ" : "เริ่มเรียน"}: บท {next.id} {next.title}
            </Link>
          </Button>
        )}
      </Card>

      <div className="space-y-4">
        {parts.map((part) => {
          const ls = lessons.filter((l) => l.part === part.id);
          const ready = ls.filter((l) => l.available);
          const done = ready.filter((l) => progress[l.id]?.passedAt).length;
          const open = openParts.includes(part.id);
          const units = [...new Set(ls.map((l) => l.unit))];
          return (
            <Collapsible
              key={part.id}
              open={open}
              onOpenChange={(o) => setOpenParts((s) => (o ? [...s, part.id] : s.filter((x) => x !== part.id)))}
            >
              <Card className="gap-0 py-0">
                <CollapsibleTrigger className="flex w-full items-start gap-3 rounded-xl p-4 text-left hover:bg-muted/60">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft font-bold text-primary">
                    {part.id}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg font-semibold">{part.title}</span>
                    <span className="block text-sm text-muted-foreground">{part.description}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">
                      {ready.length ? `ผ่าน ${done}/${ready.length} บท` : "ยังไม่เปิด"} · ทั้งหมด {ls.length} บท
                    </span>
                  </span>
                  <ChevronDown
                    className={`mt-2 size-5 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
                  />
                </CollapsibleTrigger>
                <CollapsibleContent className="border-t">
                  {units.map((unit) => (
                    <div key={unit}>
                      {unit && (
                        <p className="bg-muted/50 px-4 py-1.5 text-sm font-semibold text-muted-foreground">{unit}</p>
                      )}
                      <ul>
                        {ls
                          .filter((l) => l.unit === unit)
                          .map((l) => (
                            <LessonRow key={l.id} lesson={l} status={statusOf(l, progress)} best={progress[l.id]?.best} />
                          ))}
                      </ul>
                    </div>
                  ))}
                </CollapsibleContent>
              </Card>
            </Collapsible>
          );
        })}
      </div>

      <Alert className="mt-10 px-4 py-3">
        <HardDrive />
        <AlertTitle className="font-semibold">ผลการเรียนเก็บอยู่ในเบราว์เซอร์ของเครื่องนี้เท่านั้น</AlertTitle>
        <AlertDescription>
          <p>
            ไม่ได้ส่งขึ้นเซิร์ฟเวอร์ ถ้าล้างข้อมูลเบราว์เซอร์ ใช้โหมดไม่ระบุตัวตน หรือเปลี่ยนเครื่อง ผลจะหาย ควรกด
            “สำรองข้อมูล” เก็บไฟล์ไว้เป็นระยะ แล้วใช้ “นำเข้าจากไฟล์สำรอง” เมื่อย้ายเครื่อง (ไฟล์เดียวมีทั้งผลเรียนและผลสอบ)
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="outline" onClick={downloadBackup}>
              <Download /> สำรองข้อมูล
            </Button>
            <Button variant="outline" onClick={() => fileInput.current?.click()}>
              <Upload /> นำเข้าจากไฟล์สำรอง
            </Button>
            <input
              ref={fileInput}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importFile(f);
                e.target.value = "";
              }}
            />
          </div>
        </AlertDescription>
      </Alert>
    </main>
  );
}

function LessonRow({ lesson: l, status, best }: { lesson: LessonMeta; status: Status; best?: number }) {
  const icon = {
    passed: <CheckCircle2 className="size-5 text-ok" />,
    tried: <Circle className="size-5 text-warn" />,
    read: <BookOpen className="size-5 text-primary" />,
    new: <Circle className="size-5 text-muted-foreground/50" />,
    soon: <Lock className="size-4 text-muted-foreground/50" />,
  }[status];
  const label = {
    passed: `ผ่านแล้ว · ดีสุด ${best}%`,
    tried: `ยังไม่ผ่าน · ดีสุด ${best}%`,
    read: "อ่านแล้ว · ยังไม่ทำแบบทดสอบ",
    new: "",
    soon: "เร็วๆ นี้",
  }[status];

  const body = (
    <span className="flex items-start gap-3 px-4 py-3">
      <span className="mt-0.5 grid size-6 shrink-0 place-items-center">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">
          <span className="mr-1.5 text-sm text-muted-foreground tabular-nums">{l.id}</span>
          {l.title}
        </span>
        {l.summary && <span className="block text-sm text-muted-foreground">{l.summary}</span>}
        {(label || l.minutes > 0) && (
          <span className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
            {l.minutes > 0 && (
              <span className="flex items-center gap-1">
                <Clock className="size-3" /> {l.minutes} นาที
              </span>
            )}
            {label && <span className={status === "passed" ? "text-ok" : ""}>{label}</span>}
          </span>
        )}
      </span>
    </span>
  );

  return (
    <li className="border-t first:border-t-0">
      {l.available ? (
        <Link href={`/learn/${l.id}/`} className="block text-foreground no-underline! hover:bg-muted/60">
          {body}
        </Link>
      ) : (
        <span className="block opacity-60">{body}</span>
      )}
    </li>
  );
}
