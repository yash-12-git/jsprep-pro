# JSPrep Pro production verification

December 19, 2026. Production checks were read-only apart from a Google login with an existing account, associated analytics and normal app activity. No account was created and no settings were changed.

## Search

The production crawl passed for 240 unique URLs and 840 visible FAQ pairs. Every sitemap URL was reachable from home, linked from at least two other sitemap pages and had a matching canonical. Both legacy hosts redirected permanently on the root and error-handling paths. The three updated language hubs show December 19 in the sitemap. /llms.txt returned 200.

[Search Console](https://search.google.com/search-console/index?resource_id=sc-domain%3Ajsprep.pro) still reports one indexed page, 161 discovered and 38 crawled exclusions as of December 14. The [sitemap](https://search.google.com/search-console/sitemaps?resource_id=sc-domain%3Ajsprep.pro) was successfully read that day with 240 URLs. Performance from September 18 to December 17 shows 7 clicks, all to the homepage, and 37 property impressions. /topics had one historical impression but is now unknown to URL Inspection.

All three requested URLs had successful smartphone crawls on December 19, indexing allowed and self-canonicals. Each still showed “Crawled - currently not indexed”. Times below are as displayed in URL Inspection. The crawl timestamps alone do not establish which release Google fetched.

| Path | Last crawl | Sitemap information |
|---|---|---|
| /javascript-interview-questions | 4:34:49 PM | Temporary processing error |
| /blog/javascript/javascript-closures-interview | 4:35:29 PM | No referring sitemap detected |
| /react-polyfill-questions/usestate | 4:36:09 PM | No referring sitemap detected |

Check the next sitemap read and compare the crawled HTML to the current pages before making more changes. The reports do not explain Google's selection decision.

## Signup and referrals

The desktop Google popup used jsprep-pro.firebaseapp.com and returned an existing account to /sprint. The authenticated route also redirected at 709 CSS pixels. The browser did not honor a 390-pixel override. No fresh Google account, physical phone or actual embedded app was tested.

The live bundle includes the Sprint, prediction and polyfill signup prompts. Google is the sole provider. Blocked popups trigger retry, external-browser copy guidance and guest practice. There is no independent email or same-tab sign-in path. The clipboard fallback handles a false return from execCommand but does not catch an exception from that call.

The public bundle includes seven named apps plus an Android WebView marker. A component simulation recognized LinkedInApp, TikTok, BytedanceWebview and Android wv. Standalone Twitter, Gmail, GSA and musical_ly markers fell through to Google. Mobile Safari and Android Chrome also offered Google as expected.

| Simulated route | Working local storage | Disabled storage |
|---|---|---|
| /?ref=ABCD1234 then /auth?next=/sprint | Copied invite and destination | Copied destination only |
| /auth?ref=ABCD1234&next=/sprint | Copied both | Copied both |

The simulation used the actual referral storage helper and mocked clipboard and auth. A copied code does not prove reward attribution. The claim reads local storage. Carry the validated code in the invite CTA, keep it through the browser handoff and test claiming in a clean browser with a new account.

## Measurement

[GA4](https://analytics.google.com/analytics/web/?pli=1#/a386363868p526878762/reports/intelligenthome) Realtime showed the auth and Sprint views, one button_click, one sign_in_started and one login. This QA login should be excluded from manual conversion analysis. The sign_up key event and event-scoped code and practice_surface dimensions are configured. The November 24–December 18 event report showed four logins, two sign_in_failed, eight in_app_browser_seen and no sign_up. No historical failure codes were recovered.

[Jsprep Homepage](https://clarity.microsoft.com/projects/view/w7h3v1974q/dashboard) matches the deployment. The other project named jsprep.pro showed setup instructions. The active project's three-day view showed 20 sessions and 19 excluded bots. Today's standard view showed /auth and button_click but no sign_in_started or login at check time. Recheck after processing before diagnosing event loss. Do not switch project IDs based on the name alone.

The next end-to-end test needs a designated new account on desktop and mobile. Compare Firebase creation, profile write, invitation claim, GA4 sign_up, Clarity events and the final return path. Test both cancellation and popup blocking in actual embedded browsers.
