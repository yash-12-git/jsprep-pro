"use client";
/**
 * useQuestions — fetches and caches questions from Firestore.
 *
 * Features:
 * - In-memory cache (survives navigation, avoids re-fetches)
 * - Category/difficulty/type filtering
 * - Pagination cursor support for future infinite scroll
 * - Optimistic updates for admin edits
 */

import { useState, useEffect, useCallback, useRef } from "react";
import {
  getQuestions,
  type GetQuestionsOptions,
} from "@/lib/questions";
import type {
  Question,
  QuestionType,
  Track,
} from "@/types/question";

// ─── Simple in-memory cache ───────────────────────────────────────────────────
const cache = new Map<string, { data: Question[]; timestamp: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function cacheKey(opts: GetQuestionsOptions): string {
  return JSON.stringify(opts);
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

interface UseQuestionsOptions {
  type?: QuestionType;
  track?: Track;
  category?: string;
  enabled?: boolean; // set false to skip fetch (e.g. user not loaded yet)
}

export function useQuestions({
  type,
  track,
  category,
  enabled = true,
}: UseQuestionsOptions = {}) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const { track: trackContext } = useTrack();
  const activeTrack = track ?? trackContext;

  const fetchQuestions = useCallback(async () => {
    if (!enabled) return;
    abortRef.current?.abort();
    abortRef.current = new AbortController();

    const opts: GetQuestionsOptions = {
      filters: {
        ...(type ? { type } : {}),
        ...(activeTrack ? { track: activeTrack } : {}),
        ...(category ? { category } : {}),
        status: "published",
      },
      pageSize: 200, // load all for current filter — paginate later if needed
      orderByField: "order",
      orderDir: "asc",
    };

    const key = cacheKey(opts);
    const cached = cache.get(key);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      setQuestions(cached.data);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await getQuestions(opts);
      cache.set(key, { data: result.questions, timestamp: Date.now() });
      setQuestions(result.questions);
    } catch (e: any) {
      if (e.name !== "AbortError")
        setError(e.message ?? "Failed to load questions");
    } finally {
      setLoading(false);
    }
  }, [type, activeTrack, category, enabled]);

  useEffect(() => {
    fetchQuestions();
    return () => abortRef.current?.abort();
  }, [fetchQuestions]);

  /** Invalidate cache + refetch (call after admin write) */
  const refresh = useCallback(() => {
    cache.clear();
    fetchQuestions();
  }, [fetchQuestions]);

  return { questions, loading, error, refresh };
}

import {
  getAllProgress,
  saveProgress,
} from "@/lib/questions";

import type { QuestionProgress } from "@/types/question";
import { useTrack } from "@/contexts/TrackContext";

interface UseUserProgressOptions {
  uid: string | null;
}

export function useUserProgress({ uid }: UseUserProgressOptions) {
  const [progressMap, setProgressMap] = useState<Map<string, QuestionProgress>>(
    new Map(),
  );
  const [loading, setLoading] = useState(true);

  const [failed, setFailed] = useState(false);
  const version = useRef(0);
  const load = useCallback(async () => {
    const request = ++version.current;
    if (!uid) {
      setLoading(false);
      return;
    }
    try {
      const all = await getAllProgress(uid);
      if (request !== version.current) return;
      setFailed(false);
      setProgressMap(new Map(all.map((p) => [p.questionId, p])));
    } catch {
      if (request === version.current) setFailed(true);
    } finally {
      if (request === version.current) setLoading(false);
    }
  }, [uid]);

  useEffect(() => {
    setProgressMap(new Map());
    setLoading(true);
    load();
    const reload = () => { void load(); };
    window.addEventListener("jsprep-progress", reload);
    return () => window.removeEventListener("jsprep-progress", reload);
  }, [load]);

  function getProgress(questionId: string): QuestionProgress | null {
    return progressMap.get(questionId) ?? null;
  }

  function isMastered(id: string) {
    return progressMap.get(id)?.status === "mastered";
  }
  function isBookmarked(id: string) {
    return progressMap.get(id)?.isBookmarked === true;
  }
  function isSolved(id: string) {
    const s = progressMap.get(id)?.status;
    return s === "solved" || s === "mastered";
  }
  function isRevealed(id: string) {
    return progressMap.get(id)?.status === "revealed";
  }

  async function toggleMastered(questionId: string) {
    if (!uid) return;
    const current = isMastered(questionId);
    // Optimistic update — UI responds immediately
    setProgressMap((prev) => {
      const next = new Map(prev);
      const existing = prev.get(questionId) ?? {
        questionId,
        attempts: 0,
        isBookmarked: false,
      };
      next.set(questionId, {
        ...existing,
        status: current ? "attempted" : "mastered",
      } as QuestionProgress);
      return next;
    });
    await saveProgress(uid, questionId, { status: current ? "attempted" : "mastered" });
  }

  async function toggleBookmark(questionId: string) {
    if (!uid) return;
    const current = isBookmarked(questionId);
    // Optimistic update
    setProgressMap((prev) => {
      const next = new Map(prev);
      const existing = prev.get(questionId) ?? {
        questionId,
        attempts: 0,
        isBookmarked: false,
        status: "attempted" as const,
      };
      next.set(questionId, {
        ...existing,
        isBookmarked: !current,
      } as QuestionProgress);
      return next;
    });
    await saveProgress(uid, questionId, { isBookmarked: !current });
  }

  async function recordSolved(questionId: string, score?: number) {
    if (!uid) return;
    await saveProgress(uid, questionId, { status: "solved", score });
  }

  async function recordRevealed(questionId: string) {
    if (!uid) return;
    await saveProgress(uid, questionId, { status: "revealed" });
  }

  const masteredIds = [...progressMap.values()]
    .filter((p) => p.status === "mastered")
    .map((p) => p.questionId);
  const solvedIds = [...progressMap.values()]
    .filter((p) => p.status === "solved" || p.status === "mastered")
    .map((p) => p.questionId);
  const bookmarkIds = [...progressMap.values()]
    .filter((p) => p.isBookmarked === true)
    .map((p) => p.questionId);

  return {
    progressMap,
    failed,
    loading,
    refresh: load,
    getProgress,
    isMastered,
    isBookmarked,
    isSolved,
    isRevealed,
    toggleMastered,
    toggleBookmark,
    recordSolved,
    recordRevealed,
    masteredIds,
    solvedIds,
    bookmarkIds,
  };
}
