import { getLessonMetas, getParts } from "@/lib/lessons";
import { LearnHome } from "./learn-home";

export default function Home() {
  return <LearnHome parts={getParts()} lessons={getLessonMetas()} />;
}
