/** @jsxImportSource @emotion/react */
"use client";

import { AIRequestError, aiErrorMessage, postAI } from "@/lib/aiClient";
import { css, keyframes } from "@emotion/react";
import { useState } from "react";
import Link from "next/link";
import { useDesktopAutoFocus } from "@/hooks/useDesktopAutoFocus";
import {
  Loader2,
  CheckCircle,
  XCircle,
  ChevronDown,
  ChevronUp,
  Zap,
} from "lucide-react";
import { C, RADIUS } from "@/styles/tokens";
import type { Question } from "@/types/question";
import type { SprintOutcome } from "../types";

interface EvalResult {
  score: number;
  grade: string;
  verdict: string;
  strengths: string[];
  missing: string[];
  betterAnswer: string;
}
interface Props {
  balance: number | null;
  initialAnswer: string;
  signedIn: boolean;
  onSignIn: (draft: string) => void;
  q: Question;
  questionNumber: number;
  totalQuestions: number;
  onGrade: (outcome: SprintOutcome, aiScore?: number) => void;
  onComplete: (outcome: SprintOutcome, aiScore?: number) => void;
}

const fadeIn = keyframes`from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); }`;

// ─── Styles ───────────────────────────────────────────────────────────────────

const card = css`
  background: ${C.bg};
  border: 1px solid ${C.border};
  border-radius: ${RADIUS.lg};
  overflow: hidden;
`;

const typeTag = css`
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.75rem;
  font-weight: 500;
  color: ${C.accentText};
  background: ${C.accentSubtle};
  border: 1px solid ${C.border};
  padding: 3px 10px;
  border-radius: 20px;
`;

const questionBody = css`
  padding: 1.375rem 1.375rem 0.75rem;
`;

const questionTitle = css`
  font-size: 1.125rem;
  font-weight: 500;
  color: ${C.text};
  line-height: 1.45;
  letter-spacing: -0.02em;
  margin: 0.875rem 0 0.75rem;
`;

const metaRow = css`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
`;

const diffBadge = (color: string, bg: string, border: string) => css`
  display: inline-flex;
  align-items: center;
  font-size: 0.75rem;
  font-weight: 500;
  color: ${color};
  background: ${bg};
  border: 1px solid ${border};
  padding: 2px 8px;
  border-radius: 10px;
`;

const catBadge = css`
  font-size: 0.75rem;
  color: ${C.muted};
  font-weight: 500;
`;

const divider = css`
  height: 1px;
  background: ${C.border};
`;

const answerPhase = css`
  padding: 1.125rem 1.375rem;
`;

const answerLabel = css`
  font-size: 0.75rem;
  font-weight: 500;
  color: ${C.amber};
  margin-bottom: 0.625rem;
  display: flex;
  align-items: center;
  gap: 0.375rem;
`;

const textarea = css`
  width: 100%;
  box-sizing: border-box;
  background: ${C.bg};
  border: 1px solid ${C.border};
  border-radius: ${RADIUS.lg};
  padding: 0.875rem;
  font-size: 0.9375rem;
  color: ${C.text};
  line-height: 1.65;
  font-family: inherit;
  outline: none;
  min-height: 120px;
  resize: vertical;
  transition:
    border-color 0.12s ease,
    box-shadow 0.12s ease;
  &::placeholder {
    color: ${C.placeholder};
  }
  &:focus {
    border-color: ${C.amber};
    box-shadow: 0 0 0 2px ${C.amberSubtle};
  }
`;

const submitBtn = (active: boolean) => css`
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  margin-top: 0.75rem;
  padding: 0.5625rem 1.125rem;
  border-radius: ${RADIUS.lg};
  font-size: 0.875rem;
  font-weight: 500;
  background: ${active ? C.accent : C.bgSubtle};
  color: ${active ? C.accentInk : C.muted};
  border: 1px solid ${active ? C.accent : C.border};
  cursor: ${active ? "pointer" : "not-allowed"};
  transition: opacity 0.12s ease;
  flex-shrink: 0;
  ${active && "&:hover { opacity: 0.88; }"}
`;

const evalWrap = css``;

const scoreCard = css`
  display: flex;
  gap: 1rem;
  align-items: flex-start;
  background: ${C.bgSubtle};
  border: 1px solid ${C.border};
  border-radius: ${RADIUS.lg};
  padding: 1rem;
  margin-bottom: 1rem;
`;

const scoreNum = (n: number) => css`
  font-size: 2.25rem;
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.03em;
  color: ${n >= 7 ? C.green : n >= 5 ? C.amber : C.red};
  flex-shrink: 0;
`;

const gradeText = (g: string) => css`
  font-size: 0.75rem;
  font-weight: 500;
  margin-top: 0.25rem;
  color: ${g === "A"
    ? C.green
    : g === "B"
      ? C.accent
      : g === "C"
        ? C.amber
        : C.red};
`;

const verdict = css`
  font-size: 0.875rem;
  color: ${C.muted};
  line-height: 1.5;
`;

const barTrack = css`
  height: 4px;
  background: ${C.border};
  border-radius: 9999px;
  overflow: hidden;
  margin: 0.5rem 0;
`;
const barFill = (n: number) => css`
  height: 100%;
  width: ${n * 10}%;
  background: ${n >= 7 ? C.green : n >= 5 ? C.amber : C.red};
  border-radius: 9999px;
  transition: width 0.6s ease;
`;

const feedSection = css`
  margin-top: 0.875rem;
`;
const feedTitle = (c: string) => css`
  font-size: 0.75rem;
  font-weight: 500;
  color: ${c};
  margin-bottom: 0.375rem;
`;
const feedItem = css`
  display: flex;
  gap: 0.375rem;
  font-size: 0.8rem;
  color: ${C.muted};
  margin-bottom: 0.25rem;
  line-height: 1.5;
`;

const betterToggle = css`
  display: flex;
  align-items: center;
  gap: 0.25rem;
  margin-top: 0.75rem;
  font-size: 0.75rem;
  color: ${C.muted};
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
  transition: color 0.12s ease;
  &:hover {
    color: ${C.text};
  }
`;
const betterBox = css`
  margin-top: 0.5rem;
  padding: 0.875rem;
  background: ${C.bgSubtle};
  border: 1px solid ${C.border};
  border-radius: ${RADIUS.lg};
  font-size: 0.8125rem;
  color: ${C.muted};
  line-height: 1.7;
`;

const actionsRow = css`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.875rem 1.375rem;
  border-top: 1px solid ${C.border};
  gap: 0.75rem;
  flex-wrap: wrap;
`;

const tryBtn = css`
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.5625rem 1.125rem;
  border-radius: ${RADIUS.lg};
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  background: ${C.amberSubtle};
  border: 1px solid ${C.amberBorder};
  color: ${C.amber};
  transition: opacity 0.12s ease;
  &:hover {
    opacity: 0.8;
  }
`;

const skipBtn = css`
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.5rem 0.875rem;
  border-radius: ${RADIUS.lg};
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  background: transparent;
  border: 1px solid ${C.border};
  color: ${C.muted};
  transition:
    background-color 0.12s ease,
    border-color 0.12s ease,
    color 0.12s ease,
    opacity 0.12s ease,
    transform 0.12s ease;
  &:hover {
    border-color: ${C.borderStrong};
    color: ${C.text};
    background: ${C.bgHover};
  }
`;

const evalError = css`
  padding: 0.625rem 0.875rem;
  margin-bottom: 0.75rem;
  border-radius: ${RADIUS.md};
  background: ${C.redSubtle};
  border: 1px solid ${C.redBorder};
  color: ${C.red};
  font-size: 0.8125rem;
  line-height: 1.5;
`;

const nextBtn = css`
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.5625rem 1.375rem;
  border-radius: ${RADIUS.lg};
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  background: ${C.accent};
  border: none;
  color: ${C.accentInk};
  transition:
    opacity 0.12s ease,
    transform 0.12s ease;
  &:hover {
    opacity: 0.88;
    transform: translateY(-1px);
  }
`;

// ─── Diff meta ────────────────────────────────────────────────────────────────
const DIFF_META: Record<
  string,
  { color: string; bg: string; border: string; label: string }
> = {
  beginner: {
    color: C.green,
    bg: C.greenSubtle,
    border: C.greenBorder,
    label: "Beginner",
  },
  core: {
    color: C.green,
    bg: C.greenSubtle,
    border: C.greenBorder,
    label: "Core",
  },
  easy: {
    color: C.green,
    bg: C.greenSubtle,
    border: C.greenBorder,
    label: "Easy",
  },
  advanced: {
    color: C.amber,
    bg: C.amberSubtle,
    border: C.amberBorder,
    label: "Advanced",
  },
  medium: {
    color: C.amber,
    bg: C.amberSubtle,
    border: C.amberBorder,
    label: "Medium",
  },
  expert: {
    color: C.red,
    bg: C.redSubtle,
    border: C.redBorder,
    label: "Expert",
  },
  hard: { color: C.red, bg: C.redSubtle, border: C.redBorder, label: "Hard" },
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function TheorySprintCard({
  q,
  onComplete,
  onGrade,
  signedIn,
  initialAnswer,
  onSignIn,
  balance,
}: Props) {
  const answerRef = useDesktopAutoFocus<HTMLTextAreaElement>();
  const [phase, setPhase] = useState<
    "read" | "answering" | "evaluating" | "failed" | "done"
  >(initialAnswer ? "answering" : "read");
  const [userAnswer, setUserAnswer] = useState(initialAnswer);
  const [comparing, setComparing] = useState(false);
  const reference = q.answer
    ?.replace(/<\/?(?:p|strong|em|code|pre|br|ul|ol|li)\b[^>]*>/gi, " ")
    .trim();
  const [result, setResult] = useState<EvalResult | null>(null);
  // Set when the answer can't be scored for a reason retrying won't fix:
  // signed out, free AI scorings used up, or today's limit reached.
  const [blocked, setBlocked] = useState<{
    message: string;
    href?: string;
    label?: string;
  } | null>(null);
  const [showBetter, setShowBetter] = useState(false);

  const dm = DIFF_META[q.difficulty] ?? DIFF_META.core;

  async function evaluate() {
    if (!userAnswer.trim() || phase === "evaluating" || comparing) return;
    if (!signedIn || blocked || balance === 0) {
      setComparing(true);
      return;
    }
    setPhase("evaluating");
    try {
      const data = await postAI({
        type: "evaluate",
        messages: [{ role: "user", content: userAnswer }],
        context: {
          question: q.title,
          idealAnswer: reference ?? "",
        },
      });
      const parsed = JSON.parse(
        data.text.replace(/```json|```/g, "").trim(),
      ) as EvalResult;
      if (typeof parsed.score !== "number") {
        throw new Error("AI reply has no score");
      }
      onGrade(parsed.score >= 7 ? "correct" : "attempted", parsed.score);
      setResult(parsed);
      setPhase("done");
    } catch (err) {
      const status = err instanceof AIRequestError ? err.status : 0;
      const reason =
        status === 401
          ? {
              message: aiErrorMessage(err),
              href: "/auth?next=/sprint",
              label: "Create a free account",
            }
          : status === 402
            ? {
                message: aiErrorMessage(err),
                href: "/#pricing",
                label: "See Pro",
              }
            : status === 429
              ? { message: aiErrorMessage(err) }
              : null;
      // Signed out or out of free scorings is expected, not an error.
      if (!reason) console.error("[sprint] evaluation failed", err);
      setBlocked(reason);
      setPhase("failed");
    }
  }

  function handleNext() {
    if (!result) return;
    onComplete(result.score >= 7 ? "correct" : "attempted", result.score);
  }

  return (
    <div css={card}>
      <div css={questionBody}>
        <div css={typeTag}>Theory</div>
        <p css={questionTitle}>{q.title}</p>
        <div css={metaRow}>
          <span css={diffBadge(dm.color, dm.bg, dm.border)}>{dm.label}</span>
          <span css={catBadge}>{q.category}</span>
        </div>
      </div>

      <div css={divider} />

      {(phase === "answering" ||
        phase === "evaluating" ||
        phase === "failed" ||
        phase === "done") && (
        <div css={answerPhase}>
          <div css={answerLabel}>
            <Zap size={12} /> Answer as you would in an interview
          </div>

          {phase === "answering" && !comparing && (
            <p>
              {signedIn ? (
                balance === null ? (
                  "AI scoring depends on your remaining allowance."
                ) : (
                  balance + " AI scores available. You can also self-assess."
                )
              ) : (
                <>
                  Self-assessment is free.{" "}
                  <button className="link" onClick={() => onSignIn(userAnswer)}>
                    Sign in for AI grading and resume
                  </button>
                </>
              )}
            </p>
          )}
          {comparing ? (
            <div css={evalWrap}>
              <strong>Your answer</strong>
              <p>{userAnswer}</p>
              <strong>Reference answer</strong>
              <p>{reference || "No reference available."}</p>
              <p>
                Self-assessment · Did you explain the main idea, how it works
                and an example or limitation?
              </p>
              {reference ? (
                <>
                  <button css={nextBtn} onClick={() => onComplete("correct")}>
                    Yes, I covered it
                  </button>
                  <button css={skipBtn} onClick={() => onComplete("attempted")}>
                    I missed something
                  </button>
                </>
              ) : (
                <button onClick={() => onComplete("unscored")}>
                  Continue without scoring
                </button>
              )}
            </div>
          ) : phase !== "done" ? (
            <>
              {phase === "failed" && !comparing && (
                <div css={evalError} role="alert">
                  {blocked ? (
                    <>
                      {blocked.message} You can still compare your answer.
                      {blocked.href && (
                        <>
                          {" "}
                          <Link
                            onClick={(e) => {
                              if (blocked.href?.startsWith("/auth")) {
                                e.preventDefault();
                                onSignIn(userAnswer);
                              }
                            }}
                            href={blocked.href}
                            className="link"
                          >
                            {blocked.label}
                          </Link>
                        </>
                      )}
                    </>
                  ) : (
                    "We couldn't score your answer. This is on our side, and your answer is still here. Try again, or continue and it won't count against your result."
                  )}
                </div>
              )}
              <textarea
                css={textarea}
                value={userAnswer}
                onChange={(e) => setUserAnswer(e.target.value)}
                placeholder="Type your answer here..."
                ref={answerRef}
                disabled={phase === "evaluating"}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && e.metaKey) evaluate();
                }}
              />
              {signedIn && phase !== "evaluating" && (
                <button
                  css={skipBtn}
                  disabled={!userAnswer.trim()}
                  onClick={() => setComparing(true)}
                >
                  Compare with reference
                </button>
              )}
              {balance !== 0 && !(phase === "failed" && blocked) && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                  }}
                >
                  <button
                    css={submitBtn(
                      !!userAnswer.trim() && phase !== "evaluating",
                    )}
                    onClick={evaluate}
                    disabled={!userAnswer.trim() || phase === "evaluating"}
                  >
                    {phase === "evaluating" ? (
                      <>
                        <Loader2
                          size={13}
                          style={{ animation: "spin 1s linear infinite" }}
                        />{" "}
                        Evaluating…
                      </>
                    ) : phase === "failed" ? (
                      <>Try again</>
                    ) : (
                      <>
                        {signedIn
                          ? "Submit for AI scoring"
                          : "Compare with reference"}
                      </>
                    )}
                  </button>
                  <span style={{ fontSize: "0.75rem", color: C.muted }}>
                    ⌘ + Enter to submit
                  </span>
                </div>
              )}
            </>
          ) : (
            result && (
              <div css={evalWrap}>
                <textarea
                  css={[
                    textarea,
                    css`
                      opacity: 0.5;
                      min-height: 80px;
                      cursor: default;
                    `,
                  ]}
                  value={userAnswer}
                  readOnly
                />
                <div css={scoreCard}>
                  <div>
                    <div css={scoreNum(result.score)}>{result.score}</div>
                    <div style={{ fontSize: "0.75rem", color: C.muted }}>
                      /10
                    </div>
                    <div css={gradeText(result.grade)}>{result.grade}</div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div css={barTrack}>
                      <div css={barFill(result.score)} />
                    </div>
                    <div css={verdict}>{result.verdict}</div>
                    {result.strengths?.length > 0 && (
                      <div css={feedSection}>
                        <div css={feedTitle(C.green)}>Covered</div>
                        {result.strengths.map((s, i) => (
                          <div key={i} css={feedItem}>
                            <CheckCircle
                              size={10}
                              style={{
                                marginTop: 3,
                                flexShrink: 0,
                                color: C.green,
                              }}
                            />
                            {s}
                          </div>
                        ))}
                      </div>
                    )}
                    {result.missing?.length > 0 && (
                      <div css={feedSection}>
                        <div css={feedTitle(C.red)}>Missing</div>
                        {result.missing.map((m, i) => (
                          <div key={i} css={feedItem}>
                            <XCircle
                              size={10}
                              style={{
                                marginTop: 3,
                                flexShrink: 0,
                                color: C.red,
                              }}
                            />
                            {m}
                          </div>
                        ))}
                      </div>
                    )}
                    {result.betterAnswer && (
                      <>
                        <button
                          css={betterToggle}
                          onClick={() => setShowBetter((v) => !v)}
                        >
                          {showBetter ? (
                            <ChevronUp size={12} />
                          ) : (
                            <ChevronDown size={12} />
                          )}
                          {showBetter ? "Hide" : "Show"} model answer
                        </button>
                        {showBetter && (
                          <div css={betterBox}>{result.betterAnswer}</div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      )}

      <div css={actionsRow}>
        {phase === "read" && (
          <>
            <button css={tryBtn} onClick={() => setPhase("answering")}>
              <Zap size={13} /> Try to Answer
            </button>
            <button css={skipBtn} onClick={() => onComplete("skipped")}>
              Skip
            </button>
          </>
        )}
        {phase === "answering" && !comparing && (
          <button css={skipBtn} onClick={() => onComplete("skipped")}>
            Skip question
          </button>
        )}
        {phase === "failed" && !comparing && (
          <button css={skipBtn} onClick={() => onComplete("unscored")}>
            Continue without a score
          </button>
        )}
        {phase === "done" && result && (
          <button css={nextBtn} onClick={handleNext}>
            Next
          </button>
        )}
      </div>
    </div>
  );
}
