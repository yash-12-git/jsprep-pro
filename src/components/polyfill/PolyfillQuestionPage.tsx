/**
 * One playable polyfill question, for either hub
 * (/javascript-polyfill-questions/<page>, /react-polyfill-questions/<page>).
 * Server component: the problem, starter code, test list and solution are in
 * the server-rendered HTML; only the practice panel is interactive.
 */

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DocClose, DocHero } from "@/components/seo/DocParts";
import PolyfillPractice from "@/components/polyfill/PolyfillPractice";
import InlineCode from "@/components/polyfill/InlineCode";
import TrackedDetails from "@/components/polyfill/TrackedDetails";
import { breadcrumbSchema, fitTitle, MAX_TITLE, pageMeta, SITE } from "@/lib/seo/seo";
import { DIFF_LABEL } from "@/styles/tokens";
import { getPublicPolyfills } from "@/lib/publicPolyfills";
import {
  POLYFILL_TRACKS,
  polyfillName,
  polyfillPagePath,
  polyfillPageSlug,
  type PolyfillTrack,
} from "@/lib/polyfillPages";
import type { Question } from "@/types/question";
import { reactPracticeTitles } from "@/data/seo/searchTitles";
import { polyfillMistakes } from "@/data/polyfillMistakes";

export async function polyfillStaticParams(track: PolyfillTrack) {
  const questions = await getPublicPolyfills(track);
  return questions.map((q) => ({ slug: polyfillPageSlug(q) }));
}

async function load(track: PolyfillTrack, slug: string) {
  const questions = await getPublicPolyfills(track);
  const index = questions.findIndex((q) => polyfillPageSlug(q) === slug);
  if (index === -1) return null;
  return { question: questions[index], questions, index };
}

/** Test names, in order, from the test(...) calls in the test code. */
function testNames(testCode: string): string[] {
  const names: string[] = [];
  const re = /^\s*test\((['"])((?:\\.|(?!\1).)*)\1/gm;
  let m: RegExpExecArray | null;
  while ((m = re.exec(testCode))) names.push(m[2].replace(/\\(.)/g, "$1"));
  return names;
}

/** The requirement text: paragraphs, with "• " lines as a list. */
function Requirements({ text }: { text: string }) {
  const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  return (
    <>
      {blocks.map((block, i) => {
        const lines = block.split("\n").map((l) => l.trim());
        const bullets = lines.filter((l) => l.startsWith("• "));
        const intro = lines.filter((l) => !l.startsWith("• "));
        return (
          <div key={i}>
            {intro.length > 0 && (
              <p>
                <InlineCode text={intro.join(" ")} />
              </p>
            )}
            {bullets.length > 0 && (
              <ul>
                {bullets.map((b, j) => (
                  <li key={j}>
                    <InlineCode text={b.slice(2)} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </>
  );
}

function title(track: PolyfillTrack, q: Question): string {
  const name = polyfillName(q);
  if (track === "react") {
    const practiceTitle = reactPracticeTitles[polyfillPageSlug(q)];
    if (practiceTitle) return practiceTitle;
    const full = `${name} from Scratch: React Interview Question & Practice`;
    return full.length <= MAX_TITLE ? full : `${name} from Scratch: React Practice`;
  }
  const full = `${name} Polyfill: Interview Question & Free Practice`;
  return full.length <= MAX_TITLE ? full : `${name} Polyfill: Free Practice`;
}

function description(track: PolyfillTrack, q: Question, tests: string[]): string {
  const name = polyfillName(q);
  const count = tests.length ? `${tests.length} ${tests.length === 1 ? "test" : "tests"}` : "tests";
  const check = `Run ${count} in your browser and compare your code with the solution.`;
  if (track === "react") {
    switch (polyfillPageSlug(q)) {
      case "usesyncexternalstore":
        return `Build a store with subscribe and getSnapshot for React’s useSyncExternalStore. ${check}`;
      case "react-memo":
        return `Implement React.memo with shallow prop comparison in JavaScript. ${check}`;
    }
  }
  const task = track === "react"
    ? `Implement ${name} in plain JavaScript.`
    : `Build a JavaScript polyfill for ${name}.`;
  return `${task} ${check}`;
}

function keywords(track: PolyfillTrack, q: Question): string[] {
  const name = polyfillName(q).toLowerCase();
  if (track === "react") {
    return [
      `implement ${name}`,
      `${name} from scratch`,
      `${name} implementation`,
      `${name} interview question`,
      "react polyfill questions",
      "react machine coding",
    ];
  }
  return [
    `${name} polyfill`,
    `implement ${name}`,
    `${name} interview question`,
    "javascript polyfill practice",
    "polyfill interview questions",
  ];
}

export async function polyfillQuestionMetadata(
  track: PolyfillTrack,
  slug: string,
): Promise<Metadata> {
  const found = await load(track, slug);
  if (!found) return {};
  const q = found.question;
  return pageMeta({
    title: fitTitle(title(track, q)),
    description: description(track, q, testNames(q.testCode ?? "")),
    path: polyfillPagePath(q),
    track,
    keywords: keywords(track, q),
  });
}

export default async function PolyfillQuestionPage({
  track,
  slug,
}: {
  track: PolyfillTrack;
  slug: string;
}) {
  const found = await load(track, slug);
  if (!found) notFound();
  const { question: q, questions, index } = found;
  const config = POLYFILL_TRACKS[track];

  const name = polyfillName(q);
  const path = polyfillPagePath(q);
  const tests = testNames(q.testCode ?? "");
  const starter = q.starterCode || q.code || "";
  const hints = q.hints?.length ? q.hints : q.hint ? [q.hint] : [];
  const prev = questions[index - 1];
  const next = questions[index + 1];
  const related = questions
    .filter((r) => r.id !== q.id && r.category === q.category)
    .slice(0, 5);
  const revealParams = { question_type: "polyfill", track, slug: q.slug };
  // Only show mistakes whose test is on this page, in case the live tests
  // and the repo drift apart before the next sync.
  const mistakes = (polyfillMistakes[q.slug] ?? []).filter((m) => tests.includes(m.test));

  const learningResource = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: q.title,
    description: description(track, q, tests),
    url: `${SITE.domain}${path}`,
    learningResourceType: "Coding exercise",
    educationalLevel: DIFF_LABEL[q.difficulty] ?? "Core",
    teaches:
      track === "react"
        ? `How ${name} works inside React, by implementing it`
        : `How ${name} works and how to implement it as a polyfill`,
    inLanguage: "en",
    isAccessibleForFree: true,
    isPartOf: {
      "@type": "CreativeWork",
      name: `${config.label} Polyfill Interview Questions`,
      url: `${SITE.domain}${config.hubPath}`,
    },
    provider: { "@type": "Organization", name: SITE.name, url: SITE.domain },
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: `${config.label} Polyfill Questions`, path: config.hubPath },
            { name: q.title, path },
          ]),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: learningResource }}
      />

      <main className="doc doc--narrow polyfill-page">
        <DocHero
          crumbs={
            <>
              <Link href="/">Home</Link>
              <span>/</span>
              <Link href={config.hubPath}>{config.label} Polyfill Questions</Link>
              <span>/</span>
              <span>{name}</span>
            </>
          }
          title={track === "react" ? `${q.title} (React from scratch)` : `${q.title} (Polyfill)`}
          meta={
            <>
              <span className="chip">{DIFF_LABEL[q.difficulty] ?? "Core"}</span>
              <span className="chip">{q.category}</span>
              {tests.length > 0 && (
                <span className="chip chip--cool">{tests.length} tests</span>
              )}
              <span className="chip chip--ok">Free</span>
            </>
          }
        />

        <section className="doc-block doc-prose">
          <h2>The problem</h2>
          <Requirements text={q.question ?? ""} />
        </section>

        <section className="doc-block" aria-label="Practice">
          <PolyfillPractice
            id={q.id}
            slug={q.slug}
            track={track}
            starterCode={starter}
            testCode={q.testCode ?? ""}
            testCount={q.testCount ?? (tests.length || undefined)}
            hints={hints}
          />
        </section>

        {track === "react" && slug === "usestate" && (
          <section className="doc-block doc-prose" id="state-slot-trace">
            <h2>Trace two state slots across renders</h2>
            <p>Try this diagnostic for a hook implementation that stores values in an array.
              Reset the cursor at the start of each render and keep the array between renders.</p>
            <pre><code>{`const [quantity, setQuantity] = useState(2)  // slot 0
const [gift, setGift] = useState(false)      // slot 1
// In a click handler after this render:
setQuantity(n => n + 1)
setGift(true)`}</code></pre>
            <p>The next render should read <code>3</code> and <code>true</code>. If slot 0 still
              contains 2, check whether the setter reads the shared cursor after both calls have
              advanced it. Capture each slot index when the hook runs. Read the current value at
              that index when applying a functional update.</p>
            <p>This array models one component. A real renderer also needs to keep each component’s
              state separate. Review <Link href="/blog/javascript/javascript-closures-interview">how closures keep bindings alive</Link>.</p>
          </section>
        )}
        {tests.length > 0 && (
          <section className="doc-block doc-prose">
            <h2>What the tests check</h2>
            <ol>
              {tests.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ol>
            <TrackedDetails
              className="answer-fold"
              summary="View the test code"
              params={{ ...revealParams, kind: "tests" }}
            >
              <pre>
                <code>{q.testCode}</code>
              </pre>
            </TrackedDetails>
          </section>
        )}

        {q.keyInsight && (
          <section className="doc-block doc-prose">
            <h2>What interviewers look for</h2>
            <p>
              <InlineCode text={q.keyInsight} />
            </p>
          </section>
        )}

        {mistakes.length > 0 && (
          <section className="doc-block doc-prose" id="common-mistakes">
            <h2>Common wrong answers</h2>
            <p>
              {mistakes.length === 1
                ? "A mistake"
                : `${mistakes.length} mistakes`}{" "}
              candidates often make with {name}, and the test that catches each one.
            </p>
            {mistakes.map((m) => (
              <div key={m.mutant}>
                <h3>
                  <InlineCode text={m.title} />
                </h3>
                <p>
                  <InlineCode text={m.why} />
                </p>
                <p>
                  <small>
                    Caught by the test: <em>{m.test}</em>
                  </small>
                </p>
              </div>
            ))}
          </section>
        )}

        {q.solutionCode && (
          <section className="doc-block doc-prose">
            <h2>Solution</h2>
            <p>Try the tests first. When you&apos;re done, or stuck, compare with this.</p>
            <TrackedDetails
              className="answer-fold"
              summary="Show the reference solution and explanation"
              params={{ ...revealParams, kind: "solution" }}
            >
              <pre>
                <code>{q.solutionCode}</code>
              </pre>
              {q.explanation && q.explanation !== q.question && (
                <>
                  <h3>How it works</h3>
                  <p>
                    <InlineCode text={q.explanation} />
                  </p>
                </>
              )}
            </TrackedDetails>
          </section>
        )}

        <nav className="doc-block doc-prose" aria-label="More polyfill questions">
          <h2>Keep practising</h2>
          <p>
            {prev && (
              <>
                Previous: <Link href={polyfillPagePath(prev)}>{prev.title}</Link>
                <br />
              </>
            )}
            {next && (
              <>
                Next: <Link href={polyfillPagePath(next)}>{next.title}</Link>
                <br />
              </>
            )}
            <Link href={config.hubPath}>
              All {questions.length} {config.label} polyfill questions
            </Link>
          </p>
          {related.length > 0 && (
            <>
              <h3>More {q.category.toLowerCase()} questions</h3>
              <ul>
                {related.map((r) => (
                  <li key={r.id}>
                    <Link href={polyfillPagePath(r)}>{r.title}</Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </nav>

        <DocClose
          title="Every polyfill question is free"
          line={`${questions.length} ${config.label} polyfill questions with tests, hints and solutions. No account needed to practise.`}
          actions={
            <>
              <Link href={config.hubPath} className="btn btn--primary">
                See all {config.label} polyfill questions
              </Link>
              <Link
                href={POLYFILL_TRACKS[track === "react" ? "javascript" : "react"].hubPath}
                className="btn"
              >
                {track === "react" ? "JavaScript polyfills" : "React polyfills"}
              </Link>
            </>
          }
        />
      </main>
    </>
  );
}
