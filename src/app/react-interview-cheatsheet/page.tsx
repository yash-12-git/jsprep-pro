import type { Metadata } from "next";
import Link from "next/link";
import { C } from "@/styles/tokens";
import { DocClose, DocHero, DocSection, RelatedLinks } from "@/components/seo/DocParts";
import { pageMeta, breadcrumbSchema, SEO_YEAR } from "@/lib/seo/seo";
import DownloadPDFButton from "../javascript-interview-cheatsheet/DownloadPdfButton";

export const metadata: Metadata = pageMeta({
  title: `React Interview Cheat Sheet ${SEO_YEAR} (Printable PDF)`,
  description:
    "React interview cheat sheet: rendering, keys, hooks, memoization, context, concurrent rendering and React 19, with the common traps. Free PDF.",
  path: "/react-interview-cheatsheet",
  keywords: [
    "react cheat sheet",
    "react interview cheatsheet",
    "react interview pdf",
    "react interview quick reference",
    "react concepts cheatsheet",
    "printable react cheatsheet",
    "react interview preparation pdf",
  ],
});

// ─── Section accent colours — semantic tokens ─────────────────────────────────
// Each section keeps a distinct hue for visual hierarchy; we use the full
// Notion-safe token set so there are no raw neon values in the file.
const SECTIONS = [
  {
    title: "Rendering & Reconciliation",
    color: C.accent,
    bg: C.accentSubtle,
    border: C.border,
    points: [
      "Rendering means React calls your component function to get its JSX. It doesn't touch the DOM.",
      "Reconciliation compares that output with the previous render to work out what changed.",
      "Same element type in the same position: React keeps the DOM node and updates its props. Different type: it unmounts the old subtree and mounts a new one, losing its state.",
      "A re-render that produces the same output changes nothing in the DOM.",
    ],
    code: `function Counter() {
  const [count, setCount] = useState(0);
  // Each click re-runs Counter. Only the text node changes.
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}`,
  },
  {
    title: "Virtual DOM",
    color: C.green,
    bg: C.greenSubtle,
    border: C.greenBorder,
    points: [
      "The \"virtual DOM\" is the tree of plain objects your components return, which React compares between renders.",
      "It isn't faster than careful hand-written DOM code. What it buys you is writing UI as a function of state and letting React work out the updates.",
      "Interview trap: \"the virtual DOM makes React fast\". A better answer: it makes declarative UI practical, and batching keeps the DOM work small.",
    ],
    code: `// What <h1 className="title">Hi</h1> becomes:
{ type: "h1", props: { className: "title", children: "Hi" } }`,
  },
  {
    title: "Fiber Architecture",
    color: C.amber,
    bg: C.amberSubtle,
    border: C.amberBorder,
    points: [
      "Fiber is the reconciler React has used since version 16. Each component instance is a fiber node holding its state, hooks and effects.",
      "Render work is split into units, so React can pause, resume or throw away a render in progress.",
      "That ability is what concurrent rendering, transitions and Suspense are built on.",
    ],
    code: `// Each fiber points to its child, sibling and parent,
// so React can walk the tree, stop, and pick up where it left off.`,
  },
  {
    title: "Render vs Commit Phase",
    color: C.red,
    bg: C.redSubtle,
    border: C.redBorder,
    points: [
      "Render phase: React calls components and diffs the result. It can be paused or run twice (Strict Mode does this in development), so it must be pure.",
      "Commit phase: React applies the changes to the DOM in one synchronous pass.",
      "<code>useLayoutEffect</code> runs after the DOM update but before the browser paints. <code>useEffect</code> usually runs after paint.",
      "No side effects during render: no fetches, subscriptions or writes to outside variables.",
    ],
    code: `useLayoutEffect(() => {
  // Measure the DOM before the user sees the frame
  setHeight(ref.current.offsetHeight);
}, []);`,
  },
  {
    title: "State & Re-renders",
    color: C.accentText,
    bg: C.accentSubtle,
    border: C.border,
    points: [
      "Each render sees a snapshot of state. Calling the setter doesn't change the variable you already have; it schedules a new render.",
      "React 18 batches every update in the same tick, including those in timeouts and promises, into one render.",
      "Use the function form when the next value depends on the previous one.",
      "A component re-renders when its state changes, when its parent re-renders, or when a context it reads changes.",
    ],
    code: `setCount(count + 1);
setCount(count + 1); // still +1: both read the same snapshot

setCount(c => c + 1);
setCount(c => c + 1); // +2: each gets the latest value`,
  },
  {
    title: "useEffect",
    color: C.green,
    bg: C.greenSubtle,
    border: C.greenBorder,
    points: [
      "For syncing with something outside React: subscriptions, timers, network requests, manual DOM work.",
      "Runs after the render is committed. The dependency array says when to run it again.",
      "The cleanup runs before the next run of the effect and on unmount.",
      "Common bugs: missing dependencies (stale values), setting state that's also a dependency (infinite loop), and effects used for derived data that could just be computed during render.",
    ],
    code: `useEffect(() => {
  const id = setInterval(tick, 1000);
  return () => clearInterval(id); // runs on unmount
}, []);`,
  },
  {
    title: "useMemo vs useCallback",
    color: C.amber,
    bg: C.amberSubtle,
    border: C.amberBorder,
    points: [
      "<code>useMemo</code> caches a computed value. <code>useCallback</code> caches a function, so it keeps the same identity between renders.",
      "On their own they don't prevent re-renders. They help when the value is passed to a <code>React.memo</code> child or used as an effect dependency.",
      "They cost memory and comparisons, so use them for measured problems, not by default.",
      "The React Compiler (React 19 era) adds this memoization automatically in projects that enable it.",
    ],
    code: `const sorted = useMemo(() => sortRows(rows), [rows]);
const onSelect = useCallback(id => setSelected(id), []);`,
  },
  {
    title: "React.memo",
    color: C.red,
    bg: C.redSubtle,
    border: C.redBorder,
    points: [
      "Skips re-rendering a component when its props are shallowly equal to last time.",
      "Inline objects, arrays and functions are new on every render, so they defeat it unless memoized.",
      "It doesn't stop re-renders caused by the component's own state or a context it reads.",
    ],
    code: `const Row = React.memo(function Row({ item, onSelect }) {
  return <li onClick={() => onSelect(item.id)}>{item.name}</li>;
});`,
  },
  {
    title: "Keys in Lists",
    color: C.accent,
    bg: C.accentSubtle,
    border: C.border,
    points: [
      "A key tells React which item is which between renders, so it can keep the right state with the right item.",
      "Keys don't stop re-renders. They decide whether React updates an existing component or replaces it.",
      "Index as key breaks when items are inserted, removed or reordered: input text and other state stay at the old position.",
      "Changing a component's key on purpose resets its state.",
    ],
    code: `{todos.map(todo => <TodoItem key={todo.id} todo={todo} />)}

// Reset a form when the user changes
<ProfileForm key={userId} />`,
  },
  {
    title: "Controlled vs Uncontrolled",
    color: C.green,
    bg: C.greenSubtle,
    border: C.greenBorder,
    points: [
      "Controlled: React state holds the value and every keystroke goes through <code>onChange</code>. Easy to validate or transform as the user types.",
      "Uncontrolled: the DOM holds the value and you read it when needed, through a ref or <code>FormData</code>.",
      "Passing <code>value</code> without <code>onChange</code> makes a read-only input, and React warns about it.",
      "React 19 form Actions read <code>FormData</code>, which makes uncontrolled forms common again.",
    ],
    code: `// Controlled
<input value={name} onChange={e => setName(e.target.value)} />

// Uncontrolled
<input name="email" defaultValue="" ref={emailRef} />`,
  },
  {
    title: "Context API",
    color: C.amber,
    bg: C.amberSubtle,
    border: C.amberBorder,
    points: [
      "Passes a value down the tree without threading props through every level.",
      "Every component that reads the context re-renders when its value changes. There's no built-in way to subscribe to part of it.",
      "Creating the value object inline gives it a new identity on every render, so all readers re-render. Memoize it.",
      "Split fast-changing values (form input, mouse position) from slow ones (theme, user) into separate contexts.",
    ],
    code: `const value = useMemo(() => ({ user, logout }), [user]);
return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;`,
  },
  {
    title: "Concurrent Rendering (React 18)",
    color: C.red,
    bg: C.redSubtle,
    border: C.redBorder,
    points: [
      "React can start a render, pause it for something more urgent, and come back to it. It's still one JavaScript thread.",
      "<code>startTransition</code> marks an update as non-urgent, so typing stays responsive while a slow list re-renders.",
      "<code>useDeferredValue</code> does the same for a value you receive rather than set.",
      "It's opt-in, through these APIs. There's no separate \"Concurrent Mode\" any more.",
    ],
    code: `const [isPending, startTransition] = useTransition();
startTransition(() => setFilter(input));`,
  },
  {
    title: "New in React 19",
    color: C.accent,
    bg: C.accentSubtle,
    border: C.border,
    points: [
      "Actions: pass an async function to a form's <code>action</code>. React tracks the pending state and errors for you.",
      "<code>useActionState</code> and <code>useFormStatus</code> give you the result and pending state of an Action.",
      "<code>useOptimistic</code> shows the expected result straight away and rolls back if the request fails.",
      "<code>use()</code> reads a promise or a context, and unlike other hooks it can be called inside conditions.",
      "<code>ref</code> is now a normal prop for function components, so <code>forwardRef</code> is no longer needed.",
    ],
    code: `const [error, submit, isPending] = useActionState(
  async (prev, formData) => saveName(formData.get("name")),
  null,
);
<form action={submit}>…</form>`,
  },
];

export default function CheatsheetPage() {
  return (
    <>
      <script
        type="application/ld+json"
        key="breadcrumb-schema-cheatsheet-page"
        dangerouslySetInnerHTML={{
          __html: breadcrumbSchema([
            { name: "Home", path: "/" },
            {
              name: "React Cheat Sheet",
              path: "/react-interview-cheatsheet",
            },
          ]),
        }}
      />

      <div className="doc">
        <DocHero
          crumbs={
            <>
              <Link href="/">Home</Link>
              <span>/</span>
              <span>React Interview Cheat Sheet</span>
            </>
          }
          title={
            <>
              React Interview
              <br />
              Cheat Sheet
            </>
          }
          lede="The React ideas interviews keep coming back to, each with the common wrong answer pointed out. Read it the night before, or download the PDF."
          actions={
            <>
              <DownloadPDFButton href="/react-interview-cheatsheet.pdf" />
              <Link href="/auth" className="btn">
                Practice these concepts
              </Link>
            </>
          }
        />

        {/* Topic anchors */}
        <div className="chip-links no-print">
          {SECTIONS.map((s) => (
            <a
              key={s.title}
              href={`#${s.title.toLowerCase().replace(/\s+/g, "-")}`}
              className="chip"
            >
              {s.title}
            </a>
          ))}
        </div>

        {/* Only in the PDF: the page header is hidden there, so this names the sheet and where it lives. */}
        <div className="sheet-print-head">
          <p className="sheet-print-head__title">React Interview Cheat Sheet</p>
          <p>jsprep.pro/react-interview-cheatsheet</p>
        </div>

        {/* Cheatsheet grid */}
        <main className="sheet">
          {SECTIONS.map((section) => (
            <section
              key={section.title}
              id={section.title.toLowerCase().replace(/\s+/g, "-")}
              className="doc-panel sheet__item"
            >
              <h2 className="doc-h3">{section.title}</h2>
              <ul>
                {section.points.map((point, i) => (
                  <li key={i} dangerouslySetInnerHTML={{ __html: point }} />
                ))}
              </ul>
              <pre>
                <code>{section.code}</code>
              </pre>
            </section>
          ))}
        </main>

        <div className="no-print">
          <DocSection title="What’s Not Covered Here" line="This cheat sheet covers the concepts most frequently tested in interviews. For deeper practice, check:">
            <RelatedLinks
              items={[
              {
                href: "/react-interview-questions",
                text: "Full React interview questions with answers",
              },
              {
                href: "/output-quiz",
                text: "Output prediction quiz (tricky code snippets)",
              },
              {
                href: "/debug-lab",
                text: "Debug lab (real bugs to fix with AI feedback)",
              },
              {
                href: "/questions/hooks",
                text: "Advanced Hooks questions",
              },
              {
                href: "/questions/performance",
                text: "Advanced Performance questions",
              },
            ]}
            />
          </DocSection>

          <DocClose
            title="Ready to Test Yourself?"
            line="This cheat sheet gives you the concepts. JSPrep Pro makes you practice them actively: with output prediction, AI-evaluated answers, and mock interviews."
            actions={
              <Link href="/auth" className="btn btn--primary">
                Start Practicing Free
              </Link>
            }
          />
        </div>
      </div>

      {/* ─── Print / PDF styles ────────────────────────────────────────────────── */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
        code { font-family: var(--font-outlier); }

        .sheet-print-head { display: none; }

        @media print {
          .no-print, nav, header, footer,
          [class*="navbar"], [class*="Navbar"] { display: none !important; }

          @page { size: A4; margin: 1.5cm 1.4cm; }

          /* The site defaults to the dark scheme, which Chrome uses for the page margins. */
          :root { color-scheme: light !important; }
          .site-shell, .site-main { background: white !important; }

          .sheet-print-head {
            display: flex !important; justify-content: space-between; align-items: baseline;
            border-bottom: 2px solid #2383e2; padding-bottom: 0.4rem; margin-bottom: 0.75rem;
          }
          .sheet-print-head p { margin: 0 !important; font-size: 9pt !important; color: #787774 !important; }
          .sheet-print-head .sheet-print-head__title { font-size: 16pt !important; font-weight: 600; color: #111 !important; }

          html, body {
            background: white !important;
            color: #111 !important;
            font-size: 10pt;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          body > * > main,
          .doc {
            display: block !important;
            max-width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
          }

          main {
            display: grid !important;
            grid-template-columns: 1fr 1fr !important;
            gap: 0.75rem !important;
            margin: 0 !important;
          }

          section {
            background: white !important;
            border: 1.5px solid #ddd !important;
            border-top: 3px solid #2383e2 !important;
            border-radius: 6px !important;
            padding: 0.7rem !important;
            break-inside: avoid !important;
            page-break-inside: avoid !important;
            margin: 0 !important;
          }

          h1 { font-size: 20pt !important; color: #111 !important; text-align: center; margin-bottom: 0.25rem !important; }
          h2 {
            font-size: 10pt !important; color: #2383e2 !important;
            margin: 0 0 0.4rem !important; padding-bottom: 0.25rem;
            border-bottom: 1px solid #eee;
            text-transform: uppercase; letter-spacing: 0.04em;
          }
          p { color: #37352f !important; font-size: 9pt !important; line-height: 1.5; margin: 0 0 0.25rem; }
          ul { padding-left: 1rem; margin: 0 0 0.4rem; }
          li { color: #37352f !important; font-size: 8.5pt !important; line-height: 1.5; margin-bottom: 2px; }

          pre {
            background: #f7f7f5 !important;
            border: 1px solid #e9e9e7 !important;
            border-radius: 4px !important;
            padding: 0.4rem 0.6rem !important;
            font-size: 7.5pt !important;
            color: #37352f !important;
            overflow: visible !important;
            white-space: pre-wrap !important;
            margin: 0.25rem 0 !important;
          }
          code {
            background: #efefee !important; color: #37352f !important;
            padding: 1px 3px !important; border-radius: 2px !important; font-size: 7.5pt !important;
          }
          pre code { background: none !important; color: #37352f !important; padding: 0 !important; }

          span[style*="border-radius: 9999px"],
          span[style*="borderRadius: 9999px"] {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          body::after {
            content: "jsprep.pro — React Interview Cheat Sheet";
            display: block; text-align: center;
            font-size: 7pt; color: #787774;
            margin-top: 1rem; border-top: 1px solid #e9e9e7; padding-top: 0.5rem;
          }

          header,
          nav[aria-label],
          [data-print-hide="true"] { display: none !important; }
        }
      `,
        }}
      />
    </>
  );
}
