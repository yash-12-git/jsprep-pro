// app/roadmap/page.tsx — SERVER COMPONENT
// Full SSR for SEO: crawlers index all 16 weeks + FAQ without running JS.
// RoadmapClient handles all interactive progress tracking client-side.

import type { Metadata } from "next";
import { DocHero, DocSection, LinkGrid } from "@/components/seo/DocParts";
import { RoadmapClient } from "./RoadmapClient";
import { TOTAL_DAYS, TOTAL_WEEKS } from "@/data/roadmap/roadmapData";
import { Answers } from "@/components/seo/Answers";
import { SEO_YEAR, shareImage } from "@/lib/seo/seo";

// ─── Canonical URL (update if domain changes) ────────────────────────────────
const CANONICAL = "https://jsprep.pro/roadmap";

// ─── SEO Metadata ─────────────────────────────────────────────────────────────
const image = shareImage("roadmap", "frontend");
export const metadata: Metadata = {
  title: `Frontend Developer Roadmap ${SEO_YEAR} — JavaScript, React & DSA`,
  description: `The complete frontend developer roadmap for ${SEO_YEAR}. A 16-week, 112-day structured plan covering JavaScript, React, system design, machine coding, and DSA to prepare for product-company interviews.`,
  keywords: [
    "frontend roadmap",
    `frontend developer roadmap ${SEO_YEAR}`,
    "javascript roadmap",
    "react roadmap",
    "frontend interview preparation",
    "javascript interview roadmap",
    "react interview roadmap",
    "how to become frontend developer",
    "frontend developer learning path",
    `web developer roadmap ${SEO_YEAR}`,
    "frontend roadmap india",
    "javascript learning path",
    "react learning path",
    "frontend developer skills",
    "frontend interview checklist",
  ].join(", "),
  alternates: { canonical: CANONICAL },
  openGraph: {
    type: "article",
    images: [image],
    url: CANONICAL,
    title: `Frontend Developer Roadmap ${SEO_YEAR} — JavaScript, React & DSA — JSPrep Pro`,
    description:
      "16-week structured roadmap: JavaScript internals → React deep dive → machine coding → DSA → system design. 112 daily tasks with progress tracking.",
    siteName: "JSPrep Pro",
  },
  twitter: {
    card: "summary_large_image",
    images: [image],
    title: `Frontend Developer Roadmap ${SEO_YEAR} — JSPrep Pro`,
    description:
      "16-week plan: JS → React → Machine Coding → DSA → System Design. 112 daily tasks, progress tracked in browser.",
  },
};

// ─── JSON-LD Schemas ──────────────────────────────────────────────────────────

function articleSchema() {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Article",
    image,
    headline: `Frontend Developer Roadmap ${SEO_YEAR} — JavaScript, React, DSA & System Design`,
    description:
      "A 16-week, 112-day structured execution plan for frontend developers. Covers JavaScript internals, React deep dive, machine coding, data structures, and system design.",
    url: CANONICAL,
    author: {
      "@type": "Organization",
      name: "JSPrep Pro",
      url: "https://jsprep.pro",
    },
    publisher: {
      "@type": "Organization",
      name: "JSPrep Pro",
      url: "https://jsprep.pro",
      logo: {
        "@type": "ImageObject",
        url: "https://jsprep.pro/apple-icon.png",
      },
    },
    // When the roadmap was first published; no dateModified, which used to be
    // set to every build's date.
    datePublished: "2026-04-25",
    keywords: `frontend roadmap, javascript roadmap, react roadmap, frontend developer ${SEO_YEAR}`,
    mainEntityOfPage: { "@type": "WebPage", "@id": CANONICAL },
  });
}

function learningResourceSchema() {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: `Frontend Developer Roadmap ${SEO_YEAR}`,
    description:
      "16-week structured learning path for frontend developers: JavaScript, React, machine coding, DSA, and system design.",
    url: CANONICAL,
    learningResourceType: "Learning Path",
    educationalLevel: "Intermediate to Advanced",
    teaches: [
      "JavaScript",
      "React",
      "TypeScript",
      "Data Structures",
      "System Design",
      "Machine Coding",
    ],
    timeRequired: "P16W",
    inLanguage: "en",
    isAccessibleForFree: true,
    provider: {
      "@type": "Organization",
      name: "JSPrep Pro",
      url: "https://jsprep.pro",
    },
  });
}

export default function RoadmapPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: articleSchema() }}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: learningResourceSchema() }}
      />

      <main className="doc">
        <DocHero
          title={`Frontend Developer Roadmap ${SEO_YEAR}: ${TOTAL_WEEKS} Weeks, ${TOTAL_DAYS} Days`}
          lede="JavaScript, React, Machine Coding, DSA, System Design"
          meta={
            <>
              <span>2 to 3 hrs weekdays</span>
              <span>5 to 6 hrs weekends</span>
              <span>Progress saves to your account when signed in</span>
            </>
          }
        />

        {/* ── Interactive roadmap (client-side, progress tracked in localStorage) ── */}
        <RoadmapClient />

        <Answers
          title="Frontend roadmap questions"
          items={[
            {
              question: "What does this frontend roadmap cover?",
              answer: `The ${TOTAL_WEEKS} weeks cover ${TOTAL_DAYS} days. Start with JavaScript and browser internals, then study React, build timed UI projects and practise interviews.`,
            },
            {
              question: "Should I learn JavaScript or React first?",
              answer:
                "Start with JavaScript. Closures, the event loop and asynchronous code help explain how React components behave. The first month covers JavaScript and the second focuses on React.",
            },
            {
              question: "Do I need DSA as a frontend developer?",
              answer:
                "Some frontend interviews include data structures and algorithms. Check with your recruiter. Week 4 focuses on these problems and week 12 combines them with a project.",
            },
            {
              question:
                "What is machine coding and why does this roadmap spend two weeks on it?",
              answer:
                "In a machine coding interview, you build a working component such as an autocomplete field or a data table under a time limit. Week 9 covers individual components. Week 10 combines state, interaction and accessibility in more complex interfaces.",
            },
            {
              question: "How do I use the roadmap?",
              answer:
                "Choose a month, expand a week and follow the daily tasks. Mark each day complete to update your progress.",
            },
          ]}
        />

        {/* ── Internal links, help Google understand site structure ── */}
        <DocSection title="Practice alongside this roadmap">
          <LinkGrid
            items={[
              { label: "JavaScript Questions", href: "/topics/javascript" },
              { label: "React Questions", href: "/topics/react" },
              { label: "Polyfill Lab", href: "/polyfill-lab" },
              { label: "Interview Sprint", href: "/sprint" },
              {
                label: "JS Closures",
                href: "/javascript-closure-interview-questions",
              },
              {
                label: "React Hooks",
                href: "/react-usestate-interview-questions",
              },
              {
                label: "Event Loop",
                href: "/javascript-event-loop-interview-questions",
              },
            ].map(({ label, href }) => ({ href, title: label }))}
          />
        </DocSection>
      </main>
    </>
  );
}
