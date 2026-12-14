/**
 * The public polyfill hub, one per track (/javascript-polyfill-questions,
 * /react-polyfill-questions). Server component: everything here is in the
 * server-rendered HTML for search engines and AI crawlers.
 */

import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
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
import { getPublicPolyfills } from "@/lib/publicPolyfills";
import {
  POLYFILL_TRACKS,
  polyfillName,
  polyfillPagePath,
  type PolyfillTrack,
} from "@/lib/polyfillPages";
import type { Question } from "@/types/question";

interface HubCopy {
  title: string;
  description: string;
  keywords: string[];
  heading: ReactNode;
  lede: ReactNode;
  steps: { title: string; desc: string }[];
  edgeTitle: string;
  edgeLine: string;
  edgeCases: { title: string; desc: string }[];
  faq: { question: string; answer: string }[];
  related: { href: string; text: string }[];
}

const STEPS_COMMON = (what: string) => [
  {
    title: "Read the requirements",
    desc: "Each question spells out the behaviour to match, including the edge cases interviewers ask about.",
  },
  {
    title: `Write your ${what}`,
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
];

const COPY: Record<PolyfillTrack, HubCopy> = {
  javascript: {
    // The count in the title has to work before the questions load, and there
    // are 25. The page body uses the live count.
    title: "JavaScript Polyfill Practice: 25 Free Interview Questions",
    description:
      "Practice JavaScript polyfill interview questions free: write map, reduce, bind, Promise.all, debounce, throttle and deep clone, then run real edge-case tests in your browser. No sign-up needed.",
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
    heading: (
      <>
        JavaScript Polyfill Interview Questions
        <br />
        Practice free, with real tests
      </>
    ),
    lede: (
      <>
        Write <strong>polyfills</strong> for <code>map</code>, <code>reduce</code>,{" "}
        <code>bind</code>, <code>Promise.all</code>, <code>debounce</code>, deep
        clone and more, then run edge-case tests in your browser and see exactly
        which ones fail and why. <strong>Every question is free</strong>, and you
        don&apos;t need an account to practise.
      </>
    ),
    steps: STEPS_COMMON("polyfill"),
    edgeTitle: "What interviewers check in a polyfill",
    edgeLine:
      "A polyfill that handles the happy path is half an answer. These are the edge cases the tests cover.",
    edgeCases: [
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
    ],
    faq: [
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
    ],
    related: [
      { href: "/react-polyfill-questions", text: "React Polyfill Questions: build hooks and stores from scratch" },
      { href: "/javascript-interview-questions", text: "JavaScript Interview Questions with Answers" },
      { href: "/javascript-output-questions", text: "JavaScript Output Questions: predict the console.log" },
      { href: "/javascript-tricky-questions", text: "Tricky JavaScript Questions" },
      { href: "/javascript-interview-cheatsheet", text: "JavaScript Interview Cheat Sheet" },
    ],
  },
  react: {
    title: "React Polyfill Questions: Build Hooks from Scratch, Free",
    description:
      "Practice React interview questions by building useState, useEffect, useMemo, a Redux store, React.memo and a virtual DOM diff from scratch, with edge-case tests that run in your browser. Free, no sign-up.",
    keywords: [
      "react polyfill questions",
      "react polyfill practice",
      "implement usestate from scratch",
      "implement useeffect from scratch",
      "react hooks implementation interview",
      "react machine coding questions",
      "build redux from scratch",
      "react.memo implementation",
      "virtual dom diff implementation",
      "react interview coding questions",
      "free react coding practice",
    ],
    heading: (
      <>
        React Polyfill Interview Questions
        <br />
        Build React from scratch, with real tests
      </>
    ),
    lede: (
      <>
        Implement <code>useState</code>, <code>useEffect</code>,{" "}
        <code>useMemo</code>, a Redux <code>createStore</code>,{" "}
        <code>React.memo</code>, <code>createElement</code> and a virtual DOM diff
        in plain JavaScript, then run edge-case tests in your browser and see
        exactly which ones fail and why. <strong>Every question is free</strong>,
        and you don&apos;t need an account to practise.
      </>
    ),
    steps: STEPS_COMMON("implementation"),
    edgeTitle: "What interviewers check when you rebuild React",
    edgeLine:
      "Getting a hook to work once is easy. These are the details the tests check.",
    edgeCases: [
      {
        title: "Hooks by call order",
        desc: "Slots tracked with a cursor, lazy initialisers called once, stable setState and dispatch, and state that can be undefined.",
      },
      {
        title: "Dependencies",
        desc: "Comparing deps item by item with Object.is (NaN is unchanged), no deps vs an empty array, and a change in length.",
      },
      {
        title: "Effects and cleanup",
        desc: "Effects run after render, the previous cleanup runs before the next effect, and unmount cleans up once.",
      },
      {
        title: "Stores",
        desc: "Listeners called after the update, unsubscribing during a notification, bail-outs on unchanged state, selectors and middleware order.",
      },
      {
        title: "Elements and components",
        desc: "key and ref kept out of props, children handling, displayName on HOCs, React.memo's shallow comparison and error boundaries that stay tripped.",
      },
      {
        title: "Virtual DOM",
        desc: "Minimal patches, replacing on type change, removed props, and rendering 0 but not booleans or null.",
      },
    ],
    faq: [
      {
        question: "What is a React polyfill question?",
        answer:
          "It's an interview question where you rebuild a piece of React in plain JavaScript: a hook such as useState or useEffect, a state library such as Redux or Zustand, an API such as createElement or React.memo, or a step of the reconciler. It shows whether you understand how React works, not just how to use it.",
      },
      {
        question: "Is the React practice on JSPrep Pro free?",
        answer:
          "Yes. Every React polyfill question is free, including the test runner, hints and reference solutions. You don't need an account to write code and run the tests; sign in only if you want your solved questions saved.",
      },
      {
        question: "How can hooks be implemented without React?",
        answer:
          "React stores each component's hooks in a list and identifies them by the order they're called in. The questions model that with an array and a cursor: a render resets the cursor and calls the hooks again. That's enough to implement useState, useReducer, useRef, useMemo, useCallback and useEffect faithfully.",
      },
      {
        question: "Which React internals come up most in interviews?",
        answer:
          "useState and useEffect (with cleanup and dependency rules), useMemo and useCallback, React.memo and shallow comparison, Redux's createStore and applyMiddleware, context, createElement, batching, and a basic virtual DOM diff. All of them are on this page.",
      },
      {
        question: "How are my answers checked?",
        answer:
          "Your code runs in a sandboxed iframe in your browser together with a set of tests. Each test reports separately, and a failing test tells you what it expected and what your code returned.",
      },
    ],
    related: [
      { href: "/javascript-polyfill-questions", text: "JavaScript Polyfill Questions: map, bind, Promise.all and more" },
      { href: "/react-interview-questions", text: "React Interview Questions with Answers" },
      { href: "/react-useeffect-interview-questions", text: "React useEffect Interview Questions" },
      { href: "/react-usestate-interview-questions", text: "React useState Interview Questions" },
      { href: "/react-usememo-interview-questions", text: "React useMemo Interview Questions" },
    ],
  },
};

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** The first sentence of the problem, without the "Implement ..." restatement. */
function summary(q: Question): string {
  const first = (q.question ?? "").split("\n")[0].trim();
  return first.length > 200 ? first.slice(0, first.lastIndexOf(" ", 197)) + "…" : first;
}

export function polyfillHubMetadata(track: PolyfillTrack): Metadata {
  const copy = COPY[track];
  return pageMeta({
    title: copy.title,
    description: copy.description,
    path: POLYFILL_TRACKS[track].hubPath,
    track,
    keywords: copy.keywords,
  });
}

export default async function PolyfillHub({ track }: { track: PolyfillTrack }) {
  const copy = COPY[track];
  const config = POLYFILL_TRACKS[track];
  const questions = await getPublicPolyfills(track);

  const categories = [
    ...config.categoryOrder,
    ...new Set(questions.map((q) => q.category)),
  ].filter((c, i, arr) => arr.indexOf(c) === i);
  const byCategory = categories
    .map((cat) => ({ cat, items: questions.filter((q) => q.category === cat) }))
    .filter(({ items }) => items.length > 0);
  const count = questions.length;

  const itemList = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${config.label} polyfill interview questions`,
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
            { name: config.parentLabel, path: config.parentPath },
            { name: `${config.label} Polyfill Questions`, path: config.hubPath },
          ]),
        }}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: itemList }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: faqSchema(copy.faq) }}
      />

      <main className="doc">
        <DocHero
          crumbs={
            <>
              <Link href="/">Home</Link>
              <span>/</span>
              <Link href={config.parentPath}>{config.label}</Link>
              <span>/</span>
              <span>Polyfill Questions</span>
            </>
          }
          title={copy.heading}
          lede={copy.lede}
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
          <TipSteps items={copy.steps} />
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
              title={track === "react" ? cat : `${cat} polyfills`}
              line={`${items.length} questions`}
            >
              <ul className="q-list">
                {items.map((q) => (
                  <li key={q.id}>
                    <Link href={polyfillPagePath(q)} className="q-row">
                      <span className="chip">{DIFF_LABEL[q.difficulty] ?? "Core"}</span>
                      <span className="q-row__title">
                        {q.title}
                        <small
                          style={{
                            display: "block",
                            color: "var(--color-muted)",
                            fontSize: "var(--text-sm)",
                          }}
                        >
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

        <DocSection title={copy.edgeTitle} line={copy.edgeLine}>
          <TipSteps items={copy.edgeCases} />
        </DocSection>

        <DocSection title={`${config.label} polyfill interview questions: FAQ`}>
          <FaqRows items={copy.faq.map((f) => ({ q: f.question, a: f.answer }))} />
        </DocSection>

        <DocClose
          title="Free, all of it"
          line={`All ${count} ${config.label} polyfill questions, their tests, hints and solutions are free. Sign in only if you want your progress saved.`}
          actions={
            questions[0] && (
              <Link href={polyfillPagePath(questions[0])} className="btn btn--primary">
                Start practising
              </Link>
            )
          }
        />

        <DocSection title={`More ${config.label} interview practice`}>
          <RelatedLinks items={copy.related} />
        </DocSection>
      </main>
    </>
  );
}
