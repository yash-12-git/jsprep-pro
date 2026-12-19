# Search and signup rollout

## Live changes on December 19, 2026

GA4 property jsprep-pro now counts `sign_up` as a key event. The event-scoped dimensions **Sign in error code** and **Practice surface** map to `code` and `practice_surface`. Filter the first by `sign_in_failed` or `sign_in_cancelled`. The two earlier failures remain unexplained.

Search Console confirmed priority queue admission for these live URLs before the local changes shipped.

| URL | Last crawl at request | Status at request |
|---|---|---|
| [JavaScript hub](https://jsprep.pro/javascript-interview-questions) | December 1 | Crawled, excluded |
| [Closures article](https://jsprep.pro/blog/javascript/javascript-closures-interview) | None reported | Unknown to Google |
| [React useState exercise](https://jsprep.pro/react-polyfill-questions/usestate) | December 14 | Crawled, excluded |

## Release checks

1. After deployment run `yarn check:search` against production. Check the sitemap, both legacy hosts, server-rendered links, canonical URLs and FAQ pairs. Inspect the three pages again after Google reports a fresh crawl. Record the crawl date, Google-selected canonical and inclusion for each. Avoid duplicate submissions.
2. With designated test accounts, start from a guest exercise on desktop and mobile. Cancel once, retry and finish Google signup. Confirm the return path, one new Firebase account, one profile and one `sign_up`. Repeat with an existing account and expect `login`. Check the embedded browser copy-link path in a system browser. Record QA times separately.
3. Compare equal 24-day windows by session channel and landing page. Count distinct users with `practice_engaged`, then inspect the ordered path through `sign_in_started` and `sign_up`. Report cancellations, failures by code and `profile_load_failed` separately. Compare new accounts in Firebase with GA4 registrations. Consent and blocking can limit browser analytics. Keep visitors who signed up before practicing in the overall total.
4. Compare against November 24–December 17. The baseline had 796 sessions, 84 engaged sessions, 21 active users on the auth page, four login events and zero new accounts. New diagnostic events have no comparable baseline. Track Google clicks to non-homepage URLs separately.
