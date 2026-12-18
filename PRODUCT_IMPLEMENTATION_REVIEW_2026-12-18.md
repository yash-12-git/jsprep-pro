# JSPrep Pro product and implementation review

18 December 2026 · [Production](https://jsprep.pro/) · Local revision `f6cbbad`

**Prioritize trustworthy grading and accurate track availability before adding another practice mode.** A candidate can submit the reference output verbatim, receive a wrong answer, and be told to study a concept they understood. Another can receive an “Interview ready” label without practicing the selected subject. These failures affect the central reason to return.

The strongest experience is the [React polyfill library](https://jsprep.pro/react-polyfill-questions). A visitor can start without an account, see specific requirements, edit working scaffolding and get test-by-test feedback. Make the first Sprint similarly useful before asking for registration.

## Evidence and scope

- **Live** means observed as a guest. I checked all four track homepages, completed JavaScript and System Design warmups, visited System Design Output Quiz, ran the React useState starter, and followed pricing to the homepage offer. I tested the JavaScript Sprint at 375 × 812. Track selection matters when reproducing these links.
- **Local** means reproduced with the checked-out TypeScript logic and fixtures. The local catalog is a sample, not a production prevalence estimate. The deployment revision was not verified.
- **Code** means traced in source. I did not sign in, contact customers, use privileged production data, run a transaction, simulate a live outage, or verify paid accounts. No production build, field performance measurements, accessibility conformance audit or conversion analysis was performed.
- P1 marks incorrect outcomes, unavailable core experiences or lost user effort. P2 marks important clarity, accessibility and reliability issues. Effort estimates assume one engineer, with S under one day, M one to three days and L several days including migration or integration tests.

## P1 findings

### 1. Correct output predictions can fail · Live + local · S

In the [JavaScript Sprint](https://jsprep.pro/sprint) question “Class method loses this when destructured”, the second invocation explicitly restores the receiver with `.call(g)`. I entered the following output and the result showed the same expected text.

```text
Hi, Alice
Hi, Alice
```

The app marked it wrong, awarded 3 instead of 10 and listed ‘this’ Binding under Focus On. In `src/app/sprint/components/OutputSprintCard.tsx:232–239`, only the learner's input has every whitespace run converted to a newline. The standalone quiz uses different matching rules in `src/components/ui/QuestionCards/OutputCard.tsx:173–182`.

I passed each local answer as both inputs to the Sprint comparison. **15 of 48 React fixtures and 2 of 15 TypeScript fixtures failed.** The affected IDs were 3001, 3003, 3010, 3018, 3023, 3025, 3026, 3028, 3030, 3037, 3038, 3041, 3042, 3043, 3048, 5013 and 5015 in `src/data/{outputQuestions,typescriptOutputQuestions}.ts`.

Extract a shared matcher. Normalize line endings symmetrically, preserve meaningful spaces and case, and explicitly document acceptable alternatives for errors and arrays. Test every stored answer against itself, plus CRLF, changed case, reordered lines, missing spaces and commas inside values. Require zero false negatives on the fixtures.

### 2. Empty tracks advertise unavailable exercises · Live + code · S

Switch the [homepage](https://jsprep.pro/) track, then inspect the practice cards.

| Track | Headline total | Concepts | Output | Debug | Polyfill |
|---|---:|---:|---:|---:|---:|
| JavaScript | 256 | 93 | 110 | 28 | 25 |
| React | 156 | 59 | 50 | 22 | 25 |
| TypeScript | 57 | 30 | 15 | 12 | 60 |
| System Design | 59 | 59 | 60 | 60 | 60 |

These are displayed counts. System Design [Output Quiz](https://jsprep.pro/output-quiz) actually showed 0/0 solved and zero questions. `src/app/HomePageClient.tsx:261–295` replaces zero with 60 or 90 and always reports four modes. `src/app/page.tsx:161–169` converts read failures to zero.

Use a single availability model across homepage, navigation, practice pages and Sprint. Hide empty modes, offer the nearest populated mode on direct entry, and distinguish failed loads with Retry. Assert that displayed counts sum to the total and each visible mode opens a populated list. Include an error fixture as well as a real zero.

### 3. A five-question System Design Sprint serves three questions · Live + code · M

Select System Design, choose Try the Sprint, and start five questions. The first screen reads Q1 / 3. All three were theory. Skipping through showed 3 questions and 0/50. Even with grading available, three correct answers can earn only 30 points. The lobby and share text also call this a JavaScript Sprint.

`src/app/sprint/SprintClient.tsx:101–116,212–239` reserves one output and one debug slot without backfilling missing pools, then calculates the maximum from the requested count. `src/app/sprint/page.tsx` silently substitutes empty arrays on failed reads. The lobby and results hardcode JavaScript in `SprintLobby.tsx:315` and `SprintResults.tsx:390–391`.

Build the eligible pool before advertising a length. Backfill without duplicates and label theory-only rounds accurately. If there are insufficient eligible questions, offer a shorter round or explain the prerequisite. Base maximum points on delivered questions less unscored items. Keep timeout omissions distinct from unavailable inventory. Carry the track through results, saved history and sharing. Test every track × length × tier with complete, partial and empty pools.

### 4. Guests learn about grading limits after writing · Live + code · M

The warmup prominently promises AI scoring. The guide below mentions three free account scorings. In the actual round I wrote a Shadow DOM explanation, submitted it, then saw an account requirement and could only continue without a score or leave to register. The exclusion from points worked. Three of five standard warmup slots are theory, and System Design supplied only theory.

`TheorySprintCard.tsx:389–449,633–652` handles the blocked response after submission. The sign-in link returns to the Sprint route, while active questions, answers and time are in component state. `src/lib/sprintHistory.ts` holds only a finished summary.

Show grading availability before starting and beside the answer field. Offer a reference answer with a self-assessment rubric for guests, clearly distinguished from AI results. Preserve the current round and draft through sign-in. Verify a guest and a free user with no credits can finish with useful feedback, including on a theory-only track.

### 5. Readiness can credit the wrong track · Local + code · L

Using the actual `modeProgress` and `computeReadiness` functions with 59 theory questions, zero other modes, 30 unrelated JavaScript mastery IDs and empty histories produced **100, Interview ready**. No System Design work was supplied. Even within a track, coverage alone can yield the strongest label because half coverage earns full credit and missing components are reweighted.

- `src/hooks/useQuestions.ts:125–138,244–249` loads account-wide mastery. `src/lib/questionTotals.ts:10–31` supplies track-specific totals but omits theory IDs. `src/lib/readiness.ts:80–107` counts mastery by array length. `src/app/dashboard/components/HomeClient.tsx:295–315` uses the uncapped length for theory percentage.
- `src/hooks/useReadiness.ts:54–99` blends account history with current-track coverage. `src/lib/{sprintHistory,readinessHistory}.ts` lack a track field on saved results and snapshots.

Intersect mastery with published theory IDs just as solved exercises are intersected. Scope history and trends to the selected track, retain older unclassified records in an overall view, and label coverage-only estimates provisional. Test switching tracks with 30 unrelated IDs, a retired question, a deliberately partial history read and no scored work. Require zero transferred coverage, no false trend and no percentage above 100.

### 6. A failed AI request can consume the only trial · Code · M

`src/app/api/ai/route.ts:129–152,379–395` consumes quota before the model call. `src/lib/aiAccess.ts:144–174` persists trial start, lifetime counts and study-plan time. There is no compensating update on provider failure. A failed mock opening can leave the next opening blocked even though the candidate received no question. See `src/app/mock-interview/MockInterviewClient.tsx:570–590`.

Separate request rate limits from delivered benefits. Reserve the trial atomically, finalize on usable output, and release failed reservations with an idempotent request ID and expiry. Test failed opening followed by retry, duplicate submissions, invalid output and one successful opening followed by another attempt.

### 7. Progress can appear saved and later disappear · Code · M

`src/lib/questions.ts:328–353` patches the cache immediately, waits 600 ms before writing, then silently drops errors. `src/hooks/useQuestions.ts:162–212` updates mastery and awards XP separately. Closing a page quickly or a failed write can leave points and mastery inconsistent. A new bookmark also queues a default attempted status that can overwrite a faster successful solve in `markSolved`.

Send discrete actions immediately, serialize updates per question, avoid writing unrelated defaults over newer data and surface retryable failures. Tie XP to a confirmed transition. Test bookmark then solve within 600 ms, reload immediately after mastering, offline recovery and a rejected write. Compare refreshed state and XP.

## P2 findings and improvements

| Finding | Evidence | Recommended change and acceptance test |
|---|---|---|
| Scorecard uses different denominators | Live result showed 13/40 points, 50% accuracy and 1/4 correct. One correct, one wrong, two skipped and one unscored. `SprintClient.tsx:217–228` excludes skips from accuracy, `SprintResults.tsx:108–119,385–391` includes them elsewhere. | Show “1 of 2 attempted correct”, two skips and one unscored. Use the same summary for category rows, saved data, share text and image. Show completion beside any grade. |
| Empty rounds offer an impossible save | Live all-skip round showed D, Share and Save my result. `SprintClient.tsx:263` returns before saving, while `SprintResults.tsx:748–752` only suppresses grades if an answer was unscored. | For zero attempts show a restart screen, no save or share, and a distinct analytics outcome. Test timeout before Q1 and all-skipped rounds. |
| Revealing earns attempt points | `OutputSprintCard.tsx:334–336` maps reveal to attempted even with no prediction. | Record revealed separately, award no attempt points and exclude it from attempted accuracy. |
| An answer can vanish at timeout | Results are recorded on Next, after checking or grading. `SprintClient.tsx:283–312` finishes with only committed results. `SprintHUD.tsx:125–132` counts ticks while elapsed time uses wall time. | Commit once at grading, advance separately, and derive remaining time from a deadline. Test expiry while viewing correct feedback, slow AI and background tabs. |
| Challenge options are mouse-only | In the mobile accessibility tree lengths appeared as generic text. `SprintLobby.tsx:373–398` attaches clicks to divs. | Use native buttons or a radio group, expose selection and lock reason, and verify keyboard-only selection and focus after advancing. |
| Upgrade intent gets lost | Live [Pricing](https://jsprep.pro/pricing) → Get started → homepage pricing → Start with Pro links to bare /auth. `src/components/home/ProCTA.tsx:51–57` and `src/app/auth/page.tsx:55–56` default to dashboard. The secondary Sprint CTA also sends guests to auth at `HomePageClient.tsx:422`. | Put the plan CTA directly on Pricing, preserve the selected plan through sign-in and return to explicit checkout confirmation. Send both warmup CTAs to Sprint. Verify the return destination without initiating a charge. |
| Offer language varies | Homepage AI coach marks Revision Cards Pro while Free includes them. Pricing mentions fair-use limits below “unlimited” mocks. `src/lib/aiAccess.ts:21–27,95–100` caps Pro at 300 shared AI requests/day and free scoring at three lifetime uses. | Render plan labels from one entitlement table. Show limits beside the feature and remaining uses before starting. |
| Weak-area follow-up loses context | `SprintResults.tsx:1067` links to /dashboard without a category or question. The live breakdown lists mode, category and points. | Offer a direct retry of missed questions and one new exercise in the weakest measured category. Test that the right track and question survive authentication. |

## Engineering and product roadmap

1. **First release** — Fix the matcher and inventory, correct maximum points, handle zero attempts and disclose grading availability. Use one summary function for all result formats. Add fixture checks to pull requests.
2. **Next release** — Correct track-specific progress and historical comparisons, make trial retries safe, and reconcile progress writes. Test with synthetic free and Pro accounts and a test payment environment, including cancellation at period end, failed verification and refresh after activation.
3. **Then improve return visits** — Turn a missed question into a focused drill and schedule a fresh retest. Measure improvement on unseen examples. In the React useState starter, 0/7 was expected but the first error mentioned an internal render helper. Show “Expected [state, setState] and received undefined” first, with the raw error expandable.
4. **Measure page cost before optimizing** — `src/app/sprint/page.tsx` passes up to 300 questions per type to the client even for a five-question round. The homepage requests four lists per track for counts. Caching helps repeat reads. Measure cold and warm transfer size, mobile start latency and reads per session. Consider a cached count summary and sampling only the selected round if the measurements justify it.
5. **Protect discovery** — Keep the direct JavaScript and React exercise pages and sitemap coverage. Match the Sprint title and share destination to the track. Check public exercise links, canonical URLs and available question counts on each content release.

### How to tell whether the fixes work

The repository already has funnel events in `src/lib/analytics.ts`. Extend them with track, tier, requested and delivered counts, attempted, skipped, unscored and completion reason. Keep answers and source code out of analytics.

| Decision | Metric |
|---|---|
| Does a guest get value? | Unique guest starters receiving at least one graded answer or rubric comparison ÷ unique guest starters, by track |
| Can users trust the result? | Reference-answer mismatches and impossible maximum scores in CI, both targeted at zero |
| Do recommendations help? | Missed-question sessions followed by a relevant drill within 24 hours, then accuracy on a new same-topic item within seven days |
| Does sign-in preserve intent? | Pro CTA clicks followed by plan confirmation, checkout start and verified purchase, split by initial sign-in state |
| Are free benefits delivered? | Trial reservations without usable feedback or restored credit after the retry window |

Collect a baseline before claiming uplift. The current `sprint_completed` event fires even for zero attempts, so separate these before comparing activation.

## Verification record

| Check | Result |
|---|---|
| `node_modules/.bin/tsc --noEmit --incremental false` | Passed on Node 20.20.2 |
| `node_modules/.bin/eslint src --ext .ts,.tsx` | 0 errors, 4 warnings. Missing effect dependencies in admin blog, questions and topics, plus font placement in layout. |
| `node scripts/polyfill/validate.mjs` | 50 reference solutions passed, starters failed as expected, 160 known-wrong implementations caught. Local sources only. |
| Ad hoc Sprint comparator and readiness probes | Reproduced findings 1 and 5. Inputs and fixture IDs are recorded above. |
| Automated coverage | No root test script. The polyfill validator is separate. Add scoring, inventory, readiness and trial tests alongside it in CI. |

The earlier November audit is still available in [PRODUCT_AND_CODEBASE_AUDIT.md](PRODUCT_AND_CODEBASE_AUDIT.md). This review uses fresh observations and does not carry forward its traffic, billing or database assumptions.
