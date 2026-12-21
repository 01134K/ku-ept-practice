import { Fragment, type ReactNode } from "react";

/** รองรับ **ตัวหนา** ในข้อความ */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i} className="font-semibold">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

/** ข้อความหลายย่อหน้า: บรรทัดว่างคั่นย่อหน้า, ขึ้นบรรทัดใหม่ภายในย่อหน้าได้ */
export function RichText({ text, className = "" }: { text: string; className?: string }) {
  return (
    <div className={`space-y-2 ${className}`}>
      {text.split(/\n{2,}/).map((para, i) => (
        <p key={i}>
          {para.split("\n").map((line, j) => (
            <Fragment key={j}>
              {j > 0 && <br />}
              {inline(line)}
            </Fragment>
          ))}
        </p>
      ))}
    </div>
  );
}

/** โจทย์: แทน _____ ด้วยช่องว่างที่มองเห็นชัด */
export function Prompt({ text }: { text: string }) {
  return (
    <>
      {text.split(/(_{3,})/g).map((part, i) =>
        /^_{3,}$/.test(part) ? (
          <span
            key={i}
            aria-label="ช่องว่าง"
            className="mx-1 inline-block w-16 translate-y-0.5 border-b-2 border-primary align-baseline"
          />
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}
