"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ClipboardCheck } from "lucide-react";

const LINKS = [
  { href: "/", label: "บทเรียน", icon: BookOpen, match: (p: string) => p === "/" || p.startsWith("/learn") },
  {
    href: "/mock/",
    label: "ข้อสอบจำลอง",
    icon: ClipboardCheck,
    match: (p: string) => p.startsWith("/mock") || p.startsWith("/result"),
  },
];

/** แถบเมนูด้านบน (ซ่อนในหน้าทำข้อสอบ ซึ่งมีแถบของตัวเอง) */
export function SiteNav() {
  const path = usePathname();
  if (path.startsWith("/exam")) return null;
  return (
    <nav className="border-b bg-card/80 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-3xl items-center gap-1 px-4">
        <Link href="/" className="mr-auto font-bold text-primary no-underline!">
          KU-EPT
        </Link>
        {LINKS.map(({ href, label, icon: Icon, match }) => (
          <Link
            key={href}
            href={href}
            aria-current={match(path) ? "page" : undefined}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground no-underline! hover:bg-muted aria-[current=page]:bg-brand-soft aria-[current=page]:text-accent-foreground"
          >
            <Icon className="size-4" />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
