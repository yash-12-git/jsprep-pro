"use client";

import { useState, useCallback, useEffect } from "react";
import { ROADMAP } from "@/data/roadmap/roadmapData";
import { useRoadmapProgress } from "@/hooks/useRoadmapProgress";
import { StatsGrid } from "@/components/ui/Roadmap/StatsGrid";
import { WeekCard } from "@/components/ui/Roadmap/WeekCard";
import type { RoadmapMonth } from "@/data/roadmap/types";

// ─── Month accent colour maps (→ CSS vars) ────────────────────────────────────
const ACCENT = {
  green: {
    tab: "color-mix(in srgb, var(--color-green) 12%, transparent)",
    text: "var(--color-green)",
    border: "var(--color-green-border)",
    bar: "var(--color-green)",
    bannerBg: "var(--color-ok-soft)",
    bannerBorder: "var(--color-green-border)",
    bannerTitle: "var(--color-ink)",
    bannerText: "var(--color-ok)",
    bannerMeta: "var(--color-ok)",
  },
  blue: {
    tab: "color-mix(in srgb, var(--color-accent) 12%, transparent)",
    text: "var(--color-accent)",
    border: "color-mix(in srgb, var(--color-accent) 30%, transparent)",
    bar: "var(--color-accent)",
    bannerBg: "var(--color-cool-soft)",
    bannerBorder: "var(--color-rule)",
    bannerTitle: "var(--color-ink)",
    bannerText: "var(--color-cool)",
    bannerMeta: "var(--color-cool)",
  },
  amber: {
    tab: "color-mix(in srgb, var(--color-amber) 12%, transparent)",
    text: "var(--color-amber)",
    border: "var(--color-amber-border)",
    bar: "var(--color-amber)",
    bannerBg: "var(--color-accent-soft)",
    bannerBorder: "var(--color-amber-border)",
    bannerTitle: "var(--color-ink)",
    bannerText: "var(--color-accent)",
    bannerMeta: "var(--color-accent)",
  },
  coral: {
    tab: "color-mix(in srgb, var(--color-accent) 12%, transparent)",
    text: "var(--color-accent)",
    border: "color-mix(in srgb, var(--color-accent) 30%, transparent)",
    bar: "var(--color-accent)",
    bannerBg: "var(--color-bad-soft)",
    bannerBorder: "var(--color-red-border)",
    bannerTitle: "var(--color-ink)",
    bannerText: "var(--color-bad)",
    bannerMeta: "var(--color-bad)",
  },
} satisfies Record<RoadmapMonth["accent"], Record<string, string>>;

// ─── Toast ────────────────────────────────────────────────────────────────────
function useToast() {
  const [msg, setMsg] = useState<string | null>(null);

  const show = useCallback((text: string) => {
    setMsg(text);
    setTimeout(() => setMsg(null), 2200);
  }, []);

  return { msg, show };
}

// ─── Component ────────────────────────────────────────────────────────────────
export function RoadmapClient() {
  const {
    mounted,
    globalStats,
    toggleDay,
    resetAll,
    isDayDone,
    getWeekStats,
    getMonthStats,
  } = useRoadmapProgress();

  const [activeTab, setActiveTab] = useState<number>(1);
  const { msg: toastMsg, show: showToast } = useToast();

  useEffect(() => {
    function syncMonth() {
      const month = ROADMAP.find((m) => location.hash === "#month-" + m.month);
      setActiveTab(month?.month ?? 1);
    }
    syncMonth();
    window.addEventListener("hashchange", syncMonth);
    return () => window.removeEventListener("hashchange", syncMonth);
  }, []);
  const monthStats = getMonthStats(activeTab);

  function handleToggleDay(day: number) {
    const wasDone = isDayDone(day);
    toggleDay(day);
    if (!wasDone) showToast(`Day ${day} complete`);
  }

  function handleReset() {
    if (!window.confirm("Reset all progress? This cannot be undone.")) return;
    resetAll();
    showToast("Progress reset.");
  }

  return (
    <div>
      {/* Stats */}
      <StatsGrid
        global={globalStats}
        monthStats={monthStats ?? undefined}
        mounted={mounted}
      />

      <nav
        aria-label="Roadmap months"
        style={{
          display: "flex",
          gap: "6px",
          marginBottom: "1.25rem",
          flexWrap: "wrap",
        }}
      >
        {ROADMAP.map((m) => {
          const isActive = activeTab === m.month;
          const a = ACCENT[m.accent];
          return (
            <a
              key={m.month}
              href={"#month-" + m.month}
              aria-current={isActive ? "location" : undefined}
              style={{
                padding: "7px 14px",
                borderRadius: "8px",
                border: `1px solid ${isActive ? a.border : "var(--color-border)"}`,
                fontSize: "12px",
                fontFamily: "var(--font-outlier)",
                cursor: "pointer",
                background: isActive ? a.tab : "var(--color-bg-subtle)",
                color: isActive ? a.text : "var(--color-muted)",
                transition: "all 0.15s",
                maxWidth: "100%",
              }}
            >
              M{m.month}: {m.title}
            </a>
          );
        })}
      </nav>

      {/* Month phase panel */}
      {ROADMAP.map((activeMonth) => {
        const accent = ACCENT[activeMonth.accent];
        const monthStats = getMonthStats(activeMonth.month);
        const first = activeMonth.weeks.find(
          (w) => !mounted || !getWeekStats(w.week).isComplete,
        );
        return (
          <section key={activeMonth.month} style={{ marginBottom: "2rem" }}>
            {/* Phase description banner */}
            <div
              style={{
                borderRadius: "10px",
                padding: "1rem 1.25rem",
                marginBottom: "1rem",
                border: `0.5px solid ${accent.bannerBorder}`,
                background: accent.bannerBg,
              }}
            >
              <h2
                id={"month-" + activeMonth.month}
                style={{
                  scrollMarginTop: "6rem",
                  fontSize: "14px",
                  fontWeight: 500,
                  color: accent.bannerTitle,
                  marginBottom: "6px",
                }}
              >
                Month {activeMonth.month}: {activeMonth.title}
              </h2>
              <p
                style={{
                  fontSize: "13px",
                  color: accent.bannerText,
                  lineHeight: 1.55,
                  margin: 0,
                }}
              >
                {activeMonth.description}
              </p>
              {activeMonth.timeCommitment && (
                <p
                  style={{
                    fontSize: "0.75rem",
                    color: accent.bannerMeta,
                    marginTop: "8px",
                    marginBottom: 0,
                    fontFamily: "var(--font-outlier)",
                  }}
                >
                  {activeMonth.timeCommitment}
                </p>
              )}
            </div>

            {/* Month progress row */}
            {monthStats && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  marginBottom: "1rem",
                }}
              >
                <span
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--color-muted)",
                    fontFamily: "var(--font-outlier)",
                    maxWidth: "100%",
                  }}
                >
                  Month {activeMonth.month} progress
                </span>
                <div
                  style={{
                    flex: 1,
                    height: "3px",
                    background: "var(--color-border)",
                    borderRadius: "2px",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${mounted ? monthStats.pct : 0}%`,
                      borderRadius: "2px",
                      background: accent.bar,
                      transition: "width 0.4s ease",
                    }}
                  />
                </div>
                <span
                  style={{
                    fontSize: "0.75rem",
                    fontFamily: "var(--font-outlier)",
                    color: accent.text,
                    minWidth: "36px",
                    textAlign: "right",
                  }}
                >
                  {mounted ? monthStats.pct : 0}%
                </span>
              </div>
            )}

            {/* Week cards */}
            {activeMonth.weeks.map((week) => (
              <WeekCard
                key={week.week}
                week={week}
                isDayDone={isDayDone}
                onToggleDay={handleToggleDay}
                defaultOpen={first?.week === week.week}
              />
            ))}
          </section>
        );
      })}

      {/* Footer */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginTop: "1.5rem",
          paddingTop: "1rem",
          borderTop: "1px solid var(--color-border)",
        }}
      >
        <span
          style={{
            fontSize: "12px",
            color: "var(--color-muted)",
            fontFamily: "var(--font-outlier)",
          }}
        >
          Progress saves in your browser, and to your account when signed in
        </span>
        <button
          onClick={handleReset}
          style={{
            fontSize: "0.8125rem",
            padding: "6px 14px",
            borderRadius: "8px",
            border: "1px solid var(--color-border)",
            background: "transparent",
            color: "var(--color-muted)",
            cursor: "pointer",
            maxWidth: "100%",
            transition: "border-color 0.15s, color 0.15s",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.borderColor =
              "var(--color-red)";
            (e.currentTarget as HTMLButtonElement).style.color =
              "var(--color-red)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.borderColor =
              "var(--color-border)";
            (e.currentTarget as HTMLButtonElement).style.color =
              "var(--color-muted)";
          }}
        >
          Reset progress
        </button>
      </div>

      {/* Toast */}
      {toastMsg && (
        <div
          style={{
            position: "fixed",
            bottom: "24px",
            right: "24px",
            background: "var(--color-bg-subtle)",
            border: "1px solid var(--color-green-border)",
            color: "var(--color-green)",
            fontFamily: "var(--font-outlier)",
            fontSize: "12px",
            padding: "10px 16px",
            borderRadius: "8px",
            zIndex: 999,
            pointerEvents: "none",
            animation: "fadeInUp 0.25s ease",
          }}
        >
          {toastMsg}
        </div>
      )}

      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @media (max-width: 600px) {
          .roadmap-stats-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
        }
      `}</style>
    </div>
  );
}
