import Link from "next/link";
import { getQuestions } from "@/lib/cachedQueries";
import { getServerTrack } from "@/lib/getServerTrack";
import DebugLabClientPage from "./DebugLabClientWrapper";
import { pageMeta } from "@/lib/seo/seo";
import { Metadata } from "next";

export const metadata: Metadata = pageMeta({
  title: "JavaScript Debug Lab — Enhance Your Debugging Skills with JSPrep Pro",
  description: "Improve your JavaScript debugging skills with the Debug Lab on JSPrep Pro. Learn to identify and fix issues in your code effectively, enhancing your problem-solving abilities and coding proficiency. Start debugging like a pro today!",
  path: `/debug-lab`,
  noindex: true, // Requires sign-in; has no content for search visitors
});

export default async function DebugLabPage() {
  const track = await getServerTrack();
  const { questions } = await getQuestions({
    filters: { track, status: "published", type: "debug" },
    pageSize: 300,
  });

  if (!questions.length) {
    return (
      <main className="doc doc--narrow">
        <h1>No questions in this mode yet</h1>
        <p>Choose another practice mode for this track.</p>
        <Link className="btn btn--primary" href="/theory">Practice concepts</Link>
      </main>
    );
  }
  const categories = Array.from(
    new Set(questions.map((q) => q.category)),
  ).sort();

  return (
    <DebugLabClientPage debugQuestions={questions} categories={categories} />
  );
}
