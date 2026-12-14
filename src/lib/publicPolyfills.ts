import { getQuestions } from "@/lib/cachedQueries";
import { isPublicPolyfill, sortPolyfills, type PolyfillTrack } from "@/lib/polyfillPages";

/**
 * The published polyfill questions of one track, in hub order. Throws rather
 * than returning nothing: an empty read is never cached (cachedQueries), and
 * throwing keeps the last good page instead of regenerating an empty one.
 */
export async function getPublicPolyfills(track: PolyfillTrack = "javascript") {
  const { questions } = await getQuestions({
    filters: { track, status: "published", type: "polyfill" },
    pageSize: 300,
  });
  const polyfills = sortPolyfills(
    questions.filter((q) => isPublicPolyfill(q) && q.track === track),
    track,
  );
  if (polyfills.length === 0) {
    throw new Error(`No published ${track} polyfill questions were read`);
  }
  return polyfills;
}
