import { getChapters, getChapterSummaries } from "@/lib/chapters";
import { StartScreen } from "./start-screen";

export default function Home() {
  return <StartScreen chapters={getChapters()} summaries={getChapterSummaries()} />;
}
