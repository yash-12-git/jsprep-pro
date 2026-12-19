import { editorialDate } from "@/lib/seo/editorialDates";
import { MetadataRoute } from "next";
import {
  getPublishedBlogPosts,
  getPublishedTopics,
  getPublishedTheory,
} from "@/lib/cachedQueries";

import { catToSlug, SITE } from "@/lib/seo/seo";
import { getPublicPolyfills } from "@/lib/publicPolyfills";
import { POLYFILL_TRACKS, polyfillPagePath } from "@/lib/polyfillPages";

import { AVAILABLE_TRACKS } from "@/lib/tracks";

export const revalidate = 3600;

function validDate(value?: string) {
  if (!value || !Number.isFinite(Date.parse(value))) return undefined;
  return new Date(value).toISOString();
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [topics, posts, theory, js, react] = await Promise.all([
    getPublishedTopics(),
    getPublishedBlogPosts(),
    getPublishedTheory(),
    getPublicPolyfills("javascript"),
    getPublicPolyfills("react"),
  ]);
  const entries = new Map<string, string | undefined>();
  function add(path: string, date?: string) {
    const previous = entries.get(path);
    entries.set(path, previous && (!date || previous > date) ? previous : date);
  }
  // Omit lastmod when no editorial timestamp is available.
  for (const path of [
    "",
    "/roadmap",
    "/sprint",
    "/javascript-output-questions",
    "/javascript-tricky-questions",
    "/javascript-interview-cheatsheet",
    "/react-interview-cheatsheet",
    POLYFILL_TRACKS.javascript.hubPath,
    POLYFILL_TRACKS.react.hubPath,
    "/about",
    "/pricing",
    "/contact",
    "/privacy",
    "/terms",
    "/refunds",
  ])
    add(path);
  for (const track of AVAILABLE_TRACKS) {
    add(track.questionsPage);
    add("/topics/" + track.id);
    add("/blog/" + track.id);
  }
  for (const topic of topics) add("/" + topic.slug, validDate(topic.updatedAt));
  for (const post of posts) {
    add(
      "/blog/" + (post.track ?? "javascript") + "/" + post.slug,
      validDate(post.modifiedAt) ?? validDate(post.publishedAt),
    );
  }
  for (const q of theory) {
    if (q.category)
      add("/questions/" + catToSlug(q.category), validDate(q.updatedAt));
  }
  for (const q of [...js, ...react])
    add(polyfillPagePath(q), validDate(q.updatedAt));
  return Array.from(entries, ([path, cmsDate]) => {
    const lastModified = editorialDate(path || "/", cmsDate);
    return { url: SITE.domain + path, ...(lastModified ? { lastModified } : {}) };
  });
}
