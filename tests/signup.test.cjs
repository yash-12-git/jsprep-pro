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
  assert.deepEqual([...window.clarity.q.at(-2)], ["event", "sign_in_failed"]);
  assert.deepEqual([...window.clarity.q.at(-1)], ["set", "auth_outcome", "sign_in_failed"]);
  assert.deepEqual([...window.clarity.q[2]], ["set", "auth_method", "google"]);
});

test("unavailable invite storage cannot interrupt login", t => {
  t.after(() => { delete global.window; });
  const denied = () => { throw Error("Storage unavailable"); };
  global.window = { location: { search: "?ref=ABCD1234" }, localStorage: { getItem: denied, setItem: denied } };
  const rewards = load("lib/rewardsClient.ts", { "@/lib/firebase": {} });
  rewards.rememberInviteCode();
  assert.equal(rewards.pendingInviteCode(), "ABCD1234");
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
  const submissions = [];
  const auth = { loading: false, user: null, emailAuth: async (...args) => { submissions.push(args); return null; }, signInWithGoogle: async () => {
    attempts++;
    return attempts === 1 ? "cancelled" : "popup-blocked";
  }};
  const page = load("app/auth/page.tsx", {
    "next/navigation": { useRouter: () => ({}) },
    "next/link": require("./link.cjs"),
    "@/hooks/useAuth": { useAuth: () => auth },
    "@/lib/rewardsClient": { pendingInviteCode: () => "ABCD1234" },
    "@/lib/analytics": { track: name => events.push(name) },
  }).default;
  async function mount(agent) {
    Object.defineProperty(navigator, "userAgent", { configurable: true, value: agent });
    await act(async () => root.render(createElement(CacheProvider, { value: cache }, createElement(page, { key: agent }))));
  }
  const banner = load("components/ui/InviteBanner.tsx", {
    "next/navigation": { usePathname: () => "/" },
    "next/link": require("./link.cjs"),
    "@/hooks/useAuth": { useAuth: () => ({ ...auth, inviteCode: "ABCD1234" }) },
  }).default;
  await act(async () => root.render(createElement(CacheProvider, { value: cache }, createElement(banner))));
  const inviteHref = host.querySelector("a").getAttribute("href");
  assert.equal(inviteHref, "/auth?next=/sprint&ref=ABCD1234");
  window.history.replaceState({}, "", inviteHref);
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
  assert.ok(host.querySelector('form[data-clarity-mask] input[type=email]'));
  navigator.clipboard.writeText = async () => { throw Error("denied"); };
  document.execCommand = () => { throw Error("blocked"); };
  async function press(text) {
    const button = [...host.querySelectorAll("button")].find(b => b.textContent === text);
    assert.ok(button, text);
    await act(async () => button.click());
  }
  await press("Copy sign-in link");
  assert.equal(host.querySelector("input[readonly]").value, copied);
  const originalForm = global.FormData;
  global.FormData = window.FormData;
  t.after(() => { global.FormData = originalForm; });
  host.querySelector("input[type=email]").value = "test@example.com";
  host.querySelector("input[type=password]").value = "test-only";
  await press("Sign in");
  await press("Create a free account");
  assert.equal(host.querySelector("input[type=password]").value, "");
  host.querySelector("input[type=password]").value = "test-only";
  await press("Create account");
  await press("Sign in with email");
  await press("Forgot password?");
  assert.equal(host.querySelector("input[type=password]"), null);
  await press("Send reset link");
  assert.deepEqual(submissions.map(([mode]) => mode), ["login", "register", "reset"]);
  assert.equal(submissions[2][2], "");
  await mount("Gmail/6.0");
  assert.ok(host.querySelector("input[type=email]"));
  assert.equal(host.querySelector("[data-track=google_sign_in]"), null);
});

test("embedded app markers choose the handoff without misclassifying standard mobile browsers", () => {
  const { inAppBrowser } = load("lib/authNavigation.ts");
  for (const [ua, app] of [
    ["Twitter for iPhone", "X"], ["TwitterAndroid/10", "X"], ["XApp/1", "X"],
    ["Gmail/6", "Gmail"], ["com.google.android.gm", "Gmail"],
    ["GSA/315.0", "the Google app"], ["com.google.android.googlequicksearchbox", "the Google app"],
    ["TikTok", "TikTok"], ["musical_ly_30", "TikTok"], ["BytedanceWebview", "TikTok"],
    ["LinkedInApp", "LinkedIn"], ["FB_IAB", "Facebook"], ["Instagram", "Instagram"],
    ["Snapchat", "Snapchat"], ["Line/12", "LINE"], ["MicroMessenger", "WeChat"],
    ["Android; wv) Chrome", "this app"], ["iPhone OS 18 like Mac OS X Mobile Safari", null],
    ["Android Chrome Mobile Safari", null], ["Firefox", null],
  ]) assert.equal(inAppBrowser(ua), app, ua);
});

test("invites survive homepage navigation, storage denial, handoff and a new account claim", async t => {
  const { handoffLink, returnPath } = load("lib/authNavigation.ts");
  const originalFetch = global.fetch;
  t.after(() => { delete global.window; global.fetch = originalFetch; });
  const calls = [];
  global.fetch = async (url, options) => {
    calls.push([url, JSON.parse(options.body)]);
    return new Response(JSON.stringify({ ok: true }));
  };
  for (const denied of [true, false]) {
    const map = new Map();
    global.window = { location: { search: "?ref=abcd1234" },
      get localStorage() {
        if (denied) throw Error("Not available");
        return { getItem: k => map.get(k), setItem: (k,v) => map.set(k,v), removeItem: k => map.delete(k) };
      }
    };
    const rewards = load("lib/rewardsClient.ts", { "@/lib/firebase": { auth: { currentUser: { getIdToken: async () => "test" } } } });
    assert.equal(rewards.rememberInviteCode(), "ABCD1234");
    window.location.search = "?next=/sprint";
    const normal = handoffLink("https://jsprep.pro/auth?next=/sprint", rewards.pendingInviteCode());
    assert.equal(normal.searchParams.get("ref"), "ABCD1234");
    assert.equal(normal.searchParams.get("next"), "/sprint");
    const direct = handoffLink("https://jsprep.pro/auth?ref=NEWC1234&other=ignore", rewards.pendingInviteCode());
    assert.equal(direct.href, "https://jsprep.pro/auth?ref=NEWC1234");
    await rewards.claimInviteCode();
    assert.equal(rewards.pendingInviteCode(), null);
    assert.equal(rewards.isReferralPending(), true);
  }
  assert.deepEqual(calls, Array(2).fill(["/api/referral/claim", { code: "ABCD1234" }]));
  assert.equal(handoffLink("https://jsprep.pro/auth?ref=short", null).search, "");
  assert.equal(returnPath("/practice?q=1#answer"), "/practice?q=1#answer");
  for (const value of ["/auth", "//other.example", "https://other.example", "/\\other.example", "/..//other.example"])
    assert.equal(returnPath(value), "/dashboard");
});

test("email registration, login and reset use separate Firebase operations and private analytics", async () => {
  const calls = [], events = [];
  let claims = 0;
  const record = mode => async (_, address) => calls.push([mode, address]);
  const api = {
    createUserWithEmailAndPassword: record("create"),
    signInWithEmailAndPassword: record("login"),
    sendPasswordResetEmail: record("reset"),
  };
  const { emailAuth } = load("lib/emailAuth.ts", {
    "firebase/auth": api, "./firebase": {}, "./analytics": { track: (...args) => events.push(args) },
    "./rewardsClient": { claimInviteCode: async () => { claims++; } },
  });
  const address = "test@example.com";
  for (const mode of ["register", "login"])
    assert.equal(await emailAuth(mode, " " + address, "test-only"), null);
  const reset = await emailAuth("reset", address, "");
  assert.match(reset, /inbox/);
  assert.deepEqual(calls, ["create", "login", "reset"].map(mode => [mode, address]));
  assert.equal(claims, 1);
  assert.deepEqual(events.map(e => e[0]), ["sign_in_started", "sign_up", "sign_in_started", "login"]);
  api.sendPasswordResetEmail = async () => { throw { code: "auth/user-not-found" }; };
  assert.equal(await emailAuth("reset", address, ""), reset);
  api.signInWithEmailAndPassword = async () => { throw { code: address, message: "test-only" }; };
  assert.match(await emailAuth("login", address, "test-only"), /sign in/);
  assert.deepEqual(events.at(-1), ["sign_in_failed", { method: "email", code: "unknown" }]);
  assert.doesNotMatch(JSON.stringify(events), /@|test-only/);
});

test("Firebase helpers use a transparent rewrite scoped to the auth path", async () => {
  const rules = await require("../next.config.js").rewrites();
  assert.deepEqual(rules.find(r => r.source === "/__/auth/:path*"), {
    source: "/__/auth/:path*", destination: "https://jsprep-pro.firebaseapp.com/__/auth/:path*",
  });
});

test("only the live JSPrep app selects the branded OAuth domain, with an explicit rollback", t => {
  const before = process.env;
  process.env = { ...before, NEXT_PUBLIC_FIREBASE_PROJECT_ID: "jsprep-pro",
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "jsprep-pro.firebaseapp.com", NEXT_PUBLIC_USE_FIREBASE_AUTH_HOST: "false" };
  t.after(() => { process.env = before; delete global.window; });
  const domain = () => load("lib/firebase.ts", {
    "firebase/app": { getApps: () => [], initializeApp: config => config },
    "firebase/auth": { getAuth: () => ({}), GoogleAuthProvider: class {} },
    "firebase/firestore": { getFirestore: () => ({}) },
  }).default.authDomain;
  assert.equal(domain(), "jsprep-pro.firebaseapp.com");
  for (const hostname of ["localhost", "preview.vercel.app", "jsprep.pro.example.org"]) {
    global.window = { location: { hostname } };
    assert.equal(domain(), "jsprep-pro.firebaseapp.com");
  }
  window.location.hostname = "jsprep.pro";
  assert.equal(domain(), "jsprep.pro");
  process.env.NEXT_PUBLIC_USE_FIREBASE_AUTH_HOST = "true";
  assert.equal(domain(), "jsprep-pro.firebaseapp.com");
});
