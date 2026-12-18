export const DAILY_AI_LIMITS = { anon: 20, free: 30, pro: 300 };
export const FREE_LIFETIME_LIMITS: Partial<Record<string, number>> = {
  evaluate: 3,
  qa: 3,
  debugcheck: 3,
};

const DAY = 86_400_000;
export type Hold = { id: string; type: string; until: number };
type Allowances = {
  holds?: Hold[];
  mockTrialAt?: string;
  studyPlanAt?: string;
  [key: string]: unknown;
};

export function remainingUses(data: Allowances, type: string, now: number) {
  const reserved =
    data.holds?.filter((h) => h.until > now && h.type === type).length ?? 0;
  return Math.max(
    0,
    (FREE_LIFETIME_LIMITS[type] ?? 0) -
      Number(data["used_" + type] ?? 0) -
      reserved,
  );
}

// A reservation expires even if the request is terminated before its cleanup.
export function reserve(
  data: Allowances,
  type: string,
  opening: boolean,
  id: string,
  now: number,
) {
  if (type === "mock" && !opening) {
    return data.mockTrialAt && now - Date.parse(data.mockTrialAt) <= DAY
      ? null
      : "upgrade";
  }
  const holds = (data.holds ?? []).filter((h) => h.until > now);
  if (FREE_LIFETIME_LIMITS[type] !== undefined) {
    if (!remainingUses(data, type, now)) return "upgrade";
  } else if (type === "mock" || type === "studyplan") {
    if (holds.some((h) => h.type === type)) return "upgrade";
    if (type === "mock" && data.mockTrialAt) return "upgrade";
    if (
      type === "studyplan" &&
      data.studyPlanAt &&
      now - Date.parse(data.studyPlanAt) < 7 * DAY
    )
      return "upgrade";
  } else return null;
  return { holds: [...holds, { id, type, until: now + 120_000 }] };
}

export function settle(
  data: Allowances,
  id: string,
  delivered: boolean,
  now: number,
) {
  const hold = data.holds?.find((h) => h.id === id);
  if (!hold) return null;
  const holds = data.holds!.filter((h) => h.id !== id);
  if (!delivered || hold.until <= now) return { holds };
  const field = "used_" + hold.type;
  if (hold.type === "mock")
    return { holds, mockTrialAt: new Date(now).toISOString() };
  if (hold.type === "studyplan")
    return { holds, studyPlanAt: new Date(now).toISOString() };
  return { holds, [field]: Number(data[field] ?? 0) + 1 };
}

export function usableReply(type: string, text: string) {
  if (!text?.trim()) return false;
  if (!["evaluate", "debugcheck", "studyplan"].includes(type)) return true;
  try {
    const value = JSON.parse(text.replace(/```json|```/g, "").trim());
    const strings = (items: unknown) =>
      Array.isArray(items) && items.every((item) => typeof item === "string");
    if (type === "studyplan")
      return (
        Array.isArray(value.dailyPlan) &&
        value.dailyPlan.length > 0 &&
        value.dailyPlan.every(
          (day: { tasks: string[] }) => strings(day.tasks) && day.tasks.length,
        ) &&
        Array.isArray(value.weakSpots) &&
        strings(value.quickWins) &&
        strings(value.focusQuestions)
      );
    if (!Number.isFinite(value.score) || value.score < 1 || value.score > 10)
      return false;
    return type === "debugcheck"
      ? typeof value.correct === "boolean"
      : strings(value.strengths) &&
          strings(value.missing) &&
          typeof value.verdict === "string";
  } catch {
    return false;
  }
}
