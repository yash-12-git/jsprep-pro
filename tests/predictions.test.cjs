const test = require("node:test");
const assert = require("node:assert/strict");
const { JSDOM } = require("jsdom");
const load = require("./load.cjs");
const dom = new JSDOM("<!doctype html><body></body>", {
  url: "https://jsprep.pro",
});
global.window = dom.window;
global.document = dom.window.document;
global.navigator ??= dom.window.navigator;
global.IS_REACT_ACT_ENVIRONMENT = true;
const { act } = require("react");
const { createRoot } = require("react-dom/client");

const answers = [
  "1\n3\n2",
  "start\nend\npromise\ntimeout",
  "10",
  "1\n3\n2\n4",
  "1\n2\n4\n3",
  "Hi, Alice\nHi, Alice",
];
const outputs = answers.map((expectedOutput, i) => ({
  id: String(i),
  slug: "output-" + i,
  title: "Prediction " + i,
  code: "console.log(value)",
  type: "output",
  track: "javascript",
  category: i % 2 ? "Modern JS" : "Event Loop & Promises",
  difficulty: "core",
  answer: "**Explanation:** This is teaching prose.",
  expectedOutput,
}));
const debug = ["NaN comparison", "Loose equality", "Plus operator"].map(
  (title, i) => ({
    ...outputs[i],
    type: "debug",
    id: "d" + i,
    slug: "bug-" + i,
    title,
    expectedOutput: "fixed program",
  }),
);

async function mount(t, route, questions) {
  const page = load("app/" + route + "/page.tsx", {
    "next/link": require("./link.cjs"),
    "next/headers": { headers: async () => new Map() },
    "@/lib/cachedQueries": {
      getQuestions: async () => ({ questions }),
      getQuestionBySlug: async () => questions.at(-1),
    },
    "@/hooks/useAuth": { useAuth: () => ({ user: null }) },
    "@/lib/analytics": { track: () => {} },
    "../dashboard/components/SeoHeroCta": () => null,
    "@/components/ui/InlineEvaluater": () => null,
  });
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  t.after(async () => {
    await act(async () => root.unmount());
    container.remove();
  });
  const element = await page.default({
    params: Promise.resolve({ slug: questions.at(-1).slug }),
  });
  await act(async () => root.render(element));
  return container;
}
async function click(el) {
  assert.ok(el);
  await act(async () => el.click());
}
async function submit(article, value) {
  const area = article.querySelector("textarea");
  assert.ok(area);
  await act(async () => {
    Object.getOwnPropertyDescriptor(
      window.HTMLTextAreaElement.prototype,
      "value",
    ).set.call(area, value);
    area.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
  await click(
    [...article.querySelectorAll("button")].find((b) =>
      ["Check Answer", "Try Again"].includes(b.textContent.trim()),
    ),
  );
}
function cards(root) {
  return [...root.querySelectorAll("article")].filter((el) =>
    el.querySelector('[role="button"]'),
  );
}

test("each guest preview grades its actual output and reveals no explanation as the key", async (t) => {
  const page = await mount(t, "javascript-output-questions", outputs);
  const all = cards(page);
  assert.equal(all.length, 6);
  for (const [i, card] of all.entries()) {
    await click(card.querySelector('[role="button"]'));
    if (i === 5) {
      assert.equal(card.querySelector("textarea"), null);
      continue;
    }
    const q = outputs.find((q) => card.textContent.includes(q.title));
    await submit(card, q.expectedOutput);
    assert.match(card.textContent, /Correct/);
    assert.equal(card.querySelector('[data-track="continue_output_practice"]').getAttribute("href"),
      "/auth?next=%2Foutput-quiz");
    assert.equal(card.querySelectorAll("pre")[1].textContent, q.expectedOutput);
    assert.doesNotMatch(card.textContent, /teaching prose/);
  }
  assert.doesNotMatch(page.textContent, /5 tracked questions/);
});

test("tricky page separates all debug links and numbers the first five playable cards in display order", async (t) => {
  const page = await mount(t, "javascript-tricky-questions", [
    ...debug,
    ...outputs,
  ]);
  const all = cards(page);
  assert.equal(all.length, outputs.length);
  for (const q of debug)
    assert.equal(
      page.querySelector('a[href="/q/' + q.slug + '"]').textContent,
      q.title,
    );
  for (const [i, card] of all.entries()) {
    assert.ok(card.textContent.includes("#0" + (i + 1)));
    await click(card.querySelector('[role="button"]'));
    assert.equal(!!card.querySelector("textarea"), i < 5);
  }
  await submit(all[0], answers[0]);
  assert.match(all[0].textContent, /Correct/);
});

test("standalone class-method card rejects changed case and accepts exact multiline output", async (t) => {
  const page = await mount(t, "q/[slug]", outputs);
  const card = cards(page)[0];
  assert.match(page.textContent, /6 output questions with instant feedback/);
  await submit(card, answers[5].toLowerCase());
  assert.match(card.textContent, /Not quite/);
  await submit(card, answers[5]);
  assert.match(card.textContent, /Correct/);
});
