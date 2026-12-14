/**
 * src/data/polyfillMistakes.ts
 *
 * The common wrong answers to each polyfill question, shown on its page under
 * "Common wrong answers". Every entry is backed by a real wrong implementation
 * in scripts/polyfill (validate.mjs for JavaScript, reactMutants.mjs for
 * React), keyed by the same label, and `test` names a test that this wrong
 * implementation fails. The validator checks both, so the page never claims a
 * test catches something it doesn't.
 *
 * Text can use `backticks` for inline code.
 */

export interface PolyfillMistake {
  /** The label of the wrong implementation in the validator. */
  mutant: string;
  /** What the candidate does, as a short heading. */
  title: string;
  /** Why it's wrong, in a sentence or two. */
  why: string;
  /** A test that fails for this mistake, by its exact name. */
  test: string;
}

export const polyfillMistakes: Record<string, PolyfillMistake[]> = {
  // ── JavaScript ────────────────────────────────────────────────────────────
  "polyfill-1001-implement-array-prototype-map": [
    {
      mutant: "visits holes",
      title: "Calling the callback for holes",
      why: "A plain `for` loop with `push` visits the missing indexes of a sparse array and compacts the result. Native `map` skips holes and keeps them in place, so check `i in this` and write to `result[i]`.",
      test: "skips holes and keeps them in the result",
    },
    {
      mutant: "re-reads length",
      title: "Reading `this.length` on every iteration",
      why: "If the callback pushes to the array, the loop keeps going. `map` reads the length once, before the loop, and never visits elements added later.",
      test: "does not visit elements added during the loop",
    },
    {
      mutant: "ignores thisArg",
      title: "Forgetting `thisArg`",
      why: "`map(callback, thisArg)` calls the callback with `thisArg` as `this`. Calling `cb(...)` directly loses it; use `cb.call(thisArg, ...)`.",
      test: "uses thisArg as this",
    },
    {
      mutant: "no TypeError",
      title: "Not validating the callback",
      why: "Native `map` throws a `TypeError` straight away when the callback isn't a function. Guarding with `cb && cb(...)` silently returns an array of `undefined`s instead.",
      test: "throws a TypeError when callback is not a function",
    },
  ],
  "polyfill-1002-implement-array-prototype-filter": [
    {
      mutant: "keeps index gaps",
      title: "Writing kept elements at their original index",
      why: "`result[i] = element` leaves holes wherever an element was dropped. `filter` returns a dense array, so `push` the kept elements.",
      test: "returns a dense array and skips holes",
    },
    {
      mutant: "pushes callback result",
      title: "Pushing the callback's return value",
      why: "The callback only decides whether to keep the element. Pushing what it returned (often `true`) instead of the element itself is a classic slip.",
      test: "keeps the original elements, not the callback results",
    },
    {
      mutant: "visits holes",
      title: "Calling the callback for holes",
      why: "Without an `i in this` check, a hole is passed to the callback as `undefined` and can end up in the result. Native `filter` never visits holes.",
      test: "returns a dense array and skips holes",
    },
  ],
  "polyfill-1003-implement-array-prototype-reduce": [
    {
      mutant: "undefined means no initial value",
      title: "Checking `initialValue === undefined`",
      why: "`reduce(fn, undefined)` has an initial value: it's `undefined`. Only the number of arguments tells you whether one was given, so check `arguments.length < 2`.",
      test: "treats an explicit undefined as an initial value",
    },
    {
      mutant: "always starts at index 0",
      title: "Starting from `this[0]` and index 0",
      why: "Without an initial value the accumulator is the first element that exists, and the loop starts after it. Using `this[0]` and looping from 0 counts the first element twice.",
      test: "skips holes, including leading ones",
    },
    {
      mutant: "ignores leading holes",
      title: "Taking `this[0]` when it's a hole",
      why: "In `[, , 3, 4]` the first element that exists is at index 2. Skip leading holes to find the starting accumulator, and throw only if there's none at all.",
      test: "skips holes, including leading ones",
    },
  ],
  "polyfill-1004-implement-array-prototype-flat": [
    {
      mutant: "flattens array-likes",
      title: "Flattening anything with a `length`",
      why: "Strings and array-like objects stay as they are: only real arrays are flattened. Use `Array.isArray`, not a `length` check.",
      test: "leaves strings and array-like objects alone",
    },
    {
      mutant: "keeps holes",
      title: "Copying holes as `undefined`",
      why: "`flat` removes holes at every level it flattens. Skip indexes where `!(i in arr)`.",
      test: "removes holes",
    },
    {
      mutant: "depth 0 returns this",
      title: "Returning the same array for depth 0",
      why: "`flat(0)` still returns a new array (a shallow copy, without holes), never `this`.",
      test: "depth 0 returns a shallow copy",
    },
  ],
  "polyfill-1005-implement-array-prototype-foreach": [
    {
      mutant: "returns the array",
      title: "Returning the array to allow chaining",
      why: "`forEach` always returns `undefined`. Returning `this` makes code that chains on it work with your version and break with the real one.",
      test: "returns undefined",
    },
    {
      mutant: "stops on false",
      title: "Stopping when the callback returns `false`",
      why: "That's jQuery's `each`, not `forEach`. The return value is ignored; the only way out of a `forEach` is throwing.",
      test: "returning false does not stop the loop",
    },
  ],
  "polyfill-1006-implement-array-prototype-find-and-findindex": [
    {
      mutant: "skips holes",
      title: "Skipping holes like `map` does",
      why: "Unlike `map` and `filter`, `find` and `findIndex` visit every index, passing holes as `undefined`. Copying the `i in this` check from other polyfills is wrong here.",
      test: "visits holes as undefined",
    },
    {
      mutant: "loses falsy matches",
      title: "Treating a falsy match as no match",
      why: "If the matching element is `0`, `''` or `false`, `return found || undefined` loses it. Track whether the callback matched, not whether the element is truthy.",
      test: "find can return a falsy element",
    },
  ],
  "polyfill-1007-implement-array-prototype-some-and-every": [
    {
      mutant: "returns callback values",
      title: "Returning the callback's value",
      why: "`some` and `every` return real booleans. Returning the first truthy value the callback gave (like `'yes'`) is a different function.",
      test: "return real booleans, not the callback value",
    },
    {
      mutant: "every([]) is false",
      title: "Getting the empty array wrong",
      why: "`[].every(fn)` is `true` (nothing fails) and `[].some(fn)` is `false` (nothing passes). Starting `every` from `false` gets the vacuous case wrong.",
      test: "empty array: some is false, every is true",
    },
  ],
  "polyfill-1008-implement-array-from": [
    {
      mutant: "length only",
      title: "Only handling array-likes",
      why: "Sets, Maps, strings and generators have no indexes. `Array.from` uses `Symbol.iterator` when it exists and falls back to `length` only for array-likes.",
      test: "converts a Set and a Map",
    },
    {
      mutant: "Math.abs length",
      title: "Turning a negative length positive",
      why: "A negative or non-numeric `length` gives an empty array. `Math.abs(-3)` would produce three elements.",
      test: "coerces length: numeric string works, negative or missing gives []",
    },
  ],
  "polyfill-1009-implement-function-prototype-bind": [
    {
      mutant: "no new support",
      title: "Ignoring `new`",
      why: "When a bound function is called with `new`, the bound `this` is ignored and a new instance of the original function is created. Always calling `fn.apply(boundThis, ...)` breaks constructors.",
      test: "new ignores thisArg and builds an instance of the original",
    },
    {
      mutant: "arrow wrapper",
      title: "Returning an arrow function",
      why: "Arrow functions can't be called with `new`, and they have no `prototype`. The bound function must be a regular `function`.",
      test: "new ignores thisArg and builds an instance of the original",
    },
  ],
  "polyfill-1010-implement-function-prototype-call-and-apply": [
    {
      mutant: "string key overwrites",
      title: "Attaching the function as `context.fn`",
      why: "A string key can overwrite a real `fn` property on the object and then delete it. Use a fresh `Symbol()` as the key.",
      test: "leaves no trace and keeps existing properties",
    },
    {
      mutant: "no boxing",
      title: "Not boxing primitives",
      why: "You can't add a property to a primitive like `'abc'`, so `this` must be `Object(thisArg)`. Native `call` boxes primitives in sloppy mode the same way.",
      test: "boxes a primitive thisArg",
    },
    {
      mutant: "spreads apply args",
      title: "Spreading `apply`'s argument directly",
      why: "`apply` accepts any array-like, such as `{ length: 2, 0: 'a', 1: 'b' }`, which can't be spread. Convert it with `Array.from` first.",
      test: "apply accepts an array-like object",
    },
    {
      mutant: "no cleanup on throw",
      title: "Cleaning up only on success",
      why: "If the function throws, the temporary property stays on the object. Delete it in a `finally` block.",
      test: "cleans up even when the function throws",
    },
  ],
  "polyfill-1011-implement-once-": [
    {
      mutant: "checks the result",
      title: "Using the result as the 'called' flag",
      why: "If `fn` returns `undefined`, `0` or `false`, `if (!result)` calls it again. Keep a separate boolean.",
      test: "does not call again when the first result is undefined or falsy",
    },
    {
      mutant: "drops this",
      title: "Returning an arrow function",
      why: "An arrow wrapper can't receive the caller's `this`, so `obj.method()` loses `obj`. Return a regular function and use `fn.apply(this, args)`.",
      test: "passes the first call's arguments and this",
    },
  ],
  "polyfill-1012-implement-promise-all": [
    {
      mutant: "push order",
      title: "Pushing results as they arrive",
      why: "Promises settle in any order, so `push` mixes up the results. Store each result at its input index and count how many are done.",
      test: "keeps input order, not settle order",
    },
    {
      mutant: "hangs on empty",
      title: "Never resolving an empty input",
      why: "With no promises, the 'all done' check never runs and the promise stays pending forever. Resolve with `[]` right away.",
      test: "empty iterable fulfils with []",
    },
    {
      mutant: "throws synchronously",
      title: "Throwing for a non-iterable",
      why: "`Promise.all(5)` returns a rejected promise; it doesn't throw. Read the iterable inside the executor so the `TypeError` becomes a rejection.",
      test: "non-iterable input rejects with a TypeError",
    },
    {
      mutant: "arrays only",
      title: "Assuming an array",
      why: "`Promise.all` takes any iterable: Sets, generators, strings. Using `.length` and `.forEach` fails on all of them; spread or `for...of` the input.",
      test: "accepts any iterable",
    },
  ],
  "polyfill-1013-implement-promise-allsettled": [
    {
      mutant: "rejects",
      title: "Rejecting when an input rejects",
      why: "That's `Promise.all`. `allSettled` never rejects: a rejection becomes `{ status: 'rejected', reason }` in the results.",
      test: "fulfils even when every input rejects",
    },
    {
      mutant: "extra keys",
      title: "Adding the unused key",
      why: "Fulfilled results are exactly `{ status, value }` and rejected ones `{ status, reason }`. An extra `reason: undefined` on a fulfilled result is a different shape.",
      test: "reports each outcome in input order",
    },
  ],
  "polyfill-1014-implement-promise-race": [
    {
      mutant: "resolves empty",
      title: "Resolving an empty race",
      why: "`Promise.race([])` stays pending forever, because nothing ever settles. Resolving with `undefined` is wrong.",
      test: "empty iterable stays pending",
    },
    {
      mutant: "throws synchronously",
      title: "Throwing for a non-iterable",
      why: "Like the other combinators, `race` reports a bad input by returning a rejected promise, not by throwing.",
      test: "non-iterable input rejects with a TypeError",
    },
    {
      mutant: "fulfilments only",
      title: "Racing only fulfilments",
      why: "The first promise to settle wins, whether it fulfils or rejects. Ignoring rejections turns `race` into a broken `any`.",
      test: "a faster rejection wins too",
    },
  ],
  "polyfill-1015-implement-promise-any": [
    {
      mutant: "errors in time order",
      title: "Pushing errors as they arrive",
      why: "`AggregateError.errors` lists the reasons in input order, like `Promise.all` lists values. Store each reason at its index.",
      test: "errors are in input order, not rejection order",
    },
    {
      mutant: "hangs on empty",
      title: "Never settling an empty input",
      why: "`Promise.any([])` rejects at once with an `AggregateError` whose `errors` is empty.",
      test: "empty iterable rejects with an empty AggregateError",
    },
    {
      mutant: "plain Error",
      title: "Rejecting with a plain `Error`",
      why: "When every input rejects, the reason must be an `AggregateError` carrying all the reasons, so callers can inspect each one.",
      test: "rejects with an AggregateError when all reject",
    },
  ],
  "polyfill-1016-implement-debounce": [
    {
      mutant: "no options",
      title: "Supporting only the trailing call",
      why: "Interviewers usually follow up with `{ leading: true }`: run on the first call of a burst, then not again until the burst is over.",
      test: "leading: true calls immediately and not again at the end",
    },
    {
      mutant: "leading fires twice on one call",
      title: "Running twice for a single call",
      why: "With `leading` and `trailing` both on, one call runs at the start and must not run again at the end. The trailing call should run only if more calls came after the first.",
      test: "leading and trailing: a single call runs only once",
    },
    {
      mutant: "no restart",
      title: "Not restarting the timer",
      why: "Starting the timer only once makes it a throttle. Debounce waits for a quiet period, so every call clears the timer and starts it again.",
      test: "every call restarts the wait",
    },
  ],
  "polyfill-1017-implement-throttle": [
    {
      mutant: "no trailing call",
      title: "Dropping calls inside the window",
      why: "A timestamp-only throttle loses the last call of a burst, so the final state (like the last scroll position) never arrives. Schedule a trailing call with the latest arguments.",
      test: "at most once per window, then a trailing call with the latest args",
    },
    {
      mutant: "trailing call does not open a window",
      title: "Letting the next call run right after the trailing one",
      why: "The trailing call counts as a call: it starts a new window. Otherwise two calls can run back to back.",
      test: "the trailing call opens a new window",
    },
  ],
  "polyfill-1018-implement-memoize": [
    {
      mutant: "JSON.stringify key",
      title: "Using `JSON.stringify(args)` as the key",
      why: "It maps `undefined` and `null` to the same key, `1` and `'1'` nearly so, and two different objects with the same content to one entry. Key a nested Map on the arguments themselves.",
      test: "undefined and null are different arguments, and so are 1 and \"1\"",
    },
    {
      mutant: "falsy results not cached",
      title: "Checking the cached value instead of the key",
      why: "`if (!cache[key])` recomputes whenever the result is `0`, `''` or `undefined`. Use `cache.has(key)`.",
      test: "caches falsy results like 0 and undefined",
    },
  ],
  "polyfill-1019-implement-curry": [
    {
      mutant: "shared argument list",
      title: "One argument list for every call",
      why: "Keeping arguments in a variable outside the returned function means `add(1)` used twice shares state. Each partial must carry its own copy.",
      test: "partials are reusable and independent",
    },
    {
      mutant: "one argument per call",
      title: "Accepting one argument at a time",
      why: "A curried function should accept any grouping: `f(1)(2, 3)`, `f(1, 2)(3)`, `f(1, 2, 3)`. Collect all the arguments from each call.",
      test: "any grouping of arguments",
    },
  ],
  "polyfill-1020-implement-compose-and-pipe": [
    {
      mutant: "single argument",
      title: "Passing only one argument",
      why: "The first function to run receives all of the arguments; each one after that receives the previous result. `(x) => ...` drops the rest.",
      test: "the first function to run gets every argument",
    },
    {
      mutant: "eager",
      title: "Running functions too early",
      why: "`compose` and `pipe` only build a function. Nothing should run until that function is called.",
      test: "nothing runs until called",
    },
  ],
  "polyfill-1021-implement-object-assign": [
    {
      mutant: "Object.keys only",
      title: "Copying only string keys",
      why: "`Object.assign` copies own enumerable Symbol keys too. Use `Reflect.ownKeys` and check `propertyIsEnumerable`.",
      test: "copies enumerable Symbol keys",
    },
    {
      mutant: "copies descriptors",
      title: "Copying property descriptors",
      why: "`Object.assign` reads with `source[key]` and writes with `target[key] = value`, so getters run and setters fire. `defineProperty` copies the getter itself.",
      test: "runs getters on sources and setters on the target",
    },
  ],
  "polyfill-1022-implement-object-create": [
    {
      mutant: "no validation",
      title: "Accepting any prototype",
      why: "`Object.create(5)` throws a `TypeError`: the prototype must be an object or `null`.",
      test: "throws a TypeError for an invalid proto",
    },
    {
      mutant: "ignores null",
      title: "Forgetting `Object.create(null)`",
      why: "With `F.prototype = null`, `new F()` falls back to `Object.prototype`. A null prototype needs `Object.setPrototypeOf(obj, null)`.",
      test: "null gives an object with no prototype",
    },
    {
      mutant: "ignores properties",
      title: "Ignoring the second argument",
      why: "`Object.create(proto, descriptors)` defines properties like `Object.defineProperties` does.",
      test: "defines properties from the second argument",
    },
  ],
  "polyfill-1023-implement-object-keys-values-and-entries": [
    {
      mutant: "includes inherited",
      title: "Using `for...in` without a filter",
      why: "`for...in` walks inherited enumerable properties too. Keep only own properties with `Object.prototype.hasOwnProperty.call`.",
      test: "only own properties",
    },
    {
      mutant: "values skip null check",
      title: "Returning `[]` for `null`",
      why: "`Object.keys(null)` throws a `TypeError`. Returning an empty array hides the bug in the caller.",
      test: "throws a TypeError for null or undefined",
    },
  ],
  "polyfill-1024-implement-deep-clone": [
    {
      mutant: "no Map/Set",
      title: "Cloning Maps and Sets as plain objects",
      why: "A Map's entries aren't properties, so copying keys gives an empty object. Maps and Sets need their own branches that clone each entry.",
      test: "clones Maps and Sets deeply",
    },
    {
      mutant: "no cycle tracking",
      title: "Not tracking visited objects",
      why: "A circular reference recurses until the stack overflows, and an object referenced twice is cloned twice. Keep a `WeakMap` from originals to clones.",
      test: "handles circular references",
    },
    {
      mutant: "plain objects only",
      title: "Building every clone with `{}`",
      why: "Class instances lose their prototype, and `Object.keys` skips Symbol keys. Use `Object.create(Object.getPrototypeOf(value))` and `Reflect.ownKeys`.",
      test: "keeps the prototype",
    },
  ],
  "polyfill-1025-implement-eventemitter": [
    {
      mutant: "live array in emit",
      title: "Looping over the live listener array",
      why: "A listener that removes itself during `emit` shifts the array, and the next listener is skipped. Loop over a copy.",
      test: "removing a listener during emit does not skip the others",
    },
    {
      mutant: "off removes all copies",
      title: "Removing every copy of a listener",
      why: "A listener added twice runs twice, and `off` removes one registration, like Node's EventEmitter. Filtering removes them all.",
      test: "a listener added twice runs twice; off removes one registration",
    },
    {
      mutant: "once not removable by original",
      title: "Not finding `once` wrappers in `off`",
      why: "`once` registers a wrapper, so `off(event, original)` finds nothing. Store the original on the wrapper and match either.",
      test: "off with the original listener removes a once listener",
    },
  ],

  // ── React ─────────────────────────────────────────────────────────────────
  "polyfill-2001-implement-usestate": [
    {
      mutant: "checks undefined instead of slot existence",
      title: "Checking `hooks[i] === undefined` to detect the first render",
      why: "Once state is set to `undefined`, the next render thinks it's the first and resets it to the initial value. Check whether the slot exists (`i in hooks`).",
      test: "keeps a state set to undefined",
    },
    {
      mutant: "updater gets the render value",
      title: "Passing the rendered value to updaters",
      why: "`setCount(c => c + 1)` twice in one handler should add 2. The updater must receive the latest state, not the value captured when the component rendered.",
      test: "updater functions receive the latest state",
    },
    {
      mutant: "no lazy initialiser",
      title: "Storing the initialiser function itself",
      why: "`useState(() => expensive())` calls the function once and stores its result. Without that, the state is the function.",
      test: "calls a lazy initialiser once, not on every render",
    },
    {
      mutant: "new setter every render",
      title: "Creating the setter during render",
      why: "React's `setState` keeps the same identity across renders, so it's safe in dependency arrays. Create it once and store it in the slot.",
      test: "setState is the same function on every render",
    },
    {
      mutant: "lazy init every render",
      title: "Calling the initialiser on every render",
      why: "Calling `init()` before checking the slot runs the expensive work every render and throws the result away. Only call it when the slot is new.",
      test: "calls a lazy initialiser once, not on every render",
    },
  ],
  "polyfill-2002-implement-usereducer": [
    {
      mutant: "dispatch keeps the first reducer",
      title: "Closing over the first render's reducer",
      why: "The reducer can change between renders (it often closes over props). `dispatch` is created once, so it must read the reducer from the latest render.",
      test: "dispatch uses the reducer from the latest render",
    },
    {
      mutant: "init on every render",
      title: "Calling `init` on every render",
      why: "`useReducer(reducer, arg, init)` calls `init(arg)` once, on the first render, like a lazy `useState` initialiser.",
      test: "init(initialArg) sets the initial state, once",
    },
    {
      mutant: "new dispatch every render",
      title: "Creating `dispatch` during render",
      why: "`dispatch` must have a stable identity, or every effect that depends on it re-runs.",
      test: "dispatch is the same function on every render",
    },
  ],
  "polyfill-2003-implement-useref": [
    {
      mutant: "new object every render",
      title: "Returning a new `{ current }` each render",
      why: "The whole point of a ref is one object that survives renders. A new object each time loses whatever was written to `current`.",
      test: "returns the same object on every render",
    },
    {
      mutant: "lazy initialiser",
      title: "Calling a function initial value",
      why: "Unlike `useState`, `useRef` has no lazy initialiser. `useRef(fn)` stores `fn` itself.",
      test: "stores a function initial value without calling it",
    },
    {
      mutant: "assigns the initial value every render",
      title: "Resetting `current` on every render",
      why: "The initial value is used once. Writing it back on later renders throws away changes made to `current`.",
      test: "changes to current persist",
    },
  ],
  "polyfill-2004-implement-usememo": [
    {
      mutant: "compares with ===",
      title: "Comparing deps with `===`",
      why: "React compares dependencies with `Object.is`. With `===`, `NaN` never equals itself, so a `NaN` dep recomputes on every render.",
      test: "compares deps with Object.is (NaN is unchanged)",
    },
    {
      mutant: "compares the arrays",
      title: "Comparing the deps arrays themselves",
      why: "Each render creates a new deps array, so `prevDeps === deps` is always false and nothing is ever cached. Compare item by item.",
      test: "returns the cached value when deps are unchanged",
    },
    {
      mutant: "no deps caches forever",
      title: "Treating no deps like `[]`",
      why: "With no deps array at all, `useMemo` recomputes on every render. Only an empty array means 'compute once'.",
      test: "no deps array: recomputes on every render",
    },
    {
      mutant: "ignores length change",
      title: "Ignoring a change in the number of deps",
      why: "If the deps array gets longer, `every` over the old array can still pass. Compare lengths first.",
      test: "recomputes when the number of deps changes",
    },
  ],
  "polyfill-2005-implement-usecallback": [
    {
      mutant: "returns the latest fn",
      title: "Always returning the new function",
      why: "That's just the function. `useCallback` returns the first function for as long as the deps are unchanged, which is what keeps memoised children from re-rendering.",
      test: "keeps the first function while deps are unchanged",
    },
    {
      mutant: "calls fn (useMemo mix-up)",
      title: "Calling the function",
      why: "`useCallback(fn, deps)` is `useMemo(() => fn, deps)`. Calling `fn` caches its result, not the function.",
      test: "does not call the function",
    },
    {
      mutant: "compares with ===",
      title: "Comparing deps with `===`",
      why: "React uses `Object.is`, so a `NaN` dependency counts as unchanged. With `===`, every render returns a new function.",
      test: "treats NaN deps as unchanged",
    },
  ],
  "polyfill-2006-implement-useeffect-with-cleanup": [
    {
      mutant: "runs during render",
      title: "Running the effect during render",
      why: "Effects run after the render is committed, which is why they can safely touch the DOM. Queue the effect and run it in `flushEffects`.",
      test: "does not run the effect during render",
    },
    {
      mutant: "cleanup after the new effect",
      title: "Running the old cleanup after the new effect",
      why: "React runs the previous cleanup first, so a subscription is removed before the new one is added. The other order briefly has both.",
      test: "calls the previous cleanup before the next effect",
    },
    {
      mutant: "empty deps runs every time",
      title: "Treating `[]` like no deps",
      why: "An empty deps array means 'run once, after the first render'. Only a missing deps array runs after every render.",
      test: "empty deps array: runs once",
    },
    {
      mutant: "calls non-function cleanups",
      title: "Calling whatever the effect returned",
      why: "An `async` effect returns a promise, and other effects return nothing. Only a function is a cleanup; anything else must be ignored.",
      test: "ignores return values that are not functions",
    },
    {
      mutant: "unmount runs cleanups twice",
      title: "Keeping cleanups after running them",
      why: "After a cleanup runs on unmount it has to be cleared, or a second unmount (or the next effect) calls it again.",
      test: "unmount() runs every remaining cleanup once",
    },
  ],
  "polyfill-2007-implement-useprevious-custom-hook": [
    {
      mutant: "returns the current value",
      title: "Updating the ref before reading it",
      why: "The order matters: read `ref.current` first, then store the new value. Writing first returns the current value, not the previous one.",
      test: "returns the value from the previous render",
    },
    {
      mutant: "skips falsy values",
      title: "Only storing truthy values",
      why: "`if (value) ref.current = value` never records `0`, `''` or `false`, so the 'previous' value goes stale.",
      test: "works for falsy values",
    },
    {
      mutant: "one shared box",
      title: "Keeping the value outside the hook",
      why: "A module-level variable is shared by every component. Each `usePrevious` call needs its own ref, so it must use `useRef`.",
      test: "each usePrevious call keeps its own history",
    },
  ],
  "polyfill-2008-implement-a-redux-like-createstore": [
    {
      mutant: "no init dispatch",
      title: "Not dispatching an init action",
      why: "Redux dispatches an internal action when the store is created, so each reducer returns its default state. Without it, `getState()` starts as `undefined`.",
      test: "takes its initial state from the reducer default",
    },
    {
      mutant: "live listener array",
      title: "Looping over the live listener array",
      why: "A listener that unsubscribes during dispatch shifts the array and the next one is skipped. Notify a snapshot of the listeners.",
      test: "a listener unsubscribing during dispatch does not skip the next one",
    },
    {
      mutant: "no action validation",
      title: "Accepting any action",
      why: "Redux throws when an action isn't a plain object with a `type`. That catches dispatching a thunk or a typo early.",
      test: "throws for an action without a type",
    },
    {
      mutant: "notifies before updating",
      title: "Notifying before running the reducer",
      why: "Listeners call `getState()` to read the new state. Notifying first gives them the old one.",
      test: "listeners see the new state",
    },
  ],
  "polyfill-2009-implement-redux-applymiddleware": [
    {
      mutant: "compose left to right",
      title: "Composing left to right",
      why: "`compose(f, g)(x)` is `f(g(x))`. Reversing it reverses the middleware order, so the last middleware sees the action first.",
      test: "the first middleware sees the action first",
    },
    {
      mutant: "api.dispatch is store.dispatch",
      title: "Giving middleware the store's own `dispatch`",
      why: "A thunk that dispatches through `api.dispatch` must go through the whole chain again. Passing `store.dispatch` skips every middleware.",
      test: "a thunk dispatches through the whole chain",
    },
    {
      mutant: "dispatch allowed during setup",
      title: "Allowing `dispatch` while middleware is being built",
      why: "During setup the chain doesn't exist yet. Redux makes `dispatch` throw until it's ready instead of silently bypassing middleware.",
      test: "dispatching during middleware setup throws",
    },
    {
      mutant: "drops subscribe",
      title: "Returning only `getState` and `dispatch`",
      why: "The enhanced store is the original store with a new `dispatch`. Spread the store so `subscribe` and everything else stay.",
      test: "keeps getState and subscribe",
    },
  ],
  "polyfill-2010-implement-a-zustand-like-createstore": [
    {
      mutant: "mutates state",
      title: "Merging into the existing state object",
      why: "Subscribers and selectors detect changes by reference. `Object.assign(state, partial)` mutates it, so nothing looks changed. Create a new object.",
      test: "set creates a new state object",
    },
    {
      mutant: "always notifies",
      title: "Notifying even when nothing changed",
      why: "If the update returns the same state, Zustand skips the notification (`Object.is`). Notifying anyway re-renders every subscriber.",
      test: "returning the same state does not notify",
    },
    {
      mutant: "selector ignored",
      title: "Ignoring the selector in `subscribe`",
      why: "A selector subscription should fire only when its slice changes. Otherwise every component re-renders on every update.",
      test: "a selector subscription fires only when its slice changes",
    },
    {
      mutant: "no replace flag",
      title: "Always merging",
      why: "`set(next, true)` replaces the whole state. Merging keeps keys that should have been dropped.",
      test: "replace: true replaces the whole state",
    },
  ],
  "polyfill-2011-implement-createcontext-and-usecontext": [
    {
      mutant: "single variable",
      title: "Restoring the value only on success",
      why: "If rendering throws inside a Provider, the context is left with the inner value. Restore it in `finally`.",
      test: "restores the value when render throws",
    },
    {
      mutant: "undefined falls back to default",
      title: "Falling back to the default for `undefined`",
      why: "The default is used only when there's no Provider above. `<Provider value={undefined}>` provides `undefined`.",
      test: "a Provider value of undefined does not fall back to the default",
    },
    {
      mutant: "no finally",
      title: "Popping the stack without `finally`",
      why: "A throw inside the Provider skips the pop, and every later read sees a stale value.",
      test: "restores the value when render throws",
    },
    {
      mutant: "shared stack",
      title: "One stack for every context",
      why: "A theme Provider would then change what the user context returns. Each context needs its own stack.",
      test: "contexts are independent",
    },
  ],
  "polyfill-2023-implement-a-simple-pub-sub-usesubscription-pattern": [
    {
      mutant: "notifies before updating",
      title: "Notifying before updating the snapshot",
      why: "Listeners usually call `getSnapshot()`. Notifying first hands them the old value, the same bug as in a Redux store.",
      test: "the snapshot is updated before listeners run",
    },
    {
      mutant: "=== bail-out",
      title: "Bailing out with `===`",
      why: "`NaN === NaN` is false, so publishing `NaN` twice notifies twice. `useSyncExternalStore` compares with `Object.is`.",
      test: "publishing the same value does not notify",
    },
    {
      mutant: "live listener array",
      title: "Looping over the live listener array",
      why: "Unsubscribing during a notification shifts the array and skips the next listener. Notify a copy.",
      test: "a listener unsubscribing during publish does not skip the next one",
    },
  ],
  "polyfill-2012-implement-a-higher-order-component-hoc-": [
    {
      mutant: "forwards isLoading",
      title: "Passing `isLoading` through",
      why: "`isLoading` is the HOC's own prop. Forwarding it leaks an unknown prop into the wrapped component (and onto DOM elements).",
      test: "does not pass isLoading to the component",
    },
    {
      mutant: "deletes from props",
      title: "Deleting from `props`",
      why: "Props are read-only; deleting from them mutates the parent's object. Use rest destructuring: `const { isLoading, ...rest } = props`.",
      test: "does not mutate the props it receives",
    },
    {
      mutant: "no displayName",
      title: "Leaving out `displayName`",
      why: "Without it, React DevTools and error messages show an anonymous component. The convention is `withLoading(Inner)`.",
      test: "sets a helpful displayName",
    },
    {
      mutant: "renders before checking",
      title: "Rendering the component while loading",
      why: "Calling the component and then discarding its output still runs it, with data that may not exist yet. Check `isLoading` first.",
      test: "does not call the component while loading",
    },
  ],
  "polyfill-2013-implement-witherrorboundary-hoc": [
    {
      mutant: "stateless try/catch",
      title: "A plain `try/catch` with no state",
      why: "An error boundary stays in the error state until it's reset. Without state, the next render tries again and calls `onError` again.",
      test: "keeps showing the fallback until reset",
    },
    {
      mutant: "wraps non-Errors",
      title: "Wrapping thrown values in `Error`",
      why: "Code can throw anything, including strings and promises. Pass the exact thrown value to `onError` and the fallback.",
      test: "passes the exact thrown value, even if it is not an Error",
    },
    {
      mutant: "no reset",
      title: "No way to reset",
      why: "The fallback needs a `resetErrorBoundary` that clears the error so the component renders again, as in react-error-boundary.",
      test: "resetErrorBoundary renders the component again",
    },
  ],
  "polyfill-2014-implement-memoize-for-components-react-memo-equiva": [
    {
      mutant: "=== comparison",
      title: "Comparing props with `===`",
      why: "React's `shallowEqual` uses `Object.is`, so `NaN` equals `NaN` and `+0` differs from `-0`.",
      test: "shallowEqual compares own keys with Object.is",
    },
    {
      mutant: "missing key looks equal",
      title: "Not checking the key exists",
      why: "`{ a: undefined }` and `{ b: undefined }` have the same key count and `a[k] === b[k]` for every key. Check `hasOwnProperty` on the other object too.",
      test: "shallowEqual compares own keys with Object.is",
    },
    {
      mutant: "checks the result for null",
      title: "Using the cached result as the 'rendered' flag",
      why: "A component can render `null`. Checking `if (cached !== null)` then re-renders it every time. Keep a separate flag.",
      test: "a falsy first result is still cached",
    },
    {
      mutant: "areEqual inverted",
      title: "Treating `areEqual` like `shouldComponentUpdate`",
      why: "`React.memo`'s second argument returns `true` when props are equal (skip render). That's the opposite of `shouldComponentUpdate`.",
      test: "uses a custom areEqual with (prevProps, nextProps)",
    },
  ],
  "polyfill-2024-implement-a-render-prop-pattern-renderchildren-": [
    {
      mutant: "sorts in place",
      title: "Sorting the data in place",
      why: "`Array.prototype.sort` mutates. A helper that sorts the parent's data changes it for everyone; sort a copy.",
      test: "never mutates data",
    },
    {
      mutant: "no TypeError",
      title: "Rendering nothing when `children` isn't a function",
      why: "Returning `null` hides a usage bug. Throw a `TypeError` so the mistake shows up immediately.",
      test: "throws a TypeError when children is not a function",
    },
    {
      mutant: "passes a copy of data",
      title: "Passing a copy of the data",
      why: "Children receive the same array they gave. A copy breaks identity checks such as memoisation on `data`.",
      test: "passes data to children and returns its result",
    },
  ],
  "polyfill-2025-implement-pipe-for-react-component-transforms": [
    {
      mutant: "right to left",
      title: "Applying the HOCs right to left",
      why: "`pipeHOCs(a, b)(C)` is `b(a(C))`: the first HOC wraps first. Using `reduceRight` makes it `compose`.",
      test: "applies HOCs left to right",
    },
    {
      mutant: "no validation",
      title: "Not checking the arguments",
      why: "A `undefined` HOC (often a bad import) should throw a clear `TypeError` when the pipe is built, not a confusing error later.",
      test: "throws a TypeError for an argument that is not a function",
    },
    {
      mutant: "wraps when empty",
      title: "Wrapping the component when there are no HOCs",
      why: "With no HOCs, return the component itself. An extra wrapper changes its identity and remounts it.",
      test: "with no HOCs returns the component itself",
    },
  ],
  "polyfill-2016-implement-createelement-jsx-transform-": [
    {
      mutant: "key stays in props",
      title: "Leaving `key` and `ref` in props",
      why: "`key` and `ref` belong to the element, not the component. React moves them out, which is why `props.key` is `undefined`.",
      test: "moves key and ref out of props",
    },
    {
      mutant: "filters null children",
      title: "Filtering out `null` children",
      why: "Children are kept as given, including `null` and `false`. Positions matter for reconciliation; the renderer skips them later.",
      test: "several children become an array, kept as given",
    },
    {
      mutant: "always sets children",
      title: "Always setting `props.children`",
      why: "With no child arguments, `children` from the config stays as it is. Overwriting it with `undefined` loses it.",
      test: "no child arguments: keeps children from config",
    },
    {
      mutant: "mutates config",
      title: "Using the config object as props",
      why: "Deleting `key` and `ref` from the config mutates the caller's object. Copy into a new props object.",
      test: "does not mutate config",
    },
    {
      mutant: "key not stringified",
      title: "Keeping a number key as a number",
      why: "React converts keys to strings, so `key={1}` and `key=\"1\"` are the same key.",
      test: "moves key and ref out of props",
    },
  ],
  "polyfill-2015-implement-cloneelement": [
    {
      mutant: "mutates props",
      title: "Writing into the original props",
      why: "Elements are immutable. `cloneElement` builds new props from the old ones plus the config.",
      test: "does not mutate the original",
    },
    {
      mutant: "key goes into props",
      title: "Putting `key` and `ref` into props",
      why: "As in `createElement`, `key` and `ref` in the config replace the element's own; they never become props.",
      test: "key and ref in config replace the element ones, not props",
    },
    {
      mutant: "drops the original key",
      title: "Resetting `key` and `ref`",
      why: "If the config doesn't set them, the clone keeps the original `key` and `ref`. Losing the key makes React remount the element.",
      test: "keeps the original key and ref when not given",
    },
    {
      mutant: "clears children without args",
      title: "Clearing children when none are passed",
      why: "With no child arguments the original children stay. Only new child arguments replace them.",
      test: "without child arguments the children stay",
    },
  ],
  "polyfill-2017-implement-a-usedebounce-hook": [
    {
      mutant: "never restarts",
      title: "Not restarting the timer",
      why: "Debouncing means waiting for a quiet period. If later updates don't reset the timer, it fires mid-typing.",
      test: "each update restarts the wait",
    },
    {
      mutant: "captures the value early",
      title: "Reading the value when the update is scheduled",
      why: "The debounced value should be the latest one when the timer fires. Capturing it at `update()` time can store a stale value.",
      test: "reads the value when the timer fires",
    },
    {
      mutant: "flush always reads",
      title: "Flushing with nothing pending",
      why: "`flush` applies a pending update now. With no update pending, it should leave the debounced value alone.",
      test: "flush with nothing pending does nothing",
    },
    {
      mutant: "flush leaves the timer",
      title: "Flushing without clearing the timer",
      why: "If the timer stays scheduled, the update is applied twice: once by `flush`, again when the timer fires.",
      test: "flush applies a pending update now, and only once",
    },
  ],
  "polyfill-2018-implement-batch-updates": [
    {
      mutant: "boolean flag",
      title: "A boolean 'batching' flag",
      why: "The inner `batch` sets it to `false` on its way out, so the outer batch notifies early. Use a depth counter.",
      test: "nested batches notify once, at the end of the outer one",
    },
    {
      mutant: "no finally",
      title: "Ending the batch without `finally`",
      why: "If the callback throws, the depth never goes back down and every later update is queued forever.",
      test: "if fn throws, updates still apply and batching ends",
    },
    {
      mutant: "notifies on empty batch",
      title: "Notifying after an empty batch",
      why: "If nothing changed during the batch, there's nothing to tell subscribers. A wasted notification re-renders everything.",
      test: "an empty batch does not notify",
    },
    {
      mutant: "drops the return value",
      title: "Not returning the callback's result",
      why: "Like React's `flushSync` and `unstable_batchedUpdates`, `batch(fn)` returns what `fn` returned.",
      test: "returns the return value of fn",
    },
  ],
  "polyfill-2021-implement-a-simple-react-query-like-usefetch": [
    {
      mutant: "no deduplication",
      title: "Not sharing in-flight requests",
      why: "Two components asking for the same URL at once should share one request. Cache the promise while it's in flight, not just the result.",
      test: "concurrent requests share one fetch",
    },
    {
      mutant: "caches the promise, errors too",
      title: "Caching a failed request",
      why: "If the rejected promise stays in the cache, every later call gets the same error and never retries.",
      test: "a failed fetch rejects and is not cached",
    },
    {
      mutant: "sync value on hit",
      title: "Returning a plain value on a cache hit",
      why: "Callers `await` the result either way. Returning a promise sometimes and a value other times makes the API inconsistent.",
      test: "always returns a promise",
    },
    {
      mutant: "in-flight entry never cleared on error",
      title: "Not clearing the in-flight entry on failure",
      why: "The failed promise stays registered as in flight, so every retry gets the same rejection.",
      test: "a failed fetch rejects and is not cached",
    },
  ],
  "polyfill-2022-implement-uselocalstorage-hook": [
    {
      mutant: "falsy means missing",
      title: "Treating falsy stored values as missing",
      why: "A stored `0`, `false` or `''` is a real value. Only `getItem` returning `null` means nothing is stored.",
      test: "stored falsy values are kept",
    },
    {
      mutant: "no JSON",
      title: "Storing values without JSON",
      why: "localStorage stores strings, so a number comes back as `'1'` and an object as `'[object Object]'`. Use `JSON.stringify` and `JSON.parse`.",
      test: "setValue updates the value and stores JSON",
    },
    {
      mutant: "storage error loses the update",
      title: "Updating state only if storage works",
      why: "Storage can throw (private mode, quota full). The value in memory should still update; only persistence fails.",
      test: "still updates when storage throws",
    },
    {
      mutant: "unguarded parse",
      title: "Parsing without a `try`",
      why: "Anything can be in localStorage. Invalid JSON should fall back to the initial value, not crash the component.",
      test: "falls back to initialValue on invalid JSON",
    },
  ],
  "polyfill-2019-implement-a-virtual-dom-differ-basic-reconciler-": [
    {
      mutant: "diffs inside a replaced node",
      title: "Diffing inside a node whose type changed",
      why: "When the type changes, React throws away the whole subtree. Emit one `REPLACE` and stop; diffing the children produces patches for nodes that no longer exist.",
      test: "a different type replaces the node, without diffing inside",
    },
    {
      mutant: "ignores removed props",
      title: "Only looking at the new props",
      why: "A prop that was removed must be cleared, or it stays on the DOM node. Loop over the keys of both objects.",
      test: "removed props are set to undefined",
    },
    {
      mutant: "sends every prop",
      title: "Sending all the props when one changes",
      why: "A patch should contain only what changed. Sending everything defeats the point of diffing.",
      test: "changed props: only the changed keys",
    },
    {
      mutant: "only loops the new children",
      title: "Looping over the new children only",
      why: "If the new list is shorter, the extra old children are never removed. Loop to the longer of the two lengths.",
      test: "added and removed children",
    },
  ],
  "polyfill-2020-implement-a-simple-reconciler-render-function": [
    {
      mutant: "falsy check drops 0",
      title: "Skipping falsy values",
      why: "`{count && <List />}` with `count` of 0 renders `0`. React renders numbers, including 0, and skips only `null`, `undefined` and booleans.",
      test: "renders 0 as text",
    },
    {
      mutant: "renders booleans as text",
      title: "Rendering booleans",
      why: "`{isOpen && <Menu />}` returns `false` when closed, and React renders nothing for it. Rendering the text 'false' is wrong.",
      test: "null, undefined and booleans render nothing",
    },
    {
      mutant: "no function components",
      title: "Not calling function components",
      why: "A vnode whose `type` is a function is a component: call it with props and children, then render what it returns.",
      test: "renders function components with props and children",
    },
    {
      mutant: "deletes children from the vnode",
      title: "Deleting `children` from the vnode's props",
      why: "Rendering must not change its input; the same vnode can be rendered again. Copy the props before removing `children`.",
      test: "does not mutate the vnode",
    },
  ],
};
