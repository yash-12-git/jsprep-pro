/** @jsxImportSource @emotion/react */
"use client";

import { css, keyframes } from "@emotion/react";
import { useState, useRef, useCallback, useEffect } from "react";

import { holdSprintForSignIn, saveSprint } from "@/lib/sprintHistory";
import type { Question } from "@/types/question";
import { track } from "@/lib/analytics";
import type {
  SprintConfig,
  QuestionResult,
  SprintSummary,
  SprintOutcome,
} from "./types";
import { buildMix, summarize, closeRound, reviewRound } from "./scoring";
import { SPRINT_POINTS } from "./types";
import SprintLobby from "./components/SprintLobby";
import SprintHUD from "./components/SprintHUD";
import TheorySprintCard from "./components/TheorySprintCard";
import OutputSprintCard from "./components/OutputSprintCard";
import DebugSprintCard from "./components/DebugSprintCard";
import SprintResults from "./components/SprintResults";
import { completeReferral } from "@/lib/rewardsClient";
import { useAuth } from "@/hooks/useAuth";
import { C, RADIUS } from "@/styles/tokens";
import { useFocusMode } from "@/hooks/useFocusMode";

// ─── Styles ───────────────────────────────────────────────────────────────────

const runnerWrap = css`
  min-height: 100vh;
  background: ${C.bg};
`;

const questionArea = css`
  max-width: 720px;
  margin: 0 auto;
  padding: 1.5rem 1.25rem 4rem;
`;

const fadeIn = keyframes`from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}`;

const questionMeta = css`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
`;

const qNumBadge = css`
  font-size: 0.75rem;
  font-weight: 500;
  color: ${C.muted};
  background: ${C.bgSubtle};
  border: 1px solid ${C.border};
  padding: 3px 10px;
  border-radius: 20px;
`;

const errorToast = css`
  position: fixed;
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  background: ${C.redSubtle};
  border: 1px solid ${C.redBorder};
  border-radius: ${RADIUS.md};
  padding: 0.5rem 1rem;
  font-size: 0.8125rem;
  color: ${C.red};
  z-index: 100;
  white-space: nowrap;
`;

interface Props {
  subject: import("@/lib/tracks").Track;
  uid?: string | null;
  isPro?: boolean;
  allQuestions?: {
    theory: Question[];
    output: Question[];
    debug: Question[];
  };
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function SprintClient({
  uid,
  isPro,
  subject,
  allQuestions,
}: Props) {
  const [phase, setPhase] = useState<"lobby" | "active" | "results">("lobby");
  // Past the lobby, the page is the test: no guide, footer or banners.
  useFocusMode(phase !== "lobby");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const completed = useRef<QuestionResult[]>([]);
  const pending = useRef<QuestionResult | null>(null);
  const finished = useRef(false);
  const [score, setScore] = useState(0);
  const [draft, setDraft] = useState("");
  const [summary, setSummary] = useState<SprintSummary | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [referralRewarded, setReferralRewarded] = useState(false);
  const { refreshProgress, user } = useAuth();
  const [balance, setBalance] = useState<number | null>(null);
  useEffect(() => {
    setBalance(null);
    if (!user) return;
    const controller = new AbortController();
    user
      .getIdToken()
      .then((token) =>
        fetch("/api/ai", {
          headers: { Authorization: "Bearer " + token },
          signal: controller.signal,
        }),
      )
      .then(async (res) => {
        if (!res.ok) return;
        const data = await res.json();
        if (!controller.signal.aborted) setBalance(data.remaining);
      })
      .catch(() => {
        /* Submit still checks the current allowance. */
      });
    return () => controller.abort();
  }, [user, isPro]);
  const startTimeRef = useRef<number>(0);

  const {
    theory: ctxTheoryQs,
    output: ctxOutputQs,
    debug: ctxDebugQs,
  } = allQuestions ?? { theory: [], output: [], debug: [] };

  const heading = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (phase === "active" && document.activeElement?.tagName !== "TEXTAREA") {
      heading.current?.focus();
    }
  }, [phase, currentIdx]);
  const resumeKey = "sprint-signin:" + subject;
  function saveDraft(answer: string) {
    try {
      sessionStorage.setItem(
        resumeKey,
        JSON.stringify({
          ids: questions.map((q) => q.id),
          results: completed.current,
          answer,
          elapsed: Date.now() - startTimeRef.current,
          saved: Date.now(),
        }),
      );
      window.location.assign(
        "/auth?next=" + encodeURIComponent("/sprint?resume=1&track=" + subject),
      );
    } catch {
      setLoadError("Unable to save this draft. Continue with self-assessment.");
    }
  }

  useEffect(() => {
    if (!uid || !new URLSearchParams(location.search).has("resume")) return;
    try {
      const raw = sessionStorage.getItem(resumeKey);
      if (!raw) return;
      sessionStorage.removeItem(resumeKey);
      const { ids, results, answer, elapsed, saved } = JSON.parse(raw);
      const bank = new Map(
        [...ctxTheoryQs, ...ctxOutputQs, ...ctxDebugQs].map((q) => [q.id, q]),
      );
      const round = ids.map((id: string) => bank.get(id));
      if (Date.now() - saved > 3600000 || round.some((q: Question) => !q))
        throw Error();
      completed.current = results;
      setQuestions(round);
      setCurrentIdx(results.length);
      setScore(summarize(results).score);
      setDraft(answer);
      startTimeRef.current = Date.now() - elapsed;
      setPhase("active");
    } catch {
      setLoadError("This round expired or changed. Please start a new sprint.");
    }
  }, [uid, resumeKey, ctxTheoryQs, ctxOutputQs, ctxDebugQs]);

  // ── Load and start ──────────────────────────────────────────────────────────

  function loadAndStart(cfg: SprintConfig) {
    setLoadError(null);
    if (!ctxTheoryQs.length && !ctxOutputQs.length && !ctxDebugQs.length) {
      setLoadError("No questions found. Make sure questions are published.");
      return;
    }
    const mixed = buildMix(
      ctxTheoryQs,
      ctxOutputQs,
      ctxDebugQs,
      cfg.questionCount,
    );
    if (mixed.length !== cfg.questionCount) {
      setLoadError("Not enough questions for a sprint. Please try again.");
      return;
    }
    setQuestions(mixed);
    completed.current = [];
    pending.current = null;
    finished.current = false;
    setDraft("");
    setScore(0);
    setCurrentIdx(0);
    startTimeRef.current = Date.now();
    setPhase("active");
    track("sprint_started", { track: subject, question_count: mixed.length });
    // On a phone the start button is below the fold; begin at the question.
    window.scrollTo(0, 0);
  }

  // ── Finish sprint ───────────────────────────────────────────────────────────

  const finishSprint = useCallback(
    (timedOut = false) => {
      if (finished.current) return;
      finished.current = true;
      const results = closeRound(questions, completed.current, pending.current);
      const stats = summarize(results);
      const timeUsedSecs = Math.min(
        questions.length * 60,
        Math.round((Date.now() - startTimeRef.current) / 1000),
      );
      const saved = {
        ...stats,
        track: subject,
        questionCount: questions.length,
        timeUsedSecs,
        completedAt: new Date().toISOString(),
      };
      setSummary({ ...saved, results });
      setPhase("results");
      track(stats.attempted ? "sprint_completed" : "sprint_empty", {
        track: subject,
        question_count: questions.length,
        attempted: stats.attempted,
        accuracy: stats.accuracy,
        signed_in: Boolean(uid),
        timed_out: timedOut,
        skipped: results.filter((r) => r.outcome === "skipped").length,
        unscored: results.filter((r) => r.outcome === "unscored").length,
      });
      window.scrollTo(0, 0);
      if (!stats.attempted) return;
      if (uid) {
        saveSprint(uid, saved)
          // A referred account's first answered sprint pays out the invite.
          .then(() => completeReferral())
          .then((rewarded) => {
            if (!rewarded) return;
            setReferralRewarded(true);
            refreshProgress().catch(() => {});
          })
          .catch((err) => console.error("[sprint] could not save result", err));
      } else {
        holdSprintForSignIn(saved);
      }
    },
    [questions, subject, uid, refreshProgress],
  );

  const deadline = startTimeRef.current + questions.length * 60_000;
  const handleTimeUp = useCallback(() => finishSprint(true), [finishSprint]);

  function grade(outcome: SprintOutcome, aiScore?: number) {
    if (
      finished.current ||
      currentIdx !== completed.current.length ||
      pending.current
    )
      return;
    if (Date.now() >= deadline) return handleTimeUp();
    if (aiScore !== undefined)
      setBalance((b) => (b === null ? null : Math.max(0, b - 1)));
    const q = questions[currentIdx];
    pending.current = {
      questionId: q.id,
      category: q.category,
      type: q.type as QuestionResult["type"],
      outcome,
      aiScore,
      points: SPRINT_POINTS[outcome],
    };
    setScore(summarize([...completed.current, pending.current]).score);
  }

  function handleQuestionComplete(outcome: SprintOutcome, aiScore?: number) {
    if (currentIdx !== completed.current.length || finished.current) return;
    if (Date.now() >= deadline) return handleTimeUp();
    grade(outcome, aiScore);
    if (!pending.current) return;
    completed.current.push(pending.current);
    pending.current = null;
    setDraft("");
    if (completed.current.length === questions.length) finishSprint();
    else setCurrentIdx(completed.current.length);
  }

  function practiceMissed() {
    const missed =
      summary?.results.filter((r) => r.outcome !== "correct") ?? [];
    const bank = [...ctxTheoryQs, ...ctxDebugQs, ...ctxOutputQs];
    const round = reviewRound(
      questions,
      missed,
      bank,
      summary?.weakAreas.at(-1),
    );
    if (!round.length) return;
    handleRetry();
    track("sprint_started", {
      track: subject,
      question_count: round.length,
      review: true,
    });
    setQuestions(round);
    startTimeRef.current = Date.now();
    setPhase("active");
  }

  // ── Retry ───────────────────────────────────────────────────────────────────

  function handleRetry() {
    window.scrollTo(0, 0);
    setReferralRewarded(false);
    setPhase("lobby");
    setSummary(null);
    setQuestions([]);
    completed.current = [];
    pending.current = null;
    finished.current = false;
    setDraft("");
    setScore(0);
    setCurrentIdx(0);
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  if (phase === "lobby") {
    return (
      <>
        {loadError && <div css={errorToast}>{loadError}</div>}
        <SprintLobby
          balance={balance}
          subject={subject}
          counts={[ctxTheoryQs.length, ctxOutputQs.length, ctxDebugQs.length]}
          isPro={isPro}
          onStart={loadAndStart}
          uid={uid}
        />
      </>
    );
  }

  if (phase === "results" && summary) {
    return (
      <SprintResults
        summary={summary}
        onPractice={practiceMissed}
        onRetry={handleRetry}
        signedIn={!!uid}
        referralRewarded={referralRewarded}
      />
    );
  }

  // Active sprint
  const currentQ = questions[currentIdx];
  if (!currentQ) return null;

  return (
    <div css={runnerWrap}>
      {loadError && <p role="alert">{loadError}</p>}
      <SprintHUD
        score={score}
        currentIdx={currentIdx}
        totalQuestions={questions.length}
        deadline={deadline}
        onTimeUp={handleTimeUp}
      />

      <div css={questionArea}>
        <div css={questionMeta} ref={heading} tabIndex={-1}>
          <span css={qNumBadge}>
            Question {currentIdx + 1} of {questions.length}
          </span>
        </div>

        {currentQ.type === "theory" && (
          <TheorySprintCard
            balance={balance}
            signedIn={!!uid}
            initialAnswer={draft}
            onSignIn={saveDraft}
            key={currentQ.id}
            q={currentQ}
            questionNumber={currentIdx + 1}
            totalQuestions={questions.length}
            onGrade={grade}
            onComplete={handleQuestionComplete}
          />
        )}
        {currentQ.type === "output" && (
          <OutputSprintCard
            key={currentQ.id}
            q={currentQ}
            onGrade={grade}
            onComplete={handleQuestionComplete}
          />
        )}
        {currentQ.type === "debug" && (
          <DebugSprintCard
            key={currentQ.id}
            q={currentQ}
            onGrade={grade}
            onComplete={handleQuestionComplete}
          />
        )}
      </div>
    </div>
  );
}
