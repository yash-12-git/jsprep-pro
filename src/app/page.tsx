// app/page.tsx — SERVER COMPONENT
// Emotion cannot run in server components (uses createContext internally).
// This file is a pure server shell that:
//   1. Fetches track-specific data server-side
//   2. Injects JSON-LD schema tags (crawlers see this in initial HTML)
//   3. Renders <HomePageClient> which handles all Emotion / client logic

import { CONTENT_COUNTS } from "@/lib/contentCounts";
import type { Metadata } from "next";
import { Answers } from "@/components/seo/Answers";
import { pageMeta } from "@/lib/seo/seo";
import HomePageClient, { type HomeTrackData } from "./HomePageClient";

export const metadata: Metadata = pageMeta({
  title: "JavaScript Interview Questions & React Interview Prep — JSPrep Pro",
  description:
    `${CONTENT_COUNTS.total} frontend interview questions with AI scoring. Practice JavaScript closures, event loop, promises, React hooks, output prediction, and debugging.`,
  path: "/",
  keywords: [
    "javascript interview questions",
    "react interview questions",
    "frontend interview preparation",
    "javascript output questions",
    "javascript closures interview",
    "react hooks interview questions",
    "javascript event loop interview",
    "frontend developer interview india",
  ],
});
import {
  getPublishedTopics,
  getQuestions,
} from "@/lib/cachedQueries";
import type { FAQItem } from "@/lib/seo/seo";
import { AVAILABLE_TRACKS, Track } from "@/lib/tracks";

const SHARED_FAQ: FAQItem[] = [
  {
    question: "What is JSPrep Pro?",
    answer:
      `JSPrep Pro is a frontend interview preparation platform with ${CONTENT_COUNTS.total} questions covering JavaScript, React, TypeScript, and System Design. It includes AI-scored written answers, output prediction, debug challenges, Interview Sprint, and ${CONTENT_COUNTS.topics} topic deep-dives — all tailored for frontend developers.`,
  },
  {
    question: "Is JSPrep Pro free to use?",
    answer:
      `Yes. All ${CONTENT_COUNTS.total} questions across JavaScript, React, TypeScript, and System Design are free to read and practise, with no credit card required. A free account adds progress tracking, a daily streak, a weekly readiness score, one AI mock interview and 3 tries each of AI scoring, the AI tutor and the AI code checker. Pro adds more AI feedback and mock interviews within daily AI limits, your full study plan and longer sprints.`,
  },
  {
    question: "What is the Interview Sprint?",
    answer:
      "A Sprint is a timed practice round with questions from your selected track. Guests can try five questions and compare written answers with a reference. Sign in for AI grading and saved results.",
  },
  {
    question: "Which tracks does JSPrep Pro support?",
    answer:
      `JSPrep Pro supports JavaScript (${CONTENT_COUNTS.javascript} questions), React (${CONTENT_COUNTS.react}), TypeScript (${CONTENT_COUNTS.typescript}), and Frontend System Design (${CONTENT_COUNTS.systemDesign}). Switch between tracks from the top navigation.`,
  },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

// Static, so the CDN can cache it. The visitor's saved track is applied in the
// browser, which is why every track's summary is included.
export const revalidate = 3600;

async function getTrackData(track: Track): Promise<HomeTrackData> {
  const count = (type: "theory" | "output" | "debug" | "polyfill") =>
    getQuestions({
      filters: { track, status: "published", type },
      pageSize: 300,
    })
      .then((r) => r.questions.length);

  const [theory, output, debug, polyfill, topics] = await Promise.all([
    count("theory"),
    count("output"),
    count("debug"),
    count("polyfill"),
    getPublishedTopics({ track }),
  ]);
  return {
    theory,
    output,
    debug,
    polyfill,
    // The full topic documents hold whole guides; this page lists six titles.
    topics: topics.map(({ slug, title, difficulty, questionCount }) => ({
      slug,
      title,
      difficulty,
      questionCount,
    })),
  };
}

export default async function HomePage() {
  const entries = await Promise.all(
    AVAILABLE_TRACKS.map(async (t) => [t.id, await getTrackData(t.id)] as const),
  );
  const tracks = Object.fromEntries(entries) as Partial<Record<Track, HomeTrackData>>;

  return (
    <HomePageClient tracks={tracks}>
      <div className="doc doc--narrow">
        <Answers items={SHARED_FAQ} title="About JSPrep Pro" />
      </div>
    </HomePageClient>
  );
}
