import { getChapters } from "@/lib/chapters";
import { ResultView } from "./result-view";

export default function ResultPage() {
  return <ResultView chapters={getChapters()} />;
}
