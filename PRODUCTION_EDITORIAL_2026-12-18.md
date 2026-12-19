# JSPrep Pro production check, 18 December 2026

[Production](https://jsprep.pro/) · [Before](PRODUCTION_ROLLOUT_2026-12-18.csv) · [Live results by URL](PRODUCTION_EDITORIAL_2026-12-18.csv)

**All 51 editorial fixes passed. The signup gap is real. Google’s exclusion reasons remain unknown.** The site was checked through public HTTPS, a guest browser and read-only aggregate checks against the configured Firebase project. No production settings or accounts were changed.

## Signup investigation

Firebase Authentication and Firestore each had 120 records. The latest creation date among current Auth accounts was 23 November 2026. The independent Firestore joinedAt counts agree. Dates use India time through the check on 18 December. Deleted accounts are outside this snapshot.

| Period | Auth accounts created | Firestore profiles created |
|---|---:|---:|
| 1–22 November | 2 | 2 |
| 23 November | 1 | 1 |
| 24 November–18 December | 0 | 0 |

Three existing accounts had a last sign-in after November 23. That establishes some returning-user activity. It does not verify new-account creation or measure visits. The low earlier volume makes a sharp change in conversion difficult to establish without traffic data.

Four homepage “Start free” links pointed to [the sign-in page](https://jsprep.pro/auth). I followed the navigation link and verified the enabled Continue with Google button. I did not authenticate or create a production user. Google is the only provider shown.

The GA4 and Clarity tags appeared in 240/240 pages. Public production bundles contained the click, practice, Sprint and auth events. Provider receipt, event volumes, Google account selection and post-authentication flows were not verified. The dashboard sessions required sign-in.

### Highest-priority measurements

1. Compare unique visitors, organic landing sessions and signup intent by device, browser, landing page and channel. Separate new users from returning users. Use the same timezone across systems. The guest verification itself may contribute page views and clicks.
2. In GA4, follow landing page → link_click to /auth → /auth page view → button_click on Continue with Google → sign_up, login or sign_in_failed. Also review in_app_browser_seen. Check whether click parameters are available in reports. In Clarity, inspect relevant sessions for where users stop. The event helper sends Clarity the event name without GA4 parameters.
3. Add a dedicated sign_in_started event and a separate sign_in_cancelled outcome. The current handler returns before recording popup closure or cancellation. A generic click with no completion cannot identify the cause. Retain sign_in_failed for errors. Queue early Clarity events until its initialization stub exists.
4. In repository history, signup/login instrumentation appears November 8. Generic click tracking and sign_in_failed appear December 9. Confirm deployment dates before comparing periods. These later events cannot reliably reconstruct November behavior.
5. If authorized, run one controlled new-account test on desktop and mobile and reconcile the Firebase creation, profile write, GA4 signup and Clarity session. Keep test conversions separate.

## Indexing and discovery

All 240 [sitemap URLs](https://jsprep.pro/sitemap.xml) returned 200 directly with a self-canonical, index/follow, one H1 and unique titles and descriptions. [Robots rules](https://jsprep.pro/robots.txt) permit public crawling. All 240 HTML documents contained distinct main or body text. The JavaScript hub redirected from HTTP, www and trailing-slash variants to the preferred URL. A campaign query retained the clean canonical.

From the homepage, 21 pages were one link away, 162 were two, 55 were three and one was four. Sixteen had just one other sitemap page linking to them, including ten TypeScript blog posts. Add contextual links from related guides, starting with those pages and [React Context vs Redux](https://jsprep.pro/blog/react/react-context-api-vs-redux), the four-link page. The CSV counts distinct linking pages within the sitemap, excluding self-links.

All 376 linked /q/ pages returned 200 with noindex/follow, as did the four interactive tools. These are deliberately outside the sitemap. Review whether selected standalone exercises deserve distinct public guides before changing indexability. Both linked cheatsheet PDFs returned 200. All 1,811 checked fragment targets resolved.

### Search Console decision points

A public crawl cannot confirm the number of indexed URLs. [Google documents limits of site searches](https://developers.google.com/search/docs/monitor-debug/search-operators/all-search-site). Check the correct property, sitemap last read, discovered URL count and [Page indexing report](https://support.google.com/webmasters/answer/7440203?hl=en) filtered to submitted URLs. Inspect the [JavaScript hub](https://jsprep.pro/javascript-interview-questions), [React Fiber](https://jsprep.pro/react-fiber-interview-questions), [closures article](https://jsprep.pro/blog/javascript/javascript-closures-interview) and [React.memo exercise](https://jsprep.pro/react-polyfill-questions/react-memo). Capture last crawl, fetch status, indexing permission, Google-selected canonical and rendered content.

- If Google has not discovered pages, verify sitemap processing and discovery links.
- If discovered but uncrawled, review crawl statistics and actual Googlebot requests for host errors or throttling.
- If crawled but excluded, compare rendered content, usefulness and overlap between articles, topic guides and exercises. Check Google’s chosen canonical before merging any URLs.
- If the property shows a sitewide collapse, check removals, manual actions and security reports. [Google’s missing-page guide](https://support.google.com/webmasters/answer/7474347?hl=en) describes these checks.

The 51 audited URLs still have sitemap dates from before this rollout. The generator reads source record timestamps, so code-based copy edits can go unrepresented. For significant revisions, use the actual content change date. Avoid blanket timestamp refreshes. [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).

## Editorial and AEO results

| Check | Observed |
|---|---|
| Blog titles | 3/3 complete, balanced and within 70 characters |
| Topic descriptions | 38/38 complete within 160 characters |
| React practice titles | 8/8 start with an action verb |
| [llms.txt](https://jsprep.pro/llms.txt) | Both previously flagged names and all eight updated React labels match search titles without branding |
| Structured data | 971 JSON-LD blocks parsed. All 840 FAQ pairs on 164 pages matched reader text, including 241 article-specific category answers. |
| Social metadata | All 51 flagged pages matched their Open Graph and Twitter copy. All 129 unique images returned 1200 × 630 PNGs. The roadmap uses alternate channel-specific summaries. |

FAQ comparison preserves case and punctuation, normalizes whitespace and excludes hidden content while retaining streamed page sections. It measures consistency, not factual accuracy or AI citations. [Google’s search updates](https://developers.google.com/search/updates) explain that llms.txt has no Google ranking effect and that FAQ rich results have been retired. Prioritize actual indexing evidence and visitor behavior over further metadata edits.
