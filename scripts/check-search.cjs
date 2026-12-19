// Run after deployment with yarn check:search [preview-origin] [new-path ...].
// Canonicals and sitemap entries always refer to production, even on previews.
const assert = require("node:assert/strict");
const { parse } = require("next/dist/compiled/node-html-parser");
const { JSDOM } = require("jsdom");
const production = "https://jsprep.pro";

// Parse code with browser HTML rules. A tag-stripping regex silently drops
// comparisons and can change literal JSX inside a code sample.
function verifyAnswers(html, items) {
  const dom = new JSDOM(html);
  try {
    const doc = dom.window.document;
    for (const node of doc.querySelectorAll(
      'style, script, [hidden], [aria-hidden="true"], [inert], template, noscript',
    ))
      node.remove();
    const compact = (value) => value.replace(/\s+/g, "");
    const page = compact(doc.body.textContent);
    const answers = new Map(
      [...doc.querySelectorAll("article.q-article")].map((article) => [
        compact(article.querySelector("h2").textContent),
        compact(article.querySelector(".answer-body").textContent),
      ]),
    );
    for (const item of items) {
      const question = compact(item.name);
      const answer = compact(item.acceptedAnswer.text);
      assert.ok(
        question && answer && page.includes(question),
        "Missing FAQ question " + item.name,
      );
      assert.ok(
        answers.size ? answers.get(question) === answer : page.includes(answer),
        "FAQ answer differs from reader text for " + item.name,
      );
    }
  } finally {
    dom.window.close();
  }
}

async function checkSearch(origin, expected = [], request = fetch) {
  const read = async (path) => {
    const url = new URL(path, origin);
    assert.equal(url.origin, new URL(origin).origin);
    const res = await request(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(20000),
    });
    assert.equal(res.status, 200, path + " returned " + res.status);
    assert.doesNotMatch(
      res.headers.get("x-robots-tag") || "",
      /\b(noindex|none)\b/i,
      path,
    );
    return await res.text();
  };
  const sitemap = parse(await read("/sitemap.xml"));
  const urls = sitemap
    .querySelectorAll("loc")
    .map((el) => new URL(el.text.trim()).href);
  const entries = new Set(urls);
  assert.ok(entries.size, "Empty sitemap");
  assert.equal(entries.size, urls.length, "Duplicate sitemap URL");
  for (const url of urls) assert.equal(new URL(url).origin, production);
  // Include the directories even if the sitemap accidentally drops a whole track.
  const required = [...expected];
  for (const track of ["javascript", "react", "typescript", "system-design"]) {
    for (const dir of ["blog", "topics"])
      required.push("/" + dir + "/" + track);
  }
  function listed(path) {
    assert.ok(
      entries.has(new URL(path, production).href),
      "Missing from sitemap " + path,
    );
  }
  required.forEach(listed);
  const examples = new Map([
    ["/javascript-interview-questions", "queue-trace"],
    ["/blog/javascript/javascript-closures-interview", "cart-closure"],
    ["/react-polyfill-questions/usestate", "state-slot-trace"],
  ]);
  if (require.main === module) for (const path of examples.keys()) listed(path);
  const failures = [];
  const inbound = new Map(urls.map(url => [url, new Set()]));
  const outbound = new Map();
  let pairs = 0;
  for (const url of entries) {
    const path = new URL(url).pathname;
    try {
      const html = await read(path);
      const doc = parse(html);
      const destinations = new Set();
      outbound.set(url, destinations);
      for (const link of doc.querySelectorAll("a[href]")) {
        const target = new URL(link.getAttribute("href"), url);
        target.hash = target.search = "";
        if (target.href !== url && entries.has(target.href)) {
          destinations.add(target.href);
          inbound.get(target.href).add(url);
        }
      }
      if (examples.has(path)) {
        // The fast parser treats <pre> as raw text, including its nested tags.
        const fragment = JSDOM.fragment(html);
        const sample = fragment.querySelectorAll("section#" + examples.get(path));
        assert.equal(sample.length, 1, "Expected one worked example");
        assert.ok(sample[0].querySelector("pre code")?.textContent.trim(), "Missing example code");
      }
      if (path === "/") {
        for (const target of examples.keys()) {
          const href = production + target;
          if (entries.has(href)) assert.ok(destinations.has(href), "Missing homepage link to " + target);
        }
      }
      const canonical = doc.querySelectorAll('link[rel="canonical"]');
      assert.equal(canonical.length, 1, "Expected one canonical");
      assert.equal(
        new URL(canonical[0].getAttribute("href"), production).href,
        url,
        "Canonical mismatch",
      );
      const title = doc.querySelector("title")?.text.trim();
      assert.ok(title, "Missing title");
      assert.ok(title.length <= 70, "Title exceeds 70 characters");
      assert.doesNotMatch(title, /(?:…|\.{3})(?: — JSPrep Pro)?$/, "Truncated title");
      if (path.startsWith("/react-polyfill-questions/"))
        assert.doesNotMatch(title, /^a /, "React title starts with a lowercase article");
      const descriptions = doc.querySelectorAll('meta[name="description"]');
      assert.equal(descriptions.length, 1, "Expected one meta description");
      const description = descriptions[0].getAttribute("content")?.trim();
      assert.ok(description, "Empty meta description");
      assert.ok(description.length <= 160, "Description exceeds 160 characters");
      assert.doesNotMatch(description, /(?:…|\.{3})$/, "Truncated description");
      assert.equal(doc.querySelectorAll("h1").length, 1, "Expected one H1");
      for (const tag of doc.querySelectorAll(
        'meta[name="robots"],meta[name="googlebot"]',
      )) {
        assert.doesNotMatch(
          tag.getAttribute("content") || "",
          /\b(noindex|none)\b/i,
        );
      }
      const schemas = doc
        .querySelectorAll('script[type="application/ld+json"]')
        .map((script) => JSON.parse(script.rawText));
      for (const schema of schemas) {
        if (schema["@type"] === "FAQPage") {
          verifyAnswers(html, schema.mainEntity);
          pairs += schema.mainEntity.length;
        }
      }
      if (path === "/roadmap") {
        const targets = new Set(
          doc
            .querySelectorAll("details a[title^='Learn:']")
            .map((link) => link.getAttribute("href")),
        );
        assert.ok(targets.size, "Roadmap learning links missing");
        for (const href of targets) {
          // Interactive tools intentionally sit outside the public sitemap.
          if (!entries.has(new URL(href, production).href)) await read(href);
        }
      }
      if (/^\/(topics|blog)\/[^/]+$/.test(path)) {
        const links = doc.querySelectorAll(
          path.startsWith("/blog/") ? ".post-row__title a" : "a.topic-row",
        );
        assert.ok(links.length, "No published links found");
        links.forEach((link) => listed(link.getAttribute("href")));
      }
    } catch (error) {
      failures.push(path + " " + error.message);
    }
  }
  if (entries.has(production + "/")) {
    const reachable = new Set([production + "/"]);
    for (const url of reachable)
      for (const target of outbound.get(url) || []) reachable.add(target);
    for (const [url, sources] of inbound) {
      if (!reachable.has(url)) failures.push("Unreachable from homepage " + url);
      else if (sources.size < 2) failures.push("Fewer than two linking pages for " + url);
    }
  }
  if (require.main === module && new URL(origin).origin === production) {
    for (const host of ["jsprep-pro.vercel.app", "www.jsprep.pro"]) {
      for (const path of ["/", "/questions/error-handling"]) {
        const res = await request(new URL("https://" + host + path), {
          redirect: "manual", signal: AbortSignal.timeout(15000),
        });
        if (![301, 308].includes(res.status) || res.headers.get("location") !== production + path)
          failures.push("Expected permanent canonical redirect for " + host + path);
      }
    }
  }
  assert.ok(!failures.length, failures.join("\n"));
  if (require.main === module) console.log("Verified " + pairs + " FAQ pairs");
  return entries.size;
}

module.exports = checkSearch;
if (require.main === module) {
  const [origin = production, ...expected] = process.argv.slice(2);
  checkSearch(origin, expected)
    .then((n) => console.log("Verified " + n + " sitemap URLs"))
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    });
}
