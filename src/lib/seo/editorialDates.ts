import { blogDescriptions } from "@/data/seo/blogDescriptions";
import { blogTitles, reactPracticeTitles } from "@/data/seo/searchTitles";
import { topicDescriptions } from "@/data/seo/topicDescriptions";

// Dated local revisions do not change the CMS timestamps. Never use the build
// clock here: regenerating the same HTML should leave lastmod unchanged.
export function editorialDate(path: string, cms?: string) {
  const slug = path.split("/").pop()!;
  const revision =
    [
      "/", "/privacy", "/terms",
      "/blog/javascript/javascript-closures-interview",
      "/react-polyfill-questions/usestate",
      "/javascript-interview-questions",
      "/typescript-interview-questions",
      "/react-interview-questions",
    ].includes(path)
      ? "2026-12-19"
      : (path === "/" + slug && Object.hasOwn(topicDescriptions, slug)) ||
        (path.startsWith("/blog/") && (Object.hasOwn(blogTitles, slug) || Object.hasOwn(blogDescriptions, slug))) ||
        (path.startsWith("/react-polyfill-questions/") && Object.hasOwn(reactPracticeTitles, slug))
        ? "2026-12-18"
        : undefined;
  const date = cms && Number.isFinite(Date.parse(cms)) ? new Date(cms).toISOString() : undefined;
  return revision && (!date || revision > date) ? new Date(revision).toISOString() : date;
}
