import { getQuestions } from "@/lib/cachedQueries";
import { getServerTrack } from "@/lib/getServerTrack";
import { Track } from "@/lib/tracks";
import QuestionListClientWrapper, { type ListQuestion } from "./QuestionListClientWrapper";

export default async function InterviewQuestionList({ forcedTrack }: { forcedTrack?: Track } = {}) {
  const track = forcedTrack ?? (await getServerTrack());
  const [theory, output, debug] = await Promise.all([
    getQuestions({
      filters: { track, status: "published", type: "theory" },
      pageSize: 300,
    }).catch(() => ({ questions: [] })),
    getQuestions({
      filters: { track, status: "published", type: "output" },
      pageSize: 300,
    }).catch(() => ({ questions: [] })),
    getQuestions({
      filters: { track, status: "published", type: "debug" },
      pageSize: 300,
    }).catch(() => ({ questions: [] })),
  ]);
  // Only what the list shows: passing whole questions sent every answer to the
  // browser, about 0.5 MB of HTML on the JavaScript hub.
  const allQuestions: ListQuestion[] = [
    ...theory.questions,
    ...output.questions,
    ...debug.questions,
  ].map(({ id, slug, title, difficulty, type, category }) => ({
    id,
    slug,
    title,
    difficulty,
    type,
    category,
  }));

  const categories = Array.from(
    new Set(
      allQuestions.map((q) => q.category),
    ),
  ).sort();

  return (
    <QuestionListClientWrapper
      questions={allQuestions}
      categories={categories}
    />
  );
}
