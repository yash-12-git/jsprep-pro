const test = require("node:test");
const assert = require("node:assert/strict");
const { initializeApp, deleteApp } = require("firebase/app");
const load = require("./load.cjs");

test("static catalog reads use HTTPS RunQuery with published filters and real cursors", async (t) => {
  const app = initializeApp({ projectId: "demo-catalog" }, "build-test");
  t.after(() => deleteApp(app));
  const mocks = {
    "@/lib/firebase": { __esModule: true, default: app },
    "@/lib/contentCache": {},
    "./userProgress": {},
    "firebase/firestore": {},
  };
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.match(
      String(url),
      /^https:\/\/firestore\.googleapis\.com\/.*\/documents:runQuery$/,
    );
    const { structuredQuery } = JSON.parse(options.body);
    calls.push(structuredQuery);
    const name = structuredQuery.from[0].collectionId;
    const docs = [1, 2].map((order) => ({
      document: {
        name:
          "projects/demo-catalog/databases/(default)/documents/" +
          name +
          "/" +
          order,
        fields: {
          order: { integerValue: String(order) },
          slug: { stringValue: "example" },
        },
        createTime: "2026-01-01T00:00:00Z",
        updateTime: "2026-01-01T00:00:00Z",
      },
    }));
    return Response.json(docs);
  });

  const questions = load("lib/questions.ts", mocks);
  const page = await questions.getQuestions({ pageSize: 1 });
  assert.equal(page.hasMore, true);
  assert.equal(page.questions[0].id, "1");
  await questions.getQuestions({ pageSize: 1, after: page.lastDoc });
  assert.equal(calls[1].startAt.before, false);
  assert.equal(calls[1].startAt.values[0].integerValue, "1");
  await load("lib/topics.ts", mocks).getPublishedTopics();
  await load("lib/blogPosts.ts", mocks).getPublishedBlogPosts();
  assert.deepEqual(
    calls.map((q) => q.from[0].collectionId),
    ["questions", "questions", "topics", "blog_posts"],
  );
  for (const q of calls) {
    assert.equal(q.where.fieldFilter.field.fieldPath, "status");
    assert.equal(q.where.fieldFilter.value.stringValue, "published");
  }
});

test("a failed catalog read rejects instead of returning an empty build", async () => {
  const questions = load("lib/questions.ts", {
    "@/lib/firebase": {},
    "@/lib/contentCache": {},
    "./userProgress": {},
    "firebase/firestore": {},
    "@/lib/contentReads": {
      contentCollection: () => null,
      query: () => null,
      where: () => null,
      getDocs: async () => {
        throw new Error("offline");
      },
    },
  });
  await assert.rejects(questions.getPublishedQuestionSlugs(), /offline/);
});
