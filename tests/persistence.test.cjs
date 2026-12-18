const { test } = require("node:test");
const assert = require("node:assert/strict");
const load = require("./load.cjs");

function progressStore(t) {
  const data = {};
  const xp = { xp: 0, weeklyXp: 0, masteredCount: 0 };
  let offline = false;
  const firestore = {
    doc: (_, ...path) => path.join("/"),
    increment: (n) => n,
    async runTransaction(_, fn) {
      if (offline) throw Error("offline");
      return fn({
        get: async (key) => ({ data: () => data[key] }),
        set: (key, patch) => {
          data[key] = { ...data[key], ...patch };
        },
        update: (_, changes) => {
          for (const k of Object.keys(xp)) xp[k] += changes[k];
        },
      });
    },
  };
  global.window = new EventTarget();
  global.localStorage = Object.create({
    setItem(k, v) {
      this[k] = v;
    },
    getItem(k) {
      return this[k];
    },
    removeItem(k) {
      delete this[k];
    },
  });
  t.after(() => {
    delete global.window;
    delete global.localStorage;
  });
  const reload = () =>
    load("lib/questions.ts", {
      "firebase/firestore": firestore,
      "@/lib/firebase": {},
      "@/lib/contentCache": {},
      "./userProgress": {
        getMondayISO: () => "2026-12-14",
        XP: { MASTER_QUESTION: 10, SOLVE_OUTPUT: 8 },
      },
    });
  return {
    reload,
    data,
    xp,
    offline: (value) => {
      offline = value;
    },
  };
}

test("rapid bookmark and solve preserve both changes and award XP only once", async (t) => {
  const store = progressStore(t);
  const { saveProgress } = store.reload();
  await Promise.all([
    saveProgress("alice", "q", { isBookmarked: true }),
    saveProgress("alice", "q", { status: "solved" }),
  ]);
  await saveProgress("alice", "q", { status: "solved" });
  await saveProgress("alice", "q", { status: "revealed" });
  const q = store.data["users/alice/progress/q"];
  assert.equal(q.isBookmarked, true);
  assert.equal(q.status, "solved");
  assert.deepEqual(store.xp, { xp: 8, weeklyXp: 8, masteredCount: 0 });
});

test("offline mastery survives reload, retries only for the right account and never duplicates XP", async (t) => {
  const store = progressStore(t);
  const original = store.reload();
  store.offline(true);
  t.mock.method(console, "error", () => {});
  await original.saveProgress("alice", "q", { status: "mastered" });
  assert.equal(original.unsavedCount("alice"), 1);
  assert.equal(store.xp.xp, 0);
  const restored = store.reload();
  store.offline(false);
  await restored.retryProgress("bob");
  assert.equal(store.xp.xp, 0);
  await restored.retryProgress("alice");
  assert.equal(restored.unsavedCount("alice"), 0);
  await restored.saveProgress("alice", "q", { isBookmarked: true });
  await restored.saveProgress("alice", "q", { status: "mastered" });
  assert.deepEqual(store.xp, { xp: 10, weeklyXp: 10, masteredCount: 1 });
  assert.equal(store.data["users/alice/progress/q"].status, "mastered");
  assert.equal(Object.keys(localStorage).length, 0);
});

test("history pagination excludes other tracks and unclassified legacy rows before limiting", async () => {
  const rows = [...Array(12), "react", "javascript", "react"].map(
    (track, i) => ({ i, data: () => ({ track }) }),
  );
  const { recentDocs } = load("lib/trackHistory.ts", {
    "firebase/firestore": {
      query: (...args) => args,
      orderBy: () => null,
      limit: (n) => n,
      startAfter: (d) => d.i + 1,
      getDocs: async (args) => {
        const from = args.length === 4 ? args[2] : 0;
        const docs = rows.slice(from, from + args.at(-1));
        return { docs, size: docs.length };
      },
    },
  });
  assert.deepEqual(
    (await recentDocs({}, "createdAt", 2, "react")).map((d) => d.i),
    [12, 14],
  );
  assert.deepEqual(
    (await recentDocs({}, "createdAt", 2)).map((d) => d.i),
    [0, 1],
  );
});

test("an AI provider failure releases the opening reservation, a valid response commits it", async () => {
  const actions = [];
  let fail = true;
  const { POST } = load("app/api/ai/route.ts", {
    "next/server": { NextResponse: Response },
    "@/lib/embeddings": {},
    "@/lib/cachedQueries": { getPublishedTopics: async () => [] },
    "@/lib/firebaseAdmin": {},
    "@/lib/getServerTrack": { getServerTrack: async () => "react" },
    "@/lib/mockInterviewOptions": { parseSetupConfig: (x) => x },
    "@/lib/mockInterviewPrompt": { buildPrompt: () => "" },
    "@/lib/studyPlanPrompt": {},
    "@/lib/aiAccess": {
      resolveAICaller: async () => ({ tier: "free", key: "alice" }),
      withFirestoreTimeout: async (p) => p,
      consumeAIQuota: async (_, type, opening, id) => {
        actions.push([type, opening, id]);
        return "ok";
      },
      settleQuota: async (_, id, success) => actions.push([id, success]),
    },
    "@/lib/groq": {
      GroqError: Error,
      callGroq: async () => (fail ? "  " : "What is a closure?"),
    },
  });
  const request = {
    json: async () => ({
      type: "mock",
      messages: [{ role: "user", content: "Begin" }],
      context: {},
    }),
  };
  assert.equal((await POST(request)).status, 503);
  fail = false;
  assert.equal((await POST(request)).status, 200);
  assert.equal(actions[0][1], true);
  assert.deepEqual(actions[1], [actions[0][2], false]);
  assert.deepEqual(actions[3], [actions[2][2], true]);
});
