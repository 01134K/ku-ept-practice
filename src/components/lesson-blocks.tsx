import { Fragment, type CSSProperties, type ReactNode } from "react";
import { AlertTriangle, Key, Languages, Lightbulb } from "lucide-react";
import type { Block, Role, SentencePart } from "@/lib/lesson-types";
import { inline } from "./text";

/** ข้อความบรรทัดเดียวหรือหลายบรรทัด (\n) */
function Text({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {inline(line)}
        </Fragment>
      ))}
    </>
  );
}

export const ROLES: Record<Role, { th: string; color: string }> = {
  S: { th: "ประธาน", color: "--role-blue" },
  V: { th: "กริยา", color: "--role-red" },
  O: { th: "กรรม", color: "--role-purple" },
  C: { th: "ส่วนเติมเต็ม", color: "--role-teal" },
  M: { th: "ส่วนขยาย", color: "--role-amber" },
  aux: { th: "กริยาช่วย", color: "--role-pink" },
  n: { th: "คำนาม", color: "--role-blue" },
  pron: { th: "คำสรรพนาม", color: "--role-teal" },
  v: { th: "คำกริยา", color: "--role-red" },
  adj: { th: "คุณศัพท์", color: "--role-purple" },
  adv: { th: "วิเศษณ์", color: "--role-amber" },
  prep: { th: "บุพบท", color: "--role-pink" },
  conj: { th: "คำเชื่อม", color: "--role-gray" },
  det: { th: "คำนำหน้านาม", color: "--role-gray" },
  x: { th: "", color: "--muted-foreground" },
};

const roleStyle = (role: Role): CSSProperties => {
  const c = `var(${ROLES[role].color})`;
  return {
    color: c,
    borderColor: `color-mix(in oklab, ${c} 55%, transparent)`,
    background: `color-mix(in oklab, ${c} 10%, transparent)`,
  };
};

/** ประโยคที่แยกเป็นชิ้น ระบายสีตามหน้าที่ และมีป้ายภาษาไทยใต้ชิ้น */
function Sentence({ parts, th, note }: { parts: SentencePart[]; th?: string; note?: string }) {
  return (
    <figure className="rounded-xl border bg-card p-3 sm:p-4">
      <div className="flex flex-wrap items-start gap-x-1.5 gap-y-2">
        {parts.map((p, i) =>
          p.role && p.role !== "x" ? (
            <span key={i} className="flex flex-col items-center">
              <span className="rounded-lg border-2 px-2 py-0.5 text-lg font-semibold" style={roleStyle(p.role)}>
                {p.text}
              </span>
              <span className="mt-0.5 text-xs font-medium" style={{ color: `var(${ROLES[p.role].color})` }}>
                {p.label ?? ROLES[p.role].th}
              </span>
            </span>
          ) : (
            <span key={i} className="flex flex-col items-center">
              <span className="px-0.5 py-0.5 text-lg">{p.text}</span>
              {p.label && <span className="mt-0.5 text-xs text-muted-foreground">{p.label}</span>}
            </span>
          ),
        )}
      </div>
      {(th || note) && (
        <figcaption className="mt-3 space-y-1 border-t pt-2 text-base">
          {th && <p className="text-muted-foreground">แปล: {inline(th)}</p>}
          {note && (
            <p>
              <Text text={note} />
            </p>
          )}
        </figcaption>
      )}
    </figure>
  );
}

const CALLOUT: Record<string, { icon: ReactNode; cls: string; title: string }> = {
  key: { icon: <Key className="size-4" />, cls: "border-primary/40 bg-brand-soft", title: "หัวใจของเรื่องนี้" },
  tip: { icon: <Lightbulb className="size-4" />, cls: "border-ok/40 bg-ok-soft", title: "เคล็ดลับ" },
  warn: { icon: <AlertTriangle className="size-4" />, cls: "border-warn/40 bg-warn-soft", title: "ระวัง" },
  thai: { icon: <Languages className="size-4" />, cls: "border-border bg-muted", title: "เทียบกับภาษาไทย" },
};

export function LessonBlock({ block: b }: { block: Block }) {
  switch (b.type) {
    case "p":
      return (
        <p>
          <Text text={b.text} />
        </p>
      );
    case "list": {
      const Tag = b.ordered ? "ol" : "ul";
      return (
        <Tag className={`space-y-1 pl-6 ${b.ordered ? "list-decimal" : "list-disc"}`}>
          {b.items.map((it, i) => (
            <li key={i}>
              <Text text={it} />
            </li>
          ))}
        </Tag>
      );
    }
    case "terms":
      return (
        <div className="grid gap-2 sm:grid-cols-2">
          {b.items.map((t, i) => (
            <div key={i} className="rounded-xl border bg-card p-3">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-lg font-bold text-primary">{t.term}</span>
                <span className="font-medium">{t.th}</span>
              </p>
              <p className="mt-1 text-muted-foreground">
                <Text text={t.meaning} />
              </p>
              {t.example && (
                <p className="mt-1 text-sm">
                  ตัวอย่าง: <Text text={t.example} />
                </p>
              )}
            </div>
          ))}
        </div>
      );
    case "compare":
      return (
        <div className={`grid gap-2 ${b.items.length >= 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
          {b.items.map((c, i) => (
            <div key={i} className="rounded-xl border bg-card p-3">
              <p className="mb-1 text-sm font-semibold text-primary">{c.label}</p>
              <p>
                <Text text={c.text} />
              </p>
            </div>
          ))}
        </div>
      );
    case "sentence":
      return <Sentence parts={b.parts} th={b.th} note={b.note} />;
    case "examples":
      return (
        <ul className="divide-y rounded-xl border bg-card">
          {b.items.map((e, i) => (
            <li key={i} className="px-3 py-2.5 sm:px-4">
              <p className="text-lg font-medium" lang="en">
                {inline(e.en)}
              </p>
              <p className="text-muted-foreground">{inline(e.th)}</p>
              {e.note && (
                <p className="mt-0.5 text-sm text-primary">
                  <Text text={e.note} />
                </p>
              )}
            </li>
          ))}
        </ul>
      );
    case "table":
      return (
        <figure className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full border-collapse text-left">
            {b.caption && <caption className="px-3 pt-2 text-left text-sm text-muted-foreground">{b.caption}</caption>}
            <thead>
              <tr className="border-b bg-muted/60">
                {b.head.map((h, i) => (
                  <th key={i} className="px-3 py-2 font-semibold">
                    {inline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((r, i) => (
                <tr key={i} className="border-b last:border-0">
                  {r.map((c, j) => (
                    <td key={j} className="min-w-28 px-3 py-2 align-top">
                      <Text text={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </figure>
      );
    case "callout": {
      const c = CALLOUT[b.tone] ?? CALLOUT.key;
      return (
        <aside className={`rounded-xl border p-3 sm:p-4 ${c.cls}`}>
          <p className="mb-1 flex items-center gap-1.5 font-semibold">
            {c.icon}
            {b.title ?? c.title}
          </p>
          <div>
            <Text text={b.text} />
          </div>
        </aside>
      );
    }
    case "steps":
      return (
        <ol className="space-y-2">
          {b.items.map((s, i) => (
            <li key={i} className="flex gap-3 rounded-xl border bg-card p-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                {i + 1}
              </span>
              <div>
                <p className="font-semibold">{inline(s.title)}</p>
                <p className="text-muted-foreground">
                  <Text text={s.text} />
                </p>
              </div>
            </li>
          ))}
        </ol>
      );
  }
}
