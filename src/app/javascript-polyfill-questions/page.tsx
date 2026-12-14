import type { Metadata } from "next";
import Link from "next/link";
import {
  DocClose,
  DocHero,
  DocSection,
  FaqRows,
  LinkGrid,
  RelatedLinks,
  TipSteps,
} from "@/components/seo/DocParts";
import { breadcrumbSchema, faqSchema, pageMeta, SITE } from "@/lib/seo/seo";
import { DIFF_LABEL } from "@/styles/tokens";
import { getPublicPolyfills } from "./data";
import {
  POLYFILL_CATEGORY_ORDER,
  POLYFILL_HUB_PATH,
  polyfillName,
  polyfillPagePath,
} from "@/lib/polyfillPages";
import type { Question } from "@/types/question";

export const revalidate = 3600;

// The count in the title has to work before the questions load, and there are
// 25. The page body uses the live count.
export const metadata: Metadata = pageMeta({
  title: "JavaScript Polyfill Practice: 25 Free Interview Questions",
  description:
    "Practice JavaScript polyfill interview questions free: write map, reduce, bind, Promise.all, debounce, throttle and deep clone, then run real edge-case tests in your browser. No sign-up needed.",
  path: POLYFILL_HUB_PATH,
  track: "javascript",
  keywords: [
    "javascript polyfill practice",
    "practice polyfill js",
    "polyfill interview questions",
    "javascript polyfill interview questions",
    "js polyfill questions",
    "implement polyfill javascript",
    "promise.all polyfill",
    "bind polyfill",
    "debounce polyfill",
    "array map polyfill",
    "reduce polyfill",
    "free javascript coding practice",
  ],
});

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** The first sentence of the problem, without the "Implement ..." restatement. */
function summary(q: Question): string {
  const first = (q.question ?? "").split("\n")[0].trim();
  return first.length > 200 ? first.slice(0, first.lastIndexOf(" ", 197)) + "…" : first;
}

const FAQ = [
  {
    question: "What is a polyfill in JavaScript?",
    answer:
      "A polyfill is code that implements a built-in feature for environments that don't have it, for example a version of Array.prototype.includes or Promise.allSettled for an older browser. In interviews, 'write a polyfill' means re-implementing a built-in from scratch so the interviewer can see whether you understand exactly how it behaves.",
  },
  {
    question: "Is the polyfill practice on JSPrep Pro free?",
    answer:
      "Yes. Every JavaScript polyfill question here is free, including the test runner, hints and reference solutions. You don't need an account to write code and run the tests; sign in only if you want your solved questions saved.",
  },
  {
    question: "Which polyfills are asked most in JavaScript interviews?",
    answer:
      "The most common are Array.prototype.map, filter and reduce, Function.prototype.bind, call and apply, Promise.all and its siblings (allSettled, race, any), debounce and throttle, deep clone, curry, memoize and an EventEmitter. All of them are on this page.",
  },
  {
    question: "How are my answers checked?",
    answer:
      "Your code runs in a sandboxed iframe in your browser together with a set of tests. Each test reports separately, and a failing test tells you what it expected and what your code returned, so you can see which edge case you missed.",
  },
  {
    question: "What edge cases do interviewers look for in polyfills?",
    answer:
      "Sparse arrays and thisArg for array methods, reduce on an empty array without an initial value, calling a bound function with new, rejection order and empty inputs for promise combinators, leading and trailing calls for debounce and throttle, and circular references, Dates, Maps and Sets for deep clone. Each question's tests cover its own set.",
  },
];

const EDGE_CASES = [
  {
    title: "Array methods",
    desc: "Holes in sparse arrays, thisArg, reading the length once, and reduce on an empty array with no initial value.",
  },
  {
    title: "bind, call and apply",
    desc: "A bound function called with new, partial arguments, primitives as this, and not leaving properties behind on the context.",
  },
  {
    title: "Promise combinators",
    desc: "Results in input order, the first rejection in time, empty iterables, non-promise values and any iterable, not just arrays.",
  },
  {
    title: "debounce and throttle",
    desc: "leading and trailing options, the latest arguments and this, and cancel().",
  },
  {
    title: "Deep clone",
    desc: "Circular and shared references, Dates, RegExps, Maps, Sets, prototypes and Symbol keys.",
  },
  {
    title: "Utilities",
    desc: "once with falsy results, memoize keys that don't collide, curry with any grouping, compose with several arguments.",
  },
];

export default async function JavaScriptPolyfillQuestionsPage() {
  const questions = await getPublicPolyfills();

  const categories = [
    ...POLYFILL_CATEGORY_ORDER,
    ...new Set(questions.map((q) => q.category)),
  ].filter((c, i, arr) => arr.indexOf(c) === i);
  const byCategory = categories
    .map((cat) => ({ cat, items: questions.filter((q) => q.category === cat) }))
    .filter(({ items }) => items.length > 0);
  const count = questions.length;

  const itemList = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "JavaScript polyfill interview questions",
    numberOfItems: count,
    itemListElement: questions.map((q, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: q.title,
      url: `${SITE.domain}${polyfillPagePath(q)}`,
    })),
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: breadcrumbSchema([
            { name: "Home", path: "/" },
            {
              name: "JavaScript Interview Questions",
              path: "/javascript-interview-questions",
            },
            { name: "JavaScript Polyfill Questions", path: POLYFILL_HUB_PATH },
          ]),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: itemList }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: faqSchema(FAQ) }}
      />

      <main className="doc">
        <DocHero
          crumbs={
            <>
              <Link href="/">Home</Link>
              <span>/</span>
              <Link href="/javascript-interview-questions">JavaScript</Link>
              <span>/</span>
              <span>Polyfill Questions</span>
            </>
          }
          title={
            <>
              JavaScript Polyfill Interview Questions
              <br />
              Practice free, with real tests
            </>
          }
          lede={
            <>
              Write <strong>polyfills</strong> for <code>map</code>,{" "}
              <code>reduce</code>, <code>bind</code>, <code>Promise.all</code>,{" "}
              <code>debounce</code>, deep clone and more, then run edge-case
              tests in your browser and see exactly which ones fail and why.{" "}
              <strong>Every question is free</strong>, and you don&apos;t need an
              account to practise.
            </>
          }
          meta={
            <>
              <span>{count} questions</span>
              <span>Free, no sign-up</span>
              <span>Tests run in your browser</span>
              <span>Hints and solutions</span>
            </>
          }
          actions={
            questions[0] && (
              <>
                <Link href={polyfillPagePath(questions[0])} className="btn btn--primary">
                  Start with {polyfillName(questions[0])}
                </Link>
                <a href="#questions" className="btn">
                  Browse all {count}
                </a>
              </>
            )
          }
        />

        <DocSection
          title="How the practice works"
          line="Like a coding interview, but you get the test results back."
        >
          <TipSteps
            items={[
              {
                title: "Read the requirements",
                desc: "Each question spells out the behaviour to match, including the edge cases the built-in handles.",
              },
              {
                title: "Write your polyfill",
                desc: "Code in the editor on the question's page. Your draft is saved on your device.",
              },
              {
                title: "Run the tests",
                desc: "Every test reports on its own. A failure shows what was expected and what your code returned.",
              },
              {
                title: "Get unstuck",
                desc: "Reveal hints one at a time, then compare your answer with the reference solution and explanation.",
              },
            ]}
          />
        </DocSection>

        {byCategory.length > 1 && (
          <DocSection title="Jump to a category">
            <LinkGrid
              items={byCategory.map(({ cat, items }) => ({
                href: `#${slugify(cat)}`,
                title: cat,
                note: `${items.length} questions`,
              }))}
            />
          </DocSection>
        )}

        <div id="questions">
          {byCategory.map(({ cat, items }) => (
            <DocSection
              key={cat}
              id={slugify(cat)}
              title={`${cat} polyfills`}
              line={`${items.length} questions`}
            >
              <ul className="q-list">
                {items.map((q) => (
                  <li key={q.id}>
                    <Link href={polyfillPagePath(q)} className="q-row">
                      <span className="chip">
                        {DIFF_LABEL[q.difficulty] ?? "Core"}
                      </span>
                      <span className="q-row__title">
                        {q.title}
                        <small style={{ display: "block", color: "var(--color-muted)", fontSize: "var(--text-sm)" }}>
                          {summary(q)}
                        </small>
                      </span>
                      {q.testCount ? (
                        <span className="chip chip--cool">{q.testCount} tests</span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </DocSection>
          ))}
        </div>

        <DocSection
          title="What interviewers check in a polyfill"
          line="A polyfill that handles the happy path is half an answer. These are the edge cases the tests cover."
        >
          <TipSteps items={EDGE_CASES} />
        </DocSection>

        <DocSection title="Polyfill interview questions: FAQ">
          <FaqRows items={FAQ.map((f) => ({ q: f.question, a: f.answer }))} />
        </DocSection>

        <DocClose
          title="Free, all of it"
          line={`All ${count} JavaScript polyfill questions, their tests, hints and solutions are free. Sign in only if you want your progress saved.`}
          actions={
            questions[0] && (
              <Link href={polyfillPagePath(questions[0])} className="btn btn--primary">
                Start practising
              </Link>
            )
          }
        />

        <DocSection title="More JavaScript interview practice">
          <RelatedLinks
            items={[
              {
                href: "/javascript-interview-questions",
                text: "JavaScript Interview Questions with Answers",
              },
              {
                href: "/javascript-output-questions",
                text: "JavaScript Output Questions: predict the console.log",
              },
              {
                href: "/javascript-tricky-questions",
                text: "Tricky JavaScript Questions",
              },
              {
                href: "/javascript-interview-cheatsheet",
                text: "JavaScript Interview Cheat Sheet",
              },
            ]}
          />
        </DocSection>
      </main>
    </>
  );
}
