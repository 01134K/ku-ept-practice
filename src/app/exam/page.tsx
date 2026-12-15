import { getChapters } from "@/lib/chapters";
import { ExamRunner } from "./exam-runner";

export default function ExamPage() {
  return <ExamRunner chapters={getChapters()} />;
}
