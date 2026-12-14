import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DocClose, DocHero, DocSection } from "@/components/seo/DocParts";
import PolyfillPractice from "@/components/polyfill/PolyfillPractice";
import { breadcrumbSchema, MAX_TITLE, pageMeta, SITE } from "@/lib/seo/seo";
import { DIFF_LABEL } from "@/styles/tokens";
import {
  POLYFILL_HUB_PATH,
  polyfillName,
  polyfillPagePath,
  polyfillPageSlug,
} from "@/lib/polyfillPages";
import type { Question } from "@/types/question";
import { getPublicPolyfills } from "../data";
import InlineCode from "@/components/polyfill/InlineCode";

interface Props {
  params: Promise<{ slug: string }>;
}

export const revalidate = 3600;
export const dynamicParams = false;

export async function generateStaticParams() {
  const questions = await getPublicPolyfills();
  return questions.map((q) => ({ slug: polyfillPageSlug(q) }));
}

async function load(slug: string) {
  const questions = await getPublicPolyfills();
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

function title(q: Question): string {
  const name = polyfillName(q);
  const full = `${name} Polyfill: Interview Question & Free Practice`;
  return full.length <= MAX_TITLE ? full : `${name} Polyfill: Free Practice`;
}

function description(q: Question, tests: string[]): string {
  const name = polyfillName(q);
  const covers = tests.slice(1, 4).map((t) => t.charAt(0).toLowerCase() + t.slice(1));
  let d = `Write a ${name} polyfill and check it against ${tests.length || "real"} tests in your browser`;
  d += covers.length ? `, including: ${covers.join("; ")}.` : ".";
  d += " Free, no sign-up.";
  return d.length > 300 ? d.slice(0, d.lastIndexOf(" ", 297)) + "…" : d;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const found = await load(slug);
  if (!found) return {};
  const q = found.question;
  const name = polyfillName(q);
  return pageMeta({
    title: title(q),
    description: description(q, testNames(q.testCode ?? "")),
    path: polyfillPagePath(q),
    track: "javascript",
    keywords: [
      `${name.toLowerCase()} polyfill`,
      `implement ${name.toLowerCase()}`,
      `${name.toLowerCase()} interview question`,
      "javascript polyfill practice",
      "polyfill interview questions",
    ],
  });
}

export default async function PolyfillQuestionPage({ params }: Props) {
  const { slug } = await params;
  const found = await load(slug);
  if (!found) notFound();
  const { question: q, questions, index } = found;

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

  const learningResource = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: q.title,
    description: description(q, tests),
    url: `${SITE.domain}${path}`,
    learningResourceType: "Coding exercise",
    educationalLevel: DIFF_LABEL[q.difficulty] ?? "Core",
    teaches: `How ${name} works and how to implement it as a polyfill`,
    inLanguage: "en",
    isAccessibleForFree: true,
    isPartOf: {
      "@type": "CreativeWork",
      name: "JavaScript Polyfill Interview Questions",
      url: `${SITE.domain}${POLYFILL_HUB_PATH}`,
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
            { name: "JavaScript Polyfill Questions", path: POLYFILL_HUB_PATH },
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
              <Link href={POLYFILL_HUB_PATH}>Polyfill Questions</Link>
              <span>/</span>
              <span>{name}</span>
            </>
          }
          title={`${q.title} (Polyfill)`}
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
            starterCode={starter}
            testCode={q.testCode ?? ""}
            testCount={q.testCount ?? (tests.length || undefined)}
            hints={hints}
          />
        </section>

        {tests.length > 0 && (
          <section className="doc-block doc-prose">
            <h2>What the tests check</h2>
            <ol>
              {tests.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ol>
            <details className="answer-fold">
              <summary>View the test code</summary>
              <pre>
                <code>{q.testCode}</code>
              </pre>
            </details>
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

        {q.solutionCode && (
          <section className="doc-block doc-prose">
            <h2>Solution</h2>
            <p>Try the tests first. When you&apos;re done, or stuck, compare with this.</p>
            <details className="answer-fold">
              <summary>Show the reference solution and explanation</summary>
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
            </details>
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
            <Link href={POLYFILL_HUB_PATH}>
              All {questions.length} JavaScript polyfill questions
            </Link>
          </p>
          {related.length > 0 && (
            <>
              <h3>More {q.category.toLowerCase()} polyfills</h3>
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
          line={`${questions.length} JavaScript polyfill questions with tests, hints and solutions. No account needed to practise.`}
          actions={
            <Link href={POLYFILL_HUB_PATH} className="btn btn--primary">
              See all polyfill questions
            </Link>
          }
        />
      </main>
    </>
  );
}
