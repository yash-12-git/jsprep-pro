const { test } = require("node:test");
const assert = require("node:assert/strict");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const load = require("./load.cjs");
const { matchesOutput } = load("lib/outputMatch.ts");
const { availableModes } = load("lib/practiceModes.ts");
const { buildMix, summarize, secondsLeft } = load("app/sprint/scoring.ts");
const { SPRINT_POINTS } = load("app/sprint/types.ts");
const { computeReadiness, modeProgress } = load("lib/readiness.ts");
const { reserve, settle, remainingUses, usableReply } =
  load("lib/allowances.ts");
const questions = (type, n) =>
  Array.from({ length: n }, (_, i) => ({ type, id: type + i }));
const outcomes = (...list) =>
  list.map((outcome, i) => ({
    outcome,
    points: SPRINT_POINTS[outcome],
    category: "topic" + i,
    type: "output",
    questionId: String(i),
  }));
const render = (component, props) =>
  renderToStaticMarkup(React.createElement(component, props));

test("every React and TypeScript reference output matches itself", () => {
  const fixtures = [
    ...load("data/outputQuestions.ts").outputQuestions,
    ...load("data/typescriptOutputQuestions.ts").typescriptOutputQuestions,
  ];
  assert.ok(fixtures.length >= 63);
  for (const q of fixtures)
    assert.ok(matchesOutput(q.answer, q.answer), String(q.id));
});

test("preserve case, order, spaces and literal commas, accept CRLF and exception names", () => {
  const expected = "Hi, Alice\nHi, Alice";
  assert.ok(matchesOutput("Hi, Alice\r\nHi, Alice\r\n", expected));
  for (const answer of [
    "hi, Alice\nHi, Alice",
    "Hi,Alice\nHi, Alice",
    "Hi, Alice,Hi, Alice",
    "",
  ]) {
    assert.equal(matchesOutput(answer, expected), false);
  }
  assert.equal(matchesOutput("2\n1", "1\n2"), false);
  assert.ok(matchesOutput("TypeError", "TypeError: Invalid method"));
  assert.equal(matchesOutput("undefined", "TypeError: Invalid method"), false);
});

for (const [name, counts] of Object.entries({
  javascript: [93, 110, 28, 25],
  react: [59, 50, 22, 25],
  typescript: [30, 15, 12, 0],
  "system-design": [59, 0, 0, 0],
})) {
  test(name + " has no invented practice modes or missing sprint slots", () => {
    const [theory, output, debug, polyfill] = counts;
    const inventory = { theory, output, debug, polyfill };
    const modes = availableModes(inventory);
    assert.deepEqual(
      modes.map((m) => m.type),
      Object.keys(inventory).filter((k) => inventory[k]),
    );
    for (const n of [5, 10, 15, 20]) {
      const mix = buildMix(
        questions("theory", theory),
        questions("output", output),
        questions("debug", debug),
        n,
      );
      assert.equal(new Set(mix.map((q) => q.id)).size, n);
      assert.equal(mix.length, n);
      assert.equal(
        summarize(outcomes(...mix.map(() => "correct"))).maxScore,
        n * 10,
      );
    }
  });
}

test("partial pools backfill without duplicates, empty banks cannot invent questions", () => {
  const pool = questions("debug", 4);
  assert.equal(buildMix([], [pool[0]], pool, 5).length, 4);
  assert.deepEqual(buildMix([], [], [], 5), []);
});

test("audit scorecard counts only attempted answers for accuracy and category insights", () => {
  const result = summarize(
    outcomes("correct", "attempted", "unscored", "skipped", "skipped"),
  );
  assert.deepEqual(result, {
    attempted: 2,
    accuracy: 50,
    score: 13,
    maxScore: 40,
    strengths: ["topic0"],
    weakAreas: ["topic1"],
  });
});

test("deadline accounts for background time and reveal never earns credit", () => {
  assert.equal(secondsLeft(300000, 239300), 61);
  assert.equal(secondsLeft(300000, 410000), 0);
  const empty = summarize(
    outcomes("timeout", "revealed", "skipped", "unscored"),
  );
  assert.equal(empty.attempted, 0);
  assert.equal(empty.score, 0);
  assert.equal(empty.maxScore, 30);
});

test("theory mastery is intersected with published IDs and coverage alone is provisional", () => {
  const totals = {
    theoryIds: questions("system", 59).map((q) => q.id),
    theoryTotal: 59,
    outputIds: [],
    debugIds: [],
    polyfillIds: [],
    outputTotal: 0,
    debugTotal: 0,
    polyfillTotal: 0,
  };
  const readiness = (ids) =>
    computeReadiness({
      modes: modeProgress(totals, ids, []),
      sprintAccuracies: [],
      mockScores: [],
      realOutcomes: [],
    });
  assert.equal(readiness(questions("js", 30).map((q) => q.id)).score, 0);
  assert.match(readiness(totals.theoryIds).label, /Provisional/);
  assert.equal(
    modeProgress(totals, ["system1", "system1", "retired"], [])[0].done,
    1,
  );
});

const now = Date.parse("2026-12-18T10:00Z");
test("failed or abandoned mock openings release the trial, successful retries consume it once", () => {
  const first = reserve({}, "mock", true, "a", now);
  assert.equal(reserve(first, "mock", true, "b", now), "upgrade");
  assert.ok(reserve(first, "mock", true, "b", now + 121000).holds);
  const released = settle(first, "a", false, now);
  const next = reserve(released, "mock", true, "b", now);
  const done = settle(next, "b", true, now);
  assert.equal(settle(done, "b", true, now), null);
  assert.equal(reserve(done, "mock", true, "c", now), "upgrade");
  assert.equal(reserve(done, "mock", false, "turn", now), null);
});

test("parallel scoring reservations respect the last credit, failures do not spend it", () => {
  const data = { used_evaluate: 2 };
  Object.assign(data, reserve(data, "evaluate", false, "a", now));
  assert.equal(remainingUses(data, "evaluate", now), 0);
  assert.equal(reserve(data, "evaluate", false, "b", now), "upgrade");
  Object.assign(data, settle(data, "a", false, now));
  assert.equal(remainingUses(data, "evaluate", now), 1);
  Object.assign(data, reserve(data, "evaluate", false, "c", now));
  Object.assign(data, settle(data, "c", true, now));
  assert.equal(data.used_evaluate, 3);
});

test("invalid responses cannot use a weekly plan or scoring allowance", () => {
  assert.equal(usableReply("evaluate", '{"score":55}'), false);
  assert.equal(usableReply("debugcheck", "not json"), false);
  assert.equal(usableReply("studyplan", '{"dailyPlan":[]}'), false);
  assert.equal(usableReply("mock", "  "), false);
  const data = reserve({}, "studyplan", false, "a", now);
  assert.ok(
    reserve(settle(data, "a", false, now), "studyplan", false, "b", now).holds,
  );
  assert.equal(
    reserve(settle(data, "a", true, now), "studyplan", false, "b", now),
    "upgrade",
  );
});

const stubs = {
  "@/components/ui/EarnProOffer": () => null,
  "@/components/ui/PaywallBanner/page": () => null,
  "@/lib/rewardsClient": {},
  "@/lib/aiClient": {},
  "@/hooks/useDesktopAutoFocus": { useDesktopAutoFocus: () => null },
  "@/hooks/useAuth": { useAuth: () => ({}) },
  "@/hooks/useUpgrade": { useUpgrade: () => ({}) },
  "next/link": require("./link.cjs"),
};
const view = (name) =>
  load("app/sprint/components/" + name + ".tsx", stubs).default;
test("sprint sizes are keyboard buttons, locks are labelled, and the lobby reflects the track", () => {
  const lobby = view("SprintLobby");
  const html = render(lobby, { subject: "system-design", counts: [59, 0, 0] });
  assert.match(html, /System Design Interview Sprint/);
  assert.match(html, /<button[^>]*aria-pressed="true"/);
  assert.match(html, /Sign in/);
  assert.doesNotMatch(html, /Predict the console/);
  assert.match(
    render(lobby, { subject: "react", counts: [3, 0, 0] }),
    /Sprint unavailable/,
  );
});

test("guest can self-assess before sign-in and a restored draft is shown", () => {
  const card = view("TheorySprintCard");
  const props = {
    q: { title: "Closure", answer: "Lexical scope", difficulty: "core" },
    initialAnswer: "My draft",
  };
  const html = render(card, props);
  assert.match(html, /My draft/);
  assert.match(html, /Compare with reference/);
  assert.doesNotMatch(html, /Submit for AI/);
  assert.doesNotMatch(
    render(card, { ...props, signedIn: true, balance: 0 }),
    /Submit for AI/,
  );
});

test("zero attempts never show grade or save, partial rounds share the right track and totals", () => {
  const card = view("SprintResults");
  function result(results) {
    return render(card, {
      summary: {
        ...summarize(results),
        results,
        track: "react",
        timeUsedSecs: 20,
      },
    });
  }
  for (const outcome of ["skipped", "revealed", "timeout", "unscored"]) {
    const empty = result(outcomes(outcome));
    assert.match(empty, /No scored attempts/);
    assert.doesNotMatch(empty, /Save my result|Share your result/);
  }
  const partial = result(
    outcomes("correct", "skipped", "skipped", "skipped", "skipped"),
  );
  assert.match(partial, /Partial round/);
  assert.match(partial, /1 of 5 attempted/);
  assert.match(partial, /1\/1 attempted correct/);
  assert.doesNotMatch(
    decodeURIComponent(partial.replace(/%(?![0-9a-f]{2})/gi, "%25")),
    /Elite Performance|S-tier|Grade S|Grade: S/,
  );
  const complete = result(outcomes(...Array(5).fill("correct")));
  assert.match(complete, /Elite Performance/);
  assert.match(complete, /S-tier React interview performance/);
  const html = result(
    outcomes("correct", "attempted", "unscored", "skipped", "skipped"),
  );
  assert.match(html, /React Interview Sprint/);
  assert.match(html, /1\/2 attempted correct/);
  assert.match(html, /sprint\?track=react/);
  assert.match(html, /Retry missed questions/);
});

test("signed-out upgrade returns to explicit plan confirmation", () => {
  const cta = load("components/home/ProCTA.tsx", stubs).default;
  assert.match(render(cta), /\/auth\?next=%2Fpricing%23pro/);
});

test("timeout during feedback retains the checked answer once and counts unseen questions", () => {
  const { closeRound } = load("app/sprint/scoring.ts");
  const qs = questions("output", 5);
  const [pending] = outcomes("correct");
  pending.questionId = qs[0].id;
  for (const done of [[], [pending]]) {
    const results = closeRound(qs, done, pending);
    assert.equal(results.length, 5);
    assert.equal(summarize(results).score, 10);
    assert.equal(summarize(results).maxScore, 50);
    assert.equal(results.filter((r) => r.outcome === "timeout").length, 4);
  }
});

test("retry preserves missed questions and adds one unseen question in the weakest category", () => {
  const { reviewRound } = load("app/sprint/scoring.ts");
  const bank = ["A", "B", "C", "A", "B", "B"].map((category, id) => ({
    category,
    id: String(id),
  }));
  const missed = outcomes("correct", "attempted", "skipped").slice(1);
  assert.deepEqual(reviewRound(bank.slice(0, 3), missed, bank, "B"), [
    bank[1],
    bank[2],
    bank[4],
  ]);
});

test("System Design homepage advertises only its actual inventory and both Sprint links open practice", () => {
  const Home = load("app/HomePageClient.tsx", {
    ...stubs,
    "@/components/home/RoadmapBanner": { RoadmapBanner: () => null },
    "@/hooks/usePricing": {
      usePricing: () => ({ display: "199", symbol: "₹" }),
    },
    "@/contexts/TrackContext": { useTrack: () => ({ track: "system-design" }) },
    "@/styles/tokens": load("styles/tokens.ts"),
  }).default;
  const html = render(Home, {
    tracks: {
      "system-design": {
        theory: 59,
        debug: 0,
        output: 0,
        polyfill: 0,
        topics: [],
      },
    },
  });
  assert.match(html, /59 system design questions free/i);
  assert.match(html, /href="\/theory"/);
  assert.doesNotMatch(html, /href="\/(output-quiz|debug-lab|polyfill-lab)"/);
  assert.equal(html.match(/href="\/sprint"/g).length, 2);
});

test("a failed inventory read is never treated as an empty pool or a complete readiness input", async () => {
  const { getQuestionTotals } = load("lib/questionTotals.ts", {
    "@/lib/getServerTrack": { getServerTrack: async () => "react" },
    "@/lib/cachedQueries": {
      getQuestions: async ({ filters }) => {
        if (filters.type === "output") throw Error("offline");
        return { questions: [] };
      },
    },
  });
  await assert.rejects(getQuestionTotals(), /offline/);
});

test("free and Pro lobby default to ten with enough inventory and only Pro unlocks twenty", () => {
  const lobby = view("SprintLobby");
  for (const isPro of [false, true]) {
    const html = render(lobby, {
      subject: "react",
      counts: [59, 50, 22],
      uid: "alice",
      isPro,
      balance: 2,
    });
    assert.match(html, /Start 10-Question Sprint/);
    assert.match(html, /2 AI scores available now/);
    assert.equal(html.includes(">Pro</span>"), !isPro);
  }
});

test("Sprint feedback reports actual results and identifies only self-marked attempts", () => {
  const card = view("SprintResults");
  function show(results) {
    return render(card, {
      summary: {
        ...summarize(results),
        results,
        track: "system-design",
        timeUsedSecs: 40,
      },
    });
  }
  const round = outcomes("correct", "correct", "correct", "correct", "attempted")
    .map((r) => ({ ...r, type: "theory" }));
  const html = show(round);
  assert.match(html, /4 of 5 correct/);
  assert.doesNotMatch(html, /above average/i);
  assert.match(html, /5 of 5 attempted · Self-assessed/);
  assert.match(html, /5 questions · Self-assessed/);
  assert.doesNotMatch(show(round.map((r) => ({ ...r, aiScore: r.points }))), /self-assessed/i);
  const mixed = outcomes("correct", "correct", "skipped", "unscored");
  mixed[1].type = "debug";
  mixed[2].type = mixed[3].type = "theory";
  assert.match(show(mixed), /1 of 2 self-assessed/);
});
