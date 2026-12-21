import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLesson, getLessons, neighbours } from "@/lib/lessons";
import { QuizRunner } from "./quiz-runner";

export function generateStaticParams() {
  return getLessons().map((l) => ({ id: l.id }));
}

export async function generateMetadata({ params }: PageProps<"/learn/[id]/quiz">): Promise<Metadata> {
  const { id } = await params;
  const l = getLesson(id);
  return { title: l ? `แบบทดสอบบท ${l.id} · KU-EPT` : "KU-EPT" };
}

export default async function QuizPage({ params }: PageProps<"/learn/[id]/quiz">) {
  const { id } = await params;
  const lesson = getLesson(id);
  if (!lesson) notFound();
  return <QuizRunner id={lesson.id} title={lesson.title} quiz={lesson.quiz} next={neighbours(id).next} />;
}
