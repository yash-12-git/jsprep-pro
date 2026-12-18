import type { Question } from "@/types/question";
import { MAX_POINTS, type QuestionResult } from "./types";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildMix(
  theory: Question[],
  output: Question[],
  debug: Question[],
  count: number,
): Question[] {
  const d = Math.max(1, Math.floor(count * 0.2));
  const o = Math.max(1, Math.floor(count * 0.3));
  const pools = [shuffle(theory), shuffle(output), shuffle(debug)];
  const targets = [count - d - o, o, d];
  const first = pools.flatMap((pool, i) => pool.splice(0, targets[i]));
  const unique = new Map<string, Question>();
  for (const q of [...first, ...shuffle(pools.flat())]) {
    unique.set(q.id, q);
    if (unique.size === count) break;
  }
  return shuffle([...unique.values()]);
}

export function attempted(r: QuestionResult) {
  return r.outcome === "correct" || r.outcome === "attempted";
}

export function secondsLeft(deadline: number, now = Date.now()) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

export function summarize(results: QuestionResult[]) {
  const attempts = results.filter(attempted);
  const correct = attempts.filter((r) => r.outcome === "correct").length;
  return {
    attempted: attempts.length,
    accuracy: attempts.length
      ? Math.round((100 * correct) / attempts.length)
      : 0,
    maxScore:
      results.filter((r) => r.outcome !== "unscored").length * MAX_POINTS,
    score: results.reduce((sum, r) => sum + r.points, 0),
    ...computeInsights(results),
  };
}

function computeInsights(results: QuestionResult[]) {
  const catMap = new Map<string, { correct: number; total: number }>();
  for (const r of results) {
    if (!attempted(r)) continue;
    const entry = catMap.get(r.category) ?? { correct: 0, total: 0 };
    entry.total++;
    if (r.outcome === "correct") entry.correct++;
    catMap.set(r.category, entry);
  }
  const cats = Array.from(catMap.entries())
    .filter(([, v]) => v.total >= 1)
    .map(([cat, v]) => ({ cat, pct: Math.round((v.correct / v.total) * 100) }))
    .sort((a, b) => b.pct - a.pct);
  return {
    strengths: cats
      .filter((c) => c.pct >= 70)
      .slice(0, 3)
      .map((c) => c.cat),
    weakAreas: cats
      .filter((c) => c.pct < 50)
      .slice(-3)
      .map((c) => c.cat),
  };
}

// A checked answer belongs to this round even if the user is still reading
// feedback when the timer expires. Unseen questions remain in the maximum.
export function closeRound(
  questions: Question[],
  completed: QuestionResult[],
  pending: QuestionResult | null,
) {
  const results = [...completed];
  if (pending && questions[results.length]?.id === pending.questionId)
    results.push(pending);
  for (const q of questions.slice(results.length)) {
    results.push({
      questionId: q.id,
      category: q.category,
      type: q.type as QuestionResult["type"],
      outcome: "timeout",
      points: 0,
    });
  }
  return results;
}

export function reviewRound(
  questions: Question[],
  missed: QuestionResult[],
  bank: Question[],
  weakest?: string,
) {
  const ids = new Set(missed.map((r) => r.questionId));
  const category = weakest ?? missed[0]?.category;
  const fresh = bank.find(
    (q) => q.category === category && !questions.some((old) => old.id === q.id),
  );
  const round = questions.filter((q) => ids.has(q.id));
  if (fresh) round.push(fresh);
  return round;
}
