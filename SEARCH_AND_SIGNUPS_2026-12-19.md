# JSPrep Pro search and signup diagnosis

19 December 2026 · Signed-in Google Search Console domain property jsprep.pro and GA4 property jsprep-pro. Google dashboards were read directly. The earlier [public crawl and Firebase check](PRODUCTION_EDITORIAL_2026-12-18.md) supplies the independent comparison.

## Search visibility

[Page indexing](https://search.google.com/search-console/index?resource_id=sc-domain%3Ajsprep.pro), updated December 14, 2026

| Scope | Indexed | Discovered, awaiting crawl | Crawled, excluded |
|---|---:|---:|---:|
| All known URLs | 1 | 161 | 38 |
| [Sitemap filter](https://search.google.com/search-console/index?resource_id=sc-domain%3Ajsprep.pro&pages=SITEMAP&sitemap=https%3A%2F%2Fjsprep.pro%2Fsitemap.xml) | 1 | 161 | 26 |

URL Inspection confirmed the homepage is indexed. [Sitemaps](https://search.google.com/search-console/sitemaps?resource_id=sc-domain%3Ajsprep.pro) showed successful processing of 240 URLs on December 14. The filtered indexing report accounts for 188. The remaining 52 are a reporting gap, not another proven exclusion category. The all-known report lists zero current 404 or duplicate-without-canonical exclusions. Manual Actions and Security Issues were clear.

[Crawl stats](https://search.google.com/search-console/settings/crawl-stats?resource_id=sc-domain%3Ajsprep.pro), September 20–December 17, reported 551 requests, 99% refresh, under 1% discovery, 70% JavaScript and 17% HTML. These are requests, including assets. The primary host had no problems. The www variant showed past issues. The data supports very little discovery activity. It does not prove JavaScript caused the backlog.

| URL Inspection example | Evidence |
|---|---|
| [JavaScript hub](https://jsprep.pro/javascript-interview-questions) | December 1 crawl succeeded and allowed indexing, with no declared canonical recorded. December 19 live smartphone test passed and detected the self-canonical. Google had previously found a link from the Vercel hostname. Check that alternate hosts redirect consistently. |
| [React useState](https://jsprep.pro/react-polyfill-questions/usestate) | December 14 fetch succeeded. Indexing allowed, self-canonical and Google-selected inspected URL. Still excluded. |
| [Closures article](https://jsprep.pro/blog/javascript/javascript-closures-interview) | Listed under discovered, never crawled. URL Inspection returned unknown to Google, with no crawl date. |

Google does not specify the exact selection reason for each successfully fetched page. The failed validation on December 15 and the coverage snapshot predate the latest editorial fixes.

## Acquisition and signup

Equal 24-day periods in 2026. Google clicks and impressions are sums of [Search Console Performance daily rows](https://search.google.com/search-console/performance/search-analytics?resource_id=sc-domain%3Ajsprep.pro). GA4 uses [Traffic acquisition](https://analytics.google.com/analytics/web/?pli=1#/a386363868p526878762/reports/explorer?params=_r.explorerCard..selmet%3D%5B%22sessions%22%5D%26_r.explorerCard..seldim%3D%5B%22sessionPrimaryChannelGroup%22%5D%26_u.comparisonOption%3Ddisabled%26_u.date00%3D20261124%26_u.date01%3D20261217&r=lifecycle-traffic-acquisition-v2), [Pages and screens](https://analytics.google.com/analytics/web/?pli=1#/a386363868p526878762/reports/explorer?params=_u.comparisonOption%3Ddisabled%26_u.date00%3D20261124%26_u.date01%3D20261217%26_u..nav%3Dmaui&r=all-pages-and-screens&ruid=all-pages-and-screens,business-objectives,examine-user-behavior&collectionId=business-objectives) and [Events](https://analytics.google.com/analytics/web/?pli=1#/a386363868p526878762/reports/explorer?params=_u.comparisonOption%3Ddisabled%26_u.date00%3D20261124%26_u.date01%3D20261217%26_u..nav%3Dmaui%26_r.explorerCard..startRow%3D0%26_r.explorerCard..rowsPerPage%3D50&r=top-events&ruid=top-events,business-objectives,examine-user-behavior&collectionId=business-objectives).

| Metric | Oct 31–Nov 23 | Nov 24–Dec 17 |
|---|---:|---:|
| Google Web impressions / clicks | 21 / 4 | 8 / 1 |
| GA4 sessions / engaged sessions | 870 / 75 | 796 / 84 |
| Engagement rate | 8.62% | 10.55% |
| Direct sessions / average engagement | 667 / 7s | 731 / 2s |
| Organic Search sessions, all engines | 17 | 20 |
| Active users | 799 | 742 |
| /auth views / active users | 27 / 24 | 31 / 21 |
| Login events / signup events | 5 / 1 | 4 / 0 |
| Sprint starts / completions | 4 / 2 | 1 / 0 |

The previous period included 157 aocr.org referral sessions with zero engagement. The later period included 14 Bing organic sessions and two Google organic sessions. Search Console clicks and GA4 sessions are different metrics. All seven Search Console web clicks from September 18 through December 17 went to the homepage.

GA4 Demographic details for November 24–December 17 show 370 active users from Singapore with no engaged sessions and 143 from China with one. Both rows averaged zero seconds. India had 38 active users and 53 engaged sessions. The pattern is consistent with low-intent or automated traffic, and geography alone cannot establish either. The earlier period also had extremely low engagement in Singapore. Do not block countries on this evidence.

GA4 Events by date confirms the only baseline sign_up occurred November 23. No further sign_up appeared through December 18, which may still be processing. Firebase independently showed three accounts created November 1–23 and none afterward through the December 18 check. GA4 undercounted earlier registrations. Active users, devices, returning logins and Firebase accounts are different units.

On /auth, 13 button_click events came from seven GA4 users. Buttons include controls unrelated to Google sign-in. On December 9, four users triggered eight in_app_browser_seen events. There were two sign_in_failed events, one December 9 and one December 15. Both were recorded under Chrome, one in India and one in the US. The error code was unavailable in the historical dimension picker. The reports do not establish overlap between warnings, failures and successful logins. The new click and failure tracking appears in code history on December 9. Popup cancellations still return silently.

## Recommended order

1. Run a controlled new-account test with approval on desktop and mobile. Check the Google popup, return path, Firebase account, profile, and signup event. Record sign_in_started, sign_in_cancelled and a non-personal error code. Register the code for historical reporting. Test opening from an embedded browser in the system browser.
2. Request indexing for a small set of live-tested, distinctive pages. Start with the JavaScript hub and a representative article and exercise. Track last crawl, selected canonical and inclusion after a fresh crawl. No requests were submitted during this investigation.
3. Build contextual links to priority guides, including the 16 URLs with a single linking sitemap page in the [crawl CSV](PRODUCTION_EDITORIAL_2026-12-18.csv). Review overlap between topic, blog and question pages. Check the older Vercel host. Avoid sitewide metadata churn.
4. Measure engaged acquisition and first completed practice by channel. Test a focused invitation to save an actual result. Compare verified new accounts against eligible new visitors, excluding internal QA where identifiable.

All dashboard interactions were read-only apart from report filters and a live URL test. No site code, indexing requests, GA configuration or accounts were changed.
