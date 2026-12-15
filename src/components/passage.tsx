import { Fragment } from "react";
import type { Passage } from "@/lib/types";

export type BlankState = "empty" | "answered" | "ok" | "bad";

const blankStyle: Record<BlankState, string> = {
  empty: "border-border bg-muted text-muted-foreground",
  answered: "border-primary bg-brand-soft text-accent-foreground",
  ok: "border-ok bg-ok-soft text-ok",
  bad: "border-bad bg-bad-soft text-bad",
};

/**
 * แสดงบทความ ช่องว่าง [[id]] จะกลายเป็นป้ายเลขข้อ (กดแล้วเลื่อนไปที่ข้อนั้น)
 * numberOf: id ของข้อในบทความ -> เลขข้อที่แสดง
 */
export function PassageView({
  passage,
  numberOf,
  stateOf,
}: {
  passage: Passage;
  numberOf: Record<string, number>;
  stateOf: (questionId: string) => BlankState;
}) {
  return (
    <article className="rounded-2xl border bg-card p-5 sm:p-6">
      {passage.title && <h3 className="mb-3 text-lg font-semibold">{passage.title}</h3>}
      <div className="space-y-4">
        {passage.paragraphs.map((para, i) => (
          <p key={i} className="flex gap-3">
            {passage.numberedParagraphs && (
              <span className="mt-0.5 shrink-0 text-sm font-semibold text-muted-foreground tabular-nums">{i + 1}</span>
            )}
            <span>
              {para.split(/(\[\[[^\]]+\]\])/g).map((part, j) => {
                const m = part.match(/^\[\[([^\]]+)\]\]$/);
                if (!m) return <Fragment key={j}>{part}</Fragment>;
                const n = numberOf[m[1]];
                if (n === undefined) return <span key={j}>_____</span>;
                return (
                  <a
                    key={j}
                    href={`#q-${n}`}
                    className={`mx-0.5 inline-flex min-w-16 items-center justify-center rounded-md border px-2 text-sm font-semibold tabular-nums no-underline ${blankStyle[stateOf(m[1])]}`}
                  >
                    ({n})
                  </a>
                );
              })}
            </span>
          </p>
        ))}
      </div>
    </article>
  );
}
