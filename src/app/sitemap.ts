import { MetadataRoute } from "next";
import {
  getPublishedBlogPosts,
  getTopicSlugs,
  getQuestions,
} from "@/lib/cachedQueries";

import { catToSlug, SITE } from "@/lib/seo/seo";
import { getPublicPolyfills } from "@/lib/publicPolyfills";
import { POLYFILL_TRACKS, polyfillPagePath } from "@/lib/polyfillPages";

// Approximate dates pages were last significantly updated.
// Better than `now` (which makes Google think everything changed on every deploy).
const DATES = {
  home: new Date("2026-05-01").toISOString(),
  questionsPages: new Date("2026-05-01").toISOString(),
  cheatsheets: new Date("2026-03-01").toISOString(),
  topics: new Date("2026-04-01").toISOString(),
  blog: new Date("2026-04-01").toISOString(),
  company: new Date("2026-11-07").toISOString(),
  polyfills: new Date("2026-12-14").toISOString(),
  reactPolyfills: new Date("2026-12-14").toISOString(),
};

function validDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date().toISOString();

  // No catch: this is generated at build time, so a failed read should fail the
  // build rather than publish a sitemap with most of the site missing.
  const [topicSlugs, blogPosts, theoryResult, jsPolyfills, reactPolyfills] = await Promise.all([
    getTopicSlugs(),
    getPublishedBlogPosts(),
    getQuestions({
      filters: { status: "published", type: "theory" },
      pageSize: 300,
    }),
    getPublicPolyfills("javascript"),
    getPublicPolyfills("react"),
  ]);
  const polyfills = [...jsPolyfills, ...reactPolyfills];

  const categories = [
    ...new Set((theoryResult.questions as any[]).map((q) => q.category)),
  ] as string[];

  // Pages meant for search. Gated tools (output-quiz, debug-lab, polyfill-lab,
  // theory) are client-rendered shells with no static content for crawlers.
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: SITE.domain,
      lastModified: DATES.home,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${SITE.domain}/roadmap`,
      lastModified: DATES.questionsPages,
      changeFrequency: "monthly",
      priority: 0.95,
    },
    {
      url: `${SITE.domain}/javascript-interview-questions`,
      lastModified: DATES.questionsPages,
      changeFrequency: "weekly",
      priority: 0.95,
    },
    {
      url: `${SITE.domain}/react-interview-questions`,
      lastModified: DATES.questionsPages,
      changeFrequency: "weekly",
      priority: 0.95,
    },
    {
      url: `${SITE.domain}/typescript-interview-questions`,
      lastModified: DATES.questionsPages,
      changeFrequency: "weekly",
      priority: 0.95,
    },
    {
      url: `${SITE.domain}/system-design-interview-questions`,
      lastModified: DATES.questionsPages,
      changeFrequency: "weekly",
      priority: 0.95,
    },
    {
      url: `${SITE.domain}/javascript-output-questions`,
      lastModified: DATES.questionsPages,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE.domain}${POLYFILL_TRACKS.javascript.hubPath}`,
      lastModified: DATES.polyfills,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE.domain}${POLYFILL_TRACKS.react.hubPath}`,
      lastModified: DATES.reactPolyfills,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE.domain}/javascript-tricky-questions`,
      lastModified: DATES.questionsPages,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE.domain}/javascript-interview-cheatsheet`,
      lastModified: DATES.cheatsheets,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${SITE.domain}/react-interview-cheatsheet`,
      lastModified: DATES.cheatsheets,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${SITE.domain}/topics/javascript`,
      lastModified: DATES.topics,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE.domain}/topics/react`,
      lastModified: DATES.topics,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE.domain}/topics/typescript`,
      lastModified: DATES.topics,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE.domain}/topics/system-design`,
      lastModified: DATES.topics,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE.domain}/blog/javascript`,
      lastModified: DATES.blog,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${SITE.domain}/blog/react`,
      lastModified: DATES.blog,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${SITE.domain}/blog/typescript`,
      lastModified: DATES.blog,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${SITE.domain}/blog/system-design`,
      lastModified: DATES.blog,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    ...["/about", "/pricing", "/contact", "/privacy", "/terms", "/refunds"].map(
      (path) => ({
        url: `${SITE.domain}${path}`,
        lastModified: DATES.company,
        changeFrequency: "yearly" as const,
        priority: 0.3,
      }),
    ),
    {
      url: `${SITE.domain}/sprint`,
      lastModified: DATES.company,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    // Left out because they're noindex: /output-quiz, /debug-lab, /polyfill-lab,
    // /theory require sign-in and have no content for search visitors.
  ];

  const topicPages: MetadataRoute.Sitemap = topicSlugs.map((slug) => ({
    url: `${SITE.domain}/${slug}`,
    lastModified: DATES.topics,
    changeFrequency: "weekly" as const,
    priority: 0.9,
  }));

  const categoryPages: MetadataRoute.Sitemap = categories.map((cat) => ({
    url: `${SITE.domain}/questions/${catToSlug(cat)}`,
    lastModified: DATES.topics,
    changeFrequency: "weekly" as const,
    priority: 0.85,
  }));

  // JavaScript and React polyfill questions have their own playable pages, with the
  // requirements, tests, hints and solution, so unlike /q/<slug> they aren't
  // duplicates of a category page.
  const polyfillPages: MetadataRoute.Sitemap = polyfills.map((q) => ({
    url: `${SITE.domain}${polyfillPagePath(q)}`,
    lastModified:
      validDate(q.updatedAt) ??
      (q.track === "react" ? DATES.reactPolyfills : DATES.polyfills),
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  // /q/<slug> pages are deliberately NOT submitted. Every answer they render is
  // reproduced verbatim on its category page (/questions/<category>, ~3,500
  // words) and on the relevant topic hub, so as standalone URLs they are thin
  // duplicates — the exact profile Google files under "Crawled - currently not
  // indexed". Measured over all 291 of them: median answer 966 chars, longest
  // 1,758, and 50 polyfill pages under 110. They stay live and internally
  // linked (and carry `noindex, follow` — see app/q/[slug]/page.tsx) so link
  // equity still flows into the pages that can actually rank.

  const javascriptBlogPages: MetadataRoute.Sitemap = blogPosts
    .filter((post) => post.track === "javascript")
    .map((post) => ({
      url: `${SITE.domain}/blog/javascript/${post.slug}`,
      lastModified: new Date(
        post.modifiedAt ?? post.publishedAt ?? now,
      ).toISOString(),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    }));

  const reactBlogPages: MetadataRoute.Sitemap = blogPosts
    .filter((post) => post.track === "react")
    .map((post) => ({
      url: `${SITE.domain}/blog/react/${post.slug}`,
      lastModified: new Date(
        post.modifiedAt ?? post.publishedAt ?? now,
      ).toISOString(),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    }));

  const typescriptBlogPages: MetadataRoute.Sitemap = blogPosts
    .filter((post) => post.track === "typescript")
    .map((post) => ({
      url: `${SITE.domain}/blog/typescript/${post.slug}`,
      lastModified: new Date(
        post.modifiedAt ?? post.publishedAt ?? now,
      ).toISOString(),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    }));

  const systemDesignBlogPages: MetadataRoute.Sitemap = blogPosts
    .filter((post) => post.track === "system-design")
    .map((post) => ({
      url: `${SITE.domain}/blog/system-design/${post.slug}`,
      lastModified: new Date(
        post.modifiedAt ?? post.publishedAt ?? now,
      ).toISOString(),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    }));

  return [
    ...staticPages,
    ...topicPages,
    ...categoryPages,
    ...polyfillPages,
    ...javascriptBlogPages,
    ...reactBlogPages,
    ...typescriptBlogPages,
    ...systemDesignBlogPages,
  ];
}
