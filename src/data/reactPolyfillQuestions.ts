/**
 * src/data/reactPolyfillQuestions.ts
 *
 * Source of truth for the 25 React polyfill questions (Firestore `questions`,
 * type "polyfill", track "react"). Each entry is matched to its Firestore
 * document by `slug`, which never changes, so progress and links survive edits.
 *
 * These run in the same sandbox as the JavaScript polyfills, without React:
 * each question models one piece of React (hooks by call order, a store, an
 * element, a reconciler step) in plain JavaScript.
 *
 * Change a question here, then:
 *   1. yarn node scripts/polyfill/validate.mjs   (every solution must pass, every stub must fail)
 *   2. /admin/seed → "Sync React polyfills"      (updates the live documents by slug)
 *
 * Tests use the harness in jsPolyfillHarness.ts. Code strings avoid backticks
 * and "${" so they can sit in template literals.
 */

import type { Difficulty } from "@/types/question";
import { countTests, withHarness } from "./jsPolyfillHarness";

export interface ReactPolyfillSource {
  slug: string;
  title: string;
  methodName: string;
  category:
    | "Hooks Implementation"
    | "State Management"
    | "Component Patterns"
    | "React Utilities"
    | "Virtual DOM";
  difficulty: Difficulty;
  /** Plain text. Lines starting with "• " render as a list. */
  question: string;
  starterCode: string;
  solutionCode: string;
  /** test(...) calls only; wrapped in the harness when synced. */
  tests: string;
  hints: string[];
  explanation: string;
  keyInsight: string;
  tags: string[];
}

const q = (s: ReactPolyfillSource) => s;

// Hook questions model a component as a function called once per render.
// Tests "render" by resetting the cursor and calling the hooks again.
const HOOK_TEST_HELPERS = `
const fresh = () => { hooks = []; resetCursor(); };
const render = (component) => { resetCursor(); return component(); };`;

export const reactPolyfillSources: ReactPolyfillSource[] = [
  // ─── HOOKS IMPLEMENTATION ──────────────────────────────────────────────────
  q({
    slug: "polyfill-2001-implement-usestate",
    title: "Implement useState",
    methodName: "useState",
    category: "Hooks Implementation",
    difficulty: "advanced",
    tags: ["hooks", "useState", "state", "call-order", "lazy-initialization"],
    question: `Implement useState(initialValue), returning [state, setState], the way React tracks hooks: by the order they are called in, using the hooks array and a cursor.

A "render" is: resetCursor(), then call the hooks again in the same order.

Requirements:
• On the first render, return initialValue. If initialValue is a function, call it once and use its result (lazy initialisation).
• setState(value) stores value; the next render returns it.
• setState(fn) calls fn with the latest state, so two updaters in a row both apply.
• A state set to undefined stays undefined: don't confuse it with "not initialised yet".
• setState is the same function on every render.
• Each useState call in a render has its own slot.`,
    starterCode: `let hooks = [];
let cursor = 0;

function useState(initialValue) {
  // Your implementation here
}

function resetCursor() { cursor = 0; }`,
    solutionCode: `let hooks = [];
let cursor = 0;

function useState(initialValue) {
  const index = cursor++;
  if (!(index in hooks)) {
    // First render for this slot: create it once, with a stable setter.
    const slot = {
      value: typeof initialValue === 'function' ? initialValue() : initialValue,
    };
    slot.setState = (next) => {
      slot.value = typeof next === 'function' ? next(slot.value) : next;
    };
    hooks[index] = slot;
  }
  return [hooks[index].value, hooks[index].setState];
}

function resetCursor() { cursor = 0; }`,
    tests: `${HOOK_TEST_HELPERS}
test('returns the initial value on the first render', () => {
  fresh();
  const result = render(() => useState(0));
  if (!Array.isArray(result)) throw new Error("Expected [state, setState], received " + String(result));
  const [count] = result;
  expectEqual(count, 0);
});
test('the next render returns the value passed to setState', () => {
  fresh();
  const [, setCount] = render(() => useState(0));
  setCount(5);
  expectEqual(render(() => useState(0))[0], 5);
});
test('updater functions receive the latest state', () => {
  fresh();
  const [, setCount] = render(() => useState(1));
  setCount((c) => c + 1);
  setCount((c) => c * 10);
  expectEqual(render(() => useState(1))[0], 20);
});
test('calls a lazy initialiser once, not on every render', () => {
  fresh();
  let calls = 0;
  const init = () => { calls++; return 'ready'; };
  render(() => useState(init));
  const [value] = render(() => useState(init));
  expectEqual(value, 'ready');
  expectEqual(calls, 1, 'initialiser calls');
});
test('keeps a state set to undefined', () => {
  fresh();
  const [, setValue] = render(() => useState('start'));
  setValue(undefined);
  expectEqual(render(() => useState('start'))[0], undefined);
});
test('setState is the same function on every render', () => {
  fresh();
  const [, first] = render(() => useState(0));
  first(1);
  const [, second] = render(() => useState(0));
  expectTrue(first === second, 'a new setState function was returned on the second render');
});
test('each useState call has its own slot', () => {
  fresh();
  const [[, setA]] = render(() => [useState('a'), useState('b')]);
  setA('A');
  const [[a], [b]] = render(() => [useState('a'), useState('b')]);
  expectEqual([a, b], ['A', 'b']);
});`,
    hints: [
      "Take the slot index from the cursor and increment it: the first useState call in a render gets slot 0, the second slot 1.",
      "Check whether the slot exists with `index in hooks`, not by comparing the value with undefined: a state can be undefined.",
      "Create the setter once, when the slot is created, and have it close over the slot object, so it is stable and always reads the latest value.",
    ],
    explanation:
      "Each call takes the next index from the cursor, so hooks are identified purely by call order. The first time a slot is seen, it is created with the initial value (calling it if it is a function) and a setter that closes over the slot. Because the setter reads slot.value when it runs, consecutive updaters build on each other, and because it is created once it keeps the same identity across renders. Checking `index in hooks` rather than `hooks[index] === undefined` means a state set to undefined is not mistaken for an empty slot.",
    keyInsight:
      "React tracks hooks by call order, not by name: the cursor into an array is the whole mechanism. That is why hooks can't be called conditionally.",
  }),

  q({
    slug: "polyfill-2002-implement-usereducer",
    title: "Implement useReducer",
    methodName: "useReducer",
    category: "Hooks Implementation",
    difficulty: "advanced",
    tags: ["hooks", "useReducer", "reducer", "dispatch", "lazy-initialization"],
    question: `Implement useReducer(reducer, initialArg, init), returning [state, dispatch], using the hooks array and cursor (a render is resetCursor(), then the same hook calls in the same order).

Requirements:
• The initial state is initialArg, or init(initialArg) when init is given. Call init only once.
• dispatch(action) sets the state to reducer(state, action); the next render returns it.
• Several dispatches between renders apply in order, each to the previous result.
• dispatch is the same function on every render.
• dispatch uses the reducer from the most recent render, like React.
• Each useReducer call has its own state.`,
    starterCode: `let hooks = [];
let cursor = 0;

function useReducer(reducer, initialArg, init) {
  // Your implementation here
}

function resetCursor() { cursor = 0; }`,
    solutionCode: `let hooks = [];
let cursor = 0;

function useReducer(reducer, initialArg, init) {
  const index = cursor++;
  if (!(index in hooks)) {
    const slot = {
      state: init ? init(initialArg) : initialArg,
      reducer,
    };
    slot.dispatch = (action) => {
      slot.state = slot.reducer(slot.state, action);
    };
    hooks[index] = slot;
  }
  const slot = hooks[index];
  slot.reducer = reducer; // dispatch always uses the latest reducer
  return [slot.state, slot.dispatch];
}

function resetCursor() { cursor = 0; }`,
    tests: `${HOOK_TEST_HELPERS}
const counter = (state, action) => {
  switch (action.type) {
    case 'add': return state + action.by;
    case 'double': return state * 2;
    default: return state;
  }
};
test('returns the initial state', () => {
  fresh();
  expectEqual(render(() => useReducer(counter, 3))[0], 3);
});
test('dispatch applies the reducer for the next render', () => {
  fresh();
  const [, dispatch] = render(() => useReducer(counter, 0));
  dispatch({ type: 'add', by: 4 });
  expectEqual(render(() => useReducer(counter, 0))[0], 4);
});
test('several dispatches apply in order', () => {
  fresh();
  const [, dispatch] = render(() => useReducer(counter, 1));
  dispatch({ type: 'add', by: 2 });
  dispatch({ type: 'double' });
  expectEqual(render(() => useReducer(counter, 1))[0], 6);
});
test('init(initialArg) sets the initial state, once', () => {
  fresh();
  let calls = 0;
  const init = (n) => { calls++; return n * 10; };
  const [first] = render(() => useReducer(counter, 5, init));
  render(() => useReducer(counter, 5, init));
  expectEqual(first, 50);
  expectEqual(calls, 1, 'init calls');
});
test('dispatch is the same function on every render', () => {
  fresh();
  const [, d1] = render(() => useReducer(counter, 0));
  const [, d2] = render(() => useReducer(counter, 0));
  expectTrue(d1 === d2, 'a new dispatch function was returned on the second render');
});
test('dispatch uses the reducer from the latest render', () => {
  fresh();
  const [, dispatch] = render(() => useReducer(counter, 1));
  const tripler = (state) => state * 3;
  render(() => useReducer(tripler, 1));
  dispatch({ type: 'anything' });
  expectEqual(render(() => useReducer(tripler, 1))[0], 3);
});
test('each useReducer call has its own state', () => {
  fresh();
  const [[, dispatchA]] = render(() => [useReducer(counter, 0), useReducer(counter, 100)]);
  dispatchA({ type: 'add', by: 1 });
  const [[a], [b]] = render(() => [useReducer(counter, 0), useReducer(counter, 100)]);
  expectEqual([a, b], [1, 100]);
});`,
    hints: [
      "Store the slot as an object, { state, reducer, dispatch }, so dispatch can close over it.",
      "Create dispatch once, when the slot is created. On later renders, only update slot.reducer.",
      "dispatch should read slot.reducer when it runs, not the reducer it saw when it was created.",
    ],
    explanation:
      "The slot is created on the first render with the initial state (from init(initialArg) if init is given) and a dispatch function that closes over the slot. Every render stores the current reducer on the slot, and dispatch reads it when called, so a dispatch held from an earlier render still runs the latest reducer. Because dispatch updates slot.state in place, consecutive dispatches each start from the previous result.",
    keyInsight:
      "dispatch never changes identity, but it always runs the latest reducer. That's why dispatch is safe to leave out of dependency arrays.",
  }),

  q({
    slug: "polyfill-2003-implement-useref",
    title: "Implement useRef",
    methodName: "useRef",
    category: "Hooks Implementation",
    difficulty: "core",
    tags: ["hooks", "useRef", "refs", "identity"],
    question: `Implement useRef(initialValue) using the hooks array and cursor (a render is resetCursor(), then the same hook calls in the same order).

Requirements:
• Return an object { current: initialValue } on the first render.
• Return the same object on every later render, ignoring the initialValue passed then.
• Changes to .current persist across renders.
• A function initialValue is stored as is: useRef doesn't call it.
• Each useRef call has its own object.`,
    starterCode: `let hooks = [];
let cursor = 0;

function useRef(initialValue) {
  // Your implementation here
}

function resetCursor() { cursor = 0; }`,
    solutionCode: `let hooks = [];
let cursor = 0;

function useRef(initialValue) {
  const index = cursor++;
  if (!(index in hooks)) {
    hooks[index] = { current: initialValue };
  }
  return hooks[index];
}

function resetCursor() { cursor = 0; }`,
    tests: `${HOOK_TEST_HELPERS}
test('returns { current: initialValue } on the first render', () => {
  fresh();
  expectEqual(render(() => useRef(7)), { current: 7 });
});
test('returns the same object on every render', () => {
  fresh();
  const first = render(() => useRef(0));
  const second = render(() => useRef(0));
  expectTrue(first === second, 'got a different object on the second render');
});
test('changes to current persist', () => {
  fresh();
  render(() => useRef(0)).current = 42;
  expectEqual(render(() => useRef(0)).current, 42);
});
test('ignores the initial value after the first render', () => {
  fresh();
  render(() => useRef('first'));
  expectEqual(render(() => useRef('second')).current, 'first');
});
test('stores a function initial value without calling it', () => {
  fresh();
  const fn = () => 'called';
  expectTrue(render(() => useRef(fn)).current === fn, 'current should be the function itself');
});
test('each useRef call has its own object', () => {
  fresh();
  const [a, b] = render(() => [useRef(1), useRef(2)]);
  a.current = 10;
  const [a2, b2] = render(() => [useRef(1), useRef(2)]);
  expectEqual([a2.current, b2.current], [10, 2]);
  expectTrue(a !== b, 'both calls returned the same object');
});`,
    hints: [
      "useRef is useState without a setter: the slot holds one object, created on the first render.",
      "Return the stored object itself, not a copy, so .current changes are seen next time.",
    ],
    explanation:
      "On the first render for a slot, store { current: initialValue }; on every render, return that stored object. Because the same object comes back each time, writing .current is visible on the next render, and nothing about it triggers a render. Unlike useState, useRef has no lazy initialiser, so a function is stored as the value.",
    keyInsight:
      "A ref is a box that keeps its identity for the component's lifetime. Writing .current doesn't schedule a render, which is the whole difference from state.",
  }),

  q({
    slug: "polyfill-2004-implement-usememo",
    title: "Implement useMemo",
    methodName: "useMemo",
    category: "Hooks Implementation",
    difficulty: "advanced",
    tags: ["hooks", "useMemo", "dependencies", "Object.is", "memoization"],
    question: `Implement useMemo(factory, deps) using the hooks array and cursor (a render is resetCursor(), then the same hook calls in the same order).

Requirements:
• On the first render, call factory() and return its result.
• On later renders, return the cached value if every dependency is unchanged, without calling factory.
• Compare dependencies one by one with Object.is, like React (so NaN equals NaN).
• Recompute when any dependency changes, or when the number of dependencies changes.
• With no deps array (undefined), recompute on every render.
• With an empty array, compute once.`,
    starterCode: `let hooks = [];
let cursor = 0;

function useMemo(factory, deps) {
  // Your implementation here
}

function resetCursor() { cursor = 0; }`,
    solutionCode: `let hooks = [];
let cursor = 0;

function depsEqual(prev, next) {
  if (prev === undefined || next === undefined) return false;
  if (prev.length !== next.length) return false;
  return next.every((dep, i) => Object.is(dep, prev[i]));
}

function useMemo(factory, deps) {
  const index = cursor++;
  const slot = hooks[index];
  if (slot && depsEqual(slot.deps, deps)) {
    return slot.value;
  }
  const value = factory();
  hooks[index] = { value, deps };
  return value;
}

function resetCursor() { cursor = 0; }`,
    tests: `${HOOK_TEST_HELPERS}
test('computes on the first render', () => {
  fresh();
  expectEqual(render(() => useMemo(() => 2 + 3, [1])), 5);
});
test('returns the cached value when deps are unchanged', () => {
  fresh();
  let calls = 0;
  const first = render(() => useMemo(() => { calls++; return { n: 1 }; }, ['a', 1]));
  const second = render(() => useMemo(() => { calls++; return { n: 1 }; }, ['a', 1]));
  expectEqual(calls, 1, 'factory calls');
  expectTrue(first === second, 'returned a new value instead of the cached one');
});
test('recomputes when a dependency changes', () => {
  fresh();
  render(() => useMemo(() => 'x1', [1]));
  expectEqual(render(() => useMemo(() => 'x2', [2])), 'x2');
});
test('compares deps with Object.is (NaN is unchanged)', () => {
  fresh();
  let calls = 0;
  render(() => useMemo(() => ++calls, [NaN]));
  render(() => useMemo(() => ++calls, [NaN]));
  expectEqual(calls, 1, 'factory calls');
});
test('compares objects by reference', () => {
  fresh();
  let calls = 0;
  render(() => useMemo(() => ++calls, [{ id: 1 }]));
  render(() => useMemo(() => ++calls, [{ id: 1 }]));
  expectEqual(calls, 2, 'factory calls (a new object is a new dependency)');
});
test('recomputes when the number of deps changes', () => {
  fresh();
  let calls = 0;
  render(() => useMemo(() => ++calls, [1]));
  render(() => useMemo(() => ++calls, [1, 2]));
  expectEqual(calls, 2, 'factory calls');
});
test('no deps array: recomputes on every render', () => {
  fresh();
  let calls = 0;
  render(() => useMemo(() => ++calls));
  render(() => useMemo(() => ++calls));
  render(() => useMemo(() => ++calls));
  expectEqual(calls, 3, 'factory calls');
});
test('empty deps array: computes once', () => {
  fresh();
  let calls = 0;
  render(() => useMemo(() => ++calls, []));
  render(() => useMemo(() => ++calls, []));
  expectEqual(calls, 1, 'factory calls');
});`,
    hints: [
      "Store { value, deps } in the slot. On each render, decide whether the stored deps still match the new ones.",
      "Write a small depsEqual(prev, next): undefined on either side means \"not equal\", different lengths mean not equal, otherwise compare each item with Object.is.",
      "Comparing the arrays themselves (prev === next) never matches: each render passes a new array.",
    ],
    explanation:
      "The slot stores the last value and the deps it was computed with. On each render, if a slot exists and depsEqual says every dependency is the same by Object.is, the cached value is returned and factory isn't called. Otherwise factory runs and the slot is replaced. A missing deps array makes depsEqual return false, so the value is recomputed every render, and an empty array always matches itself, so it is computed once.",
    keyInsight:
      "Dependencies are compared item by item with Object.is, never as arrays: a new array with the same values counts as unchanged, while a new object with the same contents counts as changed.",
  }),

  q({
    slug: "polyfill-2005-implement-usecallback",
    title: "Implement useCallback",
    methodName: "useCallback",
    category: "Hooks Implementation",
    difficulty: "core",
    tags: ["hooks", "useCallback", "dependencies", "referential-equality"],
    question: `Implement useCallback(fn, deps) using the hooks array and cursor (a render is resetCursor(), then the same hook calls in the same order).

Requirements:
• Return fn itself on the first render. Don't call it.
• On later renders, return the previously stored function if every dependency is unchanged (Object.is), even though a new fn is passed.
• Return the new fn when a dependency changes, or when the number of dependencies changes.
• With no deps array, return the new fn every render.
A depsEqual helper is provided.`,
    starterCode: `let hooks = [];
let cursor = 0;

function depsEqual(prev, next) {
  if (prev === undefined || next === undefined) return false;
  if (prev.length !== next.length) return false;
  return next.every((dep, i) => Object.is(dep, prev[i]));
}

function useCallback(fn, deps) {
  // Your implementation here
}

function resetCursor() { cursor = 0; }`,
    solutionCode: `let hooks = [];
let cursor = 0;

function depsEqual(prev, next) {
  if (prev === undefined || next === undefined) return false;
  if (prev.length !== next.length) return false;
  return next.every((dep, i) => Object.is(dep, prev[i]));
}

function useCallback(fn, deps) {
  const index = cursor++;
  const slot = hooks[index];
  if (slot && depsEqual(slot.deps, deps)) {
    return slot.fn;
  }
  hooks[index] = { fn, deps };
  return fn;
}

function resetCursor() { cursor = 0; }`,
    tests: `${HOOK_TEST_HELPERS}
test('returns the function on the first render', () => {
  fresh();
  const fn = (x) => x * 2;
  expectTrue(render(() => useCallback(fn, [1])) === fn, 'did not return the function passed in');
});
test('does not call the function', () => {
  fresh();
  let calls = 0;
  render(() => useCallback(() => { calls++; }, []));
  expectEqual(calls, 0, 'calls');
});
test('keeps the first function while deps are unchanged', () => {
  fresh();
  const first = render(() => useCallback(() => 'first', ['a']));
  const second = render(() => useCallback(() => 'second', ['a']));
  expectTrue(first === second, 'returned the new function although deps did not change');
  expectEqual(second(), 'first');
});
test('returns the new function when a dep changes', () => {
  fresh();
  render(() => useCallback(() => 'old', [1]));
  const next = render(() => useCallback(() => 'new', [2]));
  expectEqual(next(), 'new');
});
test('treats NaN deps as unchanged', () => {
  fresh();
  const first = render(() => useCallback(() => 1, [NaN]));
  const second = render(() => useCallback(() => 2, [NaN]));
  expectTrue(first === second, 'NaN dependency was treated as changed');
});
test('no deps array: a new function every render', () => {
  fresh();
  const a = () => 'a';
  const b = () => 'b';
  render(() => useCallback(a));
  expectTrue(render(() => useCallback(b)) === b, 'returned the old function without a deps array');
});
test('each useCallback call has its own slot', () => {
  fresh();
  const f1 = () => 1;
  const f2 = () => 2;
  const [a, b] = render(() => [useCallback(f1, []), useCallback(f2, [])]);
  expectTrue(a === f1 && b === f2, 'the two calls shared a slot');
});`,
    hints: [
      "This is useMemo, except the stored value is fn itself rather than the result of calling it.",
      "Store { fn, deps }. When depsEqual(stored deps, new deps), return the stored fn.",
    ],
    explanation:
      "The slot stores the function and the deps it was stored with. On later renders, if depsEqual reports no change, the stored function is returned and the newly created one is discarded; otherwise the new function and deps replace the slot. useCallback(fn, deps) is the same as useMemo(() => fn, deps).",
    keyInsight:
      "useCallback doesn't make a function faster; it keeps its identity stable so React.memo children and effect dependency arrays don't see a change every render.",
  }),

  q({
    slug: "polyfill-2006-implement-useeffect-with-cleanup",
    title: "Implement useEffect with cleanup",
    methodName: "useEffect",
    category: "Hooks Implementation",
    difficulty: "expert",
    tags: ["hooks", "useEffect", "cleanup", "dependencies", "commit-phase"],
    question: `Implement useEffect(effect, deps), plus flushEffects() and unmount(), using the hooks array and cursor (a render is resetCursor(), then the same hook calls in the same order).

Effects don't run during render. useEffect only records which effects need to run; flushEffects() runs them afterwards, the way React runs effects after the commit.

Requirements:
• An effect runs after the first render (on flushEffects), not during useEffect.
• It runs again after a render only if a dependency changed (Object.is), or on every render when deps is undefined. With [] it runs once.
• If an effect returned a function, call that cleanup before the effect runs again.
• Ignore return values that aren't functions.
• unmount() calls every remaining cleanup.`,
    starterCode: `let hooks = [];
let cursor = 0;
let pendingEffects = [];

function useEffect(effect, deps) {
  // Record the effect if it needs to run; don't run it here
}

function flushEffects() {
  // Run the recorded effects (cleanup first)
}

function unmount() {
  // Run every remaining cleanup
}

function resetCursor() { cursor = 0; }`,
    solutionCode: `let hooks = [];
let cursor = 0;
let pendingEffects = [];

function depsChanged(prev, next) {
  if (prev === undefined || next === undefined) return true;
  if (prev.length !== next.length) return true;
  return next.some((dep, i) => !Object.is(dep, prev[i]));
}

function useEffect(effect, deps) {
  const index = cursor++;
  const isNew = !(index in hooks);
  if (isNew) hooks[index] = { deps: undefined, cleanup: null };
  const slot = hooks[index];
  if (isNew || depsChanged(slot.deps, deps)) {
    slot.deps = deps;
    pendingEffects.push({ slot, effect });
  }
}

function flushEffects() {
  const queue = pendingEffects;
  pendingEffects = [];
  for (const { slot, effect } of queue) {
    if (slot.cleanup) {
      const cleanup = slot.cleanup;
      slot.cleanup = null;
      cleanup();
    }
    const result = effect();
    slot.cleanup = typeof result === 'function' ? result : null;
  }
}

function unmount() {
  pendingEffects = [];
  for (const slot of hooks) {
    if (slot && slot.cleanup) {
      const cleanup = slot.cleanup;
      slot.cleanup = null;
      cleanup();
    }
  }
}

function resetCursor() { cursor = 0; }`,
    tests: `${HOOK_TEST_HELPERS}
const commit = (component) => { render(component); flushEffects(); };
const startFresh = () => { fresh(); pendingEffects = []; };
test('does not run the effect during render', () => {
  startFresh();
  let runs = 0;
  render(() => useEffect(() => { runs++; }, []));
  expectEqual(runs, 0, 'runs before flushEffects');
  flushEffects();
  expectEqual(runs, 1, 'runs after flushEffects');
});
test('skips the effect when deps are unchanged', () => {
  startFresh();
  let runs = 0;
  commit(() => useEffect(() => { runs++; }, [1, 'a']));
  commit(() => useEffect(() => { runs++; }, [1, 'a']));
  expectEqual(runs, 1, 'runs');
});
test('runs again when a dependency changes', () => {
  startFresh();
  const log = [];
  commit(() => useEffect(() => { log.push('run 1'); }, [1]));
  commit(() => useEffect(() => { log.push('run 2'); }, [2]));
  expectEqual(log, ['run 1', 'run 2']);
});
test('calls the previous cleanup before the next effect', () => {
  startFresh();
  const log = [];
  const effect = (id) => () => { log.push('effect ' + id); return () => log.push('cleanup ' + id); };
  commit(() => useEffect(effect('a'), ['a']));
  commit(() => useEffect(effect('b'), ['b']));
  expectEqual(log, ['effect a', 'cleanup a', 'effect b']);
});
test('no deps array: runs after every render', () => {
  startFresh();
  let runs = 0;
  commit(() => useEffect(() => { runs++; }));
  commit(() => useEffect(() => { runs++; }));
  commit(() => useEffect(() => { runs++; }));
  expectEqual(runs, 3, 'runs');
});
test('empty deps array: runs once', () => {
  startFresh();
  let runs = 0;
  commit(() => useEffect(() => { runs++; }, []));
  commit(() => useEffect(() => { runs++; }, []));
  expectEqual(runs, 1, 'runs');
});
test('treats NaN deps as unchanged', () => {
  startFresh();
  let runs = 0;
  commit(() => useEffect(() => { runs++; }, [NaN]));
  commit(() => useEffect(() => { runs++; }, [NaN]));
  expectEqual(runs, 1, 'runs');
});
test('ignores return values that are not functions', () => {
  startFresh();
  commit(() => useEffect(() => 42, [1]));
  commit(() => useEffect(() => 42, [2]));
  unmount();
});
test('unmount() runs every remaining cleanup once', () => {
  startFresh();
  const log = [];
  commit(() => {
    useEffect(() => () => log.push('cleanup 1'), []);
    useEffect(() => () => log.push('cleanup 2'), []);
  });
  unmount();
  unmount();
  expectEqual(log, ['cleanup 1', 'cleanup 2']);
});`,
    hints: [
      "Each slot stores { deps, cleanup }. useEffect only decides whether the effect is needed and pushes it onto pendingEffects.",
      "The first render of a slot always needs the effect. After that it's needed when deps is undefined, the length changes, or any dep differs by Object.is.",
      "In flushEffects, call the slot's old cleanup first, then the effect, and keep its return value as the new cleanup only if it is a function.",
    ],
    explanation:
      "useEffect compares the new deps with the slot's stored deps and, if the effect should run, records it in pendingEffects and stores the new deps. Nothing runs during render. flushEffects goes through the queue: for each slot it calls the previous cleanup, then the effect, and stores the effect's return value as the next cleanup when it is a function. unmount calls whatever cleanups remain and clears them, so they can't run twice.",
    keyInsight:
      "Effects run after render, and a cleanup runs right before its effect runs again (and on unmount), not right after the effect. Setting up a subscription is always preceded by tearing down the previous one.",
  }),

  q({
    slug: "polyfill-2007-implement-useprevious-custom-hook",
    title: "Implement usePrevious custom hook",
    methodName: "usePrevious",
    category: "Hooks Implementation",
    difficulty: "core",
    tags: ["hooks", "custom-hooks", "useRef", "usePrevious"],
    question: `Implement usePrevious(value), a custom hook that returns the value from the previous render. useRef is provided, using the hooks array and cursor (a render is resetCursor(), then the same hook calls in the same order).

Requirements:
• Return undefined on the first render.
• On every later render, return the value passed on the render before.
• Work for falsy values such as 0, '' and false.
• Each usePrevious call keeps its own history.
• Build it on useRef: read the previous value, store the new one, then return the previous one. (In a real component, the store happens in useEffect, after render.)`,
    starterCode: `let hooks = [];
let cursor = 0;

function useRef(initialValue) {
  const index = cursor++;
  if (!(index in hooks)) hooks[index] = { current: initialValue };
  return hooks[index];
}

function usePrevious(value) {
  // Your implementation here
}

function resetCursor() { cursor = 0; }`,
    solutionCode: `let hooks = [];
let cursor = 0;

function useRef(initialValue) {
  const index = cursor++;
  if (!(index in hooks)) hooks[index] = { current: initialValue };
  return hooks[index];
}

function usePrevious(value) {
  const ref = useRef(undefined);
  const previous = ref.current;
  ref.current = value;
  return previous;
}

function resetCursor() { cursor = 0; }`,
    tests: `${HOOK_TEST_HELPERS}
test('returns undefined on the first render', () => {
  fresh();
  expectEqual(render(() => usePrevious(10)), undefined);
});
test('returns the value from the previous render', () => {
  fresh();
  render(() => usePrevious(10));
  expectEqual(render(() => usePrevious(20)), 10);
  expectEqual(render(() => usePrevious(30)), 20);
});
test('returns the same value when it did not change', () => {
  fresh();
  render(() => usePrevious('x'));
  expectEqual(render(() => usePrevious('x')), 'x');
});
test('works for falsy values', () => {
  fresh();
  render(() => usePrevious(0));
  expectEqual(render(() => usePrevious(false)), 0);
  expectEqual(render(() => usePrevious('')), false);
});
test('each usePrevious call keeps its own history', () => {
  fresh();
  render(() => [usePrevious('a1'), usePrevious('b1')]);
  expectEqual(render(() => [usePrevious('a2'), usePrevious('b2')]), ['a1', 'b1']);
});`,
    hints: [
      "Call useRef once in usePrevious: it gives this call its own box that survives renders.",
      "Order matters: save ref.current in a variable before you overwrite it.",
    ],
    explanation:
      "usePrevious calls useRef, which gives each usePrevious call its own persistent box. It saves what the box holds (the value from the last render, or undefined the first time), writes the current value into the box for next time, and returns the saved value. Because it never tests the value for truthiness, 0, '' and false are handled like any other value.",
    keyInsight:
      "Custom hooks are just functions that call hooks, so they inherit call-order slots. Each usePrevious call gets its own ref because it calls useRef in its own position.",
  }),

  // ─── STATE MANAGEMENT ──────────────────────────────────────────────────────
  q({
    slug: "polyfill-2008-implement-a-redux-like-createstore",
    title: "Implement a Redux-like createStore",
    methodName: "createStore",
    category: "State Management",
    difficulty: "advanced",
    tags: ["redux", "store", "subscribe", "reducer", "state-management"],
    question: `Implement createStore(reducer, preloadedState), a minimal Redux store with getState, dispatch and subscribe.

Requirements:
• When preloadedState is given, it is the initial state. Otherwise the initial state comes from the reducer's default: dispatch an internal { type: '@@INIT' } action when the store is created.
• dispatch(action) sets state = reducer(state, action), calls every listener, and returns the action.
• Listeners run after the state is updated, so getState() inside a listener returns the new state.
• subscribe(listener) returns an unsubscribe function; calling it twice is harmless.
• A listener that unsubscribes during a dispatch must not stop the other listeners from being called in that dispatch.
• dispatch throws an Error if the action is not an object with a type property.`,
    starterCode: `function createStore(reducer, preloadedState) {
  // Your implementation here
}`,
    solutionCode: `function createStore(reducer, preloadedState) {
  let state = preloadedState;
  let listeners = [];

  function getState() {
    return state;
  }

  function dispatch(action) {
    if (action === null || typeof action !== 'object' || !('type' in action)) {
      throw new Error('Actions must be objects with a type property');
    }
    state = reducer(state, action);
    // Call a snapshot, so (un)subscribing during a dispatch is safe.
    listeners.slice().forEach((listener) => listener());
    return action;
  }

  function subscribe(listener) {
    listeners.push(listener);
    let subscribed = true;
    return function unsubscribe() {
      if (!subscribed) return;
      subscribed = false;
      listeners = listeners.filter((l) => l !== listener);
    };
  }

  dispatch({ type: '@@INIT' });
  return { getState, dispatch, subscribe };
}`,
    tests: `
const counter = (state = { count: 0 }, action) => {
  if (action.type === 'inc') return { count: state.count + 1 };
  return state;
};
test('takes its initial state from the reducer default', () => {
  expectEqual(createStore(counter).getState(), { count: 0 });
});
test('preloadedState wins over the reducer default', () => {
  expectEqual(createStore(counter, { count: 5 }).getState(), { count: 5 });
});
test('dispatch updates the state and returns the action', () => {
  const store = createStore(counter);
  const action = { type: 'inc' };
  const returned = store.dispatch(action);
  expectEqual(store.getState(), { count: 1 });
  expectTrue(returned === action, 'dispatch did not return the action');
});
test('listeners see the new state', () => {
  const store = createStore(counter);
  const seen = [];
  store.subscribe(() => seen.push(store.getState().count));
  store.dispatch({ type: 'inc' });
  store.dispatch({ type: 'inc' });
  expectEqual(seen, [1, 2]);
});
test('unsubscribe stops notifications and is safe to call twice', () => {
  const store = createStore(counter);
  let calls = 0;
  const unsubscribe = store.subscribe(() => calls++);
  store.dispatch({ type: 'inc' });
  unsubscribe();
  unsubscribe();
  store.dispatch({ type: 'inc' });
  expectEqual(calls, 1, 'listener calls');
});
test('a listener unsubscribing during dispatch does not skip the next one', () => {
  const store = createStore(counter);
  const log = [];
  const unsubscribeA = store.subscribe(() => { log.push('a'); unsubscribeA(); });
  store.subscribe(() => log.push('b'));
  store.dispatch({ type: 'inc' });
  store.dispatch({ type: 'inc' });
  expectEqual(log, ['a', 'b', 'b']);
});
test('throws for an action without a type', () => {
  const store = createStore(counter);
  expectThrows(() => store.dispatch({ payload: 1 }), Error, 'dispatch({ payload: 1 })');
  expectThrows(() => store.dispatch('inc'), Error, "dispatch('inc')");
});`,
    hints: [
      "Keep state and an array of listeners in the closure; getState just returns state.",
      "To get the reducer's default state, dispatch an init action at the end of createStore: reducer(undefined, action) returns the default.",
      "In dispatch, loop over a copy of the listeners array (listeners.slice()), so a listener that unsubscribes can't shift the others.",
    ],
    explanation:
      "The store keeps state and listeners in a closure. dispatch validates the action, runs the reducer, then calls a snapshot of the listeners, so subscribing or unsubscribing during a dispatch can't make it skip anyone. The init dispatch at creation lets the reducer fill in its default state when no preloaded state is given: a reducer returns its argument unchanged for unknown actions, so a preloaded state survives it. unsubscribe guards with a flag so calling it twice does nothing.",
    keyInsight:
      "Notify a snapshot of the listeners. Iterating the live list while a listener unsubscribes skips the next listener, the same bug as in an EventEmitter.",
  }),

  q({
    slug: "polyfill-2009-implement-redux-applymiddleware",
    title: "Implement Redux applyMiddleware",
    methodName: "applyMiddleware",
    category: "State Management",
    difficulty: "expert",
    tags: ["redux", "middleware", "compose", "thunk", "enhancer"],
    question: `Implement compose(...fns) and applyMiddleware(...middlewares), as in Redux.

compose:
• compose(f, g, h)(x) is f(g(h(x))). The rightmost function may take several arguments.
• compose() returns an identity function; compose(f) returns f.

applyMiddleware returns an enhancer: applyMiddleware(...m)(createStore)(reducer, preloadedState) returns a store whose dispatch runs through the middleware.
• Each middleware has the shape ({ getState, dispatch }) => next => action => result.
• The first middleware is the outermost: it sees each action first.
• The dispatch given to middleware goes through the whole chain, so a thunk that dispatches is processed by every middleware.
• dispatch returns what the middleware chain returns.
• The store keeps getState and subscribe.
• Calling dispatch while the middleware are being set up throws an Error.`,
    starterCode: `function compose(...fns) {
  // Your implementation here
}

function applyMiddleware(...middlewares) {
  // Your implementation here
}`,
    solutionCode: `function compose(...fns) {
  if (fns.length === 0) return (arg) => arg;
  if (fns.length === 1) return fns[0];
  return fns.reduce((a, b) => (...args) => a(b(...args)));
}

function applyMiddleware(...middlewares) {
  return (createStore) => (reducer, preloadedState) => {
    const store = createStore(reducer, preloadedState);
    let dispatch = () => {
      throw new Error('Dispatching while constructing your middleware is not allowed');
    };
    const api = {
      getState: store.getState,
      dispatch: (...args) => dispatch(...args), // late-bound: the full chain
    };
    const chain = middlewares.map((middleware) => middleware(api));
    dispatch = compose(...chain)(store.dispatch);
    return { ...store, dispatch };
  };
}`,
    tests: `
function createStore(reducer, preloadedState) {
  let state = preloadedState === undefined ? reducer(undefined, { type: '@@INIT' }) : preloadedState;
  const listeners = new Set();
  return {
    getState: () => state,
    dispatch: (action) => { state = reducer(state, action); listeners.forEach((l) => l()); return action; },
    subscribe: (l) => { listeners.add(l); return () => listeners.delete(l); },
  };
}
const counter = (state = 0, action) => (action.type === 'inc' ? state + 1 : state);
const thunk = ({ dispatch, getState }) => (next) => (action) =>
  typeof action === 'function' ? action(dispatch, getState) : next(action);
test('compose applies functions right to left', () => {
  const add1 = (x) => x + 1;
  const double = (x) => x * 2;
  expectEqual(compose(add1, double)(5), 11);
  expectEqual(compose((x) => x + '!', (a, b) => a + b)('a', 'b'), 'ab!');
});
test('compose() is identity and compose(f) is f', () => {
  expectEqual(compose()(7), 7);
  const f = (x) => x;
  expectTrue(compose(f) === f, 'compose(f) should return f itself');
});
test('the first middleware sees the action first', () => {
  const log = [];
  const tag = (name) => () => (next) => (action) => {
    log.push(name + ' in');
    const result = next(action);
    log.push(name + ' out');
    return result;
  };
  const store = applyMiddleware(tag('A'), tag('B'))(createStore)(counter);
  store.dispatch({ type: 'inc' });
  expectEqual(log, ['A in', 'B in', 'B out', 'A out']);
  expectEqual(store.getState(), 1);
});
test('a thunk dispatches through the whole chain', () => {
  const seen = [];
  const logger = () => (next) => (action) => { seen.push(action.type); return next(action); };
  const store = applyMiddleware(thunk, logger)(createStore)(counter);
  store.dispatch((dispatch) => { dispatch({ type: 'inc' }); dispatch({ type: 'inc' }); });
  expectEqual(store.getState(), 2);
  expectEqual(seen, ['inc', 'inc']);
});
test('dispatch returns what the middleware returns', () => {
  const store = applyMiddleware(thunk)(createStore)(counter);
  expectEqual(store.dispatch(() => 'from thunk'), 'from thunk');
});
test('middleware can read the state with getState', () => {
  let before;
  const peek = ({ getState }) => (next) => (action) => { before = getState(); return next(action); };
  const store = applyMiddleware(peek)(createStore)(counter, 10);
  store.dispatch({ type: 'inc' });
  expectEqual([before, store.getState()], [10, 11]);
});
test('keeps getState and subscribe', () => {
  const store = applyMiddleware()(createStore)(counter);
  let calls = 0;
  store.subscribe(() => calls++);
  store.dispatch({ type: 'inc' });
  expectEqual([store.getState(), calls], [1, 1]);
});
test('dispatching during middleware setup throws', () => {
  const eager = ({ dispatch }) => { dispatch({ type: 'inc' }); return (next) => next; };
  expectThrows(() => applyMiddleware(eager)(createStore)(counter), Error, 'dispatch during setup');
});`,
    hints: [
      "compose with reduce: fns.reduce((a, b) => (...args) => a(b(...args))).",
      "Give each middleware an api whose dispatch is a wrapper, (...args) => dispatch(...args), that reads a variable you assign later.",
      "Start that variable as a function that throws, then set it to compose(...chain)(store.dispatch) once every middleware has been called.",
    ],
    explanation:
      "compose nests the functions so the rightmost runs first, with identity and single-function shortcuts. applyMiddleware creates the store, then calls each middleware with an api whose dispatch is late-bound: a wrapper around a variable that throws until setup finishes. The chain of next => action functions is composed around store.dispatch, so the first middleware wraps all the others, and the variable is set to the composed function. Thunks call api.dispatch, which now points at the whole chain, so their actions pass through every middleware.",
    keyInsight:
      "The dispatch passed to middleware must be late-bound. If it pointed at store.dispatch, a thunk's actions would skip the middleware; if it pointed at the chain before it was built, it would be undefined.",
  }),

  q({
    slug: "polyfill-2010-implement-a-zustand-like-createstore",
    title: "Implement a Zustand-like createStore",
    methodName: "create",
    category: "State Management",
    difficulty: "advanced",
    tags: ["zustand", "store", "selectors", "subscribe", "state-management"],
    question: `Implement create(setup), a minimal Zustand-style store. setup(set, get) returns the initial state, including any actions.

create returns useStore, a function:
• useStore() returns the whole state; useStore(selector) returns selector(state).
• useStore.getState() returns the state; useStore.setState is set.

set(partial, replace):
• partial is an object, or a function of the current state that returns one.
• The result is merged into the state (a new object), or replaces it when replace is true.
• If the result is the current state itself (Object.is), nothing changes and no one is notified.
• Listeners are called with (state, previousState).

useStore.subscribe(listener, selector):
• Without a selector, the listener runs on every change.
• With a selector, it runs only when the selected value changes (Object.is), with (selected, previousSelected).
• It returns an unsubscribe function.`,
    starterCode: `function create(setup) {
  // Your implementation here
}`,
    solutionCode: `function create(setup) {
  let state;
  const listeners = new Set();

  function set(partial, replace) {
    const next = typeof partial === 'function' ? partial(state) : partial;
    if (Object.is(next, state)) return;
    const previous = state;
    state = replace ? next : Object.assign({}, state, next);
    listeners.forEach((listener) => listener(state, previous));
  }

  function get() {
    return state;
  }

  function useStore(selector) {
    return selector ? selector(state) : state;
  }

  useStore.getState = get;
  useStore.setState = set;
  useStore.subscribe = (listener, selector) => {
    let wrapped = listener;
    if (selector) {
      let selected = selector(state);
      wrapped = (nextState) => {
        const nextSelected = selector(nextState);
        if (!Object.is(nextSelected, selected)) {
          const previousSelected = selected;
          selected = nextSelected;
          listener(nextSelected, previousSelected);
        }
      };
    }
    listeners.add(wrapped);
    return () => listeners.delete(wrapped);
  };

  state = setup(set, get);
  return useStore;
}`,
    tests: `
const makeCounter = () => create((set, get) => ({
  count: 0,
  label: 'counter',
  inc: () => set((s) => ({ count: s.count + 1 })),
  double: () => set({ count: get().count * 2 }),
}));
test('returns the initial state and selected slices', () => {
  const useStore = makeCounter();
  expectEqual(useStore((s) => s.count), 0);
  expectEqual(useStore().label, 'counter');
});
test('set merges a partial object and keeps other keys', () => {
  const useStore = makeCounter();
  useStore.setState({ count: 5 });
  expectEqual([useStore.getState().count, useStore.getState().label], [5, 'counter']);
  expectEqual(typeof useStore.getState().inc, 'function');
});
test('set accepts an updater, and get returns the latest state', () => {
  const useStore = makeCounter();
  useStore.getState().inc();
  useStore.getState().inc();
  useStore.getState().double();
  expectEqual(useStore.getState().count, 4);
});
test('set creates a new state object', () => {
  const useStore = makeCounter();
  const before = useStore.getState();
  useStore.setState({ count: 1 });
  expectTrue(useStore.getState() !== before, 'the state object was mutated in place');
  expectEqual(before.count, 0, 'old state count');
});
test('replace: true replaces the whole state', () => {
  const useStore = makeCounter();
  useStore.setState({ count: 9 }, true);
  expectEqual(useStore.getState(), { count: 9 });
});
test('listeners get (state, previousState)', () => {
  const useStore = makeCounter();
  const calls = [];
  useStore.subscribe((state, prev) => calls.push([state.count, prev.count]));
  useStore.getState().inc();
  expectEqual(calls, [[1, 0]]);
});
test('returning the same state does not notify', () => {
  const useStore = makeCounter();
  let calls = 0;
  useStore.subscribe(() => calls++);
  useStore.setState((s) => s);
  expectEqual(calls, 0, 'listener calls');
});
test('a selector subscription fires only when its slice changes', () => {
  const useStore = makeCounter();
  const calls = [];
  useStore.subscribe((value, prev) => calls.push([value, prev]), (s) => s.count);
  useStore.setState({ label: 'renamed' });
  useStore.getState().inc();
  expectEqual(calls, [[1, 0]]);
});
test('unsubscribe stops notifications', () => {
  const useStore = makeCounter();
  let calls = 0;
  const unsubscribe = useStore.subscribe(() => calls++);
  useStore.getState().inc();
  unsubscribe();
  useStore.getState().inc();
  expectEqual(calls, 1, 'listener calls');
});`,
    hints: [
      "Declare state first, then set it to setup(set, get) at the end, so actions defined in setup can call set and get.",
      "In set, work out next first (calling partial if it is a function), return early if Object.is(next, state), then merge with Object.assign({}, state, next).",
      "For a selector subscription, keep the last selected value in the closure and wrap the listener so it only calls through when the selection changes.",
    ],
    explanation:
      "The store keeps state and a Set of listeners. set computes the next partial, bails out when it is the current state, then either replaces the state or merges into a new object, so previous state objects are never mutated, and notifies listeners with the new and previous state. A selector subscription wraps the listener: it remembers the last selected value and only calls the listener when the selector's result changes by Object.is, which is how components re-render only for the slice they use.",
    keyInsight:
      "Selectors are what make Zustand fast: a subscriber compares selector(next) with the previous selection and ignores changes to the rest of the store.",
  }),

  q({
    slug: "polyfill-2011-implement-createcontext-and-usecontext",
    title: "Implement createContext and useContext",
    methodName: "createContext",
    category: "State Management",
    difficulty: "advanced",
    tags: ["context", "createContext", "useContext", "provider", "stack"],
    question: `Implement createContext(defaultValue) and useContext(context). Rendering is modelled with callbacks: context.Provider(value, render) provides value while render() runs, and returns what render returns.

Requirements:
• Outside any Provider, useContext returns the default value.
• Inside, it returns the value of the nearest (innermost) Provider.
• When a Provider's render finishes, the outer value is restored, even if render throws.
• A Provider with the value undefined provides undefined: it does not fall back to the default.
• Each context is independent of the others.`,
    starterCode: `function createContext(defaultValue) {
  // Your implementation here
}

function useContext(context) {
  // Your implementation here
}`,
    solutionCode: `function createContext(defaultValue) {
  const stack = [];
  const context = {
    Provider(value, render) {
      stack.push(value);
      try {
        return render();
      } finally {
        stack.pop();
      }
    },
    read() {
      // Check the length, not the top value: a provided undefined counts.
      return stack.length > 0 ? stack[stack.length - 1] : defaultValue;
    },
  };
  return context;
}

function useContext(context) {
  return context.read();
}`,
    tests: `
test('returns the default value outside a Provider', () => {
  const Theme = createContext('light');
  expectEqual(useContext(Theme), 'light');
});
test('returns the Provider value inside it', () => {
  const Theme = createContext('light');
  expectEqual(Theme.Provider('dark', () => useContext(Theme)), 'dark');
});
test('the innermost Provider wins', () => {
  const Theme = createContext('light');
  const seen = Theme.Provider('dark', () =>
    Theme.Provider('contrast', () => useContext(Theme)));
  expectEqual(seen, 'contrast');
});
test('restores the outer value after a nested Provider', () => {
  const Theme = createContext('light');
  const seen = [];
  Theme.Provider('dark', () => {
    Theme.Provider('contrast', () => seen.push(useContext(Theme)));
    seen.push(useContext(Theme));
  });
  seen.push(useContext(Theme));
  expectEqual(seen, ['contrast', 'dark', 'light']);
});
test('restores the value when render throws', () => {
  const Theme = createContext('light');
  try { Theme.Provider('dark', () => { throw new Error('render failed'); }); } catch (e) {}
  expectEqual(useContext(Theme), 'light');
});
test('a Provider value of undefined does not fall back to the default', () => {
  const Theme = createContext('light');
  expectEqual(Theme.Provider(undefined, () => useContext(Theme)), undefined);
});
test('contexts are independent', () => {
  const Theme = createContext('light');
  const User = createContext('guest');
  const seen = Theme.Provider('dark', () => [useContext(Theme), useContext(User)]);
  expectEqual(seen, ['dark', 'guest']);
});`,
    hints: [
      "Give each context its own stack: Provider pushes its value, runs render, then pops.",
      "Pop in a finally block, so a render that throws can't leave its value on the stack.",
      "Decide between the stack and the default by the stack's length, not by whether the top value is undefined.",
    ],
    explanation:
      "Each context keeps a stack of provided values. Provider pushes its value, runs render and returns its result, and pops in finally so the outer value is restored however render ends. useContext reads the top of the stack, or the default value when the stack is empty. Using the stack length rather than checking the top value for undefined means a Provider can deliberately provide undefined, as in React.",
    keyInsight:
      "Context is a stack, not a variable: each Provider pushes on the way in and pops on the way out, which is why the nearest Provider wins and siblings never see each other's value.",
  }),

  q({
    slug: "polyfill-2023-implement-a-simple-pub-sub-usesubscription-pattern",
    title: "Implement a simple pub/sub (useSubscription pattern)",
    methodName: "createSubscription",
    category: "State Management",
    difficulty: "core",
    tags: ["pub-sub", "useSyncExternalStore", "subscribe", "snapshot", "external-store"],
    question: `Implement createSubscription(initialValue), an external store with the interface useSyncExternalStore expects: { subscribe, getSnapshot }, plus publish.

Requirements:
• getSnapshot() returns the latest published value (initially initialValue).
• publish(value) updates the snapshot, then calls every listener with (value, previousValue).
• Publishing a value that is the same as the current one (Object.is) does nothing.
• subscribe(listener) returns an unsubscribe function.
• A listener that unsubscribes during a publish must not stop the others from being called.`,
    starterCode: `function createSubscription(initialValue) {
  // Your implementation here
}`,
    solutionCode: `function createSubscription(initialValue) {
  let current = initialValue;
  let listeners = [];

  function getSnapshot() {
    return current;
  }

  function publish(value) {
    if (Object.is(value, current)) return;
    const previous = current;
    current = value;
    listeners.slice().forEach((listener) => listener(value, previous));
  }

  function subscribe(listener) {
    listeners.push(listener);
    return () => {
      listeners = listeners.filter((l) => l !== listener);
    };
  }

  return { subscribe, getSnapshot, publish };
}`,
    tests: `
test('getSnapshot returns the initial value', () => {
  expectEqual(createSubscription(0).getSnapshot(), 0);
});
test('publish updates the snapshot', () => {
  const store = createSubscription(0);
  store.publish(42);
  expectEqual(store.getSnapshot(), 42);
});
test('listeners get (value, previousValue)', () => {
  const store = createSubscription('a');
  const calls = [];
  store.subscribe((value, previous) => calls.push([value, previous]));
  store.publish('b');
  store.publish('c');
  expectEqual(calls, [['b', 'a'], ['c', 'b']]);
});
test('the snapshot is updated before listeners run', () => {
  const store = createSubscription(1);
  let seen;
  store.subscribe(() => { seen = store.getSnapshot(); });
  store.publish(2);
  expectEqual(seen, 2);
});
test('publishing the same value does not notify', () => {
  const store = createSubscription(NaN);
  let calls = 0;
  store.subscribe(() => calls++);
  store.publish(NaN);
  expectEqual(calls, 0, 'listener calls');
});
test('unsubscribe stops notifications', () => {
  const store = createSubscription(0);
  let calls = 0;
  const unsubscribe = store.subscribe(() => calls++);
  store.publish(1);
  unsubscribe();
  store.publish(2);
  expectEqual(calls, 1, 'listener calls');
});
test('a listener unsubscribing during publish does not skip the next one', () => {
  const store = createSubscription(0);
  const log = [];
  const unsubscribeA = store.subscribe(() => { log.push('a'); unsubscribeA(); });
  store.subscribe(() => log.push('b'));
  store.publish(1);
  expectEqual(log, ['a', 'b']);
});`,
    hints: [
      "Keep the current value and a list of listeners in the closure.",
      "In publish, bail out with Object.is, update current, then call a copy of the listeners array.",
    ],
    explanation:
      "The store keeps the current value and its listeners in a closure. publish ignores a value that is the same as the current one by Object.is, otherwise stores it and then notifies a snapshot of the listeners with the new and previous values, so a listener can read the new snapshot and can unsubscribe without causing another to be skipped.",
    keyInsight:
      "subscribe plus getSnapshot is exactly the contract of useSyncExternalStore. React calls getSnapshot during render and compares results with Object.is, which is why the snapshot must not be a new object on every call.",
  }),

  // ─── COMPONENT PATTERNS ────────────────────────────────────────────────────
  q({
    slug: "polyfill-2012-implement-a-higher-order-component-hoc-",
    title: "Implement a Higher-Order Component (HOC)",
    methodName: "withLoading",
    category: "Component Patterns",
    difficulty: "core",
    tags: ["hoc", "higher-order-component", "props", "displayName"],
    question: `Implement withLoading(Component), a higher-order component. Components here are plain functions of props that return a string.

The returned component takes { isLoading, ...rest }:
• If isLoading is true, return 'Loading...' without calling Component.
• Otherwise return Component(rest): every prop except isLoading.
• A missing isLoading means "not loading".
• Don't mutate the props object you receive.
• Set the wrapper's displayName to 'withLoading(Name)', using Component.displayName, then Component.name, then 'Component'.`,
    starterCode: `function withLoading(Component) {
  // Your implementation here
}`,
    solutionCode: `function withLoading(Component) {
  function WithLoading(props) {
    const { isLoading, ...rest } = props;
    if (isLoading) return 'Loading...';
    return Component(rest);
  }
  const name = Component.displayName || Component.name || 'Component';
  WithLoading.displayName = 'withLoading(' + name + ')';
  return WithLoading;
}`,
    tests: `
function UserCard({ name, age }) { return 'User: ' + name + ', ' + age; }
test('renders Loading... while loading', () => {
  expectEqual(withLoading(UserCard)({ isLoading: true, name: 'Ada', age: 36 }), 'Loading...');
});
test('does not call the component while loading', () => {
  let calls = 0;
  const Spy = () => { calls++; return 'spy'; };
  withLoading(Spy)({ isLoading: true });
  expectEqual(calls, 0, 'component calls');
});
test('renders the component when not loading', () => {
  expectEqual(withLoading(UserCard)({ isLoading: false, name: 'Ada', age: 36 }), 'User: Ada, 36');
});
test('a missing isLoading means not loading', () => {
  expectEqual(withLoading(UserCard)({ name: 'Bo', age: 25 }), 'User: Bo, 25');
});
test('does not pass isLoading to the component', () => {
  let received;
  withLoading((props) => { received = props; return ''; })({ isLoading: false, id: 1 });
  expectEqual(received, { id: 1 });
});
test('does not mutate the props it receives', () => {
  const props = { isLoading: false, id: 1 };
  withLoading(() => '')(props);
  expectEqual(props, { isLoading: false, id: 1 });
});
test('sets a helpful displayName', () => {
  expectEqual(withLoading(UserCard).displayName, 'withLoading(UserCard)');
  const Named = () => '';
  Named.displayName = 'Fancy';
  expectEqual(withLoading(Named).displayName, 'withLoading(Fancy)');
});`,
    hints: [
      "Destructure isLoading out with rest syntax: const { isLoading, ...rest } = props. This also leaves props untouched.",
      "The displayName goes on the wrapper function you return, not on Component.",
    ],
    explanation:
      "The wrapper destructures isLoading away from the other props, returns the loading text early without rendering the wrapped component, and otherwise renders it with only the remaining props. Rest destructuring builds a new object, so the caller's props are never mutated. Setting displayName to withLoading(Name) is the convention that keeps HOC-wrapped components readable in React DevTools.",
    keyInsight:
      "A HOC should consume its own props and pass the rest through untouched; the wrapped component shouldn't know the HOC exists.",
  }),

  q({
    slug: "polyfill-2013-implement-witherrorboundary-hoc",
    title: "Implement withErrorBoundary HOC",
    methodName: "withErrorBoundary",
    category: "Component Patterns",
    difficulty: "advanced",
    tags: ["error-boundary", "hoc", "error-handling", "fallback"],
    question: `Implement withErrorBoundary(Component, Fallback, onError). Components are plain functions of props.

Like a React error boundary, the returned component remembers an error until it is reset:
• Render Component(props) normally.
• If it throws, render Fallback({ error, resetErrorBoundary }) instead, with the exact value that was thrown (not always an Error).
• Call onError(error), if given, once per error.
• Keep rendering the fallback on later renders, without calling Component, until resetErrorBoundary() is called.
• After a reset, render Component again.`,
    starterCode: `function withErrorBoundary(Component, Fallback, onError) {
  // Your implementation here
}`,
    solutionCode: `function withErrorBoundary(Component, Fallback, onError) {
  let caught = null; // { error } while the boundary shows the fallback

  function resetErrorBoundary() {
    caught = null;
  }

  return function ErrorBoundary(props) {
    if (!caught) {
      try {
        return Component(props);
      } catch (error) {
        caught = { error };
        if (onError) onError(error);
      }
    }
    return Fallback({ error: caught.error, resetErrorBoundary });
  };
}`,
    tests: `
const Maybe = ({ fail }) => { if (fail) throw new Error('boom'); return 'ok'; };
const Fallback = ({ error }) => 'Error: ' + (error && error.message);
test('renders the component when nothing throws', () => {
  expectEqual(withErrorBoundary(Maybe, Fallback)({ fail: false }), 'ok');
});
test('renders the fallback with the error', () => {
  expectEqual(withErrorBoundary(Maybe, Fallback)({ fail: true }), 'Error: boom');
});
test('passes the exact thrown value, even if it is not an Error', () => {
  let received;
  const Throws = () => { throw 'plain string'; };
  withErrorBoundary(Throws, ({ error }) => { received = error; return ''; })({});
  expectEqual(received, 'plain string');
});
test('calls onError once with the error', () => {
  const errors = [];
  const Safe = withErrorBoundary(Maybe, Fallback, (e) => errors.push(e.message));
  Safe({ fail: true });
  Safe({ fail: true });
  expectEqual(errors, ['boom']);
});
test('keeps showing the fallback until reset', () => {
  let calls = 0;
  const Counted = (props) => { calls++; return Maybe(props); };
  const Safe = withErrorBoundary(Counted, Fallback);
  Safe({ fail: true });
  expectEqual(Safe({ fail: false }), 'Error: boom');
  expectEqual(calls, 1, 'component calls after the error');
});
test('resetErrorBoundary renders the component again', () => {
  let reset;
  const Safe = withErrorBoundary(Maybe, ({ resetErrorBoundary }) => { reset = resetErrorBoundary; return 'fallback'; });
  Safe({ fail: true });
  expectEqual(typeof reset, 'function', 'typeof resetErrorBoundary');
  reset();
  expectEqual(Safe({ fail: false }), 'ok');
});`,
    hints: [
      "Keep the caught error in the closure of withErrorBoundary, so it survives between renders of the returned component.",
      "Store it wrapped, like { error }: a component can throw undefined or null, and you still need to know something was caught.",
      "resetErrorBoundary just clears the stored error; the next render tries the component again.",
    ],
    explanation:
      "The boundary keeps the caught error in its closure. While nothing is stored, it renders the component inside try/catch; on a throw it stores the thrown value (wrapped in an object, so even a thrown undefined counts), reports it once to onError and falls through to the fallback. Later renders see the stored error and go straight to the fallback, until resetErrorBoundary clears it.",
    keyInsight:
      "An error boundary has state: once it catches, it keeps showing the fallback until something resets it. Re-rendering the broken child on every render would just throw again.",
  }),

  q({
    slug: "polyfill-2014-implement-memoize-for-components-react-memo-equiva",
    title: "Implement memoize for components (React.memo equivalent)",
    methodName: "memo",
    category: "Component Patterns",
    difficulty: "advanced",
    tags: ["react-memo", "shallow-equal", "memoization", "props", "performance"],
    question: `Implement shallowEqual(a, b) and memo(Component, areEqual). Components are plain functions of props.

shallowEqual:
• true if a and b are the same, or have the same own keys with values equal by Object.is.

memo returns a component that re-renders only when props change:
• The first render calls Component(props).
• On later renders, if areEqual(prevProps, nextProps) is true, return the previous result without calling Component.
• areEqual defaults to shallowEqual. Note the direction: true means "equal, skip the render".
• When it does re-render, remember the new props and result.`,
    starterCode: `function shallowEqual(a, b) {
  // Your implementation here
}

function memo(Component, areEqual) {
  // Your implementation here
}`,
    solutionCode: `function shallowEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  return keysA.every((key) => Object.prototype.hasOwnProperty.call(b, key) && Object.is(a[key], b[key]));
}

function memo(Component, areEqual = shallowEqual) {
  let rendered = false;
  let prevProps;
  let prevResult;
  return function Memo(props) {
    if (rendered && areEqual(prevProps, props)) {
      return prevResult;
    }
    rendered = true;
    prevProps = props;
    prevResult = Component(props);
    return prevResult;
  };
}`,
    tests: `
test('shallowEqual compares own keys with Object.is', () => {
  expectEqual(shallowEqual({ a: 1, b: 'x' }, { a: 1, b: 'x' }), true);
  expectEqual(shallowEqual({ a: NaN }, { a: NaN }), true);
  expectEqual(shallowEqual({ a: {} }, { a: {} }), false);
  expectEqual(shallowEqual({ a: 1 }, { a: 1, b: undefined }), false);
  expectEqual(shallowEqual({ a: undefined }, { b: undefined }), false);
});
test('renders on the first call', () => {
  expectEqual(memo(({ name }) => 'Hi ' + name)({ name: 'Ada' }), 'Hi Ada');
});
test('skips the render when props are shallowly equal', () => {
  let renders = 0;
  const Greeting = memo(({ name }) => { renders++; return 'Hi ' + name; });
  Greeting({ name: 'Ada' });
  const second = Greeting({ name: 'Ada' });
  expectEqual(renders, 1, 'renders');
  expectEqual(second, 'Hi Ada');
});
test('returns the previous result object when skipping', () => {
  const Box = memo(({ id }) => ({ id }));
  const first = Box({ id: 1 });
  expectTrue(Box({ id: 1 }) === first, 'returned a new result instead of the previous one');
});
test('re-renders when a prop changes', () => {
  let renders = 0;
  const Greeting = memo(({ name }) => { renders++; return name; });
  Greeting({ name: 'Ada' });
  expectEqual(Greeting({ name: 'Bo' }), 'Bo');
  expectEqual(renders, 2, 'renders');
});
test('a falsy first result is still cached', () => {
  let renders = 0;
  const Empty = memo(() => { renders++; return null; });
  Empty({});
  Empty({});
  expectEqual(renders, 1, 'renders');
});
test('uses a custom areEqual with (prevProps, nextProps)', () => {
  let renders = 0;
  const seen = [];
  const Item = memo(({ id }) => { renders++; return id; }, (prev, next) => {
    seen.push([prev.version, next.version]);
    return prev.id === next.id;
  });
  Item({ id: 1, version: 1 });
  Item({ id: 1, version: 2 });
  expectEqual(renders, 1, 'renders');
  expectEqual(seen, [[1, 2]]);
});`,
    hints: [
      "shallowEqual: same reference first, then compare key counts, then every key of a with Object.is against b's value (and check b actually has the key).",
      "In memo, keep prevProps and prevResult in the closure, plus a flag for \"has rendered\": checking prevResult for null breaks components that return null.",
    ],
    explanation:
      "shallowEqual returns true for the same value, otherwise requires both to be objects with the same number of own keys, every key present on both sides and each value equal by Object.is. memo keeps the last props and result in its closure along with a rendered flag. After the first render it asks areEqual(prevProps, nextProps); when that says equal it returns the cached result without calling the component, otherwise it renders and remembers the new props and result.",
    keyInsight:
      "React.memo's comparison is the opposite of shouldComponentUpdate: areEqual returns true to skip the render. And it is shallow, so a new object or inline function prop defeats it every time.",
  }),

  q({
    slug: "polyfill-2024-implement-a-render-prop-pattern-renderchildren-",
    title: "Implement a render prop pattern (renderChildren)",
    methodName: "DataProvider",
    category: "Component Patterns",
    difficulty: "core",
    tags: ["render-props", "children-as-function", "component-patterns"],
    question: `Implement DataProvider({ data, children }), a component that uses the render-prop pattern: children is a function, and DataProvider provides data and behaviour while children decides what to render.

Requirements:
• Call children(data, helpers) and return its result.
• helpers.filter(fn) returns a new array of the items of data that pass fn.
• helpers.sort(compare) returns a new sorted array.
• helpers.count() returns the number of items.
• Never mutate data.
• Throw a TypeError if children is not a function.`,
    starterCode: `function DataProvider({ data, children }) {
  // Your implementation here
}`,
    solutionCode: `function DataProvider({ data, children }) {
  if (typeof children !== 'function') {
    throw new TypeError('DataProvider expects children to be a function');
  }
  const helpers = {
    filter: (fn) => data.filter(fn),
    sort: (compare) => data.slice().sort(compare),
    count: () => data.length,
  };
  return children(data, helpers);
}`,
    tests: `
const numbers = () => [3, 1, 4, 1, 5, 9, 2, 6];
test('passes data to children and returns its result', () => {
  const data = numbers();
  let received;
  const result = DataProvider({ data, children: (d) => { received = d; return 'rendered'; } });
  expectEqual(result, 'rendered');
  expectTrue(received === data, 'children did not receive the data array');
});
test('filter returns the matching items', () => {
  const result = DataProvider({ data: numbers(), children: (_, { filter }) => filter((n) => n > 4) });
  expectEqual(result, [5, 9, 6]);
});
test('sort returns a sorted copy', () => {
  const result = DataProvider({ data: numbers(), children: (_, { sort }) => sort((a, b) => a - b) });
  expectEqual(result, [1, 1, 2, 3, 4, 5, 6, 9]);
});
test('count returns the number of items', () => {
  expectEqual(DataProvider({ data: numbers(), children: (_, { count }) => count() }), 8);
});
test('never mutates data', () => {
  const data = numbers();
  DataProvider({ data, children: (_, h) => [h.sort((a, b) => b - a), h.filter(Boolean)] });
  expectEqual(data, [3, 1, 4, 1, 5, 9, 2, 6]);
});
test('helper results can be chained', () => {
  const result = DataProvider({ data: numbers(), children: (_, h) => h.sort((a, b) => a - b).filter((n) => n % 2 === 0) });
  expectEqual(result, [2, 4, 6]);
});
test('throws a TypeError when children is not a function', () => {
  expectThrows(() => DataProvider({ data: [], children: 'text' }), TypeError, "children: 'text'");
});`,
    hints: [
      "Array.prototype.sort sorts in place, so sort a copy: data.slice().sort(compare).",
      "filter already returns a new array; count is just data.length.",
    ],
    explanation:
      "DataProvider checks that children is a function, builds helpers that work on data without changing it (filter returns a new array and sort sorts a copy), and returns whatever children(data, helpers) returns. The provider owns the data and the behaviour; the caller owns the output.",
    keyInsight:
      "Render props invert control: the component supplies state and behaviour, the caller supplies the rendering. Custom hooks have replaced most render props, but the idea is the same.",
  }),

  q({
    slug: "polyfill-2025-implement-pipe-for-react-component-transforms",
    title: "Implement pipe for React component transforms",
    methodName: "pipeHOCs",
    category: "Component Patterns",
    difficulty: "core",
    tags: ["hoc", "composition", "pipe", "component-patterns"],
    question: `Implement pipeHOCs(...hocs), which combines higher-order components into one, applied left to right: pipeHOCs(A, B, C)(Component) is C(B(A(Component))). Components are plain functions of props.

Requirements:
• Apply the HOCs left to right: the first wraps the component directly, the last is outermost.
• With no HOCs, return the component itself.
• The result can be applied to several components.
• Throw a TypeError when pipeHOCs is called with anything that isn't a function.`,
    starterCode: `function pipeHOCs(...hocs) {
  // Your implementation here
}`,
    solutionCode: `function pipeHOCs(...hocs) {
  hocs.forEach((hoc, i) => {
    if (typeof hoc !== 'function') {
      throw new TypeError('pipeHOCs: argument ' + i + ' is not a function');
    }
  });
  return (Component) => hocs.reduce((wrapped, hoc) => hoc(wrapped), Component);
}`,
    tests: `
const wrapWith = (tag) => (Component) => (props) => '<' + tag + '>' + Component(props) + '</' + tag + '>';
const Text = (props) => props.text;
test('applies HOCs left to right', () => {
  const Enhanced = pipeHOCs(wrapWith('b'), wrapWith('i'))(Text);
  expectEqual(Enhanced({ text: 'hi' }), '<i><b>hi</b></i>');
});
test('works with one HOC', () => {
  expectEqual(pipeHOCs(wrapWith('p'))(Text)({ text: 'x' }), '<p>x</p>');
});
test('with no HOCs returns the component itself', () => {
  expectTrue(pipeHOCs()(Text) === Text, 'did not return the same component');
});
test('applies three HOCs in order', () => {
  const Enhanced = pipeHOCs(wrapWith('a'), wrapWith('b'), wrapWith('c'))(Text);
  expectEqual(Enhanced({ text: '.' }), '<c><b><a>.</a></b></c>');
});
test('the result can be reused on several components', () => {
  const enhance = pipeHOCs(wrapWith('em'));
  const Upper = (props) => props.text.toUpperCase();
  expectEqual([enhance(Text)({ text: 'x' }), enhance(Upper)({ text: 'y' })], ['<em>x</em>', '<em>Y</em>']);
});
test('throws a TypeError for an argument that is not a function', () => {
  expectThrows(() => pipeHOCs(wrapWith('a'), null), TypeError, 'pipeHOCs(hoc, null)');
});`,
    hints: [
      "reduce over the HOCs, starting from the component: each step wraps the result so far.",
      "Validate the arguments in pipeHOCs itself, before returning the enhancer, so mistakes show up where the pipeline is built.",
    ],
    explanation:
      "pipeHOCs checks its arguments up front, then returns a function that reduces over the HOCs starting with the component, so each HOC wraps the result of the previous one and the last one ends up outermost. With no HOCs the reduce returns its starting value, the component itself.",
    keyInsight:
      "pipe applies left to right and compose right to left: pipeHOCs(A, B, C) equals compose(C, B, A). Getting the order backwards changes which wrapper is outermost, and with it which props each HOC sees.",
  }),

  // ─── REACT UTILITIES ───────────────────────────────────────────────────────
  q({
    slug: "polyfill-2016-implement-createelement-jsx-transform-",
    title: "Implement createElement (JSX transform)",
    methodName: "createElement",
    category: "React Utilities",
    difficulty: "core",
    tags: ["createElement", "jsx", "elements", "children", "key"],
    question: `Implement createElement(type, config, ...children), the function classic JSX compiles to: <div id="a">hi</div> becomes createElement('div', { id: 'a' }, 'hi').

Return an element { type, key, ref, props }:
• props is a new object with every config entry except key and ref.
• key is String(config.key), or null when there is none; ref is config.ref, or null.
• One child argument becomes props.children itself; several become an array, in order, kept as given (null included).
• With no child arguments, props.children is whatever config had (or absent).
• config may be null or undefined. Never mutate it.`,
    starterCode: `function createElement(type, config, ...children) {
  // Your implementation here
}`,
    solutionCode: `function createElement(type, config, ...children) {
  const props = {};
  let key = null;
  let ref = null;
  if (config != null) {
    for (const name of Object.keys(config)) {
      if (name === 'key') key = String(config.key);
      else if (name === 'ref') ref = config.ref;
      else props[name] = config[name];
    }
  }
  if (children.length === 1) props.children = children[0];
  else if (children.length > 1) props.children = children;
  return { type, key, ref, props };
}`,
    tests: `
test('creates an element with type and props', () => {
  expectEqual(createElement('div', { id: 'a' }), { type: 'div', key: null, ref: null, props: { id: 'a' } });
});
test('a single child is stored directly', () => {
  expectEqual(createElement('p', null, 'hello').props.children, 'hello');
});
test('several children become an array, kept as given', () => {
  expectEqual(createElement('ul', null, 'a', null, 'b').props.children, ['a', null, 'b']);
});
test('no child arguments: keeps children from config', () => {
  expectEqual(createElement('div', { children: 'from config' }).props.children, 'from config');
  expectEqual('children' in createElement('br', null).props, false, "'children' in props");
});
test('child arguments override children in config', () => {
  expectEqual(createElement('div', { children: 'old' }, 'new').props.children, 'new');
});
test('moves key and ref out of props', () => {
  const ref = { current: null };
  const el = createElement('li', { key: 7, ref, className: 'item' });
  expectEqual([el.key, el.props], ['7', { className: 'item' }]);
  expectTrue(el.ref === ref, 'ref was not moved to element.ref');
});
test('accepts undefined config and component types', () => {
  const App = () => null;
  expectEqual(createElement(App), { type: App, key: null, ref: null, props: {} });
});
test('does not mutate config', () => {
  const config = { key: 'k', id: 1 };
  createElement('div', config, 'child');
  expectEqual(config, { key: 'k', id: 1 });
});`,
    hints: [
      "Build a fresh props object by copying config's keys, skipping key and ref.",
      "Only touch props.children when child arguments were passed: children.length 1 → the child, more → the array.",
    ],
    explanation:
      "createElement copies every config entry except key and ref into a new props object, so the caller's config is never changed. key is normalised to a string (or null) and ref is moved to the element. Child arguments, when present, become props.children: the single child itself, or an array of all of them in order, overriding any children in config. Without child arguments, children from config is kept. Components and tags are treated the same: type is stored as given.",
    keyInsight:
      "JSX is just function calls that return plain objects. key and ref aren't props, which is why a component can never read props.key.",
  }),

  q({
    slug: "polyfill-2015-implement-cloneelement",
    title: "Implement cloneElement",
    methodName: "cloneElement",
    category: "React Utilities",
    difficulty: "core",
    tags: ["cloneElement", "elements", "props", "children", "key"],
    question: `Implement cloneElement(element, config, ...children). Elements have the shape { type, key, ref, props }.

Return a new element:
• Same type. props are the element's props with config's entries merged on top (config wins).
• key and ref in config replace the element's key (as a string) and ref; they never go into props.
• Without key or ref in config, keep the element's own.
• Child arguments replace props.children: one child directly, several as an array. With none, children stay as they were.
• config may be null. Never mutate the original element or its props.`,
    starterCode: `function cloneElement(element, config, ...children) {
  // Your implementation here
}`,
    solutionCode: `function cloneElement(element, config, ...children) {
  const props = Object.assign({}, element.props);
  let key = element.key;
  let ref = element.ref;
  if (config != null) {
    for (const name of Object.keys(config)) {
      if (name === 'key') key = String(config.key);
      else if (name === 'ref') ref = config.ref;
      else props[name] = config[name];
    }
  }
  if (children.length === 1) props.children = children[0];
  else if (children.length > 1) props.children = children;
  return { type: element.type, key, ref, props };
}`,
    tests: `
const button = () => ({ type: 'button', key: 'save', ref: null, props: { className: 'btn', children: 'Save' } });
test('merges config over the original props', () => {
  const clone = cloneElement(button(), { className: 'btn-primary', disabled: true });
  expectEqual(clone.props, { className: 'btn-primary', children: 'Save', disabled: true });
});
test('keeps the type and returns a new element', () => {
  const original = button();
  const clone = cloneElement(original, {});
  expectEqual(clone.type, 'button');
  expectTrue(clone !== original && clone.props !== original.props, 'reused the original element or props object');
});
test('does not mutate the original', () => {
  const original = button();
  cloneElement(original, { className: 'changed', key: 'other' }, 'New');
  expectEqual(original, button());
});
test('keeps the original key and ref when not given', () => {
  const clone = cloneElement(button(), { id: 'x' });
  expectEqual([clone.key, clone.ref], ['save', null]);
});
test('key and ref in config replace the element ones, not props', () => {
  const ref = { current: null };
  const clone = cloneElement(button(), { key: 1, ref });
  expectEqual(clone.key, '1');
  expectTrue(clone.ref === ref, 'ref was not replaced');
  expectEqual('key' in clone.props || 'ref' in clone.props, false, 'key or ref in props');
});
test('child arguments replace the children', () => {
  expectEqual(cloneElement(button(), null, 'Done').props.children, 'Done');
  expectEqual(cloneElement(button(), null, 'a', 'b').props.children, ['a', 'b']);
});
test('without child arguments the children stay', () => {
  expectEqual(cloneElement(button(), null).props.children, 'Save');
});`,
    hints: [
      "Start from a copy of element.props, then apply config's entries, routing key and ref to the element instead.",
      "Default key and ref to the element's own, and only override them when config has them.",
    ],
    explanation:
      "cloneElement copies the original props into a new object, then applies config: key (as a string) and ref replace the element's own, everything else overrides props. Child arguments, if any, replace props.children, a single one directly and several as an array. The result is a new element object with the original type, and the original element is left untouched.",
    keyInsight:
      "cloneElement is how a parent adds props to children it didn't create. New props win, but key and ref stay on the element, never in props.",
  }),

  q({
    slug: "polyfill-2017-implement-a-usedebounce-hook",
    title: "Implement a useDebounce hook",
    methodName: "useDebounce",
    category: "React Utilities",
    difficulty: "advanced",
    tags: ["debounce", "useDebounce", "timers", "hooks", "cleanup"],
    question: `Implement useDebounce(getValue, delay), the logic behind a useDebounce hook without React. getValue() returns the current, fast-changing value. Return { update, getDebounced, flush, cancel }.

Requirements:
• getDebounced() starts as getValue().
• update() means "the value changed": it (re)starts a delay ms timer. When the timer fires, the debounced value becomes getValue(), read at that moment.
• Every update() restarts the wait, so a burst only applies once, delay ms after the last update.
• flush() applies a pending update immediately and stops its timer. With nothing pending, it does nothing.
• cancel() drops a pending update.`,
    starterCode: `function useDebounce(getValue, delay) {
  // Your implementation here
}`,
    solutionCode: `function useDebounce(getValue, delay) {
  let debounced = getValue();
  let timer = null;

  function apply() {
    timer = null;
    debounced = getValue();
  }

  function update() {
    clearTimeout(timer);
    timer = setTimeout(apply, delay);
  }

  function flush() {
    if (timer === null) return;
    clearTimeout(timer);
    apply();
  }

  function cancel() {
    clearTimeout(timer);
    timer = null;
  }

  return { update, getDebounced: () => debounced, flush, cancel };
}`,
    tests: `
const source = (initial) => {
  let value = initial;
  return { get: () => value, set: (v) => { value = v; } };
};
test('starts with the current value', () => {
  const s = source('a');
  expectEqual(useDebounce(s.get, 30).getDebounced(), 'a');
});
test('does not change before the delay', async () => {
  const s = source('a');
  const d = useDebounce(s.get, 50);
  s.set('b'); d.update();
  await sleep(15);
  expectEqual(d.getDebounced(), 'a');
});
test('updates delay ms after the last update', async () => {
  const s = source('a');
  const d = useDebounce(s.get, 30);
  s.set('b'); d.update();
  await sleep(80);
  expectEqual(d.getDebounced(), 'b');
});
test('each update restarts the wait', async () => {
  const s = source('a');
  const d = useDebounce(s.get, 50);
  s.set('b'); d.update();
  await sleep(30);
  s.set('c'); d.update();
  await sleep(30);
  expectEqual(d.getDebounced(), 'a', 'value 60ms in, 30ms after the last update');
  await sleep(60);
  expectEqual(d.getDebounced(), 'c', 'value after the wait');
});
test('reads the value when the timer fires', async () => {
  const s = source(1);
  const d = useDebounce(s.get, 30);
  s.set(2); d.update();
  s.set(3);
  await sleep(80);
  expectEqual(d.getDebounced(), 3);
});
test('flush applies a pending update now, and only once', async () => {
  const s = source('a');
  const d = useDebounce(s.get, 30);
  s.set('b'); d.update();
  d.flush();
  expectEqual(d.getDebounced(), 'b', 'after flush');
  s.set('c');
  await sleep(80);
  expectEqual(d.getDebounced(), 'b', 'after the old timer would have fired');
});
test('flush with nothing pending does nothing', () => {
  const s = source('a');
  const d = useDebounce(s.get, 30);
  s.set('b');
  d.flush();
  expectEqual(d.getDebounced(), 'a');
});
test('cancel drops the pending update', async () => {
  const s = source('a');
  const d = useDebounce(s.get, 30);
  s.set('b'); d.update();
  d.cancel();
  await sleep(80);
  expectEqual(d.getDebounced(), 'a');
});`,
    hints: [
      "Keep the debounced value and the timer id in the closure. update clears the old timer before starting a new one.",
      "Have the timer call a function that reads getValue() then, not a value captured when update was called.",
      "Use timer === null to mean \"nothing pending\": set it back to null whenever the update is applied or cancelled.",
    ],
    explanation:
      "The closure holds the debounced value and the pending timer. update clears any running timer and starts a new one, so only the last update in a burst survives. When the timer fires it reads getValue() at that moment and clears the timer id. flush does the same immediately, but only if a timer is pending, and cancel just clears it. In a real hook, update is a useEffect on the value, and cancel is that effect's cleanup.",
    keyInsight:
      "A useDebounce hook is a useEffect whose cleanup clears the timer: every new value tears down the previous timer before starting the next, which is exactly debounce.",
  }),

  q({
    slug: "polyfill-2018-implement-batch-updates",
    title: "Implement batch updates",
    methodName: "batch",
    category: "React Utilities",
    difficulty: "advanced",
    tags: ["batching", "state-updates", "subscribe", "nested", "react-18"],
    question: `Implement setState(key, value) and batch(fn) for the store below, so updates inside batch reach subscribers in a single notification.

Requirements:
• Outside batch, setState updates state immediately and notifies every listener with the new state.
• Inside batch(fn), setState calls are queued. When fn finishes, they are applied in order (the last write to a key wins) and listeners are notified once.
• Nested batch calls notify once, when the outermost batch finishes.
• A batch with no updates doesn't notify.
• If fn throws, the queued updates are still applied, listeners are notified, the error is rethrown, and later setState calls behave normally again.
• batch returns fn's return value.`,
    starterCode: `let state = { count: 0, name: '' };
let listeners = new Set();

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setState(key, value) {
  // Your implementation here
}

function batch(fn) {
  // Your implementation here
}`,
    solutionCode: `let state = { count: 0, name: '' };
let listeners = new Set();

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

let depth = 0;
let queue = [];

function notify() {
  listeners.forEach((listener) => listener(state));
}

function setState(key, value) {
  if (depth > 0) {
    queue.push([key, value]);
    return;
  }
  state = { ...state, [key]: value };
  notify();
}

function batch(fn) {
  depth++;
  try {
    return fn();
  } finally {
    depth--;
    if (depth === 0 && queue.length > 0) {
      const updates = queue;
      queue = [];
      state = updates.reduce((s, [key, value]) => ({ ...s, [key]: value }), state);
      notify();
    }
  }
}`,
    tests: `
const reset = () => { state = { count: 0, name: '' }; listeners = new Set(); };
test('outside batch, every update notifies', () => {
  reset();
  let calls = 0;
  subscribe(() => calls++);
  setState('count', 1);
  setState('count', 2);
  expectEqual([calls, state.count], [2, 2]);
});
test('batch notifies once', () => {
  reset();
  let calls = 0;
  subscribe(() => calls++);
  batch(() => { setState('count', 1); setState('name', 'Ada'); setState('count', 2); });
  expectEqual(calls, 1, 'notifications');
});
test('applies the updates in order', () => {
  reset();
  batch(() => { setState('count', 1); setState('name', 'Ada'); setState('count', 2); });
  expectEqual(state, { count: 2, name: 'Ada' });
});
test('listeners see the final state', () => {
  reset();
  const seen = [];
  subscribe((s) => seen.push(s.count));
  batch(() => { setState('count', 5); setState('count', 6); });
  expectEqual(seen, [6]);
});
test('nested batches notify once, at the end of the outer one', () => {
  reset();
  let calls = 0;
  subscribe(() => calls++);
  batch(() => {
    setState('count', 1);
    batch(() => setState('name', 'Bo'));
    expectEqual(calls, 0, 'notifications before the outer batch ends');
  });
  expectEqual(calls, 1, 'notifications');
});
test('an empty batch does not notify', () => {
  reset();
  let calls = 0;
  subscribe(() => calls++);
  batch(() => {});
  expectEqual(calls, 0, 'notifications');
});
test('if fn throws, updates still apply and batching ends', () => {
  reset();
  let calls = 0;
  subscribe(() => calls++);
  expectThrows(() => batch(() => { setState('count', 9); throw new Error('oops'); }), Error, 'batch(throwing fn)');
  expectEqual([state.count, calls], [9, 1], '[count, notifications] after the throw');
  setState('count', 10);
  expectEqual(calls, 2, 'notifications after a later setState');
});
test('returns the return value of fn', () => {
  reset();
  expectEqual(batch(() => 'result'), 'result');
});`,
    hints: [
      "Use a depth counter rather than a boolean, so a nested batch doesn't end batching for the outer one.",
      "Do the applying and notifying in a finally block, so a throwing fn still flushes and lowers the depth.",
      "Only flush when depth is back to 0, and only notify if the queue had something in it.",
    ],
    explanation:
      "batch increments a depth counter, runs fn, and in finally decrements it. setState queues while depth is above 0, and updates and notifies directly otherwise. When the outermost batch finishes, the queued updates are folded into the state in order and listeners are notified once, but only if there were any. Because the flush is in finally, an exception still applies the queue and resets the depth before it propagates, and return fn() passes the result through.",
    keyInsight:
      "Before React 18, batching only happened inside React's own event handlers, because React had to set this flag. Since React 18's createRoot, every update is batched automatically, including in timeouts and promises.",
  }),

  q({
    slug: "polyfill-2021-implement-a-simple-react-query-like-usefetch",
    title: "Implement a simple React Query-like useFetch",
    methodName: "fetchResource",
    category: "React Utilities",
    difficulty: "advanced",
    tags: ["caching", "fetch", "react-query", "deduplication", "promises"],
    question: `Implement fetchResource(url, fetcher) and invalidate(url), the caching core of a React Query-style useFetch. fetcher(url) returns a promise of the data.

Requirements:
• fetchResource always returns a promise of { data, fromCache }.
• On a cache miss, call fetcher(url), cache the data, and resolve with fromCache: false.
• On a hit, resolve with the cached data and fromCache: true, without calling fetcher.
• Concurrent requests for the same url share one fetcher call (deduplication).
• A failed fetch rejects with the fetcher's error and is not cached: the next call fetches again.
• invalidate(url) removes the cached data for url.`,
    starterCode: `const cache = new Map();

function fetchResource(url, fetcher) {
  // Your implementation here
}

function invalidate(url) {
  // Your implementation here
}`,
    solutionCode: `const cache = new Map();
const inFlight = new Map();

function fetchResource(url, fetcher) {
  if (cache.has(url)) {
    return Promise.resolve({ data: cache.get(url), fromCache: true });
  }
  if (inFlight.has(url)) return inFlight.get(url);

  const request = new Promise((resolve) => resolve(fetcher(url))).then(
    (data) => {
      inFlight.delete(url);
      cache.set(url, data);
      return { data, fromCache: false };
    },
    (error) => {
      inFlight.delete(url);
      throw error;
    },
  );
  inFlight.set(url, request);
  return request;
}

function invalidate(url) {
  cache.delete(url);
}`,
    tests: `
const counting = (make) => {
  const f = (url) => { f.calls++; return make(url); };
  f.calls = 0;
  return f;
};
test('fetches on a miss', async () => {
  const fetcher = counting((url) => resolveAfter(5, { url }));
  const result = await fetchResource('/miss', fetcher);
  expectEqual(result, { data: { url: '/miss' }, fromCache: false });
  expectEqual(fetcher.calls, 1, 'fetcher calls');
});
test('serves a hit from the cache', async () => {
  const fetcher = counting(() => resolveAfter(5, 'data'));
  await fetchResource('/hit', fetcher);
  const second = await fetchResource('/hit', fetcher);
  expectEqual(second, { data: 'data', fromCache: true });
  expectEqual(fetcher.calls, 1, 'fetcher calls');
});
test('always returns a promise', async () => {
  const fetcher = counting(() => resolveAfter(5, 1));
  await fetchResource('/promise', fetcher);
  const result = fetchResource('/promise', fetcher);
  expectTrue(result && typeof result.then === 'function', 'a cache hit did not return a promise');
});
test('concurrent requests share one fetch', async () => {
  const fetcher = counting(() => resolveAfter(20, 'shared'));
  const [a, b] = await Promise.all([fetchResource('/dedupe', fetcher), fetchResource('/dedupe', fetcher)]);
  expectEqual(fetcher.calls, 1, 'fetcher calls');
  expectEqual([a.data, b.data], ['shared', 'shared']);
});
test('a failed fetch rejects and is not cached', async () => {
  let attempt = 0;
  const fetcher = counting(() => (++attempt === 1 ? rejectAfter(5, new Error('network')) : resolveAfter(5, 'ok')));
  const first = await outcome(fetchResource('/flaky', fetcher));
  expectEqual(first.status, 'rejected', 'first request');
  expectEqual(first.reason && first.reason.message, 'network', 'rejection reason');
  const second = await fetchResource('/flaky', fetcher);
  expectEqual(second, { data: 'ok', fromCache: false });
});
test('invalidate makes the next call fetch again', async () => {
  const fetcher = counting(() => resolveAfter(5, 'fresh'));
  await fetchResource('/inv', fetcher);
  invalidate('/inv');
  const result = await fetchResource('/inv', fetcher);
  expectEqual([result.fromCache, fetcher.calls], [false, 2]);
});
test('caches each url separately', async () => {
  const fetcher = counting((url) => resolveAfter(5, url));
  await fetchResource('/one', fetcher);
  const two = await fetchResource('/two', fetcher);
  expectEqual([two.data, fetcher.calls], ['/two', 2]);
});`,
    hints: [
      "Keep a second Map of in-flight promises by url. If a request for url is already running, return that promise.",
      "Remove the url from the in-flight map when the request settles, on success and on failure.",
      "Cache only in the success handler, so a rejected request leaves nothing behind.",
    ],
    explanation:
      "Hits resolve straight from the cache map, still as a promise so callers can always await. Misses check an in-flight map first: if the same url is already being fetched, its promise is shared, so concurrent callers trigger one request. Otherwise a new request is started; on success it caches the data and clears the in-flight entry, and on failure it clears the entry and rethrows, so errors are never cached. invalidate deletes the cached entry so the next call refetches.",
    keyInsight:
      "Deduplicating in-flight requests is half of what React Query does: ten components asking for the same key at once should cause one request, not ten.",
  }),

  q({
    slug: "polyfill-2022-implement-uselocalstorage-hook",
    title: "Implement useLocalStorage hook",
    methodName: "useLocalStorage",
    category: "React Utilities",
    difficulty: "advanced",
    tags: ["localStorage", "useLocalStorage", "json", "persistence", "hooks"],
    question: `Implement useLocalStorage(key, initialValue, storage), the logic of a useLocalStorage hook without React. storage has getItem, setItem and removeItem, like localStorage. Return [getValue, setValue, removeValue].

Requirements:
• Start from the stored value (parsed from JSON) when the key exists, otherwise initialValue.
• Stored falsy values (0, false, '', null) are real values, not "missing".
• If the stored text isn't valid JSON, fall back to initialValue.
• setValue(value) updates the value and stores it as JSON. setValue(fn) calls fn with the current value.
• If storage.setItem throws (for example, storage is full), still update the value.
• removeValue() removes the key and resets the value to initialValue.`,
    starterCode: `function useLocalStorage(key, initialValue, storage) {
  // Your implementation here
}`,
    solutionCode: `function useLocalStorage(key, initialValue, storage) {
  function read() {
    try {
      const stored = storage.getItem(key);
      return stored === null ? initialValue : JSON.parse(stored);
    } catch {
      return initialValue;
    }
  }

  let value = read();

  function setValue(next) {
    value = typeof next === 'function' ? next(value) : next;
    try {
      storage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage full or unavailable: keep the in-memory value.
    }
  }

  function removeValue() {
    storage.removeItem(key);
    value = initialValue;
  }

  return [() => value, setValue, removeValue];
}`,
    tests: `
const memoryStorage = (initial) => {
  const data = Object.assign({}, initial);
  return {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    removeItem: (k) => { delete data[k]; },
    data,
  };
};
test('uses initialValue when the key is missing', () => {
  const [get] = useLocalStorage('count', 0, memoryStorage());
  expectEqual(get(), 0);
});
test('reads and parses a stored value', () => {
  const [get] = useLocalStorage('user', null, memoryStorage({ user: '{"name":"Ada"}' }));
  expectEqual(get(), { name: 'Ada' });
});
test('stored falsy values are kept', () => {
  const storage = memoryStorage({ zero: '0', no: 'false', empty: '""' });
  expectEqual(
    [useLocalStorage('zero', 5, storage)[0](), useLocalStorage('no', true, storage)[0](), useLocalStorage('empty', 'x', storage)[0]()],
    [0, false, ''],
  );
});
test('falls back to initialValue on invalid JSON', () => {
  const [get] = useLocalStorage('broken', 'default', memoryStorage({ broken: '{oops' }));
  expectEqual(get(), 'default');
});
test('setValue updates the value and stores JSON', () => {
  const storage = memoryStorage();
  const [get, set] = useLocalStorage('prefs', {}, storage);
  set({ theme: 'dark' });
  expectEqual(get(), { theme: 'dark' });
  expectEqual(storage.data.prefs, '{"theme":"dark"}');
});
test('setValue accepts an updater', () => {
  const [get, set] = useLocalStorage('count', 1, memoryStorage());
  set((n) => n + 1);
  set((n) => n * 10);
  expectEqual(get(), 20);
});
test('still updates when storage throws', () => {
  const storage = memoryStorage();
  storage.setItem = () => { throw new Error('QuotaExceededError'); };
  const [get, set] = useLocalStorage('big', 'small', storage);
  set('huge');
  expectEqual(get(), 'huge');
});
test('removeValue clears the key and resets', () => {
  const storage = memoryStorage();
  const [get, set, remove] = useLocalStorage('count', 0, storage);
  set(7);
  remove();
  expectEqual([get(), storage.getItem('count')], [0, null]);
});`,
    hints: [
      "getItem returns null for a missing key. Compare with null rather than testing truthiness, or a stored 0 counts as missing.",
      "Wrap JSON.parse in try/catch, and setItem in another: either can throw.",
    ],
    explanation:
      "The initial read returns initialValue only when getItem gives null or the text can't be parsed, so every stored value, falsy ones included, is respected. setValue resolves an updater against the current value, updates it in memory first and then tries to persist it as JSON, ignoring storage errors so the UI stays consistent. removeValue deletes the key and restores the initial value. In a real hook, value lives in useState so setting it re-renders.",
    keyInsight:
      "localStorage only stores strings and can throw. Treat it as an unreliable cache: parse defensively, check for null rather than falsy, and never let a failed write lose the user's change.",
  }),

  // ─── VIRTUAL DOM ───────────────────────────────────────────────────────────
  q({
    slug: "polyfill-2019-implement-a-virtual-dom-differ-basic-reconciler-",
    title: "Implement a Virtual DOM differ (basic reconciler)",
    methodName: "diff",
    category: "Virtual DOM",
    difficulty: "expert",
    tags: ["virtual-dom", "diffing", "reconciliation", "patches"],
    question: `Implement diff(oldNode, newNode), returning the list of patches that turn the old virtual DOM tree into the new one. A node is a string or number (text), or { type, props, children }.

Paths: the root is '0' and the i-th child of a node at path p is p + '.' + i. Patches, in depth-first order (a node's own patch before its children's):
• { type: 'REPLACE', path, node } when the node types differ (a tag vs another tag, or text vs element), or text content changes. Don't diff below a replaced node.
• { type: 'UPDATE_PROPS', path, props } when the same element has changed props: only the changed keys, with undefined for removed ones.
• { type: 'ADD', path, node } for a new child, { type: 'REMOVE', path } for a removed one.
• Children are compared by index. Identical trees give [].`,
    starterCode: `function diff(oldNode, newNode) {
  // Your implementation here
}`,
    solutionCode: `function diff(oldNode, newNode) {
  const patches = [];
  walk(oldNode, newNode, '0', patches);
  return patches;
}

const isText = (node) => typeof node === 'string' || typeof node === 'number';

function walk(oldNode, newNode, path, patches) {
  if (oldNode === undefined) {
    patches.push({ type: 'ADD', path, node: newNode });
    return;
  }
  if (newNode === undefined) {
    patches.push({ type: 'REMOVE', path });
    return;
  }
  if (isText(oldNode) || isText(newNode)) {
    if (oldNode !== newNode) patches.push({ type: 'REPLACE', path, node: newNode });
    return;
  }
  if (oldNode.type !== newNode.type) {
    patches.push({ type: 'REPLACE', path, node: newNode });
    return;
  }

  const oldProps = oldNode.props || {};
  const newProps = newNode.props || {};
  const changed = {};
  for (const key of new Set([...Object.keys(oldProps), ...Object.keys(newProps)])) {
    if (!Object.is(oldProps[key], newProps[key])) changed[key] = newProps[key];
  }
  if (Object.keys(changed).length > 0) {
    patches.push({ type: 'UPDATE_PROPS', path, props: changed });
  }

  const oldChildren = oldNode.children || [];
  const newChildren = newNode.children || [];
  const length = Math.max(oldChildren.length, newChildren.length);
  for (let i = 0; i < length; i++) {
    walk(oldChildren[i], newChildren[i], path + '.' + i, patches);
  }
}`,
    tests: `
const h = (type, props, ...children) => ({ type, props: props || {}, children });
test('identical trees give no patches', () => {
  expectEqual(diff(h('div', { id: 'a' }, 'hi'), h('div', { id: 'a' }, 'hi')), []);
});
test('changed text is replaced at its path', () => {
  expectEqual(diff(h('p', null, 'Hello'), h('p', null, 'World')), [{ type: 'REPLACE', path: '0.0', node: 'World' }]);
});
test('changed props: only the changed keys', () => {
  expectEqual(
    diff(h('div', { id: 'a', className: 'old' }), h('div', { id: 'a', className: 'new' })),
    [{ type: 'UPDATE_PROPS', path: '0', props: { className: 'new' } }],
  );
});
test('removed props are set to undefined', () => {
  expectEqual(
    diff(h('input', { disabled: true, value: 'x' }), h('input', { value: 'x' })),
    [{ type: 'UPDATE_PROPS', path: '0', props: { disabled: undefined } }],
  );
});
test('a different type replaces the node, without diffing inside', () => {
  expectEqual(
    diff(h('div', null, 'a'), h('span', null, 'b')),
    [{ type: 'REPLACE', path: '0', node: h('span', null, 'b') }],
  );
});
test('text vs element is a replace', () => {
  expectEqual(diff(h('div', null, 'text'), h('div', null, h('b', null, 'bold'))),
    [{ type: 'REPLACE', path: '0.0', node: h('b', null, 'bold') }]);
});
test('added and removed children', () => {
  expectEqual(diff(h('ul', null, h('li', null, 'A')), h('ul', null, h('li', null, 'A'), h('li', null, 'B'))),
    [{ type: 'ADD', path: '0.1', node: h('li', null, 'B') }], 'added');
  expectEqual(diff(h('ul', null, h('li', null, 'A'), h('li', null, 'B')), h('ul', null, h('li', null, 'A'))),
    [{ type: 'REMOVE', path: '0.1' }], 'removed');
});
test('patches come in depth-first order', () => {
  const before = h('div', { id: 'a' }, h('p', null, 'x'), h('p', null, 'y'));
  const after = h('div', { id: 'b' }, h('p', null, 'x2'), h('p', null, 'y2'));
  expectEqual(diff(before, after).map((p) => p.type + ' ' + p.path), ['UPDATE_PROPS 0', 'REPLACE 0.0.0', 'REPLACE 0.1.0']);
});`,
    hints: [
      "Recurse with a helper that takes (oldNode, newNode, path, patches); handle missing nodes first (ADD / REMOVE), then text, then type changes.",
      "Collect the union of both props' keys and keep the keys whose values differ; reading a missing key gives undefined, which is what a removed prop should be.",
      "Loop to the longer of the two children arrays: the extra indexes give undefined on one side, which becomes ADD or REMOVE.",
    ],
    explanation:
      "The walk handles the cheap cases first: a missing old node is an ADD, a missing new node a REMOVE, and if either side is text the nodes are replaced only when the text differs. Elements of a different type are replaced as a whole and their children aren't compared, which is the heuristic that keeps React's diff linear. For the same type, changed props are collected (removed ones as undefined), then children are walked pairwise by index, extending paths with the child index.",
    keyInsight:
      "React's diff is O(n) because of two assumptions: a different type means a different subtree, so it is replaced without comparing inside, and children are matched by index unless keys say otherwise.",
  }),

  q({
    slug: "polyfill-2020-implement-a-simple-reconciler-render-function",
    title: "Implement a simple reconciler render function",
    methodName: "render",
    category: "Virtual DOM",
    difficulty: "advanced",
    tags: ["virtual-dom", "render", "function-components", "reconciler"],
    question: `Implement render(vnode), turning a virtual DOM tree into DOM-like objects.

A vnode is text (string or number), an element { type, props, children }, or something renderable as nothing: null, undefined, true or false.

Requirements:
• Text becomes { text: String(value) }. 0 is text, not nothing.
• null, undefined, true and false render to null, and are left out of their parent's children.
• An element with a string type becomes { tag: type, attrs, children }: attrs are its props without children, children are its rendered children.
• If type is a function (a component), call it with { ...props, children } and render what it returns.
• props and children may be missing. Don't mutate the vnode.`,
    starterCode: `function render(vnode) {
  // Your implementation here
}`,
    solutionCode: `function render(vnode) {
  if (vnode === null || vnode === undefined || typeof vnode === 'boolean') return null;
  if (typeof vnode === 'string' || typeof vnode === 'number') return { text: String(vnode) };

  const props = vnode.props || {};
  const children = vnode.children || [];

  if (typeof vnode.type === 'function') {
    return render(vnode.type(Object.assign({}, props, { children })));
  }

  const attrs = Object.assign({}, props);
  delete attrs.children;
  return {
    tag: vnode.type,
    attrs,
    children: children.map(render).filter((node) => node !== null),
  };
}`,
    tests: `
test('renders text', () => {
  expectEqual(render('Hello'), { text: 'Hello' });
  expectEqual(render(42), { text: '42' });
});
test('renders 0 as text', () => {
  expectEqual(render(0), { text: '0' });
});
test('null, undefined and booleans render nothing', () => {
  expectEqual([render(null), render(undefined), render(true), render(false)], [null, null, null, null]);
});
test('renders an element with attrs and nested children', () => {
  const vnode = { type: 'div', props: { className: 'app' }, children: [{ type: 'h1', props: {}, children: ['Hi'] }] };
  expectEqual(render(vnode), { tag: 'div', attrs: { className: 'app' }, children: [{ tag: 'h1', attrs: {}, children: [{ text: 'Hi' }] }] });
});
test('leaves out null and boolean children', () => {
  const vnode = { type: 'p', props: {}, children: ['a', null, false, 'b', true, undefined] };
  expectEqual(render(vnode).children, [{ text: 'a' }, { text: 'b' }]);
});
test('props.children is not an attribute', () => {
  expectEqual(render({ type: 'span', props: { id: 's', children: 'x' }, children: [] }).attrs, { id: 's' });
});
test('handles missing props and children', () => {
  expectEqual(render({ type: 'br' }), { tag: 'br', attrs: {}, children: [] });
});
test('renders function components with props and children', () => {
  const Greeting = ({ name, children }) => ({ type: 'p', props: {}, children: ['Hi ' + name].concat(children) });
  expectEqual(render({ type: Greeting, props: { name: 'Ada' }, children: ['!'] }),
    { tag: 'p', attrs: {}, children: [{ text: 'Hi Ada' }, { text: '!' }] });
});
test('does not mutate the vnode', () => {
  const vnode = { type: 'a', props: { href: '/', children: 'x' }, children: ['link'] };
  render(vnode);
  expectEqual(vnode, { type: 'a', props: { href: '/', children: 'x' }, children: ['link'] });
});`,
    hints: [
      "Check the \"nothing\" cases first with explicit comparisons: a falsy check would also swallow 0 and ''.",
      "For a function type, build the props object, call the component, and render its result recursively.",
      "Copy props before deleting children from it, and filter null out of the rendered children.",
    ],
    explanation:
      "render checks the kinds of vnode in order: null, undefined and booleans render nothing; strings and numbers (including 0) become text nodes. A function type is a component: it is called with its props plus children, and whatever it returns is rendered in its place. A string type becomes a DOM-like node whose attrs are a copy of props without children, and whose children are rendered recursively with the empty results filtered out.",
    keyInsight:
      "Components disappear during rendering: a function type is called and replaced by what it returns, until only host elements and text are left. That's why {count && <List/>} renders '0' when count is 0: numbers are text.",
  }),
];

/** What the sync writes to each question's Firestore document. */
export function reactPolyfillQuestionFields(source: ReactPolyfillSource, order: number) {
  return {
    slug: source.slug,
    type: "polyfill" as const,
    track: "react" as const,
    status: "published" as const,
    isPro: false, // every polyfill question is free
    order,
    title: source.title,
    methodName: source.methodName,
    question: source.question,
    category: source.category,
    difficulty: source.difficulty,
    tags: source.tags,
    code: source.starterCode,
    starterCode: source.starterCode,
    stubCode: source.starterCode,
    solutionCode: source.solutionCode,
    testCode: withHarness(source.tests),
    testCount: countTests(source.tests),
    hints: source.hints,
    hint: source.hints[0] ?? "",
    explanation: source.explanation,
    keyInsight: source.keyInsight,
    answer: `**Key insight:** ${source.keyInsight}\n\n${source.explanation}`,
  };
}

export const reactPolyfillQuestions = reactPolyfillSources.map((s, i) =>
  reactPolyfillQuestionFields(s, i),
);
