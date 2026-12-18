// Run after deployment with yarn check:search [preview-origin] [new-path ...].
// Canonicals and sitemap entries always refer to production, even on previews.
const assert = require("node:assert/strict");
const { parse } = require("next/dist/compiled/node-html-parser");
const production = "https://jsprep.pro";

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
    return parse(await res.text());
  };
  const sitemap = await read("/sitemap.xml");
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
  const failures = [];
  for (const url of entries) {
    const path = new URL(url).pathname;
    try {
      const doc = await read(path);
      const canonical = doc.querySelectorAll('link[rel="canonical"]');
      assert.equal(canonical.length, 1, "Expected one canonical");
      assert.equal(
        new URL(canonical[0].getAttribute("href"), production).href,
        url,
        "Canonical mismatch",
      );
      assert.ok(doc.querySelector("title")?.text.trim(), "Missing title");
      assert.equal(doc.querySelectorAll("h1").length, 1, "Expected one H1");
      for (const tag of doc.querySelectorAll(
        'meta[name="robots"],meta[name="googlebot"]',
      )) {
        assert.doesNotMatch(
          tag.getAttribute("content") || "",
          /\b(noindex|none)\b/i,
        );
      }
      for (const script of doc.querySelectorAll(
        'script[type="application/ld+json"]',
      ))
        JSON.parse(script.rawText);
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
  assert.ok(!failures.length, failures.join("\n"));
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
