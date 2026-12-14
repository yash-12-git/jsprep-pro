/**
 * scripts/polyfill/validate.mjs
 *
 * Checks the polyfill questions in src/data/jsPolyfillQuestions.ts and
 * src/data/reactPolyfillQuestions.ts
 * the way the app runs them (lib/codeRunner.ts runs `code + "\n\n" + testCode`
 * in a fresh sandbox, waits for pending timers, and gives up after 3s):
 *
 *   1. Every reference solution passes every test, with no error or timeout.
 *   2. Every starter (stub) fails at least one test without crashing the run.
 *   3. Every known-wrong implementation below fails at least one test, so the
 *      tests really cover the edge cases they claim to.
 *
 * With --live it also runs what is in Firestore now (scripts/polyfill/
 * live-polyfills.json, from export-polyfills.mjs): the React polyfills'
 * solutions against their own tests, and the old JS solutions against the
 * new tests.
 *
 *   yarn node scripts/polyfill/validate.mjs [--live]
 *
 * Exit 0 = all checks pass.
 */

import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import vm from "node:vm";
import ts from "typescript";

const root = new URL("../../", import.meta.url);

// Unhandled rejections inside sandboxed code must not kill this process.
process.on("unhandledRejection", () => {});

// ── Load the TypeScript data files ───────────────────────────────────────────
async function loadData() {
  const dir = mkdtempSync(join(tmpdir(), "polyfill-validate-"));
  for (const name of ["jsPolyfillHarness", "jsPolyfillQuestions", "reactPolyfillQuestions", "polyfillMistakes"]) {
    const source = readFileSync(new URL(`src/data/${name}.ts`, root), "utf8");
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    writeFileSync(
      join(dir, `${name}.mjs`),
      outputText.replace(/from "\.\/jsPolyfillHarness"/, 'from "./jsPolyfillHarness.mjs"'),
    );
  }
  const js = await import(pathToFileURL(join(dir, "jsPolyfillQuestions.mjs")).href);
  const react = await import(pathToFileURL(join(dir, "reactPolyfillQuestions.mjs")).href);
  const mistakes = await import(pathToFileURL(join(dir, "polyfillMistakes.mjs")).href);
  return { ...js, ...react, ...mistakes };
}

// ── Runner: same semantics as src/lib/codeRunner.ts ──────────────────────────
function fmt(a) {
  if (a === undefined) return "undefined";
  if (a === null) return "null";
  if (typeof a === "function") return a.toString();
  if (typeof a === "object") {
    try { return JSON.stringify(a, null, 2); } catch { return "[object]"; }
  }
  return String(a);
}

export function runCode(code, hardMs = 3000) {
  return new Promise((resolve) => {
    const output = [];
    const pending = new Set();
    let settled = false;
    let syncPhase = true;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(hard);
      for (const id of pending) clearTimeout(id), clearInterval(id);
      resolve({ output, ...result });
    };
    const check = () => setTimeout(() => { if (pending.size === 0) finish({ error: null, timed_out: false }); }, 0);
    const hard = setTimeout(() => finish({ error: null, timed_out: true }), hardMs);

    const log = (...args) => { if (!settled) output.push(args.map(fmt).join(" ")); };
    const context = {
      console: { log, warn: log, info: log, error: log },
      setTimeout: (fn, ms, ...args) => {
        const id = setTimeout(() => {
          pending.delete(id);
          try { fn(...args); } catch { /* errors in timers are ignored, as in the app */ } finally { check(); }
        }, ms);
        pending.add(id);
        return id;
      },
      clearTimeout: (id) => {
        if (pending.delete(id)) check();
        clearTimeout(id);
      },
      setInterval: (fn, ms, ...args) => {
        const id = setInterval(() => { try { fn(...args); } catch {} }, ms);
        pending.add(id);
        return id;
      },
      clearInterval: (id) => {
        if (pending.delete(id)) check();
        clearInterval(id);
      },
    };
    vm.createContext(context);
    try {
      vm.runInContext(code, context, { timeout: hardMs });
    } catch (e) {
      if (syncPhase) return finish({ error: e && e.message ? e.message : String(e), timed_out: false });
    }
    syncPhase = false;
    check();
  });
}

// Same parsing as PolyfillCard: PASS:/FAIL: lines are results, the rest is the user's own logging.
function parse(output) {
  const results = [];
  for (const line of output) {
    const m = /^(PASS|FAIL):\s*(.*)$/s.exec(line);
    if (!m) continue;
    const [name, ...detail] = m[2].split(" — ");
    results.push({ passed: m[1] === "PASS", name: name.trim(), detail: detail.join(" — ") });
  }
  return results;
}

async function runTests(code, testCode) {
  const run = await runCode(code + "\n\n" + testCode);
  return { ...run, results: parse(run.output) };
}

// ── Known-wrong implementations: each must fail at least one test ────────────
const MUTANTS = {
  "polyfill-1001-implement-array-prototype-map": {
    "visits holes": `Array.prototype.myMap = function (cb, t) { const r = []; for (let i = 0; i < this.length; i++) r.push(cb.call(t, this[i], i, this)); return r; };`,
    "re-reads length": `Array.prototype.myMap = function (cb, t) { if (typeof cb !== 'function') throw new TypeError(); const r = new Array(this.length); for (let i = 0; i < this.length; i++) if (i in this) r[i] = cb.call(t, this[i], i, this); return r; };`,
    "ignores thisArg": `Array.prototype.myMap = function (cb) { if (typeof cb !== 'function') throw new TypeError(); const n = this.length, r = new Array(n); for (let i = 0; i < n; i++) if (i in this) r[i] = cb(this[i], i, this); return r; };`,
    "no TypeError": `Array.prototype.myMap = function (cb, t) { const n = this.length, r = new Array(n); for (let i = 0; i < n; i++) if (i in this) r[i] = cb && cb.call(t, this[i], i, this); return r; };`,
  },
  "polyfill-1002-implement-array-prototype-filter": {
    "keeps index gaps": `Array.prototype.myFilter = function (cb, t) { if (typeof cb !== 'function') throw new TypeError(); const n = this.length, r = []; for (let i = 0; i < n; i++) if (i in this && cb.call(t, this[i], i, this)) r[i] = this[i]; return r; };`,
    "pushes callback result": `Array.prototype.myFilter = function (cb, t) { if (typeof cb !== 'function') throw new TypeError(); const n = this.length, r = []; for (let i = 0; i < n; i++) { if (!(i in this)) continue; const v = cb.call(t, this[i], i, this); if (v) r.push(v); } return r; };`,
    "visits holes": `Array.prototype.myFilter = function (cb, t) { if (typeof cb !== 'function') throw new TypeError(); const n = this.length, r = []; for (let i = 0; i < n; i++) if (cb.call(t, this[i], i, this)) r.push(this[i]); return r; };`,
  },
  "polyfill-1003-implement-array-prototype-reduce": {
    "undefined means no initial value": `Array.prototype.myReduce = function (cb, init) { if (typeof cb !== 'function') throw new TypeError(); let i = 0, acc = init; if (init === undefined) { while (i < this.length && !(i in this)) i++; if (i >= this.length) throw new TypeError(); acc = this[i++]; } for (; i < this.length; i++) if (i in this) acc = cb(acc, this[i], i, this); return acc; };`,
    "always starts at index 0": `Array.prototype.myReduce = function (cb, init) { if (typeof cb !== 'function') throw new TypeError(); if (arguments.length < 2 && this.length === 0) throw new TypeError(); let acc = arguments.length >= 2 ? init : this[0]; for (let i = arguments.length >= 2 ? 0 : 0; i < this.length; i++) if (i in this) acc = arguments.length >= 2 || i > 0 ? cb(acc, this[i], i, this) : acc; return acc; };`,
    "ignores leading holes": `Array.prototype.myReduce = function (cb, init) { if (typeof cb !== 'function') throw new TypeError(); let i = 0, acc = init; if (arguments.length < 2) { if (!this.length) throw new TypeError(); acc = this[i++]; } for (; i < this.length; i++) if (i in this) acc = cb(acc, this[i], i, this); return acc; };`,
  },
  "polyfill-1004-implement-array-prototype-flat": {
    "flattens array-likes": `Array.prototype.myFlat = function (d = 1) { const r = []; const f = (a, d) => { for (let i = 0; i < a.length; i++) { if (!(i in a)) continue; const x = a[i]; if (x != null && typeof x === 'object' && 'length' in x && d > 0) f(x, d - 1); else r.push(x); } }; f(this, d); return r; };`,
    "keeps holes": `Array.prototype.myFlat = function (d = 1) { const r = []; const f = (a, d) => { for (let i = 0; i < a.length; i++) { const x = a[i]; if (Array.isArray(x) && d > 0) f(x, d - 1); else r.push(x); } }; f(this, d); return r; };`,
    "depth 0 returns this": `Array.prototype.myFlat = function (d = 1) { if (d < 1) return this; const r = []; const f = (a, d) => { for (let i = 0; i < a.length; i++) { if (!(i in a)) continue; const x = a[i]; if (Array.isArray(x) && d > 0) f(x, d - 1); else r.push(x); } }; f(this, d); return r; };`,
  },
  "polyfill-1005-implement-array-prototype-foreach": {
    "returns the array": `Array.prototype.myForEach = function (cb, t) { if (typeof cb !== 'function') throw new TypeError(); const n = this.length; for (let i = 0; i < n; i++) if (i in this) cb.call(t, this[i], i, this); return this; };`,
    "stops on false": `Array.prototype.myForEach = function (cb, t) { if (typeof cb !== 'function') throw new TypeError(); const n = this.length; for (let i = 0; i < n; i++) if (i in this && cb.call(t, this[i], i, this) === false) break; };`,
  },
  "polyfill-1006-implement-array-prototype-find-and-findindex": {
    "skips holes": `Array.prototype.myFindIndex = function (cb, t) { if (typeof cb !== 'function') throw new TypeError(); for (let i = 0; i < this.length; i++) if (i in this && cb.call(t, this[i], i, this)) return i; return -1; }; Array.prototype.myFind = function (cb, t) { const i = this.myFindIndex(cb, t); return i < 0 ? undefined : this[i]; };`,
    "loses falsy matches": `Array.prototype.myFindIndex = function (cb, t) { if (typeof cb !== 'function') throw new TypeError(); for (let i = 0; i < this.length; i++) if (cb.call(t, this[i], i, this)) return i; return -1; }; Array.prototype.myFind = function (cb, t) { if (typeof cb !== 'function') throw new TypeError(); return this.filter((x, i, a) => cb.call(t, x, i, a))[0] || undefined; };`,
  },
  "polyfill-1007-implement-array-prototype-some-and-every": {
    "returns callback values": `Array.prototype.mySome = function (cb, t) { if (typeof cb !== 'function') throw new TypeError(); for (let i = 0; i < this.length; i++) { if (!(i in this)) continue; const v = cb.call(t, this[i], i, this); if (v) return v; } return false; }; Array.prototype.myEvery = function (cb, t) { if (typeof cb !== 'function') throw new TypeError(); for (let i = 0; i < this.length; i++) { if (!(i in this)) continue; const v = cb.call(t, this[i], i, this); if (!v) return v; } return true; };`,
    "every([]) is false": `Array.prototype.mySome = function (cb, t) { if (typeof cb !== 'function') throw new TypeError(); for (let i = 0; i < this.length; i++) if (i in this && cb.call(t, this[i], i, this)) return true; return false; }; Array.prototype.myEvery = function (cb, t) { if (typeof cb !== 'function') throw new TypeError(); if (!this.length) return false; for (let i = 0; i < this.length; i++) if (i in this && !cb.call(t, this[i], i, this)) return false; return true; };`,
  },
  "polyfill-1008-implement-array-from": {
    "length only": `Array.myFrom = function (s, f, t) { if (s == null) throw new TypeError(); if (f !== undefined && typeof f !== 'function') throw new TypeError(); const n = Math.max(0, Math.floor(Number(s.length)) || 0); const r = []; for (let i = 0; i < n; i++) r.push(f ? f.call(t, s[i], i) : s[i]); return r; };`,
    "Math.abs length": `Array.myFrom = function (s, f, t) { if (s == null) throw new TypeError(); if (f !== undefined && typeof f !== 'function') throw new TypeError(); const r = []; if (typeof s[Symbol.iterator] === 'function') { let i = 0; for (const v of s) r.push(f ? f.call(t, v, i++) : v); return r; } const n = Math.floor(Math.abs(Number(s.length))) || 0; for (let i = 0; i < n; i++) r.push(f ? f.call(t, s[i], i) : s[i]); return r; };`,
  },
  "polyfill-1009-implement-function-prototype-bind": {
    "no new support": `Function.prototype.myBind = function (t, ...a) { if (typeof this !== 'function') throw new TypeError(); const fn = this; return function (...b) { return fn.apply(t, [...a, ...b]); }; };`,
    "arrow wrapper": `Function.prototype.myBind = function (t, ...a) { const fn = this; return (...b) => fn.call(t, ...a, ...b); };`,
  },
  "polyfill-1010-implement-function-prototype-call-and-apply": {
    "string key overwrites": `Function.prototype.myCall = function (t, ...a) { const c = t == null ? globalThis : Object(t); c.fn = this; const r = c.fn(...a); delete c.fn; return r; }; Function.prototype.myApply = function (t, a) { return this.myCall(t, ...(a == null ? [] : Array.from(a))); };`,
    "no boxing": `Function.prototype.myCall = function (t, ...a) { const c = t == null ? globalThis : t; const k = Symbol(); try { c[k] = this; return c[k](...a); } finally { try { delete c[k]; } catch {} } }; Function.prototype.myApply = function (t, a) { return this.myCall(t, ...(a == null ? [] : Array.from(a))); };`,
    "spreads apply args": `Function.prototype.myCall = function (t, ...a) { const c = t == null ? globalThis : Object(t); const k = Symbol(); c[k] = this; try { return c[k](...a); } finally { delete c[k]; } }; Function.prototype.myApply = function (t, a) { return this.myCall(t, ...(a || [])); };`,
    "no cleanup on throw": `Function.prototype.myCall = function (t, ...a) { const c = t == null ? globalThis : Object(t); const k = Symbol(); c[k] = this; const r = c[k](...a); delete c[k]; return r; }; Function.prototype.myApply = function (t, a) { return this.myCall(t, ...(a == null ? [] : Array.from(a))); };`,
  },
  "polyfill-1011-implement-once-": {
    "checks the result": `function once(fn) { let r; return function (...a) { if (r === undefined || !r) r = fn.apply(this, a); return r; }; }`,
    "drops this": `function once(fn) { let done = false, r; return (...a) => { if (!done) { done = true; r = fn(...a); } return r; }; }`,
  },
  "polyfill-1012-implement-promise-all": {
    "push order": `function myPromiseAll(it) { return new Promise((res, rej) => { const a = [...it], r = []; if (!a.length) return res(r); a.forEach((p) => Promise.resolve(p).then((v) => { r.push(v); if (r.length === a.length) res(r); }, rej)); }); }`,
    "hangs on empty": `function myPromiseAll(it) { return new Promise((res, rej) => { const a = [...it], r = []; let n = a.length; a.forEach((p, i) => Promise.resolve(p).then((v) => { r[i] = v; if (--n === 0) res(r); }, rej)); }); }`,
    "throws synchronously": `function myPromiseAll(it) { const a = [...it]; return new Promise((res, rej) => { const r = []; let n = a.length; if (!n) return res(r); a.forEach((p, i) => Promise.resolve(p).then((v) => { r[i] = v; if (--n === 0) res(r); }, rej)); }); }`,
    "arrays only": `function myPromiseAll(a) { return new Promise((res, rej) => { if (!a || a.length === 0) return res([]); const r = new Array(a.length); let n = a.length; a.forEach((p, i) => Promise.resolve(p).then((v) => { r[i] = v; if (--n === 0) res(r); }, rej)); }); }`,
  },
  "polyfill-1013-implement-promise-allsettled": {
    "rejects": `function myPromiseAllSettled(it) { return new Promise((res, rej) => { const a = [...it], r = []; let n = a.length; if (!n) return res(r); a.forEach((p, i) => Promise.resolve(p).then((value) => { r[i] = { status: 'fulfilled', value }; if (--n === 0) res(r); }, rej)); }); }`,
    "extra keys": `function myPromiseAllSettled(it) { return new Promise((res) => { const a = [...it], r = []; let n = a.length; if (!n) return res(r); a.forEach((p, i) => Promise.resolve(p).then((value) => { r[i] = { status: 'fulfilled', value, reason: undefined }; if (--n === 0) res(r); }, (reason) => { r[i] = { status: 'rejected', value: undefined, reason }; if (--n === 0) res(r); })); }); }`,
  },
  "polyfill-1014-implement-promise-race": {
    "resolves empty": `function myPromiseRace(it) { return new Promise((res, rej) => { const a = [...it]; if (!a.length) return res(undefined); a.forEach((p) => Promise.resolve(p).then(res, rej)); }); }`,
    "throws synchronously": `function myPromiseRace(it) { const a = [...it]; return new Promise((res, rej) => a.forEach((p) => Promise.resolve(p).then(res, rej))); }`,
    "fulfilments only": `function myPromiseRace(it) { return new Promise((res) => { for (const p of it) Promise.resolve(p).then(res, () => {}); }); }`,
  },
  "polyfill-1015-implement-promise-any": {
    "errors in time order": `function myPromiseAny(it) { return new Promise((res, rej) => { const a = [...it], e = []; if (!a.length) return rej(new AggregateError(e, 'x')); a.forEach((p) => Promise.resolve(p).then(res, (r) => { e.push(r); if (e.length === a.length) rej(new AggregateError(e, 'x')); })); }); }`,
    "hangs on empty": `function myPromiseAny(it) { return new Promise((res, rej) => { const a = [...it], e = []; let n = a.length; a.forEach((p, i) => Promise.resolve(p).then(res, (r) => { e[i] = r; if (--n === 0) rej(new AggregateError(e, 'x')); })); }); }`,
    "plain Error": `function myPromiseAny(it) { return new Promise((res, rej) => { const a = [...it], e = []; let n = a.length; if (!n) return rej(new Error('all rejected')); a.forEach((p, i) => Promise.resolve(p).then(res, (r) => { e[i] = r; if (--n === 0) rej(new Error('all rejected')); })); }); }`,
  },
  "polyfill-1016-implement-debounce": {
    "no options": `function debounce(fn, wait) { let t = null; const d = function (...a) { clearTimeout(t); t = setTimeout(() => fn.apply(this, a), wait); }; d.cancel = () => clearTimeout(t); return d; }`,
    "leading fires twice on one call": `function debounce(fn, wait, { leading = false, trailing = true } = {}) { let t = null, la, lt; const d = function (...a) { const first = t === null; la = a; lt = this; clearTimeout(t); t = setTimeout(() => { t = null; if (trailing) fn.apply(lt, la); }, wait); if (leading && first) fn.apply(this, a); }; d.cancel = () => { clearTimeout(t); t = null; }; return d; }`,
    "no restart": `function debounce(fn, wait, { leading = false, trailing = true } = {}) { let t = null, la, lt; const d = function (...a) { la = a; lt = this; if (t !== null) return; if (leading) { fn.apply(this, a); la = null; } t = setTimeout(() => { t = null; if (trailing && la) fn.apply(lt, la); la = null; }, wait); }; d.cancel = () => { clearTimeout(t); t = null; la = null; }; return d; }`,
  },
  "polyfill-1017-implement-throttle": {
    "no trailing call": `function throttle(fn, wait) { let last = 0; const t = function (...a) { const now = Date.now(); if (now - last >= wait) { last = now; fn.apply(this, a); } }; t.cancel = () => {}; return t; }`,
    "trailing call does not open a window": `function throttle(fn, wait, { leading = true, trailing = true } = {}) { let timer = null, la, lt; const t = function (...a) { if (timer === null) { if (leading) fn.apply(this, a); else { la = a; lt = this; } timer = setTimeout(() => { timer = null; if (trailing && la) { fn.apply(lt, la); la = null; } }, wait); } else { la = a; lt = this; } }; t.cancel = () => { clearTimeout(timer); timer = null; la = null; }; return t; }`,
  },
  "polyfill-1018-implement-memoize": {
    "JSON.stringify key": `function memoize(fn, resolver) { const c = new Map(); return function (...a) { const k = resolver ? resolver.apply(this, a) : JSON.stringify(a); if (!c.has(k)) c.set(k, fn.apply(this, a)); return c.get(k); }; }`,
    "falsy results not cached": `function memoize(fn, resolver) { const root = new Map(); return function (...a) { let node = root; for (const x of resolver ? [resolver.apply(this, a)] : a) { if (!node.has(x)) node.set(x, new Map()); node = node.get(x); } if (!node.r) node.r = fn.apply(this, a); return node.r; }; }`,
  },
  "polyfill-1019-implement-curry": {
    "shared argument list": `function curry(fn) { const got = []; return function c(...a) { got.push(...a); if (got.length >= fn.length) return fn(...got.splice(0)); return c; }; }`,
    "one argument per call": `function curry(fn) { return function c(...a) { if (a.length >= fn.length) return fn(...a); return (x) => c(...a, x); }; }`,
  },
  "polyfill-1020-implement-compose-and-pipe": {
    "single argument": `function compose(...f) { return (x) => f.reduceRight((acc, g) => g(acc), x); } function pipe(...f) { return (x) => f.reduce((acc, g) => g(acc), x); }`,
    "eager": `function pipe(...f) { const first = f[0] ? f[0](0) : 0; return function (...a) { if (!f.length) return a[0]; let r = f[0](...a); for (let i = 1; i < f.length; i++) r = f[i](r); return r; }; } function compose(...f) { return pipe(...f.reverse()); }`,
  },
  "polyfill-1021-implement-object-assign": {
    "Object.keys only": `Object.myAssign = function (t, ...s) { if (t == null) throw new TypeError(); const to = Object(t); for (const x of s) { if (x == null) continue; for (const k of Object.keys(x)) to[k] = x[k]; } return to; };`,
    "copies descriptors": `Object.myAssign = function (t, ...s) { if (t == null) throw new TypeError(); const to = Object(t); for (const x of s) { if (x == null) continue; const from = Object(x); for (const k of Reflect.ownKeys(from)) { const d = Object.getOwnPropertyDescriptor(from, k); if (d.enumerable) Object.defineProperty(to, k, d); } } return to; };`,
  },
  "polyfill-1022-implement-object-create": {
    "no validation": `Object.myCreate = function (p, props) { function F() {} F.prototype = p; const o = new F(); if (p === null) Object.setPrototypeOf(o, null); if (props !== undefined) Object.defineProperties(o, props); return o; };`,
    "ignores null": `Object.myCreate = function (p, props) { if (p !== null && typeof p !== 'object' && typeof p !== 'function') throw new TypeError(); function F() {} F.prototype = p; const o = new F(); if (props !== undefined) Object.defineProperties(o, props); return o; };`,
    "ignores properties": `Object.myCreate = function (p) { if (p !== null && typeof p !== 'object' && typeof p !== 'function') throw new TypeError(); function F() {} F.prototype = p; const o = new F(); if (p === null) Object.setPrototypeOf(o, null); return o; };`,
  },
  "polyfill-1023-implement-object-keys-values-and-entries": {
    "includes inherited": `Object.myKeys = function (o) { if (o == null) throw new TypeError(); const k = []; for (const x in Object(o)) k.push(x); return k; }; Object.myValues = (o) => Object.myKeys(o).map((k) => Object(o)[k]); Object.myEntries = (o) => Object.myKeys(o).map((k) => [k, Object(o)[k]]);`,
    "values skip null check": `Object.myKeys = function (o) { if (o == null) return []; const k = []; for (const x in Object(o)) if (Object.prototype.hasOwnProperty.call(o, x)) k.push(x); return k; }; Object.myValues = (o) => Object.myKeys(o).map((k) => Object(o)[k]); Object.myEntries = (o) => Object.myKeys(o).map((k) => [k, Object(o)[k]]);`,
  },
  "polyfill-1024-implement-deep-clone": {
    "no Map/Set": `function deepClone(v, seen = new WeakMap()) { if (v === null || typeof v !== 'object') return v; if (seen.has(v)) return seen.get(v); if (v instanceof Date) return new Date(v.getTime()); if (v instanceof RegExp) return new RegExp(v.source, v.flags); const c = Array.isArray(v) ? [] : Object.create(Object.getPrototypeOf(v)); seen.set(v, c); for (const k of Reflect.ownKeys(v)) if (Object.prototype.propertyIsEnumerable.call(v, k)) c[k] = deepClone(v[k], seen); return c; }`,
    "no cycle tracking": `function deepClone(v) { if (v === null || typeof v !== 'object') return v; if (v instanceof Date) return new Date(v.getTime()); if (v instanceof RegExp) return new RegExp(v.source, v.flags); if (v instanceof Map) return new Map([...v].map(([k, x]) => [k, deepClone(x)])); if (v instanceof Set) return new Set([...v].map(deepClone)); const c = Array.isArray(v) ? [] : Object.create(Object.getPrototypeOf(v)); for (const k of Reflect.ownKeys(v)) if (Object.prototype.propertyIsEnumerable.call(v, k)) c[k] = deepClone(v[k]); return c; }`,
    "plain objects only": `function deepClone(v, seen = new WeakMap()) { if (v === null || typeof v !== 'object') return v; if (seen.has(v)) return seen.get(v); if (v instanceof Date) return new Date(v.getTime()); if (v instanceof RegExp) return new RegExp(v.source, v.flags); if (v instanceof Map) { const m = new Map(); seen.set(v, m); v.forEach((x, k) => m.set(k, deepClone(x, seen))); return m; } if (v instanceof Set) { const s = new Set(); seen.set(v, s); v.forEach((x) => s.add(deepClone(x, seen))); return s; } const c = Array.isArray(v) ? [] : {}; seen.set(v, c); for (const k of Object.keys(v)) c[k] = deepClone(v[k], seen); return c; }`,
  },
  "polyfill-1025-implement-eventemitter": {
    "live array in emit": `class EventEmitter { constructor() { this.l = {}; } on(e, f) { (this.l[e] = this.l[e] || []).push(f); return this; } off(e, f) { const a = this.l[e]; if (!a) return this; for (let i = a.length - 1; i >= 0; i--) if (a[i] === f || a[i].listener === f) { a.splice(i, 1); break; } return this; } emit(e, ...x) { const a = this.l[e]; if (!a || !a.length) return false; for (let i = 0; i < a.length; i++) a[i].apply(this, x); return true; } once(e, f) { const w = (...x) => { this.off(e, w); f.apply(this, x); }; w.listener = f; return this.on(e, w); } }`,
    "off removes all copies": `class EventEmitter { constructor() { this.l = {}; } on(e, f) { (this.l[e] = this.l[e] || []).push(f); return this; } off(e, f) { if (this.l[e]) this.l[e] = this.l[e].filter((g) => g !== f && g.listener !== f); return this; } emit(e, ...x) { const a = this.l[e]; if (!a || !a.length) return false; [...a].forEach((g) => g.apply(this, x)); return true; } once(e, f) { const w = (...x) => { this.off(e, w); f.apply(this, x); }; w.listener = f; return this.on(e, w); } }`,
    "once not removable by original": `class EventEmitter { constructor() { this.l = {}; } on(e, f) { (this.l[e] = this.l[e] || []).push(f); return this; } off(e, f) { const a = this.l[e]; if (!a) return this; const i = a.lastIndexOf(f); if (i >= 0) a.splice(i, 1); return this; } emit(e, ...x) { const a = this.l[e]; if (!a || !a.length) return false; [...a].forEach((g) => g.apply(this, x)); return true; } once(e, f) { const w = (...x) => { this.off(e, w); f.apply(this, x); }; return this.on(e, w); } }`,
  },
};

// ── Main ─────────────────────────────────────────────────────────────────────
const { jsPolyfillQuestions, reactPolyfillQuestions, polyfillMistakes } = await loadData();
const { REACT_MUTANTS } = await import("./reactMutants.mjs");
const ALL_MUTANTS = { ...MUTANTS, ...REACT_MUTANTS };
const allQuestions = [...jsPolyfillQuestions, ...reactPolyfillQuestions];
const live = process.argv.includes("--live");
let failures = 0;
const fail = (msg) => { failures++; console.log("  ✗ " + msg); };

const summarize = (r) =>
  r.error ? `error: ${r.error}` : r.timed_out ? `timed out (${r.results.length} results)` : `${r.results.filter((x) => x.passed).length}/${r.results.length} passed`;

console.log(`Validating ${jsPolyfillQuestions.length} JavaScript and ${reactPolyfillQuestions.length} React polyfill questions\n`);
const slugs = new Set();
for (const q of allQuestions) {
  console.log(`${q.slug}  (${q.testCount} tests)`);
  if (slugs.has(q.slug)) fail("duplicate slug");
  slugs.add(q.slug);

  const sol = await runTests(q.solutionCode, q.testCode);
  const solOk = !sol.error && !sol.timed_out && sol.results.length === q.testCount && sol.results.every((r) => r.passed);
  if (!solOk) {
    fail(`solution: ${summarize(sol)}`);
    for (const r of sol.results.filter((r) => !r.passed)) console.log(`      FAIL ${r.name} — ${r.detail}`);
  } else console.log(`  ✓ solution passes ${sol.results.length}/${q.testCount}`);

  const stub = await runTests(q.starterCode, q.testCode);
  const stubPasses = stub.results.filter((r) => r.passed).length;
  if (stub.error || stub.timed_out || stub.results.length !== q.testCount || stubPasses === q.testCount) {
    fail(`starter code: ${summarize(stub)} (expected every test to report, and at least one to fail)`);
  } else console.log(`  ✓ starter fails ${q.testCount - stubPasses}/${q.testCount}`);

  const mutants = ALL_MUTANTS[q.slug] ?? {};
  if (Object.keys(mutants).length === 0) fail("no known-wrong implementations to check against");
  // The page's "Common wrong answers" section: one entry per wrong
  // implementation, each naming a test that implementation really fails.
  const mistakes = polyfillMistakes[q.slug] ?? [];
  const testNames = new Set(sol.results.map((r) => r.name));
  for (const mk of mistakes) {
    if (!(mk.mutant in mutants)) fail(`mistake "${mk.title}" refers to unknown wrong implementation "${mk.mutant}"`);
    if (!testNames.has(mk.test)) fail(`mistake "${mk.title}" names a test that doesn't exist: "${mk.test}"`);
  }
  for (const [label, code] of Object.entries(mutants)) {
    const m = await runTests(code, q.testCode);
    const failed = new Set(m.results.filter((r) => !r.passed).map((r) => r.name));
    const caught = m.error || m.timed_out || failed.size > 0;
    if (!caught) fail(`wrong implementation "${label}" passes every test`);
    else {
      const first = m.results.find((r) => !r.passed);
      console.log(`  ✓ catches "${label}"${first ? ` (${first.name})` : ` (${summarize(m)})`}`);
    }
    const documented = mistakes.filter((mk) => mk.mutant === label);
    if (documented.length === 0) fail(`wrong implementation "${label}" has no entry in src/data/polyfillMistakes.ts`);
    for (const mk of documented) {
      if (!failed.has(mk.test)) fail(`mistake "${mk.title}" says "${mk.test}" catches it, but that test passes`);
    }
  }
}

if (live) {
  const file = new URL("./live-polyfills.json", import.meta.url);
  if (!existsSync(file)) {
    console.log("\n--live: run export-polyfills.mjs first");
    process.exit(1);
  }
  const docs = JSON.parse(readFileSync(file, "utf8"));
  console.log("\nLive Firestore documents (report only)");
  for (const d of docs) {
    if (d.track === "javascript" || d.track === "react") {
      const q = allQuestions.find((x) => x.slug === d.slug);
      if (!q) { console.log(`  ? ${d.slug}: not in the question data files`); continue; }
      const oldOwn = await runTests(d.solutionCode, d.testCode);
      const oldNew = await runTests(d.solutionCode, q.testCode);
      const failed = oldNew.results.filter((r) => !r.passed).map((r) => r.name);
      console.log(`  ${d.slug}: old solution vs old tests ${summarize(oldOwn)}; vs new tests ${summarize(oldNew)}${failed.length ? ` [fails: ${failed.join("; ")}]` : ""}`);
    } else {
      const r = await runTests(d.solutionCode, d.testCode);
      const ok = !r.error && !r.timed_out && r.results.length > 0 && r.results.every((x) => x.passed);
      console.log(`  ${ok ? "✓" : "✗"} [${d.track}] ${d.slug}: ${summarize(r)}`);
      if (!ok) for (const x of r.results.filter((x) => !x.passed)) console.log(`      FAIL ${x.name} — ${x.detail}`);
    }
  }
}

console.log(failures ? `\n${failures} problem(s)` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
