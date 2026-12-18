import { catToSlug } from "@/lib/seo/seo";
import { getPublishedTopics, getQuestions } from "@/lib/cachedQueries";
import { getServerTrack } from "@/lib/getServerTrack";
import { Track } from "@/lib/tracks";
import QuestionListClientWrapper, {
  type ListQuestion,
} from "./QuestionListClientWrapper";

// The questions a track's hub lists. The hub's title and its live stats both
// count from this, so the numbers on the page always agree.
export async function getInterviewQuestions(
  track: Track,
): Promise<ListQuestion[]> {
  const [theory, output, debug] = await Promise.all(
    (["theory", "output", "debug"] as const).map((type) =>
      getQuestions({
        filters: { track, status: "published", type },
        pageSize: 300,
      }).catch(() => ({ questions: [] })),
    ),
  );
  // Only what the list shows: passing whole questions sent every answer to the
  // browser, about 0.5 MB of HTML on the JavaScript hub.
  return [...theory.questions, ...output.questions, ...debug.questions].map(
    ({ id, slug, title, difficulty, type, topicSlug, category }) => ({
      id,
      slug,
      title,
      difficulty,
      type,
      topicSlug,
      category,
    }),
  );
}

// "230+" for 231 questions: a floor that stays true for titles and snippets.
export function countFloor(n: number): string {
  return n >= 20 ? `${Math.floor(n / 10) * 10}+` : `${n}`;
}

export default async function InterviewQuestionList({
  forcedTrack,
}: { forcedTrack?: Track } = {}) {
  const track = forcedTrack ?? (await getServerTrack());
  const [allQuestions, topics] = await Promise.all([
    getInterviewQuestions(track),
    getPublishedTopics({ track }),
  ]);

  const categories = Array.from(
    new Set(allQuestions.map((q) => q.category)),
  ).sort();

  return (
    <QuestionListClientWrapper
      questions={allQuestions}
      categories={categories}
      guides={Object.fromEntries(
        categories.map((category) => {
          const group = allQuestions.filter((q) => q.category === category);
          const links = topics
            .filter((topic) => group.some((q) => q.topicSlug === topic.slug))
            .map((topic) => ({ href: "/" + topic.slug, title: topic.title }));
          if (group.some((q) => q.type === "theory")) {
            links.unshift({
              href: "/questions/" + catToSlug(category),
              title: category + " answers",
            });
          }
          return [category, links];
        }),
      )}
    />
  );
}
