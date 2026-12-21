import { getChapters } from "@/lib/chapters";
import { StartScreen } from "./start-screen";

export default function MockPage() {
  return <StartScreen chapters={getChapters()} />;
}
