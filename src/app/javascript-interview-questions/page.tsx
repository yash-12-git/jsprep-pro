import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { pageMeta, SEO_YEAR } from "@/lib/seo/seo";
import QuestionList, { countFloor, getInterviewQuestions } from "./QuestionList";
import {
  DocClose,
  DocHero,
  DocSection,
  FaqRows,
  LinkGrid,
  RelatedLinks,
  TipSteps,
} from "@/components/seo/DocParts";

// ─── Static metadata ──────────────────────────────────────────────────────────

export async function generateMetadata(): Promise<Metadata> {
  // Bing showed this page 560 times for 13 clicks with a generic snippet; the
  // count and the practice formats are what set it apart in results. The count
  // comes from the same query as the list, so title and stats agree.
  const count = countFloor((await getInterviewQuestions("javascript")).length);
  return pageMeta({
    title: `${count} JavaScript Interview Questions With Answers (${SEO_YEAR})`,
    description: `${count} JavaScript interview questions with answers on closures, the event loop, promises, this and prototypes, plus output puzzles and debug tasks. Free.`,
    path: "/javascript-interview-questions",
  });
}

// ─── FAQ schema (static, does not need Firestore) ────────────────────────────

const STATIC_FAQS = [
  {
    q: "What is a closure in JavaScript?",
    a: "A closure is a function together with the variables it could see where it was written. It keeps those variables alive after the outer function returns. It holds the variables themselves, not copies, so it sees later changes.",
  },
  {
    q: "What is the difference between var, let, and const?",
    a: "var is scoped to the function and reads as undefined before its line runs. let and const are scoped to the block and throw a ReferenceError before their line (the temporal dead zone). const stops reassignment, but an object assigned to it can still be changed.",
  },
  {
    q: "What is the event loop in JavaScript?",
    a: "JavaScript runs one task at a time, such as a script, a timer callback or an event handler. When the task finishes, every queued microtask runs (promise callbacks, queueMicrotask), then the browser may render, then the next task starts. That's why a resolved promise's callback always runs before a setTimeout of 0.",
  },
  {
    q: "What is the difference between == and === in JavaScript?",
    a: "=== compares without converting types. == converts first, following a fixed set of rules: null == undefined is true, and \"5\" == 5 is true because the string becomes a number. Use === unless you specifically want null and undefined treated as equal.",
  },
  {
    q: "How does prototypal inheritance work in JavaScript?",
    a: "Every object has a hidden link to another object, its prototype. If a property isn't on the object, JavaScript looks it up on the prototype, then its prototype, until it reaches null. class syntax builds the same chain; Object.create() sets the link directly.",
  },
  {
    q: "What is async/await in JavaScript?",
    a: "An async function always returns a promise. await pauses only that function until the promise settles; the rest of the program keeps running. The code after an await resumes as a microtask.",
  },
  {
    q: "What is the difference between null and undefined?",
    a: "undefined is what JavaScript gives you when nothing was set: an unassigned variable, a missing property, a function with no return. null is a value a programmer sets to mean \"empty on purpose\". typeof null is \"object\", a bug kept for compatibility.",
  },
  {
    q: "How does hoisting work in JavaScript?",
    a: "Nothing actually moves. Before running a scope, JavaScript creates its variables: var ones start as undefined, function declarations start fully defined, and let, const and class exist but can't be used until their line runs.",
  },
];

// ─── Static topic sections (shown while QuestionList loads / as SEO content) ─

const TOPIC_SECTIONS = [
  {
    title: "Closures & Scope",
    href: "/javascript-closure-interview-questions",
  },
  {
    title: "Event Loop & Async",
    href: "/javascript-event-loop-interview-questions",
  },
  {
    title: "Execution Context",
    href: "/javascript-execution-context-interview-questions",
  },
  {
    title: "Prototypes & Inheritance",
    href: "/javascript-prototype-interview-questions",
  },
  {
    title: "Type Coercion",
    href: "/javascript-type-coercion-interview-questions",
  },
  {
    title: "Hoisting & TDZ",
    href: "/javascript-hoisting-interview-questions",
  },
];

const PREP_TIPS = [
  {
    title: "Explain why, not just what",
    desc: "Saying \"closures remember variables\" is a definition. Explaining that they hold the variable, not a copy, and showing the loop bug that follows, is what gets follow-up questions right.",
  },
  {
    title: "Predict output before running",
    desc: "Read the snippet, write down what it logs, then check. Getting it wrong and finding out why is where the learning happens.",
  },
  {
    title: "Practise bugs that don't crash",
    desc: "The hard interview bugs run without errors and give the wrong result: a stale closure, a missing await, a mutated argument. The debug lab is built from those.",
  },
  {
    title: "Cover the core topics first",
    desc: "Closures, this, the event loop, promises and async/await, prototypes, type coercion and hoisting come up again and again. Get those solid before going wide.",
  },
  {
    title: "Formats vary by company",
    desc: "Rounds and emphasis differ between companies. Ask your recruiter what to expect, and look for recent interview reports from candidates at that company.",
  },
  {
    title: "Practise against the clock",
    desc: "Knowing an answer and saying it clearly with a timer running are different skills. A sprint gives you 5, 10 or more questions at interview pace.",
  },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function JSInterviewQuestionsPage() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: STATIC_FAQS.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        key="faq-schema-interview-questions-page"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <main className="doc">
        <DocHero
          title="JavaScript Interview Questions"
          lede={
            <>
              Questions on closures, the event loop, promises,{" "}
              <code>this</code>, prototypes and coercion, with answers you can
              explain out loud. Many come with code to predict or a bug to fix.
            </>
          }
          actions={
            <>
              <Link href="/dashboard" className="btn btn--primary">
                Practice now, it’s free
              </Link>
              <Link href="/output-quiz" className="btn">
                Output Quiz
              </Link>
              <Link href="/debug-lab" className="btn">
                Debug Lab
              </Link>
            </>
          }
        />

        <section className="doc-block doc-prose" id="queue-trace">
          <h2>Warm-up: which callback runs first?</h2>
          <p>Predict the console output in a browser. Explain when each callback joins its queue.</p>
          <pre><code>{`console.log("start")
setTimeout(() => console.log("timer"), 0)
Promise.resolve().then(() => {
  console.log("promise")
  queueMicrotask(() => console.log("nested"))
})
queueMicrotask(() => console.log("sibling"))
console.log("end")`}</code></pre>
          <details>
            <summary>Check your prediction</summary>
            <p><strong>start → end → promise → sibling → nested → timer</strong></p>
            <p>The script finishes before the browser drains the microtask queue. The promise reaction
              enters first. When it schedules the nested callback, the sibling is already waiting.
              Both finish before the timer task can run.</p>
            <p>Follow-up: move the sibling above the promise. It now runs before both the promise and
              its nested callback. The timer still runs last.</p>
          </details>
        </section>
        <Suspense fallback={<p className="doc-line">Loading questions…</p>}>
          <QuestionList forcedTrack="javascript" />
        </Suspense>

        {/* ── Static topic overview (always visible, good for SEO + fallback) ── */}
        <DocSection title="Core JavaScript Topics">
          <LinkGrid
            items={[
              ...TOPIC_SECTIONS,
              { title: "Debounce and Throttle", href: "/javascript-debounce-throttle-interview-questions" },
              { title: "Closures in Interview Code", href: "/blog/javascript/javascript-closures-interview" },
              { title: "How We Generate Interview Questions with RAG", href: "/blog/javascript/rag-powered-interview-platform" },
              { title: "Browse All Topics", href: "/topics/javascript" },
            ]}
          />
        </DocSection>

        <DocSection title="Frequently Asked Interview Questions">
          <FaqRows items={STATIC_FAQS} />
        </DocSection>

        <DocSection title="How to Prepare for JavaScript Interviews">
          <TipSteps items={PREP_TIPS} />
        </DocSection>

        <DocSection title="Related Resources">
          <RelatedLinks
            items={[
              {
                href: "/javascript-interview-cheatsheet",
                text: "JavaScript Interview Cheat Sheet (Printable PDF)",
              },
              { href: "/javascript-output-questions", text: "Predict JavaScript Output with Worked Answers" },
              { href: "/questions/core-js", text: "Core JavaScript Questions" },
              {
                href: "/questions/async-js",
                text: "Async JavaScript Questions (Promises, async/await)",
              },
              {
                href: "/output-quiz",
                text: "JavaScript Output Prediction Quiz",
              },
              { href: "/debug-lab", text: "JavaScript Debug Lab" },
              {
                href: "/javascript-polyfill-questions",
                text: "JavaScript Polyfill Questions: practice free with tests",
              },
            ]}
          />
        </DocSection>

        <DocClose
          title="Ready to practice?"
          line="Interactive questions with instant feedback. Predict outputs, find bugs, and master JavaScript."
          actions={
            <>
              <Link href="/dashboard" className="btn btn--primary">
                Start practicing free
              </Link>
              <Link href="/sprint" className="btn">
                Daily Sprint
              </Link>
            </>
          }
        />
      </main>
    </>
  );
}
