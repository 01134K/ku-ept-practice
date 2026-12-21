import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLesson, getLessons, getParts, neighbours } from "@/lib/lessons";
import { LessonView } from "./lesson-view";

export function generateStaticParams() {
  return getLessons().map((l) => ({ id: l.id }));
}

export async function generateMetadata({ params }: PageProps<"/learn/[id]">): Promise<Metadata> {
  const { id } = await params;
  const l = getLesson(id);
  return { title: l ? `บท ${l.id} ${l.title} · KU-EPT` : "KU-EPT" };
}

export default async function LessonPage({ params }: PageProps<"/learn/[id]">) {
  const { id } = await params;
  const lesson = getLesson(id);
  if (!lesson) notFound();
  const part = getParts().find((p) => p.id === lesson.part);
  return <LessonView lesson={lesson} partTitle={part?.title ?? ""} {...neighbours(id)} />;
}
