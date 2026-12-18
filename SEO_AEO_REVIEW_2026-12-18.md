# JSPrep Pro search and answer engine review

18 December 2026 · [Production](https://jsprep.pro/) · [18-page evidence table](SEO_AEO_SAMPLE_2026-12-18.csv)

**First fix what readers can see.** The main educational pages serve useful HTML and consistent canonical URLs. The largest gap is that the site publishes answers in structured data that readers cannot find on the same page. The second is discovery. The homepage offers a track switcher but no direct anchor to any of the four interview question hubs.

## Scope and evidence

I read the [sitemap](https://jsprep.pro/sitemap.xml), [robots rules](https://jsprep.pro/robots.txt), [llms.txt](https://jsprep.pro/llms.txt) and raw HTML from 18 public URLs, then traced the corresponding Next.js templates. Production and the working tree differ. In particular, the previous pricing and Sprint changes are local.

| Signal | Result |
|---|---|
| Sitemap | 240 unique locations, including 50 individual polyfill exercises |
| Sample | All 18 returned HTTP 200 with a title, description, self-canonical and index/follow directives. Root trailing slash normalized. |
| Initial HTML | 17 pages had one H1. Sprint had a readable guide but no H1 before hydration. |
| Structured data | 83 parseable JSON-LD blocks. Parsing alone does not establish search feature eligibility. |
| FAQ consistency | 61 of 106 pairs found in the initial HTML outside scripts and styles. 45 pairs lacked complete text matches. |
| Social previews | 17 pages used the same default Open Graph image. Roadmap lacked og:image. |
| AI crawler access | Public content allowed for OAI-SearchBot, GPTBot, Claude-SearchBot and PerplexityBot. Auth and private app sections restricted. |

The FAQ comparison normalizes case, whitespace and punctuation, then searches for both the question and answer. It includes collapsed and hidden HTML. A missing match can reflect paraphrasing. The implementation confirms separate schema-only content on the affected templates. I did not measure rankings, actual index inclusion, search traffic, citation frequency, field performance, or CDN treatment of verified crawlers. No Search Console or Bing Webmaster Tools data was used.

## P1 · Reader-facing content and discovery

### 1. Align structured answers with the visible page

| Production page | Complete FAQ matches |
|---|---:|
| [Homepage](https://jsprep.pro/) | 0/18 |
| [Closures](https://jsprep.pro/javascript-closure-interview-questions) | 0/6 |
| [React useState](https://jsprep.pro/react-usestate-interview-questions) | 0/6 |
| [Output questions](https://jsprep.pro/javascript-output-questions) | 0/3 |
| [Promises and async/await](https://jsprep.pro/blog/javascript/javascript-promises-async-await) | 0/5 |
| [Roadmap](https://jsprep.pro/roadmap) | 0/7 |
| Four interview question hubs | 38/38 |
| [Core JS](https://jsprep.pro/questions/core-js) and [React polyfill hub](https://jsprep.pro/react-polyfill-questions) | 23/23 |

The homepage builds a combined FAQ in `src/app/page.tsx:143–152,199–209` but passes only track data into HomePageClient. Topic and blog templates inject dedicated FAQ arrays only into scripts at `src/app/[topic]/page.tsx:107–150` and `src/app/blog/[track]/[slug]/page.tsx:163–198`. Output has the same issue at `src/app/javascript-output-questions/page.tsx:52–97`.

Keep only useful, page-specific questions. Render them through the same data source as any retained JSON-LD, following `src/app/javascript-interview-questions/page.tsx:126–141,185`. Use accessible details/summary sections for longer answers. Drop redundant markup when the page already answers the question well. The category template also cuts schema answers at 300 characters. Avoid ending on a partial sentence.

[Google’s structured data policies](https://developers.google.com/search/docs/appearance/structured-data/sd-policies) require marked-up content to be reader-accessible. [Google retired FAQ rich results](https://developers.google.com/search/updates). The reason to do this work is to give readers and answer engines a consistent source.

### 2. Remove the hidden roadmap copy and repair month links

The live roadmap contains two zero-height sections with overflow hidden, pointer events disabled and aria-hidden set to true. The first holds the 16-week outline and all four month targets. The second holds an FAQ. A third FAQ is rendered for readers. See `src/app/roadmap/page.tsx:160–177,207–258,278–300`.

Render the actual outline once as accessible HTML and enhance it with progress controls. Move month IDs to visible headings, expand the selected month on fragment navigation, and keep one FAQ list. Verify that each homepage month link lands on the intended visible section both before and after hydration. This is a potential [hidden-content policy concern](https://developers.google.com/search/docs/essentials/spam-policies), with no evidence of a penalty.

### 3. Give all tracks direct crawlable entry points

The initial homepage HTML linked to six JavaScript concepts, but none of the four question hubs. The switcher uses buttons and cookie state. Across the sample, no anchor pointed to the TypeScript or System Design interview hub. This does not establish that those pages are orphaned site-wide.

Add a visible list of [JavaScript](https://jsprep.pro/javascript-interview-questions), [React](https://jsprep.pro/react-interview-questions), [TypeScript](https://jsprep.pro/typescript-interview-questions) and [System Design](https://jsprep.pro/system-design-interview-questions) links to the homepage and shared footer. Use the existing TRACKS questionsPage values. See [Google’s link guidance](https://developers.google.com/search/docs/crawling-indexing/links-crawlable).

The four hubs contain 312 link occurrences to /q/ pages, which intentionally use noindex in `src/app/q/[slug]/page.tsx:51`. Preserve those practice destinations. Add relevant topic and category links alongside question groups so visitors can reach indexable explanations directly. Avoid blanket indexing of duplicate questions.

## P2 · Accuracy, maintenance and answer quality

1. **Scope pricing markup.** Every sampled page, including individual tutorials, publishes a SoftwareApplication with a ₹199 paid offer. `src/app/layout.tsx:87–99` calls softwareSchema without a price. `src/lib/seo/seo.ts:277–310,379–418` defaults to INR. The [pricing page](https://jsprep.pro/pricing) uses getBilledPricing. The sample matched INR. A USD mismatch is possible when a USD plan is active. Keep global site identity in the layout. Emit offers only where readers see them, from the same billed-price object. Test INR, USD and INR fallback.
2. **Correct the machine-readable summary.** The live and local llms.txt still promise unlimited AI usage and a fixed international price. The local entitlement code caps Pro at 300 shared requests a day. The three links to noindex practice tools are useful for users but should be identified as interactive. Lead with the public guides and link to pricing for regional terms. Google [ignores llms.txt for Search and its generative features](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide). [OpenAI documents OAI-SearchBot separately from training access](https://developers.openai.com/api/docs/bots). Verify actual bot access in hosting logs if available.
3. **Use accurate update dates.** 127 of 240 sitemap entries report 1 April 2026. `src/app/sitemap.ts:12–23,193–205` applies an approximate date across templates. Use the last significant content change or omit unknown dates. Do not use build time for undated blog posts. The December title rollover in `src/lib/seoYear.ts` does not establish that content has been reviewed. [Google’s sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) explains when lastmod is trusted.
4. **Prevent a future catalog cutoff.** The sitemap and category routes fetch only the first 300 theory questions globally. The four live inventories total 241 theory questions. Paginate or project all published category IDs and test a category first appearing at item 301. Separately, generate a sitemap freshness check for newly published topics and posts.
5. **Answer the primary query early.** The closures and useState guides open with a contents list and analogy. Put a concise definition before the analogy and show one runnable example, expected output and a common error. Give each section a stable fragment and include primary references where they help verify behavior. For example, “A closure is a function together with access to the lexical environment in which it was created. A returned counter can still read and update its private count after the outer function returns.” Keep the existing deeper explanation and practice.
6. **Improve shared links.** Add an image to the roadmap’s overridden Open Graph metadata, generate representative topic and article images, and put a visible Sprint H1 in server HTML without duplicating the hydrated heading. Keep shared Sprint query variants canonicalized to /sprint unless each track gets distinct, durable editorial content.

## Regression and measurement plan

- Render representative pages from each template in CI. Verify a single canonical, meaningful title and heading, valid JSON-LD, and reader-accessible text for each marked-up answer. Test hidden ancestors separately from plain text matching.
- Check that all four hub URLs appear as anchor destinations before hydration. Test the four month fragments at mobile and desktop widths. Check every sitemap URL for HTTP success, canonical agreement, indexability and duplicate locations after deployment.
- Record a baseline by query and landing page in Search Console. Compare impressions, clicks and practice starts for changed pages over comparable 28-day windows. Track AI referrals separately and use a fixed set of questions to record which URL, if any, appears in answers. These observations cannot establish causality by themselves.
