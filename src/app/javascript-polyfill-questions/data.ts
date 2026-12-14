import { getQuestions } from "@/lib/cachedQueries";
import { isPublicPolyfill, sortPolyfills } from "@/lib/polyfillPages";

/**
 * The published JavaScript polyfill questions, in hub order. Throws rather
 * than returning nothing: an empty read is never cached (cachedQueries), and
 * throwing keeps the last good page instead of regenerating an empty one.
 */
export async function getPublicPolyfills() {
  const { questions } = await getQuestions({
    filters: { track: "javascript", status: "published", type: "polyfill" },
    pageSize: 300,
  });
  const polyfills = sortPolyfills(questions.filter(isPublicPolyfill));
  if (polyfills.length === 0) {
    throw new Error("No published JavaScript polyfill questions were read");
  }
  return polyfills;
}
