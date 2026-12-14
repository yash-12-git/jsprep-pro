/**
 * src/lib/polyfillPages.ts
 *
 * URLs of the public polyfill practice pages, one hub per track:
 *   /javascript-polyfill-questions           JavaScript hub
 *   /javascript-polyfill-questions/<page>    one question, playable
 *   /react-polyfill-questions                React hub
 *   /react-polyfill-questions/<page>
 *
 * Firestore slugs ("polyfill-1012-implement-promise-all") are internal ids and
 * stay as they are; the page slug is the short, searchable name. A question
 * missing from the tables still gets a page, from its title.
 */

import type { Question } from "@/types/question";
import jsPageSlugs from "@/data/polyfillPageSlugs.json";
import reactPageSlugs from "@/data/reactPolyfillPageSlugs.json";

export type PolyfillTrack = "javascript" | "react";

export const POLYFILL_TRACKS: Record<
  PolyfillTrack,
  {
    /** "JavaScript" / "React", for headings and copy. */
    label: string;
    hubPath: string;
    /** The track's main interview-questions page, the hub's parent. */
    parentPath: string;
    parentLabel: string;
    /** Order of the hub's sections. Unknown categories go last. */
    categoryOrder: string[];
  }
> = {
  javascript: {
    label: "JavaScript",
    hubPath: "/javascript-polyfill-questions",
    parentPath: "/javascript-interview-questions",
    parentLabel: "JavaScript Interview Questions",
    categoryOrder: [
      "Array Methods",
      "Function Methods",
      "Promise Methods",
      "Utility Functions",
      "Object Methods",
    ],
  },
  react: {
    label: "React",
    hubPath: "/react-polyfill-questions",
    parentPath: "/react-interview-questions",
    parentLabel: "React Interview Questions",
    categoryOrder: [
      "Hooks Implementation",
      "State Management",
      "Component Patterns",
      "React Utilities",
      "Virtual DOM",
    ],
  },
};

/** The JavaScript hub, kept for existing imports. */
export const POLYFILL_HUB_PATH = POLYFILL_TRACKS.javascript.hubPath;

// Firestore slug → page slug. JSON so next.config.js can read them too, for
// the redirects from the old /q/<firestore slug> URLs.
const PAGE_SLUGS: Record<string, string> = { ...jsPageSlugs, ...reactPageSlugs };

type Linkable = Pick<Question, "slug" | "title"> & { track?: string };

export function polyfillTrack(q: { track?: string }): PolyfillTrack {
  return q.track === "react" ? "react" : "javascript";
}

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

export function polyfillPagePath(q: Linkable): string {
  return `${POLYFILL_TRACKS[polyfillTrack(q)].hubPath}/${polyfillPageSlug(q)}`;
}

/** Which questions get public polyfill pages. */
export function isPublicPolyfill(q: Pick<Question, "type" | "track">): boolean {
  return q.type === "polyfill" && (q.track === "javascript" || q.track === "react");
}

/** "Implement Promise.all" → "Promise.all" */
export function polyfillName(q: Pick<Question, "title">): string {
  return q.title.replace(/^implement\s+/i, "").replace(/\(\)$/, "");
}

export function sortPolyfills<T extends Pick<Question, "category" | "order">>(
  qs: T[],
  track: PolyfillTrack = "javascript",
): T[] {
  const order = POLYFILL_TRACKS[track].categoryOrder;
  const rank = (c: string) => {
    const i = order.indexOf(c);
    return i === -1 ? order.length : i;
  };
  return [...qs].sort(
    (a, b) => rank(a.category) - rank(b.category) || (a.order ?? 0) - (b.order ?? 0),
  );
}
