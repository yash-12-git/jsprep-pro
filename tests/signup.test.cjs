const test = require("node:test");
const assert = require("node:assert/strict");
const load = require("./load.cjs");

function signIn(popup) {
  const events = [];
  let claims = 0;
  const { signInWithGoogle } = load("lib/googleSignIn.ts", {
    "firebase/auth": {
      signInWithPopup: popup,
      getAdditionalUserInfo: result => result,
    },
    "./analytics": { track: (name, fields) => events.push([name, fields]) },
    "./firebase": {},
    "./rewardsClient": { claimInviteCode: async () => { claims++; } },
  });
  return { signInWithGoogle, events, claims: () => claims };
}

test("Google popup opens synchronously and reports new versus returning accounts once", async () => {
  for (const isNewUser of [true, false]) {
    let opened = false;
    const auth = signIn(async () => { opened = true; return { isNewUser }; });
    const result = auth.signInWithGoogle();
    assert.equal(opened, true);
    assert.equal(await result, null);
    assert.deepEqual(auth.events, [
      ["sign_in_started", { method: "google" }],
      [isNewUser ? "sign_up" : "login", { method: "google" }],
    ]);
    assert.equal(auth.claims(), Number(isNewUser));
  }
});

test("popup cancellations, storage, network and other failures are distinct and private", async () => {
  for (const [code, expected] of [
    ["auth/popup-closed-by-user", "cancelled"],
    ["auth/cancelled-popup-request", "cancelled"],
    ["auth/user-cancelled", "cancelled"],
    ["auth/popup-blocked", "popup-blocked"],
    ["auth/network-request-failed", "network"],
    ["auth/web-storage-unsupported", "storage"],
    ["auth/unauthorized-domain", "other"],
    ["private@example.org", "other"],
  ]) {
    const auth = signIn(async () => { throw { code, message: "sensitive" }; });
    assert.equal(await auth.signInWithGoogle(), expected);
    assert.deepEqual(auth.events[1], [
      expected === "cancelled" ? "sign_in_cancelled" : "sign_in_failed",
      { method: "google", code: code.includes("@") ? "unknown" : code },
    ]);
    assert.equal(auth.events.length, 2);
    assert.equal(auth.claims(), 0);
  }
});

test("analytics queues early events, isolates providers and preserves all raw practice attempts", t => {
  t.after(() => { delete global.window; });
  global.window = { location: { hostname: "localhost" } };
  const { track } = load("lib/analytics.ts");
  track("login");
  assert.equal(window.dataLayer, undefined);
  assert.equal(window.clarity, undefined);
  window.location.hostname = "jsprep.pro";
  const cache = new Map();
  window.sessionStorage = { getItem: k => cache.get(k), setItem: (k,v) => cache.set(k,v) };
  track("sign_in_started", { method: "google" });
  assert.equal(Object.prototype.toString.call(window.dataLayer[0]), "[object Arguments]");
  assert.deepEqual([...window.clarity.q[0]], ["event", "sign_in_started"]);
  track("practice_answered");
  track("practice_answered");
  track("sprint_completed");
  assert.deepEqual(window.dataLayer.map(item => item[1]),
    ["sign_in_started", "practice_answered", "practice_engaged", "practice_answered", "sprint_completed"]);
  window.gtag = () => { throw Error("blocked"); };
  track("sign_in_failed");
  assert.equal(window.clarity.q.at(-1)[1], "sign_in_failed");
});

test("unavailable invite storage cannot interrupt login", t => {
  t.after(() => { delete global.window; });
  const denied = () => { throw Error("Storage unavailable"); };
  global.window = { location: { search: "?ref=ABCD1234" }, localStorage: { getItem: denied, setItem: denied } };
  const rewards = load("lib/rewardsClient.ts", { "@/lib/firebase": {} });
  rewards.rememberInviteCode();
  assert.equal(rewards.pendingInviteCode(), null);
});

test("first profile creation writes a free account and its actual join date", async () => {
  const writes = [];
  const { getUserProgressAndStreak } = load("lib/userProgress.ts", {
    "./firebase": { db: {} },
    "firebase/firestore": {
      doc: (_, collection, uid) => collection + "/" + uid,
      getDoc: async () => ({ exists: () => false }),
      setDoc: async (...args) => writes.push(args),
    },
  });
  const result = await getUserProgressAndStreak("test-user");
  assert.deepEqual(writes, [["users/test-user", result]]);
  assert.equal(result.isPro, false);
  assert.equal(result.isAdmin, undefined);
  assert.ok(Number.isFinite(Date.parse(result.joinedAt)));
});

test("embedded-browser handoff keeps the invite and destination, desktop cancellation can retry", async t => {
  const { JSDOM } = require("jsdom");
  const dom = new JSDOM("<body></body>", { url: "https://jsprep.pro/auth?next=%2Fsprint" });
  const previous = Object.getOwnPropertyDescriptor(global, "navigator");
  global.window = dom.window;
  global.document = dom.window.document;
  Object.defineProperty(global, "navigator", { configurable: true, value: window.navigator });
  global.IS_REACT_ACT_ENVIRONMENT = true;
  const { act, createElement } = require("react");
  const { createRoot } = require("react-dom/client");
  const { CacheProvider } = require("@emotion/react");
  const cache = require("@emotion/cache").default({ key: "test" });
  const host = document.createElement("main");
  document.body.append(host);
  const root = createRoot(host);
  t.after(async () => {
    await act(async () => root.unmount());
    dom.window.close();
    delete global.window;
    delete global.document;
    delete global.IS_REACT_ACT_ENVIRONMENT;
    if (previous) Object.defineProperty(global, "navigator", previous);
    else delete global.navigator;
  });
  let attempts = 0, copied;
  const events = [];
  navigator.clipboard = { writeText: async value => { copied = value; } };
  const auth = { loading: false, user: null, signInWithGoogle: async () => {
    attempts++;
    return attempts === 1 ? "cancelled" : "popup-blocked";
  }};
  const page = load("app/auth/page.tsx", {
    "next/navigation": { useRouter: () => ({}) },
    "next/link": "a",
    "@/hooks/useAuth": { useAuth: () => auth },
    "@/lib/rewardsClient": { pendingInviteCode: () => "ABCD1234" },
    "@/lib/analytics": { track: name => events.push(name) },
  }).default;
  async function mount(agent) {
    Object.defineProperty(navigator, "userAgent", { configurable: true, value: agent });
    await act(async () => root.render(createElement(CacheProvider, { value: cache }, createElement(page, { key: agent }))));
  }
  await mount("Android; wv) Chrome");
  assert.equal(host.querySelector("[data-track=google_sign_in]"), null);
  await act(async () => host.querySelector("button").click());
  assert.equal(copied, "https://jsprep.pro/auth?next=%2Fsprint&ref=ABCD1234");
  assert.deepEqual(events, ["in_app_browser_seen", "auth_link_copied"]);
  await mount("Chrome");
  const google = host.querySelector("[data-track=google_sign_in]");
  await act(async () => google.click());
  assert.match(host.querySelector("[role=alert]").textContent, /cancelled/);
  assert.equal(google.disabled, false);
  await act(async () => google.click());
  assert.match(host.textContent, /Copy sign-in link/);
  assert.equal(attempts, 2);
});
