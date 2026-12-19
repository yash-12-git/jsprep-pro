const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { renderToStaticMarkup } = require("react-dom/server");
const { createElement } = require("react");
const { parse } = require("next/dist/compiled/node-html-parser");
const load = require("./load.cjs");
const origin = "https://jsprep.pro";
const empty = async () => [];
const queries = {
  getPublishedTopics: empty,
  getPublishedBlogPosts: empty,
  getRelatedTopics: empty,
  getBlogPostsForTopic: empty,
  getQuestions: async () => ({ questions: [] }),
  getTopicBySlug: async (slug) => ({
    slug,
    title: "Example interview questions",
    description: "Short introduction",
    difficulty: "Advanced",
    category: "React",
    cheatSheet: [],
    interviewTips: [],
    mentalModel: "Analogy",
    status: "published",
  }),
  getBlogPostBySlug: async (slug) => ({
    slug,
    title: "Promises and async functions",
    excerpt: "An introduction",
    content: "Article body",
    status: "published",
  }),
};
const mocks = {
  "next/link": require("./link.cjs"),
  "next/headers": { headers: async () => new Map() },
  "@/lib/cachedQueries": queries,
  "@/components/home/ProCTA": () => null,
  "@/hooks/useAuth": { useAuth: () => ({ loading: true }) },
  "@/contexts/TrackContext": { useTrack: () => ({ track: "javascript" }) },
  "@/hooks/usePricing": { usePricing: () => ({ symbol: "₹", display: "199" }) },
  "@/components/content/DocRailSpy": () => null,
  "./TopicQuestionList": () => null,
  "@/components/seo/SEOPredictionCard": () => null,
  "../dashboard/components/SeoHeroCta": () => null,
  "@/components/ui/InlineEvaluater": () => null,
  "./SprintClient": () => null,
  "@/hooks/useRoadmapProgress": {
    useRoadmapProgress: () => ({
      isDayDone: () => false,
      getMonthStats: () => ({ pct: 0 }),
      globalStats: {},
    }),
  },
};
const normalize = (text) => text.replace(/\s+/g, " ").trim();
function visibleDom(element) {
  const root = parse(renderToStaticMarkup(element), {
    blockTextElements: { script: true, style: true },
  });
  const schema = root
    .querySelectorAll('script[type="application/ld+json"]')
    .map((el) => JSON.parse(el.rawText));
  for (const el of root.querySelectorAll(
    "style,script,[hidden],[aria-hidden=true],[inert],template",
  ))
    el.remove();
  for (const el of root.querySelectorAll("[style]")) {
    if (
      /(?:^|;)\s*(display:none|visibility:hidden|height:0(px)?|opacity:0)(;|$)/.test(
        el.getAttribute("style"),
      )
    )
      el.remove();
  }
  return { root, schema };
}
async function renderPage(file, path, count, params = {}, overrides = {}) {
  const page = load("app/" + file + "page.tsx", { ...mocks, ...overrides });
  const props = {
    params: Promise.resolve(params),
    searchParams: Promise.resolve(params),
  };
  const meta = page.metadata ?? (await page.generateMetadata(props));
  assert.equal(
    new URL(meta.alternates.canonical, origin).href,
    new URL(path, origin).href,
  );
  assert.ok((meta.title.absolute ?? meta.title).length > 4 && meta.description);
  assert.notEqual(meta.robots?.index, false);
  const { root, schema } = visibleDom(await page.default(props));
  assert.equal(root.querySelectorAll("h1").length, 1);
  assert.ok(normalize(root.querySelector("h1").text));
  const faqs = schema.filter((s) => s["@type"] === "FAQPage");
  assert.equal(faqs.length, count ? 1 : 0);
  const items = faqs[0]?.mainEntity ?? [];
  assert.equal(items.length, count);
  const text = normalize(root.text);
  for (const item of items) {
    for (const value of [item.name, item.acceptedAnswer.text])
      assert.ok(text.includes(normalize(value)), value);
  }
  return { root, schema, meta };
}
const tracks = ["javascript", "react", "typescript", "system-design"];
test("homepage and footer link to every hub before hydration", async () => {
  const { root, schema } = await renderPage("", "/", 4);
  for (const path of ["/javascript-interview-questions", "/blog/javascript/javascript-closures-interview",
    "/react-polyfill-questions/usestate"]) {
    assert.ok(root.querySelector('a[href="' + path + '"]'), path);
  }
  assert.ok(!schema.some((s) => s.offers));
  const price = normalize(root.querySelector("#pricing").text);
  assert.doesNotMatch(price, /feedback on every answer/i);
  assert.ok(
    price.includes(
      load("lib/allowances.ts").DAILY_AI_LIMITS.pro + " AI requests per day",
    ),
  );
  const footer = visibleDom(
    createElement(load("components/layout/SiteFooter.tsx", mocks).default),
  ).root;
  for (const t of tracks)
    for (const dom of [root, footer])
      assert.ok(dom.querySelector('a[href="/' + t + '-interview-questions"]'));
  for (let n = 1; n <= 4; n++)
    assert.ok(root.querySelector('a[href="/roadmap#month-' + n + '"]'));
});
test("roadmap has one accessible outline and four visible month targets", async () => {
  const { root, meta } = await renderPage("roadmap/", "/roadmap", 5);
  for (let n = 1; n <= 4; n++) {
    assert.equal(root.querySelectorAll("#month-" + n).length, 1);
    assert.ok(root.querySelector("h2#month-" + n).text.includes("Month " + n));
    assert.ok(root.querySelector('a[href="#month-' + n + '"]'));
  }
  assert.equal(root.querySelectorAll("details > summary").length, 21);
  for (const [task, slug] of [
    ["IndexedDB", "javascript-browser-apis-interview-questions"],
    ["State as snapshot", "react-usestate-interview-questions"],
    [
      "Add smooth search",
      "react-concurrent-rendering-react-18-interview-questions",
    ],
  ]) {
    const link = root.querySelectorAll("a").find((a) => a.text.includes(task));
    assert.equal(link?.getAttribute("href"), "/" + slug);
  }
  for (let n = 1; n <= 112; n++)
    assert.equal(
      root.querySelectorAll('[aria-label="Mark day ' + n + ' as complete"]')
        .length,
      1,
    );
  assert.equal(meta.openGraph.images[0], origin + "/share/roadmap/frontend");
});
for (const slug of [
  "javascript-closure-interview-questions",
  "react-usestate-interview-questions",
]) {
  test(
    slug + " gives an answer and verifiable example before the analogy",
    async () => {
      const { root, meta } = await renderPage("[topic]/", "/" + slug, 6, {
        topic: slug,
      });
      assert.ok(
        root.text.indexOf(root.querySelector("#answer-1").text) <
          root.text.indexOf("Analogy"),
      );
      const code = root.querySelector("#example code").text;
      assert.ok(
        root.querySelector("#expected-output") &&
          root.querySelector("#common-mistake") &&
          root.querySelector("#example a"),
      );
      if (slug.startsWith("javascript")) {
        const result = [];
        new Function("console", code)({ log: (v) => result.push(v) });
        assert.deepEqual(result, [1, 2]);
      }
      assert.equal(
        meta.openGraph.images[0].url,
        origin + "/" + slug + "/opengraph-image",
      );
      assert.equal(meta.twitter.images[0], meta.openGraph.images[0].url);
    },
  );
}
test("article FAQ and image match the rendered article", async () => {
  const slug = "javascript-promises-async-await";
  const { meta, schema } = await renderPage(
    "blog/[track]/[slug]/",
    "/blog/javascript/" + slug,
    5,
    { slug, track: "javascript" },
  );
  assert.equal(meta.openGraph.images[0].url, origin + "/share/blog/" + slug);
  assert.equal(
    schema.find((s) => s["@type"] === "Article").image,
    meta.openGraph.images[0].url,
  );
});
test("output question FAQ is readable", () =>
  renderPage(
    "javascript-output-questions/",
    "/javascript-output-questions",
    3,
  ));
test("Sprint query variants have one initial heading and share a canonical", async () => {
  for (const track of tracks)
    await renderPage("sprint/", "/sprint", 0, { track });
});
test("paid offer follows the billed price and currency, including fallback", async (t) => {
  const keys = ["RAZORPAY_PLAN_ID_INR", "RAZORPAY_PLAN_ID_USD"];
  const saved = keys.map((k) => process.env[k]);
  t.after(() =>
    keys.forEach((k, i) =>
      saved[i] === undefined
        ? delete process.env[k]
        : (process.env[k] = saved[i]),
    ),
  );
  process.env.RAZORPAY_PLAN_ID_INR = "in";
  for (const [country, usd, currency, price] of [
    ["IN", true, "INR", 199],
    ["US", true, "USD", 9.99],
    ["US", false, "INR", 199],
  ]) {
    process.env.RAZORPAY_PLAN_ID_USD = usd ? "us" : "";
    const { root, schema } = await renderPage(
      "pricing/",
      "/pricing",
      0,
      {},
      {
        "next/headers": {
          headers: async () => new Map([["x-vercel-ip-country", country]]),
        },
      },
    );
    const paid = schema.find((s) => s["@type"] === "SoftwareApplication")
      .offers[1];
    assert.equal(paid.price, price);
    assert.equal(paid.priceCurrency, currency);
    assert.ok(
      root
        .querySelector("#pro")
        .text.includes((currency === "INR" ? "₹" : "$") + price + "/mo"),
    );
  }
  assert.doesNotMatch(
    readFileSync("src/app/layout.tsx", "utf8"),
    /softwareSchema|SoftwareApplication/,
  );
});
test("machine summary follows the AI allowance and labels interactive tools", () => {
  const text = readFileSync("public/llms.txt", "utf8");
  assert.doesNotMatch(text, /unlimited|₹|\$\d/i);
  assert.ok(
    text.includes(
      load("lib/allowances.ts").DAILY_AI_LIMITS.pro + " requests per day",
    ),
  );
  const section = text
    .split("## Interactive tools (noindex)")[1]
    .split("##")[0];
  for (const tool of ["theory", "output-quiz", "debug-lab"])
    assert.ok(section.includes(origin + "/" + tool + ")"));
});
test("social image route serves real PNGs for public content only", async () => {
  const { GET } = load("app/share/[kind]/[slug]/route.ts", mocks);
  for (const kind of ["topic", "blog", "roadmap", "unknown"]) {
    const response =
      kind === "topic"
        ? await load("app/[topic]/opengraph-image.tsx", mocks).default({
            params: Promise.resolve({ topic: "guide" }),
          })
        : await GET(null, {
            params: Promise.resolve({ kind, slug: "frontend" }),
          });
    if (kind === "unknown") {
      assert.equal(response.status, 404);
      continue;
    }
    const png = Buffer.from(await response.arrayBuffer());
    assert.equal(response.headers.get("content-type"), "image/png");
    assert.equal(png.readUInt32BE(16), 1200);
    assert.equal(png.readUInt32BE(20), 630);
  }
});

test("category 301 is discoverable and its full answer survives in schema", async () => {
  const last = {
    id: "301",
    slug: "example",
    category: "Late topic",
    type: "theory",
    track: "javascript",
    title: "What is the late topic?",
    answer: "<p>" + "A complete sentence. ".repeat(20) + "Final sentence.</p>",
  };
  const cursor = { id: "300" };
  const { getPublishedTheory } = load("lib/cachedQueries.ts", {
    "next/cache": { unstable_cache: (fn) => fn },
    "@/lib/topics": {},
    "@/lib/blogPosts": {},
    "@/lib/questions": {
      getQuestions: async ({ after, filters, pageSize }) => {
        assert.deepEqual(filters, { status: "published", type: "theory" });
        assert.equal(pageSize, 300);
        if (!after)
          return {
            questions: Array.from({ length: 300 }, () => ({
              category: "Earlier",
              embedding: [2],
            })),
            hasMore: true,
            lastDoc: cursor,
          };
        assert.equal(after, cursor);
        return { questions: [last], hasMore: false };
      },
    },
  });
  const theory = await getPublishedTheory();
  assert.equal(theory.length, 301);
  assert.ok(!("embedding" in theory[0]));
  const overrides = { "@/lib/cachedQueries": { getPublishedTheory } };
  const category = load("app/questions/[slug]/page.tsx", {
    ...mocks,
    ...overrides,
  });
  assert.ok(
    (await category.generateStaticParams()).some(
      (p) => p.slug === "late-topic",
    ),
  );
  const { schema } = await renderPage(
    "questions/[slug]/",
    "/questions/late-topic",
    1,
    { slug: "late-topic" },
    overrides,
  );
  assert.match(schema[0].mainEntity[0].acceptedAnswer.text, /Final sentence.$/);
  const topics = [],
    posts = [];
  const sitemap = load("app/sitemap.ts", {
    "@/lib/cachedQueries": {
      getPublishedTheory,
      getPublishedTopics: async () => topics,
      getPublishedBlogPosts: async () => posts,
    },
    "@/data/polyfillPageSlugs.json": {},
    "@/data/reactPolyfillPageSlugs.json": {},
    "@/lib/publicPolyfills": { getPublicPolyfills: empty },
  }).default;
  const first = await sitemap();
  assert.ok(first.some((p) => p.url === origin + "/questions/late-topic"));
  assert.equal(new Set(first.map((p) => p.url)).size, first.length);
  assert.ok(first.every((p) => !p.url.includes("/q/")));
  assert.equal(first.find(p => p.url === origin + "/roadmap").lastModified, undefined);
  assert.equal(first.find(p => p.url === origin + "/javascript-interview-questions").lastModified,
    "2026-12-19T00:00:00.000Z");
  topics.push({ slug: "published-topic", updatedAt: "2026-06-01" });
  posts.push(
    {
      slug: "new-post",
      track: "typescript",
      publishedAt: "2026-04-10",
      modifiedAt: "2026-06-02",
    },
    { slug: "undated", publishedAt: "invalid" },
  );
  const second = await sitemap();
  assert.equal(second.length, first.length + 3);
  const byPath = (path) => second.find((p) => p.url === origin + path);
  assert.equal(
    byPath("/published-topic").lastModified,
    "2026-06-01T00:00:00.000Z",
  );
  assert.equal(
    byPath("/blog/typescript/new-post").lastModified,
    "2026-06-02T00:00:00.000Z",
  );
  assert.ok(!("lastModified" in byPath("/blog/javascript/undated")));
});

test("hub groups retain practice and add published topic and category links", async () => {
  const example = {
    id: "1",
    slug: "example",
    category: "Core JS",
    track: "javascript",
    title: "What is a closure?",
    type: "theory",
    topicSlug: "guide",
  };
  const overrides = {
    ...mocks,
    "@/lib/cachedQueries": {
      getQuestions: async ({ filters }) => ({
        questions: filters.type === "theory" ? [example] : [],
      }),
      getPublishedTopics: async () => [
        { slug: "guide", title: "Closures explained" },
      ],
      getQuestionBySlug: async () => example,
    },
  };
  const list = load(
    "app/javascript-interview-questions/QuestionList.tsx",
    overrides,
  );
  const { root } = visibleDom(
    await list.default({ forcedTrack: "javascript" }),
  );
  for (const path of ["/q/example", "/guide", "/questions/core-js"])
    assert.ok(root.querySelector('a[href="' + path + '"]'));
  const question = load("app/q/[slug]/page.tsx", overrides);
  const meta = await question.generateMetadata({
    params: Promise.resolve({ slug: example.slug }),
  });
  assert.equal(meta.robots.index, false);
  assert.equal(meta.robots.follow, true);
});

test("deployment check detects a published link missing from the sitemap", async () => {
  const check = require("../scripts/check-search.cjs");
  const paths = tracks.flatMap((t) => ["/blog/" + t, "/topics/" + t]);
  const request = async (url) => {
    const path = url.pathname;
    if (path === "/sitemap.xml")
      return new Response(
        "<urlset>" +
          paths
            .map((p) => "<url><loc>" + origin + p + "</loc></url>")
            .join("") +
          "</urlset>",
      );
    return new Response(
      '<title>Guide</title><meta name="description" content="Guide overview"><link rel="canonical" href="' +
        origin +
        path +
        '"><h1>Guide</h1><a class="topic-row" href="/new">New guide</a><div class="post-row__title"><a href="/new">New post</a></div>',
    );
  };
  await assert.rejects(
    check(origin, [], request),
    /Missing from sitemap .*new/,
  );
  paths.push("/new");
  assert.equal(await check(origin, [], request), 9);
  for (const [from, to, message] of [
    ["Guide overview", "An unfinished summary…", /Truncated description/],
    ["<title>Guide", "<title>Guide (With Examples… — JSPrep Pro", /Truncated title/],
    ["Guide overview", "a".repeat(161), /Description exceeds 160/],
    ["<title>Guide", "<title>" + "a".repeat(71), /Title exceeds 70/],
  ]) {
    const invalidPage = async (url) =>
      new Response((await (await request(url)).text()).replace(from, to));
    await assert.rejects(check(origin, [], invalidPage), message);
  }
  paths.push("/new");
  await assert.rejects(check(origin, [], request), /Duplicate sitemap/);
});

test("FAQ and rendered code preserve comparisons, entities and literal JSX headings", async () => {
  const samples = [
    "for (let i = 0; i < 100; i++) { if (i > 0) log(i); }",
    'const el = <h1 className="title">Hello {name}</h1>;',
    "const next = n => n < 1 ? 1 : n * next(n - 1);",
    "setState<User>(a < b && b > c);",
  ];
  const getPublishedTheory = async () =>
    samples.map((code, i) => ({
      id: String(i),
      slug: "example-" + i,
      title: "What happens in example " + i + "?",
      category: "Core JS",
      track: "javascript",
      type: "theory",
      difficulty: "core",
      answer:
        "<h1>Example</h1><pre><code>" + code + "</code></pre><p>A &amp; B</p>",
    }));
  const page = load("app/questions/[slug]/page.tsx", {
    ...mocks,
    "@/lib/cachedQueries": { getPublishedTheory },
  });
  const { root, schema } = visibleDom(
    await page.default({ params: Promise.resolve({ slug: "core-js" }) }),
  );
  assert.equal(root.querySelectorAll("h1").length, 1);
  const items = schema.find((s) => s["@type"] === "FAQPage").mainEntity;
  const articles = root.querySelectorAll("article");
  samples.forEach((sample, i) => {
    assert.equal(articles[i].querySelector("pre code").text, sample);
    assert.equal(
      normalize(items[i].acceptedAnswer.text),
      "Example " + sample + " A & B",
    );
  });
});

test("blog search summaries stay concise across search and social metadata", async () => {
  const { blogDescriptions } = load("data/seo/blogDescriptions.ts");
  const summaries = Object.values(blogDescriptions);
  assert.equal(new Set(summaries).size, summaries.length);
  for (const text of summaries) assert.ok(text && text.length <= 160, text);
  const page = load("app/blog/[track]/[slug]/page.tsx", {
    ...mocks,
    "@/lib/cachedQueries": {
      ...queries,
      getBlogPostBySlug: async (slug) => ({
        slug, title: "Event loop", excerpt: "A long introduction. ".repeat(20),
      }),
    },
  });
  for (const slug of ["javascript-event-loop-explained", "new-post"]) {
    const meta = await page.generateMetadata({ params: Promise.resolve({ slug }) });
    assert.ok(meta.description.length <= 160);
    assert.equal(meta.openGraph.description, meta.description);
    assert.equal(meta.twitter.description, meta.description);
    if (slug === "new-post") assert.match(meta.description, /introduction\.$/);
    else assert.match(meta.description, /microtasks/);
  }
});

test("React practice metadata names the actual task and keeps test counts concise", async () => {
  const slugs = require("../src/data/reactPolyfillPageSlugs.json");
  const examples = [
    ["usesyncexternalstore", "a simple pub/sub (useSubscription pattern)", "Build a React External Store for useSyncExternalStore"],
    ["react-memo", "memoize for components (React.memo equivalent)", "Implement React.memo and Shallow Equality"],
    ["redux-createstore", "a Redux-like createStore", "Build a Redux"],
    ["zustand-create", "a Zustand-like createStore", "Build a Zustand"],
    ["higher-order-component", "a Higher-Order Component", "Implement withLoading"],
    ["render-props", "a render prop pattern", "Build a React DataProvider"],
    ["usedebounce", "a useDebounce hook", "Implement the Logic"],
    ["usefetch-cache", "a simple React Query-like useFetch", "Build a Request Cache"],
    ["virtual-dom-diff", "a Virtual DOM differ", "Implement a Virtual DOM Diff"],
    ["virtual-dom-render", "a simple reconciler render function", "Build a Virtual DOM Renderer"],
    ["usestate", "useState", "useState from Scratch"],
  ];
  const questions = examples.map(([path, name]) => ({
    slug: Object.keys(slugs).find((key) => slugs[key] === path),
    title: "Implement " + name,
    track: "react",
    testCode: 'test("first")\ntest("' + "long test ".repeat(30) + '")',
  }));
  const { polyfillQuestionMetadata } = load("components/polyfill/PolyfillQuestionPage.tsx", {
    ...mocks,
    "@/lib/publicPolyfills": { getPublicPolyfills: async () => questions },
    "@/data/polyfillPageSlugs.json": {},
    "@/data/reactPolyfillPageSlugs.json": slugs,
    "@/components/polyfill/PolyfillPractice": () => null,
    "@/components/polyfill/TrackedDetails": () => null,
  });
  const directory = readFileSync("public/llms.txt", "utf8").split("\n");
  for (const [path, , expected] of examples) {
    const meta = await polyfillQuestionMetadata("react", path);
    assert.ok(meta.title.absolute.startsWith(expected), path);
    if (path !== "usestate") {
      const title = meta.title.absolute.replace(/ — JSPrep Pro$/, "");
      const link = "(" + origin + "/react-polyfill-questions/" + path + ")";
      const entries = directory.filter((line) => line.includes(link));
      assert.equal(entries.length, 1, path);
      assert.ok(entries[0].startsWith("- [" + title + "]" + link), path);
    }
    assert.ok(meta.title.absolute.length <= 70);
    assert.equal(meta.twitter.title, meta.title.absolute);
    assert.equal(meta.openGraph.title, meta.title.absolute);
    assert.match(meta.description, /Run 2 tests in your browser/);
    assert.ok(meta.description.length <= 160 && meta.description.endsWith("."));
  }
});

test("long blog headlines have complete titles in search and social previews", async () => {
  const page = load("app/blog/[track]/[slug]/page.tsx", {
    ...mocks,
    "@/lib/cachedQueries": {
      ...queries,
      getBlogPostBySlug: async (slug) => ({
        slug,
        title: "A long article headline (With " + "an example ".repeat(8) + ")",
        excerpt: "A guide for interviews.",
      }),
    },
  });
  for (const [slug, topic] of [
    ["react-output-questions", /React Output/],
    ["rag-powered-interview-platform", /RAG/],
    ["javascript-closures-interview", /JavaScript Closures/],
  ]) {
    const meta = await page.generateMetadata({ params: Promise.resolve({ slug }) });
    const title = meta.title.absolute;
    assert.match(title, topic);
    assert.doesNotMatch(title, /…|\.{3}/);
    assert.ok(title.length <= 70);
    assert.equal(meta.openGraph.title, title);
    assert.equal(meta.twitter.title, title);
  }
});

test("topic search summaries replace long introductions with unique complete sentences", async () => {
  const { topicDescriptions } = load("data/seo/topicDescriptions.ts");
  const page = load("app/[topic]/page.tsx", {
    ...mocks,
    "@/lib/cachedQueries": {
      ...queries,
      getTopicBySlug: async (slug) => ({
        ...await queries.getTopicBySlug(slug),
        description: "Detailed explanation ".repeat(15),
      }),
    },
  });
  const slugs = Object.keys(topicDescriptions);
  assert.ok(slugs.length >= 38);
  assert.equal(new Set(Object.values(topicDescriptions)).size, slugs.length);
  for (const topic of slugs) {
    const meta = await page.generateMetadata({ params: Promise.resolve({ topic }) });
    assert.equal(meta.description, topicDescriptions[topic]);
    assert.ok(meta.description.length <= 160, topic);
    assert.match(meta.description, /[.!?]$/);
    assert.doesNotMatch(meta.description, /…|\.{3}/);
    assert.equal(meta.openGraph.description, meta.description);
    assert.equal(meta.twitter.description, meta.description);
  }
});

test("editorial revisions preserve newer CMS dates and leave unknown dates unset", () => {
  const { editorialDate } = load("lib/seo/editorialDates.ts");
  for (const path of ["/react-fiber-interview-questions", "/blog/react/react-output-questions",
    "/react-polyfill-questions/react-memo"]) {
    assert.equal(editorialDate(path, "2026-10-01"), "2026-12-18T00:00:00.000Z");
    assert.equal(editorialDate(path, "2026-12-20"), "2026-12-20T00:00:00.000Z");
  }
  for (const path of ["/", "/blog/javascript/javascript-closures-interview", "/react-polyfill-questions/usestate"]) {
    assert.equal(editorialDate(path, "2026-10-01"), "2026-12-19T00:00:00.000Z");
    assert.equal(editorialDate(path, "2026-12-20"), "2026-12-20T00:00:00.000Z");
  }
  assert.equal(editorialDate("/undated"), undefined);
});

test("crawl detects an isolated sitemap page even when it links to itself", async () => {
  const check = require("../scripts/check-search.cjs");
  const paths = ["/", ...tracks.flatMap(t => ["/blog/" + t, "/topics/" + t]), "/guide"];
  let include = false;
  const request = async ({ pathname }) => {
    if (pathname === "/sitemap.xml")
      return new Response("<urlset>" + paths.map(p => "<url><loc>" + origin + p + "</loc></url>").join("") + "</urlset>");
    const links = paths.filter(p => p !== "/guide" || include || pathname === "/guide")
      .map(p => '<a class="topic-row" href="' + p + '#top">Topic</a>').join("");
    return new Response('<title>Guide</title><meta name="description" content="Overview.">' +
      '<link rel="canonical" href="' + origin + pathname + '"><h1 id="top">Guide</h1>' +
      '<div class="post-row__title"><a href="/">Home</a></div><a class="topic-row" href="/">Home</a>' +
      links.replaceAll('#top', ''));
  };
  await assert.rejects(check(origin, [], request), /Unreachable from homepage/);
  include = true;
  assert.equal(await check(origin, [], request), paths.length);
});

test("production crawl requires a real worked code block and a homepage path", async () => {
  const check = require("../scripts/check-search.cjs");
  const guide = "/javascript-interview-questions";
  const paths = ["/", ...tracks.flatMap(t => ["/blog/" + t, "/topics/" + t]), guide];
  let code = "", link = true;
  const request = async ({ pathname }) => {
    if (pathname === "/sitemap.xml")
      return new Response("<urlset>" + paths.map(p => "<url><loc>" + origin + p + "</loc></url>").join("") + "</urlset>");
    const links = paths.filter(p => link || pathname !== "/" || p !== guide)
      .map(p => '<a class="topic-row" href="' + p + '">Topic</a>').join("");
    return new Response('<title>Guide</title><meta name="description" content="Overview.">' +
      '<link rel="canonical" href="' + origin + pathname + '"><h1>Guide</h1>' +
      '<div class="post-row__title"><a href="/">Home</a></div>' + links +
      (pathname === guide ? '<section id="queue-trace"><pre><code>' + code + '</code></pre></section>' : ""));
  };
  await assert.rejects(check(origin, [], request), /Missing example code/);
  code = "console.log(1 &lt; 2)";
  link = false;
  await assert.rejects(check(origin, [], request), /Missing homepage link/);
  link = true;
  assert.equal(await check(origin, [], request), paths.length);
});
