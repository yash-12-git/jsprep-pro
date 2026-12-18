import type { Question } from "@/types/question";
import type { SEOQuestion } from "@/components/seo/SEOPredictionCard";

// Catalog answers contain teaching notes. Only the console output is graded.
// Older records may store just the raw output in answer.
export function predictionQuestion(q: Question): SEOQuestion {
  if (q.type !== "output")
    throw new Error("Only output questions can be predicted");
  return {
    id: q.id,
    title: q.title,
    code: q.code,
    expectedOutput: q.expectedOutput ?? q.answer,
    explanation: q.explanation,
    keyInsight: q.keyInsight,
    difficulty: q.difficulty,
    category: q.category,
    tags: q.tags,
  };
}
