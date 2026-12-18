import type { QuestionProgress } from "@/types/question";

export type Change = Pick<
  Partial<QuestionProgress>,
  "isBookmarked" | "status" | "score"
>;

export function progressChange(
  previous: Partial<QuestionProgress>,
  patch: Change,
) {
  const status = previous.status;
  const done = status === "mastered" || status === "solved";
  const next =
    (done && patch.status === "revealed") ||
    (status === "mastered" && patch.status === "solved")
      ? status
      : (patch.status ?? status ?? "attempted");
  const delta = Number(next === "mastered") - Number(status === "mastered");
  const earned = !done && (next === "mastered" || next === "solved");
  return { next, delta, earned };
}
