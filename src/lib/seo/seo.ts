/**
 * seo.ts — centralized SEO helpers
 *
 * Every public-facing page imports from here.
 * Change the site name once, updates everywhere.
 */

import { LEGAL } from "@/lib/legal";
import { CONTENT_COUNTS } from "@/lib/contentCounts";
import { proFeatures } from "@/data/homepageStaticData";
import { getPricingForCountry, PricingInfo } from "@/lib/pricing";
import type { Metadata } from "next";
import { Track } from "../tracks";

const DEFAULT_PRICING = getPricingForCountry("IN");

export { SEO_YEAR } from "@/lib/seoYear";

export const SITE = {
  name: "JSPrep Pro",
  domain: "https://jsprep.pro",
  twitterHandle: "@jspreppro",
  linkedin: "https://www.linkedin.com/company/jsprep-pro",
  description:
    `Frontend interview prep with ${CONTENT_COUNTS.total} JavaScript, React, TypeScript, and System Design questions. AI-graded answers, output prediction, debug challenges, mock interviews, and concept deep-dives. Start free, no card required.`,
};

// ─── Keywords ─────────────────────────────────────────────────────────────────

export const KEYWORDS = {
  primary: [
    // Frontend (umbrella)
    "frontend interview questions",
    "frontend developer interview preparation",
    "frontend coding interview",
    "frontend interview questions india",
    "frontend developer interview questions for 2 years experience",
    // JavaScript
    "javascript interview questions",
    "javascript interview preparation",
    "js interview questions with answers",
    "javascript coding interview",
    "javascript practice problems",
    "javascript output questions",
    "javascript debugging interview",
    "javascript debug interview questions",
    "javascript output prediction questions",
    // React
    "react interview questions",
    "react hooks interview questions",
    "react interview preparation",
    // TypeScript
    "typescript interview questions",
    "typescript interview preparation",
    // System Design
    "frontend system design interview",
    "system design interview questions frontend",
  ],
  secondary: [
    // JS concepts
    "closures interview questions",
    "event loop javascript",
    "javascript promises interview",
    "async await javascript",
    "javascript this keyword",
    "javascript hoisting",
    // React concepts
    "react usememo vs usecallback",
    "react hooks interview",
    "react state management interview",
    // TS concepts
    "typescript generics interview",
    "typescript utility types",
  ],
  platform: [
    "frontend interview platform",
    "javascript practice platform",
    "react interview prep online",
    "ai frontend interview prep",
    "javascript mock interview online",
    "frontend developer quiz",
    "leetcode for javascript",
    "leetcode for frontend developers",
    "ai javascript interview scorer",
  ],
};

// ─── Track-specific keyword sets ──────────────────────────────────────────────

export const TRACK_KEYWORDS: Record<Track, string[]> = {
  javascript: [
    "javascript interview questions",
    "javascript output prediction",
    "javascript closures hoisting scope",
    "js debugging interview",
    "javascript polyfill questions",
  ],
  react: [
    "react interview questions",
    "react hooks interview preparation",
    "react useeffect usememo interview",
    "react component lifecycle interview",
    "react state management interview questions",
  ],
  typescript: [
    "typescript interview questions",
    "typescript generics interview",
    "typescript utility types interview",
    "typescript type narrowing interview",
    "typescript vs javascript interview",
  ],
  "system-design": [
    "frontend system design interview",
    "system design interview frontend developer",
    "micro frontend interview questions",
    "frontend architecture interview",
    "web performance interview questions",
  ],
};

// ─── Page metadata helper ─────────────────────────────────────────────────────

interface PageMetaOptions {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  type?: "website" | "article";
  publishedAt?: string;
  modifiedAt?: string;
  image?: string;
  track?: Track;
  /** App, gated or thin pages: keep out of search, but still follow their links. */
  noindex?: boolean;
}

/** Longest title Bing doesn't flag; Google cuts results shorter still. */
export const MAX_TITLE = 70;

/**
 * A search title from a long article headline: the part before the first
 * ": " or " — " when that says enough, else cut at a word. The page's own
 * heading keeps the full headline.
 */
export function fitTitle(title: string, max = MAX_TITLE): string {
  if (title.length <= max) return title;
  const lead = title.split(/: | — /)[0];
  if (lead.length >= 20 && lead.length <= max) return lead;
  return title.slice(0, title.lastIndexOf(" ", max - 1)).replace(/[,;:\s—-]+$/, "") + "…";
}

export function pageMeta(opts: PageMetaOptions): Metadata {
  const {
    title,
    description,
    path,
    type = "website",
    keywords = [],
    publishedAt,
    modifiedAt,
    track,
    noindex = false,
  } = opts;

  const url = `${SITE.domain}${path}`;
  // The brand only when it fits: Bing flags titles over 70 characters, and
  // search results cut the end off long ones anyway.
  const branded = `${title} — JSPrep Pro`;
  const fullTitle = title.includes("JSPrep") || branded.length > MAX_TITLE ? title : branded;
  const image = opts.image ?? `${SITE.domain}/og-default.png`;

  const trackKw = track ? TRACK_KEYWORDS[track] : [];

  return {
    // `absolute` bypasses the root layout's "%s — JSPrep Pro" template so the
    // brand suffix isn't appended twice (fullTitle already includes it).
    title: { absolute: fullTitle },
    description,
    keywords: [...KEYWORDS.primary, ...trackKw, ...keywords].join(", "),
    authors: [{ name: "JSPrep Pro Team" }],
    creator: SITE.name,
    publisher: SITE.name,
    robots: {
      index: !noindex,
      follow: true,
      googleBot: {
        index: !noindex,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    alternates: { canonical: url },
    openGraph: {
      type,
      url,
      title: fullTitle,
      description,
      siteName: SITE.name,
      locale: "en_US",
      images: [{ url: image, width: 1200, height: 630, alt: fullTitle }],
      ...(publishedAt ? { publishedTime: publishedAt } : {}),
      ...(modifiedAt ? { modifiedTime: modifiedAt } : {}),
    },
    twitter: {
      card: "summary_large_image",
      site: SITE.twitterHandle,
      title: fullTitle,
      description,
      images: [image],
    },
  };
}

/** Stored answers can contain h1 tags, but the page already has its own h1. */
export function demoteH1(html: string): string {
  return html.replace(/<(\/?)h1\b/gi, "<$1h2");
}

// ─── FAQ schema ───────────────────────────────────────────────────────────────

export interface FAQItem {
  question: string;
  answer: string;
}

export function faqSchema(items: FAQItem[]): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  });
}

// ─── Article schema ───────────────────────────────────────────────────────────

export function articleSchema(opts: {
  title: string;
  description: string;
  path: string;
  publishedAt: string;
  modifiedAt?: string;
  image?: string;
}): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: opts.title,
    description: opts.description,
    url: `${SITE.domain}${opts.path}`,
    datePublished: opts.publishedAt,
    dateModified: opts.modifiedAt ?? opts.publishedAt,
    author: { "@type": "Organization", name: SITE.name },
    publisher: {
      "@type": "Organization",
      name: SITE.name,
      logo: { "@type": "ImageObject", url: `${SITE.domain}/apple-icon.png` },
    },
    image: opts.image ?? `${SITE.domain}/og-default.png`,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${SITE.domain}${opts.path}`,
    },
  });
}

// ─── Software schema ──────────────────────────────────────────────────────────

export function softwareSchema(pricing: PricingInfo = DEFAULT_PRICING): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE.name,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web",
    description: SITE.description,
    url: SITE.domain,
    offers: [
      {
        "@type": "Offer",
        price: "0",
        priceCurrency: pricing.currency,
        name: "Free Plan",
      },
      {
        "@type": "Offer",
        price: parseFloat(pricing.display),
        priceCurrency: pricing.currency,
        name: "Pro Plan",
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: parseFloat(pricing.display),
          priceCurrency: pricing.currency,
          billingDuration: "P1M",
        },
      },
    ],
    featureList: proFeatures,
  });
}

// ─── Course schema — track-aware ─────────────────────────────────────────────

const TRACK_COURSE_META: Record<
  Track,
  { name: string; description: string; teaches: string[] }
> = {
  javascript: {
    name: "JavaScript Interview Preparation",
    description:
      `${CONTENT_COUNTS.javascript} JavaScript interview questions across theory, output prediction, and debugging. ` +
      "AI scoring, Interview Sprint, and 40 topic deep-dives.",
    teaches: [
      "JavaScript Closures",
      "JavaScript Event Loop",
      "JavaScript Promises and async/await",
      "JavaScript Hoisting",
      "JavaScript Prototypes",
      "JavaScript this keyword",
      "JavaScript Output Prediction",
      "JavaScript Debugging",
    ],
  },
  react: {
    name: "React Interview Preparation",
    description:
      `${CONTENT_COUNTS.react} React interview questions covering hooks, state management, rendering, and patterns. ` +
      "AI scoring, output prediction, and debug challenges.",
    teaches: [
      "React Hooks (useState, useEffect, useMemo, useCallback)",
      "React Component Lifecycle",
      "React State Management",
      "React Context API",
      "React Performance Optimisation",
      "React Design Patterns",
      "React Rendering Behaviour",
    ],
  },
  typescript: {
    name: "TypeScript Interview Preparation",
    description:
      `${CONTENT_COUNTS.typescript} TypeScript interview questions covering types, generics, utility types, and type narrowing. ` +
      "AI scoring and debug challenges.",
    teaches: [
      "TypeScript Types and Interfaces",
      "TypeScript Generics",
      "TypeScript Utility Types",
      "TypeScript Type Narrowing",
      "TypeScript Conditional Types",
      "TypeScript Mapped Types",
      "TypeScript with React",
    ],
  },
  "system-design": {
    name: "Frontend System Design Interview Preparation",
    description:
      "Frontend system design questions covering architecture, APIs, micro-frontends, " +
      "performance, and real-time systems. AI-scored answers.",
    teaches: [
      "Frontend Architecture Patterns",
      "Micro-frontend Design",
      "API Design (REST vs GraphQL)",
      "Web Performance and Core Web Vitals",
      "Real-time Systems (WebSockets)",
      "CDN and Caching Strategies",
      "Frontend at Scale",
    ],
  },
};

export function courseSchema(
  track: Track = "javascript",
  pricing: PricingInfo = DEFAULT_PRICING,
): string {
  const meta = TRACK_COURSE_META[track];
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Course",
    name: meta.name,
    description: meta.description,
    url: SITE.domain,
    provider: {
      "@type": "Organization",
      name: SITE.name,
      url: SITE.domain,
    },
    educationalLevel: "Intermediate",
    teaches: meta.teaches,
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "online",
      inLanguage: "en",
    },
    offers: [
      {
        "@type": "Offer",
        name: "Free Plan",
        price: "0",
        priceCurrency: pricing.currency,
        availability: "https://schema.org/InStock",
      },
      {
        "@type": "Offer",
        name: "Pro Plan",
        price: parseFloat(pricing.display),
        priceCurrency: pricing.currency,
        billingIncrement: "P1M",
        availability: "https://schema.org/InStock",
      },
    ],
  });
}

// ─── Organization schema — establishes brand identity for AI models ──────────

export function organizationSchema(): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE.name,
    url: SITE.domain,
    // A square logo: Google wants at least 112x112.
    logo: {
      "@type": "ImageObject",
      url: `${SITE.domain}/apple-icon.png`,
    },
    description: SITE.description,
    sameAs: [SITE.linkedin],
    founder: { "@type": "Person", name: FOUNDER.name, url: `${SITE.domain}/about` },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: LEGAL.contactEmail,
    },
  });
}

// ─── Founder ──────────────────────────────────────────────────────────────────

export const FOUNDER = {
  name: LEGAL.operator,
  jobTitle: "Software Development Engineer",
  github: "https://github.com/yash-12-git",
};

/** The person behind the site, for the About page. */
export function founderSchema(): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Person",
    name: FOUNDER.name,
    url: `${SITE.domain}/about`,
    jobTitle: FOUNDER.jobTitle,
    alumniOf: { "@type": "CollegeOrUniversity", name: "Chitkara University" },
    knowsAbout: ["JavaScript", "React", "Next.js", "TypeScript", "Frontend performance"],
    sameAs: [FOUNDER.github],
  });
}

// ─── Website schema ───────────────────────────────────────────────────────────
// No SearchAction: the site has no search results page for it to point at.

export function websiteSchema(): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    url: SITE.domain,
    description: SITE.description,
  });
}

// ─── Breadcrumb schema ────────────────────────────────────────────────────────

export function breadcrumbSchema(
  items: { name: string; path: string }[],
): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${SITE.domain}${item.path}`,
    })),
  });
}

// ─── Utilities ────────────────────────────────────────────────────────────────

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

export function categorySlug(cat: string): string {
  return slugify(cat.replace(/'/g, "").replace(/&/g, "and"));
}

export const CATEGORY_SLUGS: Record<string, string> = {
  "core-js": "Core JS",
  functions: "Functions",
  "async-js": "Async JS",
  objects: "Objects",
  arrays: "Arrays",
  "this-keyword": "'this' Keyword",
  "error-handling": "Error Handling",
  "modern-js": "Modern JS",
  performance: "Performance",
  "dom-and-events": "DOM & Events",
};

export function catToSlug(cat: string): string {
  const entry = Object.entries(CATEGORY_SLUGS).find(([, v]) => v === cat);
  return entry?.[0] ?? slugify(cat);
}
