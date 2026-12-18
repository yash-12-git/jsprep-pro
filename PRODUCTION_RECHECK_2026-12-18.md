# JSPrep Pro deployment recheck

18 December 2026 UTC · [Production](https://jsprep.pro/) · [Previous findings](PRODUCTION_VERIFICATION_2026-12-18.md) · [Page evidence](PRODUCTION_RECHECK_2026-12-18.csv)

**All seven findings from the previous verification passed the public recheck.** No high-priority grading failure reproduced. Two editorial improvements remain.

## Live guest grading

I entered the following answers in the production browser, with each arrow representing a line break. All ten passed. On the [output page](https://jsprep.pro/javascript-output-questions), the expected output appeared separately from the explanation and the sixth question remained gated.

| Card | JavaScript output | [Tricky questions](https://jsprep.pro/javascript-tricky-questions) |
|---|---|---|
| 01 | 1 → 3 → 2 | 7 |
| 02 | start → end → promise → timeout | 5 → olleh |
| 03 | 10 | false → false → true → true |
| 04 | 1 → 3 → 2 → 4 | 12 → 2 → 1 → 1 |
| 05 | 1 → 2 → 4 → 3 | true → true → true → false |

- The tricky page now separates 14 predictions from three debugging exercises. All three links opened buggy code, a fix and an explanation without asking for an output prediction.
- The [class-method exercise](https://jsprep.pro/q/output-21-class-method-loses-this-when-destructure) rejected two lines of “hi, alice” and accepted two lines of “Hi, Alice” on retry. The page now advertises 110 output questions.
- The [System Design Sprint](https://jsprep.pro/sprint?track=system-design) showed 10/50 and 100% accuracy on one attempted question after four skips. The result and share preview both said “Partial round”. Skipping all five produced “No scored attempts” with no grade. Completing all five with four self-rated successes produced 43/50, 80% accuracy and grade A.
- The [roadmap](https://jsprep.pro/roadmap) showed 112 days. Days 18, 36 and 52 now link to [browser APIs](https://jsprep.pro/javascript-browser-apis-interview-questions), [useState](https://jsprep.pro/react-usestate-interview-questions) and [concurrent rendering](https://jsprep.pro/react-concurrent-rendering-react-18-interview-questions). All three returned 200. Month navigation landed 96 pixels below the viewport top at 375 × 812 and 1280 × 900 without horizontal overflow.
- The homepage and [pricing](https://jsprep.pro/pricing) now explain the shared daily allowance of 300 AI requests. Pricing displayed ₹0 and ₹199/month, consistent with the software offers in structured data. The upgrade link preserves the return to pricing after sign-in.

## SEO and AEO

| Check | Production result |
|---|---|
| [Sitemap](https://jsprep.pro/sitemap.xml) | 240/240 direct HTTP 200 responses with self-canonical URLs, index/follow, one H1, unique titles and unique descriptions. 213 entries included modification dates. |
| Structured data | 971 JSON-LD blocks parsed. All 840 FAQ pairs on 164 pages matched the reader text, up from 827. All 241 category answers matched their corresponding articles, including the [13 previously affected examples](PRODUCTION_FAQ_2026-12-18.csv). |
| Internal navigation | Every sitemap page linked all four track hubs. All 1,811 checked fragment links to sitemap pages had targets. All 376 distinct linked practice pages returned 200 with noindex/follow. Both cheatsheet PDFs returned 200. |
| Interactive pages | Theory, output quiz, debug lab and polyfill lab retained noindex/follow. React, TypeScript and System Design Sprint variants canonicalized to /sprint. |
| Social images | Open Graph and Twitter image URLs agreed across all 240 pages. All 129 distinct images returned 200 as 1200 × 630 PNGs with distinct fingerprints. |
| Crawler access | [Robots rules](https://jsprep.pro/robots.txt) permit public content for the listed search and AI crawlers. [llms.txt](https://jsprep.pro/llms.txt) includes the four hubs, shared allowance and regional pricing link. Its 149 distinct internal destinations include 146 sitemap pages and three noindex practice tools. |

The CSV records direct HTTPS results. The strict column counts FAQ matches after whitespace normalization, preserving punctuation and case. The comparison includes streamed HTML and disclosure content and excludes scripts, styles and explicitly hidden elements. The equality article’s title and H1 have a leading apostrophe for spreadsheet import. Character counts use the original values.

## Remaining improvements

1. **Sprint feedback.** The completed guest round said “Well above average.” No comparison group or benchmark appeared. Label guest results as self-assessed and use “4 of 5 correct” unless a documented benchmark is available.
2. **Search copy.** The [subscription](https://jsprep.pro/react-polyfill-questions/usesyncexternalstore) and [memoization](https://jsprep.pro/react-polyfill-questions/react-memo) titles start with lowercase fragments and exceed 70 characters. Consider “Build a React External Store for useSyncExternalStore” and “Implement React.memo and Shallow Equality”. Across the crawl, 87 descriptions exceeded 160 characters. Review long snippets for clarity. These lengths are editorial heuristics, with no indexing failure inferred.

## Scope

This was a signed-out production check. It did not exercise paid AI, account persistence, checkout, USD billing, Firestore outage recovery or external sharing. Matching FAQ text does not establish factual accuracy. Actual indexing, rankings, social previews and AI citations require independent evidence. The deployment commit was not independently identified. No application code or production settings changed.
