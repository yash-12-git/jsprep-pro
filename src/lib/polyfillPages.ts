/**
 * src/lib/polyfillPages.ts
 *
 * URLs of the public JavaScript polyfill practice pages:
 *   /javascript-polyfill-questions           the hub
 *   /javascript-polyfill-questions/<page>    one question, playable
 *
 * Firestore slugs ("polyfill-1012-implement-promise-all") are internal ids and
 * stay as they are; the page slug is the short, searchable name. A question
 * missing from the table still gets a page, from its title.
 */

import type { Question } from "@/types/question";
import pageSlugs from "@/data/polyfillPageSlugs.json";

export const POLYFILL_HUB_PATH = "/javascript-polyfill-questions";

// Firestore slug → page slug. JSON so next.config.js can read it too, for
// the redirects from the old /q/<firestore slug> URLs.
const PAGE_SLUGS: Record<string, string> = pageSlugs;

/** Order of the hub's sections. Unknown categories go last. */
export const POLYFILL_CATEGORY_ORDER = [
  "Array Methods",
  "Function Methods",
  "Promise Methods",
  "Utility Functions",
  "Object Methods",
];

export function polyfillPageSlug(q: Pick<Question, "slug" | "title">): string {
  return (
    PAGE_SLUGS[q.slug] ??
    q.title
      .replace(/^implement\s+/i, "")
      .toLowerCase()
      .replace(/\band\b/g, " ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
  );
}

export function polyfillPagePath(q: Pick<Question, "slug" | "title">): string {
  return `${POLYFILL_HUB_PATH}/${polyfillPageSlug(q)}`;
}

/** Which questions get public polyfill pages. */
export function isPublicPolyfill(q: Pick<Question, "type" | "track">): boolean {
  return q.type === "polyfill" && q.track === "javascript";
}

/** "Implement Promise.all" → "Promise.all" */
export function polyfillName(q: Pick<Question, "title">): string {
  return q.title.replace(/^implement\s+/i, "").replace(/\(\)$/, "");
}

export function sortPolyfills<T extends Pick<Question, "category" | "order">>(
  qs: T[],
): T[] {
  const rank = (c: string) => {
    const i = POLYFILL_CATEGORY_ORDER.indexOf(c);
    return i === -1 ? POLYFILL_CATEGORY_ORDER.length : i;
  };
  return [...qs].sort(
    (a, b) => rank(a.category) - rank(b.category) || (a.order ?? 0) - (b.order ?? 0),
  );
}
