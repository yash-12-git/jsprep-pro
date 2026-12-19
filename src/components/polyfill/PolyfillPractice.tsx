/** @jsxImportSource @emotion/react */
"use client";

/**
 * The playable part of a polyfill question page: write code, run the tests in
 * the sandbox, see which pass and why the others fail, ask for hints.
 * Free and usable without an account; a signed-in user's solve is saved.
 * The draft is kept in localStorage per question.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { css } from "@emotion/react";
import { CheckCircle, Lightbulb, Play, RotateCcw, XCircle } from "lucide-react";
import { C } from "@/styles/tokens";
import InlineCode from "./InlineCode";
import { track } from "@/lib/analytics";
import { useAuth } from "@/hooks/useAuth";
import { useUserProgress } from "@/hooks/useQuestions";
import {
  runPolyfillTests,
  runProblem,
  type TestRun,
} from "@/lib/polyfillTests";

const CodeEditor = dynamic(
  () => import("@/components/ui/CodeEditor/CodeEditor"),
  {
    ssr: false,
    loading: () => <div css={editorPlaceholder}>Loading editor…</div>,
  },
);

interface Props {
  id: string;
  slug: string;
  /** For analytics: which hub the question belongs to. */
  track: "javascript" | "react";
  starterCode: string;
  testCode: string;
  testCount?: number;
  hints: string[];
}

const storageKey = (slug: string) => `jsprep:polyfill-draft:${slug}`;

export default function PolyfillPractice({
  id,
  slug,
  track: questionTrack,
  starterCode,
  testCode,
  testCount,
  hints,
}: Props) {
  const { user } = useAuth();
  const { isSolved, recordSolved } = useUserProgress({
    uid: user?.uid ?? null,
  });

  const [code, setCode] = useState(starterCode);
  const [running, setRunning] = useState(false);
  const [run, setRun] = useState<TestRun | null>(null);
  const [hintsShown, setHintsShown] = useState(0);
  // Until mounted, the code is plain HTML (so it is in the server-rendered
  // page); then the editor takes over.
  const [mounted, setMounted] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  // Readers can browse the requirements and starter code without loading Monaco.
  useEffect(() => {
    if (!panel.current || !("IntersectionObserver" in window)) {
      setShowEditor(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setShowEditor(true);
        observer.disconnect();
      }
    }, { rootMargin: "300px" });
    observer.observe(panel.current);
    return () => observer.disconnect();
  }, []);

  // One page view of a playable question.
  useEffect(() => {
    track("question_opened", {
      question_type: "polyfill",
      track: questionTrack,
      slug,
      practice_surface: "polyfill_page",
    });
  }, [questionTrack, slug]);

  // Restore a saved draft once, then save on every change.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey(slug));
      if (saved && saved !== starterCode) setCode(saved);
    } catch {}
    setMounted(true);
  }, [slug, starterCode]);

  useEffect(() => {
    if (!mounted) return;
    try {
      if (code === starterCode) localStorage.removeItem(storageKey(slug));
      else localStorage.setItem(storageKey(slug), code);
    } catch {}
  }, [mounted, code, slug, starterCode]);

  const handleRun = useCallback(async () => {
    if (running) return;
    setRunning(true);
    try {
      const result = await runPolyfillTests(code, testCode, testCount);
      setRun(result);
      track("practice_answered", {
        question_type: "polyfill",
        track: questionTrack,
        slug,
        correct: result.allPassed,
        passed: result.results.filter((r) => r.passed).length,
        total: result.results.length + result.missing,
        had_error: !!(result.error || result.timedOut),
      });
      if (result.allPassed && user && !isSolved(id)) {
        recordSolved(id).catch(() => {});
      }
    } finally {
      setRunning(false);
    }
  }, [running, code, testCode, testCount, user, id, isSolved, recordSolved, questionTrack, slug]);

  function handleReset() {
    setCode(starterCode);
    setRun(null);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      handleRun();
    }
  }

  const passCount = run?.results.filter((r) => r.passed).length ?? 0;
  const total = run ? run.results.length + run.missing : 0;
  const problem = run ? runProblem(run) : null;
  const solvedBefore = !!user && isSolved(id);
  const editorHeight = Math.min(
    Math.max(code.split("\n").length * 19 + 32, 220),
    560,
  );

  return (
    <div ref={panel} css={wrap} onKeyDown={handleKeyDown} onFocus={() => setShowEditor(true)}>
      <div css={toolbar}>
        <span css={label}>
          Your solution
          {solvedBefore && (
            <span css={solvedTag}>
              <CheckCircle size={12} /> Solved
            </span>
          )}
        </span>
        <div css={{ display: "flex", gap: 6 }}>
          <button
            type="button"
            css={runBtn}
            onClick={handleRun}
            disabled={running}
            title="Run tests (Ctrl/⌘ + Enter)"
          >
            <Play size={13} /> {running ? "Running…" : "Run tests"}
          </button>
          <button type="button" css={actionBtn} onClick={handleReset}>
            <RotateCcw size={13} /> Reset
          </button>
        </div>
      </div>

      {mounted && showEditor ? (
        <CodeEditor value={code} onChange={setCode} height={editorHeight} />
      ) : (
        <pre css={staticCode} style={{ minHeight: editorHeight }}>
          <code>{code}</code>
        </pre>
      )}
      <p css={note}>
        Runs in a sandbox in your browser. Ctrl/⌘ + Enter runs the tests. Your
        draft is saved on this device.
      </p>

      {run && (
        <div css={resultsBox(run.allPassed)} aria-live="polite">
          <div css={resultsHead(run.allPassed)}>
            {run.allPassed ? (
              <>
                <CheckCircle size={15} /> All {total} tests pass.
                {!user && (
                  <a className="link" data-track="save_polyfill_result"
                    href={`/auth?next=${encodeURIComponent(window.location.pathname)}`}>
                    Sign in, then rerun your draft to save this solve
                  </a>
                )}
              </>
            ) : (
              <>
                <XCircle size={15} />{" "}
                {run.results.length === 0
                  ? "The tests didn't run"
                  : `${passCount}/${total} tests passing`}
              </>
            )}
          </div>

          {problem && (
            <p css={problemLine} role="alert">
              {problem}
            </p>
          )}

          <ul css={resultList}>
            {run.results.map((r, i) => (
              <li key={i} css={resultRow(r.passed)}>
                <span css={{ fontWeight: 700 }} aria-hidden>
                  {r.passed ? "✓" : "✗"}
                </span>
                <span css={{ flex: 1, minWidth: 0 }}>
                  <span css={{ color: C.text }}>{r.name}</span>
                  {!r.passed && r.detail && (
                    slug === "polyfill-2001-implement-usestate" && r.detail.includes("not iterable") ? (
                      <details css={detailLine}>
                        <summary>Return a [state, setState] pair from useState.</summary>
                        {r.detail}
                      </details>
                    ) : <span css={detailLine}>{r.detail}</span>
                  )}
                </span>
                <span css={visuallyHidden}>{r.passed ? "passed" : "failed"}</span>
              </li>
            ))}
          </ul>

          {run.logs.length > 0 && (
            <div css={logsBox}>
              <div css={label}>Console</div>
              {run.logs.map((line, i) => (
                <pre key={i} css={logLine}>
                  {line}
                </pre>
              ))}
            </div>
          )}
        </div>
      )}

      {hints.length > 0 && (
        <div css={hintBox}>
          {hints.slice(0, hintsShown).map((h, i) => (
            <p key={i} css={hintLine}>
              <Lightbulb size={13} css={{ flexShrink: 0, marginTop: 3 }} />
              <span>
                <strong>Hint {i + 1}:</strong> <InlineCode text={h} />
              </span>
            </p>
          ))}
          {hintsShown < hints.length && (
            <button
              type="button"
              css={actionBtn}
              onClick={() => {
                setHintsShown((n) => n + 1);
                track("answer_revealed", {
                  question_type: "polyfill",
                  track: questionTrack,
                  slug,
                  kind: "hint",
                  hint: hintsShown + 1,
                });
              }}
            >
              <Lightbulb size={13} />{" "}
              {hintsShown === 0
                ? "Stuck? Show a hint"
                : `Show hint ${hintsShown + 1} of ${hints.length}`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const wrap = css`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;
const toolbar = css`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
`;
const label = css`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: ${C.muted};
`;
const solvedTag = css`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  text-transform: none;
  letter-spacing: 0;
  color: ${C.green};
`;
const btnBase = css`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 0.8125rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;
const runBtn = css`
  ${btnBase};
  border: 1px solid ${C.greenBorder};
  background: ${C.greenSubtle};
  color: ${C.green};
  &:hover:not(:disabled) {
    opacity: 0.85;
  }
`;
const actionBtn = css`
  ${btnBase};
  font-weight: 500;
  border: 1px solid ${C.border};
  background: transparent;
  color: ${C.muted};
  &:hover {
    background: ${C.surface};
    color: ${C.text};
  }
`;
const note = css`
  margin: 0;
  font-size: 0.75rem;
  color: ${C.muted};
`;
const staticCode = css`
  margin: 0;
  padding: 12px 14px;
  border: 1px solid ${C.border};
  border-radius: 6px;
  background: var(--color-code-bg);
  font-family: var(--font-outlier);
  font-size: 13px;
  line-height: 19px;
  overflow-x: auto;
  white-space: pre;
`;
const editorPlaceholder = css`
  height: 220px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid ${C.border};
  border-radius: 6px;
  background: var(--color-code-bg);
  color: ${C.muted};
  font-size: 0.75rem;
`;
const resultsBox = (ok: boolean) => css`
  border: 1px solid ${ok ? C.greenBorder : C.border};
  border-radius: 8px;
  padding: 12px;
  background: ${C.bgSubtle};
`;
const resultsHead = (ok: boolean) => css`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.875rem;
  font-weight: 600;
  color: ${ok ? C.green : C.red};
  margin-bottom: 8px;
`;
const problemLine = css`
  margin: 0 0 8px;
  padding: 8px 10px;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: ${C.red};
  background: ${C.redSubtle};
  border: 1px solid ${C.redBorder};
  border-radius: 6px;
`;
const resultList = css`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
`;
const resultRow = (passed: boolean) => css`
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 5px;
  font-size: 0.8125rem;
  line-height: 1.45;
  background: ${passed ? C.greenSubtle : C.redSubtle};
  border: 1px solid ${passed ? C.greenBorder : C.redBorder};
  color: ${passed ? C.green : C.red};
`;
const detailLine = css`
  display: block;
  margin-top: 2px;
  font-family: var(--font-outlier);
  font-size: 0.75rem;
  color: ${C.red};
  overflow-wrap: anywhere;
`;
const logsBox = css`
  margin-top: 10px;
  padding: 8px 10px;
  border: 1px solid ${C.border};
  border-radius: 6px;
  background: var(--color-code-bg);
`;
const logLine = css`
  margin: 4px 0 0;
  padding: 0;
  border: 0;
  background: none;
  font-family: var(--font-outlier);
  font-size: 0.75rem;
  white-space: pre-wrap;
  color: ${C.text};
`;
const hintBox = css`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
`;
const hintLine = css`
  display: flex;
  gap: 8px;
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.6;
  color: ${C.text};
`;
const visuallyHidden = css`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
`;
