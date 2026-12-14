/**
 * src/data/jsPolyfillHarness.ts
 *
 * The test harness every JavaScript polyfill question's testCode is built
 * with. The app runs `userCode + "\n\n" + testCode` in the sandboxed iframe of
 * lib/codeRunner.ts, so the harness has to work as plain browser JavaScript:
 *
 * - Each test runs on its own, so one exception can't hide the rest.
 * - Tests may be async. They all start at once and report in order, and each
 *   has a 1s limit, so a promise that never settles fails that test instead of
 *   using up the runner's 3s for the whole run.
 * - Results are console.log lines in the format PolyfillCard parses:
 *     PASS: <name>
 *     FAIL: <name> — <what was expected and what happened>
 * - Everything lives inside one async IIFE, so the harness's names can't
 *   clash with the user's top-level declarations.
 */

const HARNESS_HEAD = `// ── Test harness: runs after your code. Each test runs on its own. ──
(async () => {
  const tests = [];
  const test = (name, fn) => tests.push([name, fn]);

  const show = (v, seen = new Set()) => {
    if (typeof v === 'string') return JSON.stringify(v);
    if (typeof v === 'function') return 'function ' + (v.name || '(anonymous)');
    if (v === null || typeof v !== 'object') return Object.is(v, -0) ? '-0' : String(v);
    if (seen.has(v)) return '[Circular]';
    seen.add(v);
    let s;
    if (Array.isArray(v)) {
      const parts = [];
      for (let i = 0; i < v.length; i++) parts.push(i in v ? show(v[i], seen) : '<hole>');
      s = '[' + parts.join(', ') + ']';
    } else if (v instanceof Date) s = 'Date(' + (isNaN(v) ? 'Invalid' : v.toISOString()) + ')';
    else if (v instanceof RegExp) s = String(v);
    else if (v instanceof Error) s = v.name + '(' + JSON.stringify(v.message) + ')';
    else if (v instanceof Map) s = 'Map{' + [...v].map(([k, x]) => show(k, seen) + ' => ' + show(x, seen)).join(', ') + '}';
    else if (v instanceof Set) s = 'Set{' + [...v].map((x) => show(x, seen)).join(', ') + '}';
    else if (typeof v.then === 'function') s = 'Promise';
    else s = '{' + Object.keys(v).map((k) => k + ': ' + show(v[k], seen)).join(', ') + '}';
    seen.delete(v);
    return s.length > 160 ? s.slice(0, 157) + '...' : s;
  };

  const same = (a, b, seen = new Map()) => {
    if (Object.is(a, b)) return true;
    if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
    if (seen.get(a) === b) return true;
    seen.set(a, b);
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
    if (a instanceof Date) return a.getTime() === b.getTime();
    if (a instanceof RegExp) return String(a) === String(b);
    if (a instanceof Map || a instanceof Set) {
      return a.size === b.size && same([...a], [...b], seen);
    }
    if (Array.isArray(a)) {
      if (a.length !== b.length) return false;
      for (let i = 0; i < a.length; i++) {
        if ((i in a) !== (i in b) || !same(a[i], b[i], seen)) return false;
      }
      return true;
    }
    const ka = Object.keys(a), kb = Object.keys(b);
    return ka.length === kb.length && ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && same(a[k], b[k], seen));
  };

  const expectEqual = (actual, expected, what) => {
    if (!same(actual, expected)) {
      throw new Error((what ? what + ': ' : '') + 'expected ' + show(expected) + ', got ' + show(actual));
    }
  };
  const expectTrue = (condition, message) => {
    if (!condition) throw new Error(message);
  };
  const expectThrows = (fn, ErrorType, what) => {
    try {
      fn();
    } catch (e) {
      if (ErrorType && !(e instanceof ErrorType)) {
        throw new Error(what + ': expected a ' + ErrorType.name + ', got ' + show(e));
      }
      return e;
    }
    throw new Error(what + ': expected it to throw' + (ErrorType ? ' a ' + ErrorType.name : '') + ', but it did not');
  };
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const resolveAfter = (ms, value) => new Promise((resolve) => setTimeout(() => resolve(value), ms));
  const rejectAfter = (ms, reason) => new Promise((_, reject) => setTimeout(() => reject(reason), ms));
  // Reports how a promise ends, or 'pending' if it hasn't settled within ms.
  const outcome = (promise, ms = 200) => {
    if (!promise || typeof promise.then !== 'function') {
      return Promise.resolve({ status: 'not a promise', value: promise });
    }
    return Promise.race([
      promise.then((value) => ({ status: 'fulfilled', value }), (reason) => ({ status: 'rejected', reason })),
      sleep(ms).then(() => ({ status: 'pending' })),
    ]);
  };

  // ── Tests ──
`;

const HARNESS_TAIL = `
  // ── Run ──
  // Start every test at once (each has its own instances, so they can't
  // interfere), then report in order. A run takes as long as its slowest
  // test, not the sum of them, which keeps it inside the 3s limit.
  const running = tests.map(([name, fn]) => {
    let timer;
    return Promise.race([
      Promise.resolve().then(fn),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('timed out after 1s: a promise never settled or a timer never fired')), 1000);
      }),
    ]).then(
      () => 'PASS: ' + name,
      (e) => 'FAIL: ' + name + ' — ' + (e instanceof Error ? e.message : 'threw ' + show(e)),
    ).finally(() => clearTimeout(timer));
  });
  for (const result of running) console.log(await result);
})();`;

/** Wraps a question's test() calls in the shared harness. */
export function withHarness(tests: string): string {
  return HARNESS_HEAD + tests.trim().replace(/^/gm, "  ") + "\n" + HARNESS_TAIL;
}

/** Number of test() calls, for the question's testCount field. */
export function countTests(tests: string): number {
  return (tests.match(/^\s*test\(/gm) ?? []).length;
}
