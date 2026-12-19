/** @jsxImportSource @emotion/react */
"use client";

import Link from "next/link";
import { TRACK_MAP } from "@/lib/tracks";
import { attempted } from "../scoring";
import { css, keyframes } from "@emotion/react";
import { useState, useEffect } from "react";
import {
  RotateCcw,
  CheckCircle,
  XCircle,
  Minus,
  Target,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  Copy,
  Check,
} from "lucide-react";
import { C, RADIUS } from "@/styles/tokens";
import type { SprintSummary } from "../types";
import EarnProOffer from "@/components/ui/EarnProOffer";

// ─── Animations ───────────────────────────────────────────────────────────────
const fadeUp = keyframes`from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}`;
const fadeIn = keyframes`from{opacity:0}to{opacity:1}`;
const pop = keyframes`0%{transform:scale(0.7);opacity:0}70%{transform:scale(1.06)}100%{transform:scale(1);opacity:1}`;
const countUp = keyframes`from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}`;

// ─── Grade system ─────────────────────────────────────────────────────────────
// Grade colours are intentionally kept vibrant — they appear on the
// white result hero and as fills in the canvas share-card image.

interface GradeInfo {
  grade: string | null;
  label: string;
  sub: string;
  color: string;
  glow: string;
  bg: string;
  border: string;
  shareMsg: string;
}

function correctCount(results: SprintSummary["results"]) {
  return results.filter((r) => r.outcome === "correct").length;
}

function assessmentLabel({ results, attempted: total }: SprintSummary) {
  const count = results.filter(
    (r) => attempted(r) && r.type !== "output" && r.aiScore == null,
  ).length;
  if (!count) return "";
  return count === total ? "Self-assessed" : `${count} of ${total} self-assessed`;
}

function getGrade({ accuracy, attempted, results }: SprintSummary): GradeInfo {
  // Accuracy measures only scored answers. A performance tier describes a full round.
  if (attempted < results.length) {
    return {
      grade: null,
      label: "Partial round",
      sub: "Accuracy covers scored answers only. A grade requires a scored answer for every question.",
      color: C.accent,
      glow: C.accentSubtle,
      bg: C.bgSubtle,
      border: C.border,
      shareMsg: "Partial round",
    };
  }
  if (accuracy >= 90)
    return {
      grade: "S",
      label: "Elite Performance",
      sub: "Excellent accuracy on the answers you tried.",
      color: C.amber,
      glow: `color-mix(in oklab, ${C.amber} 33%, transparent)`,
      bg: C.amberSubtle,
      border: C.amberBorder,
      shareMsg: "S-tier JavaScript interview performance",
    };
  if (accuracy >= 75)
    return {
      grade: "A",
      label: "Strong Result",
      sub: `${correctCount(results)} of ${attempted} correct. Review the answers you missed.`,
      color: C.accent,
      glow: `color-mix(in oklab, ${C.accent} 27%, transparent)`,
      bg: C.accentSubtle,
      border: C.border,
      shareMsg: "Strong JavaScript interview score",
    };
  if (accuracy >= 60)
    return {
      grade: "B",
      label: "Solid Effort",
      sub: "On the right track.",
      color: C.cool,
      glow: "transparent",
      bg: C.greenSubtle,
      border: C.greenBorder,
      shareMsg: "Solid JavaScript sprint result",
    };
  if (accuracy >= 40)
    return {
      grade: "C",
      label: "Getting There",
      sub: "Keep the reps up.",
      color: C.green,
      glow: `color-mix(in oklab, ${C.green} 20%, transparent)`,
      bg: C.greenSubtle,
      border: C.greenBorder,
      shareMsg: "JavaScript interview practice in progress",
    };
  return {
    grade: "D",
    label: "Early Days",
    sub: "Every rep counts.",
    color: C.orange,
    glow: `color-mix(in oklab, ${C.orange} 20%, transparent)`,
    bg: C.amberSubtle,
    border: C.amberBorder,
    shareMsg: "Starting my JavaScript interview prep",
  };
}

function formatTime(secs: number) {
  const m = Math.floor(secs / 60),
    s = secs % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function getCategoryStats(results: SprintSummary["results"]) {
  const map = new Map<string, { correct: number; total: number }>();
  for (const r of results) {
    if (!attempted(r)) continue;
    const e = map.get(r.category) ?? { correct: 0, total: 0 };
    e.total++;
    if (r.outcome === "correct") e.correct++;
    map.set(r.category, e);
  }
  return [...map.entries()]
    .map(([cat, v]) => ({
      cat,
      pct: Math.round((v.correct / v.total) * 100),
      ...v,
    }))
    .sort((a, b) => b.pct - a.pct);
}

// ─── Canvas share-card — intentionally stays dark/bold ───────────────────────
function rx(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function buildCard(summary: SprintSummary, g: GradeInfo): string {
  const {
    score,
    maxScore,
    accuracy,
    timeUsedSecs,
    results,
    strengths,
    weakAreas,
  } = summary;
  const W = 1200,
    H = 675;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = "#08080f";
  ctx.fillRect(0, 0, W, H);
  const grd = ctx.createRadialGradient(200, 200, 0, 200, 200, 600);
  grd.addColorStop(0, g.glow);
  grd.addColorStop(1, "transparent");
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "color-mix(in oklab, var(--color-ink) 4%, transparent)";
  for (let x = 60; x < W; x += 60)
    for (let y = 60; y < H; y += 60) {
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  ctx.fillStyle = "color-mix(in oklab, var(--color-ink) 7%, transparent)";
  rx(ctx, 72, 66, 200, 32, 16);
  ctx.fill();
  ctx.font = "700 12px system-ui";
  ctx.fillStyle = g.color;
  ctx.fillText("JSPrep · " + TRACK_MAP[summary.track].label, 90, 88);
  ctx.save();
  ctx.shadowColor = g.glow;
  ctx.shadowBlur = 45;
  ctx.fillStyle = g.bg;
  rx(ctx, 72, 120, 104, 104, 52);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = g.border;
  ctx.lineWidth = 2;
  rx(ctx, 72, 120, 104, 104, 52);
  ctx.stroke();
  ctx.font = g.grade ? "900 50px system-ui" : "700 24px system-ui";
  ctx.fillStyle = g.color;
  ctx.textAlign = "center";
  ctx.fillText(g.grade ?? `${summary.attempted}/${results.length}`, 124, 183);
  ctx.textAlign = "left";
  const scoreGrd = ctx.createLinearGradient(72, 260, 72, 390);
  scoreGrd.addColorStop(0, "#ffffff");
  scoreGrd.addColorStop(1, g.color);
  ctx.font = "900 100px system-ui";
  ctx.fillStyle = scoreGrd;
  ctx.fillText(`${score}`, 72, 375);
  const sw = ctx.measureText(`${score}`).width;
  ctx.font = "700 34px system-ui";
  ctx.fillStyle = "color-mix(in oklab, var(--color-ink) 30%, transparent)";
  ctx.fillText(`/${maxScore} pts`, 72 + sw + 8, 363);
  ctx.font = "700 18px system-ui";
  ctx.fillStyle = g.color;
  ctx.fillText([g.label, assessmentLabel(summary)].filter(Boolean).join(" · "), 72, 415, 620);
  const stats = [
    { label: "Accuracy", val: `${accuracy}%` },
    {
      label: "Correct / tried",
      val: `${results.filter((r) => r.outcome === "correct").length}/${summary.attempted}`,
    },
    { label: "Time", val: formatTime(timeUsedSecs) },
    { label: "Questions", val: `${results.length}` },
  ];
  stats.forEach((s, i) => {
    const x = 72 + i * 158;
    ctx.fillStyle = "color-mix(in oklab, var(--color-ink) 6%, transparent)";
    rx(ctx, x, 450, 144, 72, 12);
    ctx.fill();
    ctx.font = "900 22px system-ui";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(s.val, x + 14, 485);
    ctx.font = "600 11px system-ui";
    ctx.fillStyle = "color-mix(in oklab, var(--color-ink) 35%, transparent)";
    ctx.fillText(s.label.toUpperCase(), x + 14, 503);
  });
  const RX = 770;
  ctx.font = "700 11px system-ui";
  ctx.fillStyle = "color-mix(in oklab, var(--color-ink) 30%, transparent)";
  ctx.fillText("CATEGORY PERFORMANCE", RX, 98);
  const cats = getCategoryStats(results).slice(0, 5);
  cats.forEach((c, i) => {
    const y = 120 + i * 68;
    ctx.font = "600 14px system-ui";
    ctx.fillStyle = "color-mix(in oklab, var(--color-ink) 70%, transparent)";
    ctx.fillText(c.cat, RX, y);
    const col = c.pct >= 80 ? "#6af7c0" : c.pct >= 50 ? "#f7c76a" : "#f76a6a";
    ctx.font = "800 14px system-ui";
    ctx.fillStyle = col;
    ctx.textAlign = "right";
    ctx.fillText(`${c.pct}%`, RX + 370, y);
    ctx.textAlign = "left";
    ctx.fillStyle = "color-mix(in oklab, var(--color-ink) 8%, transparent)";
    rx(ctx, RX, y + 10, 370, 6, 3);
    ctx.fill();
    ctx.fillStyle = col;
    rx(ctx, RX, y + 10, Math.max(6, (370 * c.pct) / 100), 6, 3);
    ctx.fill();
  });
  const insY = 120 + cats.length * 68 + 18;
  if (strengths.length > 0) {
    ctx.font = "700 11px system-ui";
    ctx.fillStyle = "#6af7c0";
    ctx.fillText("✓ STRENGTHS", RX, insY);
    strengths.slice(0, 2).forEach((s, i) => {
      ctx.font = "500 13px system-ui";
      ctx.fillStyle = "color-mix(in oklab, var(--color-ink) 50%, transparent)";
      ctx.fillText(`• ${s}`, RX, insY + 18 + i * 20);
    });
  }
  if (weakAreas.length > 0) {
    ctx.font = "700 11px system-ui";
    ctx.fillStyle = "#f7c76a";
    ctx.fillText("↻ FOCUS ON", RX + 200, insY);
    weakAreas.slice(0, 2).forEach((w, i) => {
      ctx.font = "500 13px system-ui";
      ctx.fillStyle = "color-mix(in oklab, var(--color-ink) 50%, transparent)";
      ctx.fillText(`• ${w}`, RX + 200, insY + 18 + i * 20);
    });
  }
  ctx.fillStyle = "color-mix(in oklab, var(--color-ink) 4%, transparent)";
  ctx.fillRect(0, 612, W, 63);
  ctx.font = "700 15px system-ui";
  ctx.fillStyle = g.color;
  ctx.fillText("jsprep.pro/sprint?track=" + summary.track, 72, 651);
  ctx.font = "500 14px system-ui";
  ctx.fillStyle = "color-mix(in oklab, var(--color-ink) 30%, transparent)";
  ctx.textAlign = "right";
  ctx.fillText("Interview Sprint  •  Can you beat my score?", W - 72, 651);
  ctx.textAlign = "left";
  return cv.toDataURL("image/png");
}

// ─── Accuracy arc ─────────────────────────────────────────────────────────────
function AccuracyArc({ pct, color }: { pct: number; color: string }) {
  const r = 44,
    circ = 2 * Math.PI * r;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 2,
      }}
    >
      <svg
        aria-hidden="true"
        width="68"
        height="68"
        viewBox="0 0 100 100"
        style={{ transform: "rotate(-90deg)" }}
      >
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={C.border}
          strokeWidth="9"
        />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - pct / 100)}
          style={{
            transition:
              "stroke-dashoffset 1s cubic-bezier(0.34,1.56,0.64,1) 0.5s",
          }}
        />
      </svg>
      <div
        style={{ fontSize: "0.8125rem", fontWeight: 500, color, marginTop: -4 }}
      >
        {pct}%
      </div>
      <div
        style={{
          fontSize: "0.75rem",
          color: C.muted,
        }}
      >
        accuracy
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
interface Props {
  onPractice: () => void;
  summary: SprintSummary;
  onRetry: () => void;
  signedIn: boolean;
  referralRewarded?: boolean;
}

export default function SprintResults({
  summary,
  onPractice,
  onRetry,
  signedIn,
  referralRewarded,
}: Props) {
  const {
    score,
    maxScore,
    accuracy,
    timeUsedSecs,
    results,
    strengths,
    weakAreas,
  } = summary;
  const [copied, setCopied] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const g = getGrade(summary);
  const catStats = getCategoryStats(results);
  const correct = correctCount(results);
  const scoredCount = summary.attempted;
  const label = TRACK_MAP[summary.track].label;
  const omissions = (["skipped", "revealed", "timeout", "unscored"] as const)
    .map((kind) => ({
      kind,
      count: results.filter((r) => r.outcome === kind).length,
    }))
    .filter((x) => x.count)
    .map((x) => x.count + " " + x.kind)
    .join(" · ");
  const display = showAll ? results : results.slice(0, 7);

  const siteUrl = "https://jsprep.pro/sprint?track=" + summary.track;
  const assessment = assessmentLabel(summary);
  const assessmentNote = assessment ? " · " + assessment : "";
  const shareText = `I scored ${score}/${maxScore} on the JSPrep ${label} Interview Sprint 🏁\n${accuracy}% accuracy • ${correct}/${scoredCount} attempted correct · ${results.length} questions${assessmentNote}\n\n${g.shareMsg.replace("JavaScript", label)}. Can you beat my score?\n👉 ${siteUrl}`;
  const twitterText = `I scored ${score}/${maxScore} in the JSPrep ${label} Interview Sprint (${accuracy}% accuracy, ${correct}/${scoredCount} attempted correct out of ${results.length} questions${assessmentNote}).\n\n${g.grade ? `Grade ${g.grade} — ${g.label}` : g.label}. Can you beat me? 👇`;
  const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(siteUrl)}`;
  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(twitterText)}&url=${encodeURIComponent(siteUrl)}`;

  async function copyText() {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  }
  function downloadCard() {
    if (!mounted) return;
    const a = document.createElement("a");
    a.download = `jsprep-sprint-${g.grade ?? "partial"}-${score}pts.png`;
    a.href = buildCard(summary, g);
    a.click();
  }

  const S = {
    page: css`
      min-height: 100vh;
      padding: 2rem 1rem 5rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      background: ${C.bg};
    `,
    wrap: css`
      width: 100%;
      max-width: 580px;
      display: flex;
      flex-direction: column;
      gap: 1rem;
    `,

    hero: css`
      background: ${g.bg};
      border: 1px solid ${g.border};
      border-radius: ${RADIUS.xl};
      padding: 1.75rem;
    `,
    gradeRow: css`
      display: flex;
      align-items: center;
      gap: 1.25rem;
      margin-bottom: 1.375rem;
    `,
    gradeBadge: css`
      width: 72px;
      height: 72px;
      border-radius: 50%;
      flex-shrink: 0;
      border: 2px solid ${g.border};
      background: ${C.bg};
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 2.25rem;
      font-weight: 500;
      color: ${g.color};
      animation: ${pop} 0.55s ease 0.1s both;
    `,
    h1: css`
      font-size: 1.375rem;
      font-weight: 500;
      color: ${C.text};
      letter-spacing: -0.02em;
      margin-bottom: 0.2rem;
    `,
    sub: css`
      font-size: 0.875rem;
      color: ${C.muted};
    `,
    scoreRow: css`
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      margin-bottom: 1.375rem;
    `,
    bigScore: css`
      font-size: 3rem;
      font-weight: 500;
      letter-spacing: -0.04em;
      line-height: 1;
      color: ${g.color};
    `,
    maxScore: css`
      font-size: 1.125rem;
      font-weight: 500;
      color: ${C.muted};
      margin-bottom: 0.3rem;
    `,
    ptsLbl: css`
      font-size: 0.75rem;
      color: ${C.muted};
      font-weight: 500;
      margin-top: 0.25rem;
    `,
    statsGrid: css`
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 0.75rem;
      padding-top: 1.25rem;
      border-top: 1px solid ${C.border};
    `,
    statBox: css`
      .val {
        font-size: 1.125rem;
        font-weight: 500;
        color: ${C.text};
        letter-spacing: -0.02em;
      }
      .lbl {
        font-size: 0.75rem;
        font-weight: 500;
        color: ${C.muted};
        margin-top: 0.2rem;
      }
      text-align: center;
    `,

    panel: css`
      background: ${C.bgSubtle};
      border: 1px solid ${C.border};
      border-radius: ${RADIUS.lg};
      padding: 1.25rem;
    `,
    panelHead: css`
      font-size: 0.75rem;
      font-weight: 500;
      color: ${C.muted};
      margin-bottom: 1rem;
      display: flex;
      align-items: center;
      gap: 0.35rem;
    `,
    catName: css`
      font-size: 0.8125rem;
      color: ${C.muted};
      font-weight: 500;
    `,
    catPct: css`
      font-size: 0.75rem;
      font-weight: 500;
      color: ${C.text};
    `,
    barTrack: css`
      height: 4px;
      background: ${C.border};
      border-radius: 2px;
      margin-top: 0.375rem;
      margin-bottom: 0.625rem;
      overflow: hidden;
    `,

    insightGrid: css`
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem;
      @media (max-width: 400px) {
        grid-template-columns: 1fr;
      }
    `,
    insightBox: (col: string, bg: string, border: string) => css`
      background: ${bg};
      border: 1px solid ${border};
      border-radius: ${RADIUS.lg};
      padding: 1rem;
    `,
    insightHead: (col: string) => css`
      font-size: 0.75rem;
      font-weight: 500;
      color: ${col};
      margin-bottom: 0.625rem;
      display: flex;
      align-items: center;
      gap: 0.35rem;
    `,
    insightChip: css`
      font-size: 0.75rem;
      color: ${C.muted};
      padding: 0.2rem 0;
      display: flex;
      align-items: center;
      gap: 0.35rem;
      &:not(:last-child) {
        border-bottom: 1px solid ${C.border};
        margin-bottom: 0.25rem;
        padding-bottom: 0.25rem;
      }
    `,

    bkCard: css`
      background: ${C.bg};
      border: 1px solid ${C.border};
      border-radius: ${RADIUS.lg};
      overflow: hidden;
    `,
    bkRow: (o: string) => css`
      display: flex;
      align-items: center;
      gap: 0.625rem;
      padding: 0.5625rem 1.125rem;
      border-bottom: 1px solid ${C.border};
      &:last-child {
        border: none;
      }
      ${o === "correct" ? `background:${C.greenSubtle};` : ""}
    `,
    typeChip: (t: string) => css`
      font-size: 0.75rem;
      font-weight: 500;
      padding: 2px 6px;
      border-radius: 6px;
      flex-shrink: 0;
      ${t === "theory"
        ? `background:${C.accentSubtle};color:${C.accentText};`
        : t === "output"
          ? `background:${C.greenSubtle};color:${C.green};`
          : `background:${C.redSubtle};color:${C.red};`}
    `,
    bkTitle: css`
      flex: 1;
      font-size: 0.8rem;
      color: ${C.muted};
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    `,
    bkPts: (p: number) => css`
      font-size: 0.75rem;
      font-weight: 500;
      flex-shrink: 0;
      color: ${p >= 10 ? C.green : p > 0 ? C.amber : C.muted};
    `,

    shareCard: css`
      background: ${C.bgSubtle};
      border: 1px solid ${C.border};
      border-radius: ${RADIUS.lg};
      padding: 1.25rem;
    `,
    sharePreview: css`
      background: ${C.bg};
      border: 1px solid ${C.border};
      border-radius: ${RADIUS.md};
      padding: 0.875rem 1rem;
      font-size: 0.8rem;
      color: ${C.muted};
      line-height: 1.65;
      font-style: italic;
      margin-bottom: 1rem;
      white-space: pre-line;
    `,
    shareBtns: css`
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.625rem;
      @media (max-width: 380px) {
        grid-template-columns: 1fr;
      }
    `,
    sBtn: (bg: string, col: string, border: string) => css`
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.4375rem;
      padding: 0.625rem 0.875rem;
      border-radius: ${RADIUS.md};
      font-size: 0.8rem;
      font-weight: 500;
      cursor: pointer;
      background: ${bg};
      border: 1px solid ${border};
      color: ${col};
      transition:
        background-color 0.12s ease,
        border-color 0.12s ease,
        color 0.12s ease,
        opacity 0.12s ease,
        transform 0.12s ease;
      white-space: nowrap;
      &:hover {
        opacity: 0.85;
        transform: translateY(-1px);
      }
      &:active {
        transform: translateY(0);
      }
    `,
    copyFull: css`
      grid-column: 1/-1;
      white-space: nowrap;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.4375rem;
      padding: 0.625rem;
      border-radius: ${RADIUS.md};
      font-size: 0.8rem;
      font-weight: 500;
      cursor: pointer;
      background: ${C.bg};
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
      }
    `,

    ctaRow: css`
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem;
      @media (max-width: 380px) {
        grid-template-columns: 1fr;
      }
    `,
    retryBtn: css`
      padding: 0.875rem;
      border-radius: ${RADIUS.lg};
      font-size: 0.875rem;
      font-weight: 500;
      background: ${C.bgSubtle};
      border: 1px solid ${C.border};
      color: ${C.muted};
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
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
    `,
    practiceBtn: css`
      padding: 0.875rem;
      border-radius: ${RADIUS.lg};
      font-size: 0.875rem;
      font-weight: 500;
      background: ${C.accent};
      border: none;
      color: ${C.accentInk};
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      text-decoration: none;
      transition: opacity 0.12s ease;
      &:hover {
        opacity: 0.88;
      }
    `,
  };

  // With no graded answers, a grade would just be a made-up result.
  const nothingScored = !summary.attempted;

  if (nothingScored) {
    return (
      <div css={S.page}>
        <div css={S.wrap}>
          <div css={S.hero}>
            <div css={S.h1}>{"No scored attempts"}</div>
            <div css={S.sub}>
              {
                "Try another round and answer at least one question to earn a score."
              }
            </div>
          </div>
          <div css={S.ctaRow}>
            <button css={S.retryBtn} onClick={onRetry}>
              <RotateCcw size={14} /> New Sprint
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div css={S.page}>
      <div css={S.wrap}>
        {/* Hero */}
        <div css={S.hero}>
          <p role="status">
            {label} · {scoredCount} of {results.length} attempted
            {assessmentNote}
            {omissions && " · " + omissions}
          </p>
          <div css={S.gradeRow}>
            {g.grade && <div css={S.gradeBadge}>{g.grade}</div>}
            <div>
              <div css={S.h1}>{g.label}</div>
              <div css={S.sub}>{g.sub}</div>
            </div>
          </div>
          <div css={S.scoreRow}>
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: "0.375rem",
                }}
              >
                <span css={S.bigScore}>{score}</span>
                <span css={S.maxScore}>/{maxScore}</span>
              </div>
              <div css={S.ptsLbl}>points scored</div>
            </div>
            <AccuracyArc pct={accuracy} color={g.color} />
          </div>
          <div css={S.statsGrid}>
            {[
              { val: `${correct}/${scoredCount}`, lbl: "Correct / tried" },
              { val: String(results.length), lbl: "Questions" },
              { val: formatTime(timeUsedSecs), lbl: "Time used" },
            ].map((s) => (
              <div key={s.lbl} css={S.statBox}>
                <div className="val">{s.val}</div>
                <div className="lbl">{s.lbl}</div>
              </div>
            ))}
          </div>
        </div>

        {!signedIn && (
          <div css={S.panel} style={{ padding: "1rem 1.125rem" }}>
            <p
              style={{
                margin: "0 0 0.75rem",
                fontSize: "0.875rem",
                color: C.text,
              }}
            >
              Keep your {score}/{maxScore} result and review this {label} round on your dashboard.
            </p>
            <Link href="/auth?next=/dashboard" data-track="save_sprint_result" className="btn btn--primary">
              Save my result
            </Link>
          </div>
        )}

        {/* Category bars */}
        {catStats.length > 0 && (
          <div css={S.panel}>
            <div css={S.panelHead}>
              <Target size={11} /> Category Breakdown
            </div>
            {catStats.map((c) => {
              const col = c.pct >= 80 ? C.green : c.pct >= 50 ? C.amber : C.red;
              return (
                <div key={c.cat}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span css={S.catName}>{c.cat}</span>
                    <span css={S.catPct} style={{ color: col }}>
                      {c.correct}/{c.total}
                    </span>
                  </div>
                  <div css={S.barTrack}>
                    <div
                      style={{
                        height: "100%",
                        width: `${c.pct}%`,
                        background: col,
                        borderRadius: 2,
                        transition:
                          "width 0.9s cubic-bezier(0.34,1.56,0.64,1) 0.3s",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Insights */}
        {(strengths.length > 0 || weakAreas.length > 0) && (
          <div css={S.insightGrid}>
            {strengths.length > 0 && (
              <div css={S.insightBox(C.green, C.greenSubtle, C.greenBorder)}>
                <div css={S.insightHead(C.green)}>
                  <TrendingUp size={10} /> Strengths
                </div>
                {strengths.map((s, i) => (
                  <div key={i} css={S.insightChip}>
                    <CheckCircle
                      size={10}
                      style={{ color: C.green, flexShrink: 0 }}
                    />
                    {s}
                  </div>
                ))}
              </div>
            )}
            {weakAreas.length > 0 && (
              <div css={S.insightBox(C.amber, C.amberSubtle, C.amberBorder)}>
                <div css={S.insightHead(C.amber)}>
                  <AlertTriangle size={10} /> Focus On
                </div>
                {weakAreas.map((w, i) => (
                  <div key={i} css={S.insightChip}>
                    <AlertTriangle
                      size={10}
                      style={{ color: C.amber, flexShrink: 0 }}
                    />
                    {w}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Question breakdown */}
        <div css={S.bkCard}>
          <div
            css={S.panelHead}
            style={{
              padding: "0.875rem 1.125rem",
              borderBottom: `1px solid ${C.border}`,
              margin: 0,
            }}
          >
            <Target size={11} /> Question Breakdown
          </div>
          {display.map((r, i) => (
            <div key={r.questionId} css={S.bkRow(r.outcome)}>
              <span
                style={{
                  fontSize: "0.75rem",
                  color: C.muted,
                  width: 18,
                  flexShrink: 0,
                }}
              >
                {i + 1}
              </span>
              {r.outcome === "correct" ? (
                <CheckCircle
                  size={13}
                  style={{ color: C.green, flexShrink: 0 }}
                />
              ) : r.outcome === "attempted" ? (
                <XCircle size={13} style={{ color: C.amber, flexShrink: 0 }} />
              ) : (
                <Minus size={13} style={{ color: C.muted, flexShrink: 0 }} />
              )}
              <span css={S.typeChip(r.type)}>{r.type}</span>
              <span css={S.bkTitle}>{r.category}</span>
              <span css={S.bkPts(r.points)}>
                {!attempted(r) ? r.outcome : `+${r.points}`}
              </span>
            </div>
          ))}
          {results.length > 7 && (
            <button
              onClick={() => setShowAll((v) => !v)}
              style={{
                width: "100%",
                padding: "0.625rem",
                background: "none",
                border: "none",
                cursor: "pointer",
                color: C.muted,
                fontSize: "0.75rem",
                fontWeight: 500,
              }}
            >
              {showAll ? "↑ Show less" : `+ ${results.length - 7} more`}
            </button>
          )}
        </div>

        {/* Share */}
        <div css={S.shareCard}>
          <div css={S.panelHead} style={{ marginBottom: "1rem" }}>
            <span style={{ fontSize: "0.875rem" }}></span> Share your result
          </div>
          <div css={S.sharePreview}>{shareText}</div>
          <div css={S.shareBtns}>
            <button
              css={S.sBtn(C.bgSubtle, C.text, C.borderStrong)}
              onClick={() =>
                window.open(
                  linkedInUrl,
                  "_blank",
                  "noopener,width=600,height=600",
                )
              }
            >
              <svg
                aria-hidden="true"
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
              </svg>
              Share on LinkedIn
            </button>
            <button
              css={S.sBtn(C.bgSubtle, C.text, C.border)}
              onClick={() =>
                window.open(
                  twitterUrl,
                  "_blank",
                  "noopener,width=600,height=400",
                )
              }
            >
              <svg
                aria-hidden="true"
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.748l7.73-8.835L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77z" />
              </svg>
              Share on X
            </button>
            <button
              css={S.sBtn(C.accentSubtle, C.accentText, C.border)}
              onClick={downloadCard}
            >
              <svg
                aria-hidden="true"
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7,10 12,15 17,10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Download Card
            </button>
            <button css={S.copyFull} onClick={copyText}>
              {copied ? (
                <>
                  <Check size={13} style={{ color: C.green }} />
                  <span style={{ color: C.green }}>Copied to clipboard!</span>
                </>
              ) : (
                <>
                  <Copy size={13} />
                  Copy share text
                </>
              )}
            </button>
          </div>
        </div>

        {signedIn && <EarnProOffer referralRewarded={referralRewarded} />}

        {/* Bottom actions */}
        <div css={S.ctaRow}>
          <button css={S.retryBtn} onClick={onRetry}>
            <RotateCcw size={14} /> New Sprint
          </button>
          {results.some((r) => r.outcome !== "correct") && (
            <button onClick={onPractice} css={S.practiceBtn}>
              Retry missed questions <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
