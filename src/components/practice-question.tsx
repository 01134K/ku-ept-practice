"use client";

import { Fragment } from "react";
import { Check, Lightbulb, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { Question } from "@/lib/types";
import { inline, RichText } from "./text";

/** โจทย์บทเรียน: รองรับ _____ ช่องว่าง, **ตัวหนา**, `อังกฤษ` และ \n */
function LessonPrompt({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, li) => (
        <Fragment key={li}>
          {li > 0 && <br />}
          {line.split(/(_{3,})/g).map((part, i) =>
            /^_{3,}$/.test(part) ? (
              <span
                key={i}
                aria-label="ช่องว่าง"
                className="mx-1 inline-block w-16 translate-y-0.5 border-b-2 border-primary align-baseline"
              />
            ) : (
              <Fragment key={i}>{inline(part)}</Fragment>
            ),
          )}
        </Fragment>
      ))}
    </>
  );
}

/**
 * ข้อฝึกหนึ่งข้อ: เลือกคำตอบ แล้วเมื่อ revealed จะแสดงถูก/ผิด เหตุผลรายตัวเลือก คำอธิบาย และเทคนิค
 * choiceOrder = ลำดับตัวเลือกที่แสดง (เลขตัวเลือกเดิม เริ่มที่ 1)
 */
export function PracticeQuestion({
  question: q,
  number,
  choiceOrder,
  chosen,
  onChoose,
  revealed,
  name,
}: {
  question: Question;
  number?: number;
  choiceOrder: number[];
  chosen: number | undefined;
  onChoose: (choice: number) => void;
  revealed: boolean;
  name: string;
}) {
  const right = chosen === q.answer;
  return (
    <div className="space-y-4 text-base">
      <div className="flex gap-3">
        {number !== undefined && (
          <span
            className={`grid size-8 shrink-0 place-items-center rounded-lg text-sm font-bold tabular-nums ${
              revealed ? (right ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad") : "bg-muted"
            }`}
          >
            {number}
          </span>
        )}
        <p className="flex-1 pt-0.5 text-lg leading-relaxed">
          <LessonPrompt text={q.prompt ?? ""} />
        </p>
        {revealed && (
          <Badge className={`self-start ${right ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad"}`}>
            {right ? <Check /> : <X />}
            {right ? "ถูก" : "ผิด"}
          </Badge>
        )}
      </div>

      {!revealed ? (
        <RadioGroup
          value={chosen !== undefined ? String(chosen) : ""}
          onValueChange={(v) => onChoose(Number(v))}
          className="gap-2"
          aria-label="ตัวเลือก"
        >
          {choiceOrder.map((orig, i) => {
            const id = `${name}-${orig}`;
            return (
              <Label
                key={orig}
                htmlFor={id}
                className="flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-base font-normal transition-colors hover:bg-muted/60 has-data-[state=checked]:border-primary has-data-[state=checked]:bg-brand-soft"
              >
                <RadioGroupItem id={id} value={String(orig)} />
                <span className="w-4 text-sm font-semibold text-muted-foreground tabular-nums">{i + 1}.</span>
                <span className="flex-1">{inline(q.choices[orig - 1])}</span>
              </Label>
            );
          })}
        </RadioGroup>
      ) : (
        <>
          <ul className="grid gap-2">
            {choiceOrder.map((orig, i) => {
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
                      <span>{inline(q.choices[orig - 1])}</span>
                      {(isAnswer || isChosen) && (
                        <span className={`ml-2 text-sm font-semibold ${isAnswer ? "text-ok" : "text-bad"}`}>
                          {isAnswer ? "✓ คำตอบที่ถูก" : "✗ ที่คุณเลือก"}
                        </span>
                      )}
                      {q.choiceNotes?.[orig - 1] && (
                        <p className="mt-1 text-sm text-muted-foreground">{inline(q.choiceNotes[orig - 1])}</p>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="rounded-xl bg-muted p-4">
            <p className="mb-2 text-sm font-semibold text-primary">เหตุผล</p>
            <RichText text={q.explanation} />
          </div>
          {q.tip && (
            <div className="flex gap-2 rounded-xl border border-warn/40 bg-warn-soft p-4 text-sm">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-warn" />
              <p>
                <span className="font-semibold text-warn">เทคนิค: </span>
                {inline(q.tip)}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
