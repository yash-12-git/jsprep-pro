# JSPrep Pro production verification

18 December 2026 UTC · [Production](https://jsprep.pro/) · [240-page crawl](PRODUCTION_SEARCH_2026-12-18.csv) · [13 FAQ discrepancies](PRODUCTION_FAQ_2026-12-18.csv)

**Fix the output preview first.** Correct answers failed on every free card I tried. The deployment passed the sitemap checks, but the guest grading and answer consistency issues below remain reproducible.

## Findings in priority order

| Priority | Evidence from production | Recommended fix and regression check |
|---|---|---|
| High | [JavaScript output questions](https://jsprep.pro/javascript-output-questions) rejected all five correct guest predictions. Show Answer displayed explanation prose as expected output. The [individual first question](https://jsprep.pro/q/output-23-synchronous-code-runs-before-settimeout) accepted exactly the same three lines. | In `src/app/javascript-output-questions/page.tsx`, pass the expected output to SEOPredictionCard. The template currently passes the general answer. The project’s published JavaScript catalog has 110 output records and all 110 have distinct answer and expectedOutput fields. Verify all five preview cards via the rendered page. |
| High | [Tricky questions](https://jsprep.pro/javascript-tricky-questions) #01 shows a NaN equality bug. The code prints `valid: NaN` then `valid: 5`. The key expects `invalid` then `valid: 5`, which assumes the bug has been fixed. Three of the 17 published tricky records are debug exercises, including #01–03. | Separate debug tasks from output predictions or give the original snippet its own output key. Verify all three. Only #01 was submitted here. |
| Medium | [Class method exercise](https://jsprep.pro/q/output-21-class-method-loses-this-when-destructure) correctly accepted two lines of `Hi, Alice` but also accepted two lines of `hi, alice`. | Use the shared output matcher in `src/components/seo/SEOPredictionCard.tsx`. Its current normalization lowercases both sides. Test case, punctuation, spaces and line endings through the public component. |
| Medium | [Roadmap](https://jsprep.pro/roadmap) days 18, 36 and 52 link to [IndexedDB](https://jsprep.pro/indexeddb), [stale closures](https://jsprep.pro/stale-closures) and [useDeferredValue](https://jsprep.pro/usedeferred-value). All three returned HTTP 404. | Link to the existing [browser APIs](https://jsprep.pro/javascript-browser-apis-interview-questions), [useState](https://jsprep.pro/react-usestate-interview-questions) and [concurrent rendering](https://jsprep.pro/react-concurrent-rendering-react-18-interview-questions) guides. Check every roadmap task destination against published routes. |
| Medium | 13 category FAQ answers differ from the reader text. [Functions](https://jsprep.pro/questions/functions) has six, [Modern JS](https://jsprep.pro/questions/modern-js) four, and [Core JS](https://jsprep.pro/questions/core-js), [Performance](https://jsprep.pro/questions/performance) and [React fundamentals](https://jsprep.pro/questions/react-fundamentals) one each. | In 12 cases the category template’s HTML stripping removes code between a less-than operator and a later greater-than sign. In the JSX example heading demotion changes a literal h1 to h2. Protect code before transforming headings and use HTML-aware text extraction. Compare the rendered code with JSON-LD. |
| Product judgment | The [System Design Sprint](https://jsprep.pro/sprint?track=system-design) reported 10/50 points and 1/1 correct after one self-rated success and four skips. Its grade and sharing copy still described this as elite performance. | Show attempted accuracy and completion together. Consider withholding a performance tier until a minimum number of questions are assessed. |
| Copy | The [homepage](https://jsprep.pro/#pricing) still promises feedback on every answer alongside a 300-request cap. The individual JavaScript output page promotes 66 questions while the catalog has 110. | State the shared limit near the offer and derive the count from published inventory. |

### Reproduce the output preview failures

On the JavaScript output page, select each numbered card while signed out, enter one value per line and select **Check Answer**. The table uses arrows to separate lines.

| Card | Correct lines in order | Live result |
|---|---|---|
| 01 | 1 → 3 → 2 | Rejected |
| 02 | start → end → promise → timeout | Rejected |
| 03 | 10 | Rejected |
| 04 | 1 → 3 → 2 → 4 | Rejected |
| 05 | 1 → 2 → 4 → 3 | Rejected |

## What passed

- All 240 unique [sitemap](https://jsprep.pro/sitemap.xml) destinations returned HTTP 200 directly with one canonical matching the URL, one H1 in the server response, a title, a description and index/follow. Titles and descriptions were unique. All eight blog and topic directories linked to listed pages. The sitemap supplied 213 modification timestamps and omitted 27.
- All 971 JSON-LD blocks parsed. Of 840 FAQ pairs on 164 pages, 726 matched after normalizing case, spacing and punctuation. Another 101 matched after decoding entities, leaving the 13 listed above. All 599 non-category pairs matched. On the original 18-page sample, 89 of the current 90 pairs matched after decoding. The original scan found 61 of 106, and the FAQ inventory changed.
- All 129 distinct Open Graph image URLs returned distinct 1200 × 630 PNGs. Twitter and Open Graph image URLs agreed across all 240 pages.
- All 373 distinct linked practice URLs under `/q/` responded with HTTP 200 and noindex/follow. Both cheatsheet PDF links returned HTTP 200. The four interactive practice tools checked retained noindex/follow. All four track hubs were linked across the sitemap pages.
- [Robots rules](https://jsprep.pro/robots.txt) permit public content for the listed search and AI crawlers. [llms.txt](https://jsprep.pro/llms.txt) leads with public guides, identifies interactive tools and states the daily Pro allowance. Only [pricing](https://jsprep.pro/pricing) emitted SoftwareApplication markup, with the same INR 199 monthly price shown to the reader and an upgrade return path through sign-in.
- The roadmap contains all 112 days. All four month targets landed 96px below the top on 375px and 1280px viewports. Home track switching worked across all four tracks. System Design offered theory alone. Its five-question warmup delivered five questions, explained grading before submission and allowed reference-based guest assessment. An all-skip round offered a new round without a grade or save action. Sprint track URLs canonicalized to /sprint. The React useState editor ran seven starter tests and showed zero passing as expected for the unfinished starter.
- The local suite passed 41 tests plus the polyfill validators. The public preview failures demonstrate a gap between matcher tests and the data supplied to the public cards.

## Verification boundaries

Direct HTTPS responses and guest browser interactions were checked against production. The Firestore cross-check used only published JavaScript questions from the configured project. Code references describe the checked-out implementation. Deployment commit identity was not independently established. FAQ matching compares normalized text in the server HTML, retaining native disclosures and React stream segments inserted by the page while excluding scripts, styles and explicitly hidden content. It does not establish factual correctness or search feature eligibility.

No sign-in, purchases, paid AI requests, fault injection or external sharing were performed. Account persistence, quota recovery, USD billing, the exact random Sprint draw of the class-method question and private dashboards remain unverified in production. Search Console coverage, crawler logs, ranking changes and AI citations require independent measurement. No application code or production configuration changed during this verification.
