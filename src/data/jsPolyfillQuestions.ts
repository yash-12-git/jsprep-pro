/**
 * src/data/jsPolyfillQuestions.ts
 *
 * Source of truth for the 25 JavaScript polyfill questions (Firestore
 * `questions`, type "polyfill", track "javascript"). Each entry is matched to
 * its Firestore document by `slug`, which never changes, so progress and links
 * survive edits.
 *
 * Change a question here, then:
 *   1. yarn node scripts/polyfill/validate.mjs   (every solution must pass, every stub must fail)
 *   2. /admin/seed → "Sync JavaScript polyfills"  (updates the live documents by slug)
 *
 * Tests use the harness in jsPolyfillHarness.ts: test(name, fn) plus
 * expectEqual / expectTrue / expectThrows / sleep / resolveAfter /
 * rejectAfter / outcome. Code strings avoid backticks and "${" so they can sit
 * in template literals.
 */

import type { Difficulty } from "@/types/question";
import { countTests, withHarness } from "./jsPolyfillHarness";

export interface JsPolyfillSource {
  slug: string;
  title: string;
  methodName: string;
  category:
    | "Array Methods"
    | "Function Methods"
    | "Promise Methods"
    | "Utility Functions"
    | "Object Methods";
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

const q = (s: JsPolyfillSource) => s;

export const jsPolyfillSources: JsPolyfillSource[] = [
  // ─── ARRAY METHODS ─────────────────────────────────────────────────────────
  q({
    slug: "polyfill-1001-implement-array-prototype-map",
    title: "Implement Array.prototype.map",
    methodName: "Array.prototype.myMap",
    category: "Array Methods",
    difficulty: "beginner",
    tags: ["array", "map", "prototype", "sparse-arrays", "thisArg"],
    question: `Implement Array.prototype.myMap(callback, thisArg), a polyfill for Array.prototype.map, without calling the built-in map.

Requirements:
• Call callback(element, index, array) for each element and return a new array of the results.
• Use thisArg as "this" inside callback.
• Skip holes in sparse arrays: don't call callback for them, and keep the hole in the result.
• Read the length once, before the loop: elements appended during the loop are not visited.
• Throw a TypeError if callback is not a function.
• Don't modify the original array.`,
    starterCode: `Array.prototype.myMap = function (callback, thisArg) {
  // Your implementation here
};`,
    solutionCode: `Array.prototype.myMap = function (callback, thisArg) {
  if (typeof callback !== 'function') {
    throw new TypeError(callback + ' is not a function');
  }
  const array = Object(this);
  const length = array.length >>> 0; // read once, like the spec
  const result = new Array(length);  // same length, holes stay holes
  for (let i = 0; i < length; i++) {
    if (i in array) {
      result[i] = callback.call(thisArg, array[i], i, array);
    }
  }
  return result;
};`,
    tests: `
test('maps each element', () => {
  expectEqual([1, 2, 3].myMap((x) => x * 2), [2, 4, 6]);
});
test('passes (element, index, array) to callback', () => {
  const arr = ['a', 'b'];
  const calls = [];
  arr.myMap((v, i, a) => calls.push([v, i, a === arr]));
  expectEqual(calls, [['a', 0, true], ['b', 1, true]]);
});
test('uses thisArg as this', () => {
  const result = [1, 2].myMap(function (x) { return x * this.factor; }, { factor: 10 });
  expectEqual(result, [10, 20]);
});
test('returns a new array, even when empty', () => {
  const arr = [];
  const result = arr.myMap((x) => x);
  expectEqual(result, []);
  expectTrue(result !== arr, 'returned the original array instead of a new one');
});
test('skips holes and keeps them in the result', () => {
  let calls = 0;
  const result = [1, , 3].myMap((x) => { calls++; return x * 2; });
  expectEqual(calls, 2, 'callback calls');
  expectEqual(result, [2, , 6]);
});
test('does not visit elements added during the loop', () => {
  const arr = [1, 2];
  const result = arr.myMap((x) => { if (arr.length < 6) arr.push(x); return x; });
  expectEqual(result, [1, 2]);
});
test('does not modify the original array', () => {
  const arr = [1, 2, 3];
  arr.myMap((x) => x * 10);
  expectEqual(arr, [1, 2, 3]);
});
test('throws a TypeError when callback is not a function', () => {
  expectThrows(() => [1].myMap(null), TypeError, '[1].myMap(null)');
});`,
    hints: [
      "Inside a function on Array.prototype, `this` is the array myMap was called on.",
      "Create the result with new Array(length) so it has the same length, then fill only the indexes that exist.",
      "`i in array` is false for a hole, even though array[i] is undefined.",
    ],
    explanation:
      "Read the length once, create a result of the same length, and loop over the indexes. For each index that actually exists (`i in array`), store callback.call(thisArg, element, index, array). Holes are never assigned, so they stay holes, exactly like the native map. Checking typeof callback first gives the same TypeError the built-in throws.",
    keyInsight:
      "`i in array` is how you tell a hole from a stored undefined. map keeps holes, filter removes them, and that one check is what interviewers look for.",
  }),

  q({
    slug: "polyfill-1002-implement-array-prototype-filter",
    title: "Implement Array.prototype.filter",
    methodName: "Array.prototype.myFilter",
    category: "Array Methods",
    difficulty: "beginner",
    tags: ["array", "filter", "prototype", "sparse-arrays", "thisArg"],
    question: `Implement Array.prototype.myFilter(callback, thisArg), a polyfill for Array.prototype.filter, without calling the built-in filter.

Requirements:
• Return a new array of the elements for which callback(element, index, array) returns a truthy value.
• Keep the original elements, not what callback returns.
• Use thisArg as "this" inside callback.
• Skip holes: callback is not called for them, and the result has no holes.
• Read the length once, before the loop.
• Throw a TypeError if callback is not a function.`,
    starterCode: `Array.prototype.myFilter = function (callback, thisArg) {
  // Your implementation here
};`,
    solutionCode: `Array.prototype.myFilter = function (callback, thisArg) {
  if (typeof callback !== 'function') {
    throw new TypeError(callback + ' is not a function');
  }
  const array = Object(this);
  const length = array.length >>> 0;
  const result = [];
  for (let i = 0; i < length; i++) {
    if (i in array) {
      const element = array[i];
      if (callback.call(thisArg, element, i, array)) result.push(element);
    }
  }
  return result;
};`,
    tests: `
test('keeps elements that pass', () => {
  expectEqual([1, 2, 3, 4, 5].myFilter((x) => x % 2 === 0), [2, 4]);
});
test('treats any truthy return value as a pass', () => {
  expectEqual([0, 1, '', 'a', null, {}].myFilter((x) => x).length, 3);
});
test('keeps the original elements, not the callback results', () => {
  expectEqual([1, 2, 3].myFilter(() => 'yes'), [1, 2, 3]);
});
test('passes (element, index, array) to callback', () => {
  const arr = ['a', 'b', 'c'];
  expectEqual(arr.myFilter((v, i, a) => a === arr && i > 0), ['b', 'c']);
});
test('uses thisArg as this', () => {
  expectEqual([1, 5, 10].myFilter(function (x) { return x > this.min; }, { min: 4 }), [5, 10]);
});
test('returns a dense array and skips holes', () => {
  let calls = 0;
  const result = [1, , 3].myFilter(() => { calls++; return true; });
  expectEqual(calls, 2, 'callback calls');
  expectEqual(result, [1, 3]);
});
test('does not visit elements added during the loop', () => {
  const arr = [1, 2];
  const result = arr.myFilter((x) => { if (arr.length < 6) arr.push(x); return true; });
  expectEqual(result, [1, 2]);
});
test('throws a TypeError when callback is not a function', () => {
  expectThrows(() => [1].myFilter(), TypeError, '[1].myFilter()');
});`,
    hints: [
      "Start with an empty result and push into it, so the result can never have holes.",
      "Push the element, not the value callback returned.",
    ],
    explanation:
      "Loop once over the original length, skip holes with `i in array`, and push the element whenever the callback returns something truthy. Because the result is built with push, it is always dense, and its length is the number of elements that passed.",
    keyInsight:
      "filter's result is always dense, so build it with push(), never result[i] = ..., which would copy the index gaps of the elements that failed.",
  }),

  q({
    slug: "polyfill-1003-implement-array-prototype-reduce",
    title: "Implement Array.prototype.reduce",
    methodName: "Array.prototype.myReduce",
    category: "Array Methods",
    difficulty: "core",
    tags: ["array", "reduce", "prototype", "initial-value", "sparse-arrays"],
    question: `Implement Array.prototype.myReduce(callback, initialValue), a polyfill for Array.prototype.reduce, without calling the built-in reduce.

Requirements:
• Call callback(accumulator, element, index, array) for each element and return the final accumulator.
• If initialValue is passed, start from it at index 0. An explicit undefined counts as passed.
• If it isn't passed, use the first element that exists as the start value and begin at the next index.
• Throw a TypeError ("Reduce of empty array with no initial value") when there is no initial value and no elements.
• Skip holes.
• Throw a TypeError if callback is not a function.`,
    starterCode: `Array.prototype.myReduce = function (callback, initialValue) {
  // Tip: arguments.length tells you whether initialValue was passed
};`,
    solutionCode: `Array.prototype.myReduce = function (callback, initialValue) {
  if (typeof callback !== 'function') {
    throw new TypeError(callback + ' is not a function');
  }
  const array = Object(this);
  const length = array.length >>> 0;
  let i = 0;
  let accumulator;

  if (arguments.length >= 2) {
    accumulator = initialValue;
  } else {
    // Start from the first element that exists (skip leading holes)
    while (i < length && !(i in array)) i++;
    if (i >= length) {
      throw new TypeError('Reduce of empty array with no initial value');
    }
    accumulator = array[i++];
  }

  for (; i < length; i++) {
    if (i in array) accumulator = callback(accumulator, array[i], i, array);
  }
  return accumulator;
};`,
    tests: `
test('sums with an initial value', () => {
  expectEqual([1, 2, 3, 4].myReduce((acc, x) => acc + x, 0), 10);
});
test('without an initial value, starts from the first element', () => {
  const indexes = [];
  const sum = [1, 2, 3].myReduce((acc, x, i) => { indexes.push(i); return acc + x; });
  expectEqual(sum, 6, 'result');
  expectEqual(indexes, [1, 2], 'indexes visited');
});
test('passes (acc, element, index, array) to callback', () => {
  const arr = ['a', 'b'];
  const calls = [];
  arr.myReduce((acc, v, i, a) => { calls.push([acc, v, i, a === arr]); return acc + v; }, '');
  expectEqual(calls, [['', 'a', 0, true], ['a', 'b', 1, true]]);
});
test('treats an explicit undefined as an initial value', () => {
  const result = [1, 2].myReduce((acc, x) => (acc === undefined ? 'start' : acc) + x, undefined);
  expectEqual(result, 'start12');
});
test('single element and no initial value: returns it without calling back', () => {
  let calls = 0;
  expectEqual([42].myReduce(() => { calls++; }), 42);
  expectEqual(calls, 0, 'callback calls');
});
test('empty array with an initial value: returns the initial value', () => {
  expectEqual([].myReduce((acc, x) => acc + x, 'init'), 'init');
});
test('empty array and no initial value: throws a TypeError', () => {
  expectThrows(() => [].myReduce((acc, x) => acc + x), TypeError, '[].myReduce(fn)');
});
test('skips holes, including leading ones', () => {
  expectEqual([, 1, , 2].myReduce((acc, x) => acc + x), 3);
  expectThrows(() => [, ,].myReduce((acc, x) => acc + x), TypeError, 'array of only holes');
});
test('throws a TypeError when callback is not a function', () => {
  expectThrows(() => [1, 2].myReduce('nope', 0), TypeError, 'myReduce("nope", 0)');
});`,
    hints: [
      "initialValue === undefined can't tell a missing argument from an explicit undefined. arguments.length can.",
      "Without an initial value, the first existing element is the accumulator and the loop starts after it.",
      "If no element exists at all and there's no initial value, there is nothing to return: throw.",
    ],
    explanation:
      "Detect the initial value with arguments.length, because undefined is a legal initial value. Without one, skip any leading holes, take the first real element as the accumulator and start the loop at the next index; if there is no element at all, throw the same TypeError as the built-in. Then fold every existing element into the accumulator.",
    keyInsight:
      "Use arguments.length >= 2, not initialValue !== undefined. And with no initial value, the first callback call gets index 1, not 0.",
  }),

  q({
    slug: "polyfill-1004-implement-array-prototype-flat",
    title: "Implement Array.prototype.flat",
    methodName: "Array.prototype.myFlat",
    category: "Array Methods",
    difficulty: "core",
    tags: ["array", "flat", "recursion", "depth"],
    question: `Implement Array.prototype.myFlat(depth), a polyfill for Array.prototype.flat, without calling the built-in flat or flatMap.

Requirements:
• Flatten nested arrays up to depth levels. depth defaults to 1; Infinity flattens completely.
• depth 0 (or a negative depth) returns a shallow copy.
• Remove holes, at every level that gets flattened.
• Only real arrays are flattened: strings and array-like objects stay as they are.
• Return a new array; don't modify the original.`,
    starterCode: `Array.prototype.myFlat = function (depth = 1) {
  // Your implementation here
};`,
    solutionCode: `Array.prototype.myFlat = function (depth = 1) {
  const result = [];
  const flatten = (array, d) => {
    for (let i = 0; i < array.length; i++) {
      if (!(i in array)) continue; // holes disappear
      const item = array[i];
      if (Array.isArray(item) && d > 0) flatten(item, d - 1);
      else result.push(item);
    }
  };
  flatten(Object(this), Number(depth) || 0); // Infinity - 1 is still Infinity
  return result;
};`,
    tests: `
test('flattens one level by default', () => {
  expectEqual([1, [2, [3, [4]]]].myFlat(), [1, 2, [3, [4]]]);
});
test('flattens to the given depth', () => {
  expectEqual([1, [2, [3, [4]]]].myFlat(2), [1, 2, 3, [4]]);
});
test('Infinity flattens completely', () => {
  expectEqual([1, [2, [3, [4, [5, [6]]]]]].myFlat(Infinity), [1, 2, 3, 4, 5, 6]);
});
test('depth 0 returns a shallow copy', () => {
  const inner = [2];
  const arr = [1, inner];
  const result = arr.myFlat(0);
  expectEqual(result, [1, [2]]);
  expectTrue(result !== arr, 'returned the original array instead of a copy');
  expectTrue(result[1] === inner, 'nested arrays should be the same references, not copies');
});
test('removes holes', () => {
  expectEqual([1, , [2, , 3]].myFlat(), [1, 2, 3]);
});
test('leaves strings and array-like objects alone', () => {
  const arrayLike = { length: 1, 0: 'x' };
  const result = ['ab', arrayLike, [['c']]].myFlat();
  expectEqual(result.length, 3, 'length');
  expectTrue(result[0] === 'ab' && result[1] === arrayLike, 'string or array-like was flattened');
  expectEqual(result[2], ['c']);
});
test('does not modify the original array', () => {
  const arr = [1, [2, [3]]];
  arr.myFlat(Infinity);
  expectEqual(arr, [1, [2, [3]]]);
});`,
    hints: [
      "Write a recursive helper flatten(array, depthLeft) that pushes into one shared result.",
      "Recurse only when the item is an array (Array.isArray) and depthLeft > 0.",
      "Infinity - 1 === Infinity, so Infinity needs no special case.",
    ],
    explanation:
      "A recursive helper walks the array, skipping holes. An element that is an array, while depth remains, is flattened one level deeper; anything else is pushed as is. Array.isArray is what keeps strings and array-like objects from being split apart.",
    keyInsight:
      "Infinity - 1 is still Infinity, so one recursive helper handles every depth. Use Array.isArray, not a length check, to decide what to flatten.",
  }),

  q({
    slug: "polyfill-1005-implement-array-prototype-foreach",
    title: "Implement Array.prototype.forEach",
    methodName: "Array.prototype.myForEach",
    category: "Array Methods",
    difficulty: "beginner",
    tags: ["array", "forEach", "prototype", "thisArg"],
    question: `Implement Array.prototype.myForEach(callback, thisArg), a polyfill for Array.prototype.forEach, without calling the built-in forEach.

Requirements:
• Call callback(element, index, array) for each element, in order.
• Use thisArg as "this" inside callback.
• Always return undefined.
• Skip holes, and read the length once before the loop.
• Returning false from callback does not stop the loop.
• Throw a TypeError if callback is not a function.`,
    starterCode: `Array.prototype.myForEach = function (callback, thisArg) {
  // Your implementation here
};`,
    solutionCode: `Array.prototype.myForEach = function (callback, thisArg) {
  if (typeof callback !== 'function') {
    throw new TypeError(callback + ' is not a function');
  }
  const array = Object(this);
  const length = array.length >>> 0;
  for (let i = 0; i < length; i++) {
    if (i in array) callback.call(thisArg, array[i], i, array);
  }
  // no return: forEach always returns undefined
};`,
    tests: `
test('calls callback for each element in order', () => {
  const seen = [];
  [10, 20, 30].myForEach((x) => seen.push(x));
  expectEqual(seen, [10, 20, 30]);
});
test('passes (element, index, array) to callback', () => {
  const arr = ['a', 'b'];
  const calls = [];
  arr.myForEach((v, i, a) => calls.push([v, i, a === arr]));
  expectEqual(calls, [['a', 0, true], ['b', 1, true]]);
});
test('returns undefined', () => {
  expectEqual([1, 2].myForEach((x) => x * 2), undefined);
});
test('uses thisArg as this', () => {
  const ctx = { total: 0 };
  [1, 2, 3].myForEach(function (x) { this.total += x; }, ctx);
  expectEqual(ctx.total, 6);
});
test('skips holes', () => {
  const seen = [];
  [1, , 3].myForEach((x, i) => seen.push(i));
  expectEqual(seen, [0, 2]);
});
test('returning false does not stop the loop', () => {
  let calls = 0;
  [1, 2, 3].myForEach(() => { calls++; return false; });
  expectEqual(calls, 3);
});
test('does not visit elements added during the loop', () => {
  const arr = [1, 2];
  let calls = 0;
  arr.myForEach((x) => { calls++; if (arr.length < 6) arr.push(x); });
  expectEqual(calls, 2);
});
test('throws a TypeError when callback is not a function', () => {
  expectThrows(() => [1].myForEach({}), TypeError, '[1].myForEach({})');
});`,
    hints: [
      "forEach has no return statement at all.",
      "The only way out of a native forEach early is to throw; returning false does nothing.",
    ],
    explanation:
      "forEach is map without the result: loop over the original length, skip holes, and call the callback with thisArg. It returns undefined, which is why `const doubled = arr.forEach(...)` is a classic bug.",
    keyInsight:
      "forEach can't be stopped early and always returns undefined. If you need to stop, use a for...of loop, some or every.",
  }),

  q({
    slug: "polyfill-1006-implement-array-prototype-find-and-findindex",
    title: "Implement Array.prototype.find and findIndex",
    methodName: "Array.prototype.myFind / myFindIndex",
    category: "Array Methods",
    difficulty: "beginner",
    tags: ["array", "find", "findIndex", "short-circuit"],
    question: `Implement Array.prototype.myFind(callback, thisArg) and Array.prototype.myFindIndex(callback, thisArg).

Requirements:
• myFind returns the first element for which callback(element, index, array) is truthy, or undefined.
• myFindIndex returns that element's index, or -1.
• Both stop at the first match.
• Unlike map and filter, both visit holes, as undefined.
• Use thisArg as "this" inside callback, and throw a TypeError if callback is not a function.`,
    starterCode: `Array.prototype.myFind = function (callback, thisArg) {
  // Return the first matching element, or undefined
};

Array.prototype.myFindIndex = function (callback, thisArg) {
  // Return the index of the first match, or -1
};`,
    solutionCode: `Array.prototype.myFindIndex = function (callback, thisArg) {
  if (typeof callback !== 'function') {
    throw new TypeError(callback + ' is not a function');
  }
  const array = Object(this);
  const length = array.length >>> 0;
  for (let i = 0; i < length; i++) {
    // No "i in array" check: find and findIndex visit holes as undefined
    if (callback.call(thisArg, array[i], i, array)) return i;
  }
  return -1;
};

Array.prototype.myFind = function (callback, thisArg) {
  const index = this.myFindIndex(callback, thisArg);
  return index === -1 ? undefined : this[index];
};`,
    tests: `
test('find returns the first match', () => {
  expectEqual([5, 12, 8, 130].myFind((x) => x > 10), 12);
});
test('find returns undefined when nothing matches', () => {
  expectEqual([1, 2, 3].myFind((x) => x > 10), undefined);
});
test('find can return a falsy element', () => {
  expectEqual([3, 0, 5].myFind((x) => x === 0), 0);
});
test('stops at the first match', () => {
  let calls = 0;
  [1, 2, 3, 4].myFind((x) => { calls++; return x === 2; });
  expectEqual(calls, 2, 'callback calls');
});
test('findIndex returns the index, or -1', () => {
  expectEqual([5, 12, 8].myFindIndex((x) => x > 10), 1);
  expectEqual([1, 2, 3].myFindIndex((x) => x > 10), -1);
});
test('visits holes as undefined', () => {
  expectEqual([1, , 3].myFindIndex((x) => x === undefined), 1);
});
test('uses thisArg as this', () => {
  expectEqual([1, 2, 3].myFind(function (x) { return x === this.target; }, { target: 3 }), 3);
});
test('throws a TypeError when callback is not a function', () => {
  expectThrows(() => [1].myFind(), TypeError, '[1].myFind()');
  expectThrows(() => [1].myFindIndex(42), TypeError, '[1].myFindIndex(42)');
});`,
    hints: [
      "Return from inside the loop as soon as the callback passes.",
      "find and findIndex are the only array methods here that do not skip holes.",
      "myFind can be written in one line on top of myFindIndex.",
    ],
    explanation:
      "Loop over every index, holes included, and return as soon as the callback is truthy. findIndex returns the index; find returns the element at it. Returning the element (rather than checking `if (element)`) is what lets find return falsy matches like 0.",
    keyInsight:
      "find and findIndex short-circuit and, unlike forEach, map, filter, some and every, they visit holes as undefined.",
  }),

  q({
    slug: "polyfill-1007-implement-array-prototype-some-and-every",
    title: "Implement Array.prototype.some and every",
    methodName: "Array.prototype.mySome / myEvery",
    category: "Array Methods",
    difficulty: "beginner",
    tags: ["array", "some", "every", "short-circuit", "vacuous-truth"],
    question: `Implement Array.prototype.mySome(callback, thisArg) and Array.prototype.myEvery(callback, thisArg).

Requirements:
• mySome returns true as soon as callback(element, index, array) is truthy for an element, else false.
• myEvery returns false as soon as callback is falsy for an element, else true.
• Both stop early (short-circuit) and always return a real boolean.
• On an empty array, some is false and every is true.
• Skip holes. Use thisArg as "this", and throw a TypeError if callback is not a function.`,
    starterCode: `Array.prototype.mySome = function (callback, thisArg) {
  // true if ANY element passes
};

Array.prototype.myEvery = function (callback, thisArg) {
  // true if ALL elements pass
};`,
    solutionCode: `Array.prototype.mySome = function (callback, thisArg) {
  if (typeof callback !== 'function') {
    throw new TypeError(callback + ' is not a function');
  }
  const array = Object(this);
  const length = array.length >>> 0;
  for (let i = 0; i < length; i++) {
    if (i in array && callback.call(thisArg, array[i], i, array)) return true;
  }
  return false;
};

Array.prototype.myEvery = function (callback, thisArg) {
  if (typeof callback !== 'function') {
    throw new TypeError(callback + ' is not a function');
  }
  const array = Object(this);
  const length = array.length >>> 0;
  for (let i = 0; i < length; i++) {
    if (i in array && !callback.call(thisArg, array[i], i, array)) return false;
  }
  return true;
};`,
    tests: `
test('some: true when any element passes', () => {
  expectEqual([1, 2, 3, 4].mySome((x) => x > 3), true);
  expectEqual([1, 2, 3].mySome((x) => x > 10), false);
});
test('every: true only when all elements pass', () => {
  expectEqual([2, 4, 6].myEvery((x) => x % 2 === 0), true);
  expectEqual([2, 3, 6].myEvery((x) => x % 2 === 0), false);
});
test('empty array: some is false, every is true', () => {
  expectEqual([].mySome(() => true), false, 'some');
  expectEqual([].myEvery(() => false), true, 'every');
});
test('both stop at the first decisive element', () => {
  let someCalls = 0;
  let everyCalls = 0;
  [1, 2, 3, 4].mySome((x) => { someCalls++; return x === 2; });
  [1, 2, 3, 4].myEvery((x) => { everyCalls++; return x < 2; });
  expectEqual(someCalls, 2, 'some callback calls');
  expectEqual(everyCalls, 2, 'every callback calls');
});
test('return real booleans, not the callback value', () => {
  expectEqual([0, 'yes'].mySome((x) => x), true, 'some');
  expectEqual([1, 0].myEvery((x) => x), false, 'every');
});
test('skip holes', () => {
  expectEqual([, 1].myEvery((x) => x === 1), true, 'every');
  expectEqual([, 1].mySome((x) => x === undefined), false, 'some');
});
test('use thisArg as this', () => {
  expectEqual([1, 2].mySome(function (x) { return x === this.n; }, { n: 2 }), true);
});
test('throw a TypeError when callback is not a function', () => {
  expectThrows(() => [1].mySome(), TypeError, '[1].mySome()');
  expectThrows(() => [1].myEvery(), TypeError, '[1].myEvery()');
});`,
    hints: [
      "Return true (some) or false (every) from inside the loop the moment the answer is known.",
      "If the loop finishes, nothing decided the answer: some returns false, every returns true.",
    ],
    explanation:
      "some looks for one passing element and every looks for one failing element; both return the moment they find it. If the loop finishes without finding one, the opposite answer holds, which is why every([]) is true (there is no counterexample) and some([]) is false (there is no example).",
    keyInsight:
      "every([]) === true and some([]) === false. Return true/false literals so the result is a boolean, not whatever the callback returned.",
  }),

  q({
    slug: "polyfill-1008-implement-array-from",
    title: "Implement Array.from",
    methodName: "Array.myFrom",
    category: "Array Methods",
    difficulty: "core",
    tags: ["array", "Array.from", "iterables", "array-like"],
    question: `Implement Array.myFrom(source, mapFn, thisArg), a polyfill for Array.from, without calling Array.from.

Requirements:
• If source is iterable (has Symbol.iterator: strings, Sets, Maps, generators...), use its iterator.
• Otherwise treat it as array-like: read its length and indexes 0..length-1. Missing indexes become undefined, and a missing or negative length means an empty array.
• If mapFn is given, store mapFn.call(thisArg, value, index) instead of value.
• Throw a TypeError if source is null or undefined, or if mapFn is given but isn't a function.`,
    starterCode: `Array.myFrom = function (source, mapFn, thisArg) {
  // Iterables first (Symbol.iterator), then array-likes (length)
};`,
    solutionCode: `Array.myFrom = function (source, mapFn, thisArg) {
  if (source == null) {
    throw new TypeError(source + ' is not iterable or array-like');
  }
  if (mapFn !== undefined && typeof mapFn !== 'function') {
    throw new TypeError(mapFn + ' is not a function');
  }
  const map = (value, i) => (mapFn ? mapFn.call(thisArg, value, i) : value);
  const result = [];

  if (typeof source[Symbol.iterator] === 'function') {
    let i = 0;
    for (const value of source) result.push(map(value, i++));
    return result;
  }

  const n = Number(source.length);
  const length = n > 0 ? Math.min(Math.floor(n), Number.MAX_SAFE_INTEGER) : 0;
  for (let i = 0; i < length; i++) result.push(map(source[i], i));
  return result;
};`,
    tests: `
test('converts an array-like object', () => {
  expectEqual(Array.myFrom({ 0: 'a', 1: 'b', length: 2 }), ['a', 'b']);
});
test('fills missing array-like indexes with undefined', () => {
  expectEqual(Array.myFrom({ length: 3, 1: 'x' }), [undefined, 'x', undefined]);
});
test('converts a Set and a Map', () => {
  expectEqual(Array.myFrom(new Set([1, 2, 2, 3])), [1, 2, 3], 'Set');
  expectEqual(Array.myFrom(new Map([['a', 1]])), [['a', 1]], 'Map');
});
test('splits a string by code points, not UTF-16 units', () => {
  expectEqual(Array.myFrom('a😀'), ['a', '😀']);
});
test('consumes a generator', () => {
  function* gen() { yield 1; yield 2; }
  expectEqual(Array.myFrom(gen()), [1, 2]);
});
test('calls mapFn with (value, index) and thisArg', () => {
  expectEqual(Array.myFrom({ length: 3 }, (_, i) => i * 2), [0, 2, 4], 'array-like');
  expectEqual(Array.myFrom(new Set(['x']), function (v, i) { return this.p + v + i; }, { p: '>' }), ['>x0'], 'iterable');
});
test('coerces length: numeric string works, negative or missing gives []', () => {
  expectEqual(Array.myFrom({ length: '2', 0: 'a', 1: 'b' }), ['a', 'b'], "length: '2'");
  expectEqual(Array.myFrom({ length: -1 }), [], 'length: -1');
  expectEqual(Array.myFrom({}), [], 'no length');
});
test('throws a TypeError for null, undefined or a bad mapFn', () => {
  expectThrows(() => Array.myFrom(null), TypeError, 'myFrom(null)');
  expectThrows(() => Array.myFrom(undefined), TypeError, 'myFrom(undefined)');
  expectThrows(() => Array.myFrom([1], 'nope'), TypeError, "myFrom([1], 'nope')");
});`,
    hints: [
      "Check typeof source[Symbol.iterator] === 'function' before looking at length: strings, Sets and Maps are iterable.",
      "for...of over a string yields code points, so emoji stay whole.",
      "For array-likes, clamp the length: anything that isn't a positive number means 0.",
    ],
    explanation:
      "Array.from tries the iteration protocol first and falls back to array-likes. Iterating with for...of handles strings (by code point), Sets, Maps (as [key, value] pairs) and generators. For array-likes, convert length to a whole non-negative number and read every index, so missing ones come out as undefined rather than holes.",
    keyInsight:
      "Iterables win over length. That's why Array.from('a😀') has 2 elements even though the string's length is 3.",
  }),

  // ─── FUNCTION METHODS ──────────────────────────────────────────────────────
  q({
    slug: "polyfill-1009-implement-function-prototype-bind",
    title: "Implement Function.prototype.bind",
    methodName: "Function.prototype.myBind",
    category: "Function Methods",
    difficulty: "advanced",
    tags: ["function", "bind", "this", "new", "partial-application"],
    question: `Implement Function.prototype.myBind(thisArg, ...args), a polyfill for Function.prototype.bind, without calling the built-in bind.

Requirements:
• Return a new function that calls the original with "this" set to thisArg.
• Arguments given to myBind come first, followed by the arguments of each call (partial application).
• The bound "this" can't be changed later with call or apply.
• Calling the bound function with new ignores thisArg and constructs an instance of the original function, with the bound arguments.
• Throw a TypeError if myBind is called on something that isn't a function.`,
    starterCode: `Function.prototype.myBind = function (thisArg, ...boundArgs) {
  // Return a new function with "this" fixed to thisArg
  // Support partial application and calling with new
};`,
    solutionCode: `Function.prototype.myBind = function (thisArg, ...boundArgs) {
  if (typeof this !== 'function') {
    throw new TypeError('myBind must be called on a function');
  }
  const fn = this;

  function bound(...args) {
    // Called with new: thisArg is ignored and fn is constructed instead
    if (new.target) {
      return Reflect.construct(fn, [...boundArgs, ...args], new.target);
    }
    return fn.apply(thisArg, [...boundArgs, ...args]);
  }

  // So instances made with new bound() still inherit from fn.prototype
  if (fn.prototype) bound.prototype = Object.create(fn.prototype);
  return bound;
};`,
    tests: `
test('fixes this', () => {
  function getName() { return this.name; }
  expectEqual(getName.myBind({ name: 'Ada' })(), 'Ada');
});
test('prepends the bound arguments', () => {
  function join(a, b, c) { return [a, b, c].join('-'); }
  expectEqual(join.myBind(null, 'x')('y', 'z'), 'x-y-z', 'one bound');
  expectEqual(join.myBind(null, 'x', 'y')('z'), 'x-y-z', 'two bound');
});
test('returns the original function result', () => {
  const add = (a, b) => a + b;
  expectEqual(add.myBind(null, 2)(3), 5);
});
test('call and apply cannot override the bound this', () => {
  function getX() { return this.x; }
  const bound = getX.myBind({ x: 1 });
  expectEqual(bound.call({ x: 99 }), 1, 'call');
  expectEqual(bound.apply({ x: 99 }), 1, 'apply');
});
test('new ignores thisArg and builds an instance of the original', () => {
  function Point(x, y) { this.x = x; this.y = y; }
  const ignored = {};
  const BoundPoint = Point.myBind(ignored, 1);
  const p = new BoundPoint(2);
  expectEqual([p.x, p.y], [1, 2], 'fields');
  expectTrue(p instanceof Point, 'instance is not instanceof the original function');
  expectEqual(Object.keys(ignored), [], 'thisArg was modified by new');
});
test('instances made with new still see the original prototype methods', () => {
  function Counter(start) { this.n = start; }
  Counter.prototype.inc = function () { return ++this.n; };
  const From10 = Counter.myBind(null, 10);
  expectEqual(new From10().inc(), 11);
});
test('throws a TypeError when called on a non-function', () => {
  expectThrows(() => Function.prototype.myBind.call({}, null), TypeError, 'myBind on an object');
});`,
    hints: [
      "Keep the original function in a variable: inside the returned function, `this` means something else.",
      "new.target is set only when a function is called with new.",
      "Reflect.construct(fn, args, new.target) constructs fn while keeping the prototype chain of what new was called on.",
    ],
    explanation:
      "The returned function concatenates the bound arguments with the call's arguments and applies the original with thisArg. When it is called with new, new.target is set: bind's rule is that new beats the bound this, so construct the original with Reflect.construct instead. Giving the bound function a prototype that inherits from the original's keeps instanceof and prototype methods working.",
    keyInsight:
      "new is the only thing stronger than bind. A polyfill that ignores new returns undefined from `new Bound()` and writes the fields onto thisArg.",
  }),

  q({
    slug: "polyfill-1010-implement-function-prototype-call-and-apply",
    title: "Implement Function.prototype.call and apply",
    methodName: "Function.prototype.myCall / myApply",
    category: "Function Methods",
    difficulty: "core",
    tags: ["function", "call", "apply", "this", "symbol"],
    question: `Implement Function.prototype.myCall(thisArg, ...args) and Function.prototype.myApply(thisArg, argsArray) without using call, apply, bind or Reflect.apply.

Requirements:
• Call the function with "this" set to thisArg and return its result.
• myCall takes the arguments one by one; myApply takes an array or array-like object (null or undefined means no arguments).
• null or undefined thisArg means globalThis; a primitive thisArg is boxed (5 becomes Number(5)).
• Leave no trace on thisArg, and don't overwrite any of its existing properties.`,
    starterCode: `Function.prototype.myCall = function (thisArg, ...args) {
  // Call this function with thisArg as "this"
};

Function.prototype.myApply = function (thisArg, argsArray) {
  // Same, but the arguments come as an array
};`,
    solutionCode: `Function.prototype.myCall = function (thisArg, ...args) {
  // Box primitives so a property can be attached; null/undefined mean globalThis
  const context = thisArg == null ? globalThis : Object(thisArg);
  const key = Symbol('fn'); // unique, so no existing property is overwritten
  context[key] = this;
  try {
    return context[key](...args); // called as a method: "this" is context
  } finally {
    delete context[key];
  }
};

Function.prototype.myApply = function (thisArg, argsArray) {
  const args = argsArray == null ? [] : Array.from(argsArray);
  return this.myCall(thisArg, ...args);
};`,
    tests: `
test('call sets this and passes arguments', () => {
  function greet(greeting, mark) { return greeting + ', ' + this.name + mark; }
  expectEqual(greet.myCall({ name: 'Bob' }, 'Hi', '!'), 'Hi, Bob!');
});
test('apply takes an array', () => {
  function sum(a, b, c) { return a + b + c; }
  expectEqual(sum.myApply(null, [1, 2, 3]), 6);
});
test('apply with no array, or null, passes no arguments', () => {
  function count() { return arguments.length; }
  expectEqual(count.myApply({}), 0, 'no array');
  expectEqual(count.myApply({}, null), 0, 'null');
});
test('apply accepts an array-like object', () => {
  function pair(a, b) { return [a, b]; }
  expectEqual(pair.myApply(null, { length: 2, 0: 'x', 1: 'y' }), ['x', 'y']);
});
test('null thisArg means globalThis', () => {
  function getThis() { return this; }
  expectTrue(getThis.myCall(null) === globalThis, 'this was not globalThis');
});
test('boxes a primitive thisArg', () => {
  function fixed() { return this.toFixed(1); }
  expectEqual(fixed.myCall(5), '5.0');
});
test('leaves no trace and keeps existing properties', () => {
  const ctx = { fn: 'keep me', name: 'ctx' };
  function read() { return this.name; }
  expectEqual(read.myCall(ctx), 'ctx', 'result');
  expectEqual(ctx.fn, 'keep me', 'ctx.fn');
  expectEqual(Object.keys(ctx), ['fn', 'name'], 'own keys');
  expectEqual(Object.getOwnPropertySymbols(ctx).length, 0, 'leftover symbol keys');
});
test('cleans up even when the function throws', () => {
  const ctx = {};
  function boom() { throw new Error('boom'); }
  try { boom.myCall(ctx); } catch (e) {}
  expectEqual(Reflect.ownKeys(ctx).length, 0, 'leftover keys');
});`,
    hints: [
      "When a function is called as obj.method(), `this` is obj. Temporarily make the function a method of thisArg.",
      "A Symbol key can't collide with an existing property.",
      "Delete the temporary key in a finally block, so it goes even if the function throws.",
    ],
    explanation:
      "The trick is that a method call sets `this`: put the function on the context under a fresh Symbol key, call it as context[key](...args), then delete the key. null and undefined become globalThis, and primitives are boxed with Object() so a property can be attached. apply just converts its array-like into arguments and delegates to call.",
    keyInsight:
      "obj.fn() sets this to obj, and that's the whole trick. Use a Symbol key and a finally block so you never clobber or leak a property.",
  }),

  q({
    slug: "polyfill-1011-implement-once-",
    title: "Implement once()",
    methodName: "once",
    category: "Function Methods",
    difficulty: "beginner",
    tags: ["function", "once", "closure", "higher-order"],
    question: `Implement once(fn). It returns a function that calls fn the first time it is called, and returns that first result on every later call without calling fn again.

Requirements:
• fn runs at most once, even if its result is undefined or falsy.
• The first call's arguments and "this" are passed to fn.
• Every call returns the first result.`,
    starterCode: `function once(fn) {
  // Return a function that calls fn only the first time
}`,
    solutionCode: `function once(fn) {
  let called = false;
  let result;
  return function (...args) {
    if (!called) {
      called = true;
      result = fn.apply(this, args);
    }
    return result;
  };
}`,
    tests: `
test('calls fn only once', () => {
  let count = 0;
  const init = once(() => ++count);
  init(); init(); init();
  expectEqual(count, 1);
});
test('returns the first result on every call', () => {
  let n = 0;
  const next = once(() => ++n * 10);
  expectEqual([next(), next(), next()], [10, 10, 10]);
});
test('does not call again when the first result is undefined or falsy', () => {
  let calls = 0;
  const f = once(() => { calls++; return 0; });
  const g = once(() => { calls++; });
  f(); f(); g(); g();
  expectEqual(calls, 2);
});
test('passes the first call\\'s arguments and this', () => {
  const obj = { base: 7, add: once(function (x) { return this.base + x; }) };
  expectEqual(obj.add(1), 8, 'first call');
  expectEqual(obj.add(100), 8, 'later call');
});
test('separate once() wrappers are independent', () => {
  const a = once(() => 'a');
  const b = once(() => 'b');
  expectEqual([a(), b()], ['a', 'b']);
});`,
    hints: [
      "Keep a `called` flag in the closure, separate from the result.",
      "Use fn.apply(this, args) so the first call's this and arguments reach fn.",
    ],
    explanation:
      "A closure holds two variables: whether fn has run and what it returned. Testing the result instead of a flag is the common bug: a function that returns undefined, 0 or '' would run again.",
    keyInsight:
      "Track 'has it run?' with its own boolean. Checking `if (!result)` re-runs functions whose result is falsy.",
  }),

  // ─── PROMISE METHODS ───────────────────────────────────────────────────────
  q({
    slug: "polyfill-1012-implement-promise-all",
    title: "Implement Promise.all",
    methodName: "myPromiseAll",
    category: "Promise Methods",
    difficulty: "core",
    tags: ["promise", "Promise.all", "async", "iterables"],
    question: `Implement myPromiseAll(iterable), a polyfill for Promise.all, without calling Promise.all, allSettled, any or race.

Requirements:
• Return a promise that fulfils with an array of the results, in input order, not in the order they settle.
• Values that aren't promises (and thenables) count as already resolved.
• Reject as soon as any input rejects, with that reason, without waiting for the rest.
• An empty iterable fulfils with [].
• Accept any iterable (arrays, Sets, generators). A non-iterable makes the returned promise reject with a TypeError; don't throw synchronously.`,
    starterCode: `function myPromiseAll(iterable) {
  return new Promise((resolve, reject) => {
    // Your implementation here
  });
}`,
    solutionCode: `function myPromiseAll(iterable) {
  return new Promise((resolve, reject) => {
    // Spreading throws a TypeError for non-iterables; inside the executor
    // that becomes a rejection instead of a synchronous throw.
    const items = [...iterable];
    const results = new Array(items.length);
    let remaining = items.length;
    if (remaining === 0) {
      resolve(results);
      return;
    }
    items.forEach((item, i) => {
      Promise.resolve(item).then((value) => {
        results[i] = value; // by index, not by arrival order
        remaining -= 1;
        if (remaining === 0) resolve(results);
      }, reject);
    });
  });
}`,
    tests: `
test('fulfils with all values', async () => {
  const r = await outcome(myPromiseAll([Promise.resolve(1), Promise.resolve(2)]));
  expectEqual(r, { status: 'fulfilled', value: [1, 2] });
});
test('keeps input order, not settle order', async () => {
  const r = await outcome(myPromiseAll([resolveAfter(40, 'slow'), resolveAfter(10, 'fast'), 'now']));
  expectEqual(r, { status: 'fulfilled', value: ['slow', 'fast', 'now'] });
});
test('treats plain values and thenables as resolved', async () => {
  const thenable = { then(resolve) { resolve('thenable'); } };
  const r = await outcome(myPromiseAll([1, thenable, Promise.resolve(3)]));
  expectEqual(r, { status: 'fulfilled', value: [1, 'thenable', 3] });
});
test('empty iterable fulfils with []', async () => {
  expectEqual(await outcome(myPromiseAll([])), { status: 'fulfilled', value: [] });
});
test('rejects with the first rejection in time, not by index', async () => {
  const r = await outcome(myPromiseAll([rejectAfter(50, 'slow error'), rejectAfter(10, 'fast error')]));
  expectEqual(r, { status: 'rejected', reason: 'fast error' });
});
test('rejects without waiting for the others', async () => {
  const r = await outcome(myPromiseAll([resolveAfter(400, 'late'), Promise.reject('boom')]), 100);
  expectEqual(r, { status: 'rejected', reason: 'boom' });
});
test('accepts any iterable', async () => {
  function* gen() { yield 1; yield Promise.resolve(2); }
  expectEqual(await outcome(myPromiseAll(gen())), { status: 'fulfilled', value: [1, 2] }, 'generator');
  expectEqual(await outcome(myPromiseAll(new Set(['a', 'b']))), { status: 'fulfilled', value: ['a', 'b'] }, 'Set');
});
test('non-iterable input rejects with a TypeError', async () => {
  let r;
  try { r = await outcome(myPromiseAll(5)); } catch (e) { throw new Error('threw synchronously instead of returning a rejected promise'); }
  expectTrue(r.status === 'rejected' && r.reason instanceof TypeError, 'expected a rejection with a TypeError, got ' + show(r));
});`,
    hints: [
      "Store each result at its index and count how many are still pending; resolve when the count reaches 0.",
      "Wrap every input in Promise.resolve() so plain values and thenables work too.",
      "Pass reject straight in as the second argument to then: the first rejection wins, and later ones are ignored because a promise settles only once.",
      "Convert the input with [...iterable] inside the executor, so a bad input rejects instead of throwing.",
    ],
    explanation:
      "Copy the iterable into an array, then subscribe to every item through Promise.resolve. Each fulfilment writes to its own index and decrements a counter; when the counter hits zero, resolve with the array. The first rejection calls reject, and because a promise can only settle once, later rejections and fulfilments are ignored. The empty case has to resolve explicitly, since no callback will ever run.",
    keyInsight:
      "Index plus counter, not push: results must come back in input order. And an empty input resolves immediately, or the promise hangs forever.",
  }),

  q({
    slug: "polyfill-1013-implement-promise-allsettled",
    title: "Implement Promise.allSettled",
    methodName: "myPromiseAllSettled",
    category: "Promise Methods",
    difficulty: "core",
    tags: ["promise", "Promise.allSettled", "async"],
    question: `Implement myPromiseAllSettled(iterable), a polyfill for Promise.allSettled, without calling Promise.all, allSettled, any or race.

Requirements:
• Wait for every input to settle, then fulfil with one object per input, in input order: { status: 'fulfilled', value } or { status: 'rejected', reason }.
• Never reject because an input rejected.
• Plain values count as fulfilled. An empty iterable fulfils with [].
• Accept any iterable; a non-iterable makes the returned promise reject with a TypeError.`,
    starterCode: `function myPromiseAllSettled(iterable) {
  return new Promise((resolve, reject) => {
    // Your implementation here
  });
}`,
    solutionCode: `function myPromiseAllSettled(iterable) {
  return new Promise((resolve) => {
    const items = [...iterable]; // a TypeError here rejects the promise
    const results = new Array(items.length);
    let remaining = items.length;
    if (remaining === 0) {
      resolve(results);
      return;
    }
    const settle = (i, outcome) => {
      results[i] = outcome;
      remaining -= 1;
      if (remaining === 0) resolve(results);
    };
    items.forEach((item, i) => {
      Promise.resolve(item).then(
        (value) => settle(i, { status: 'fulfilled', value }),
        (reason) => settle(i, { status: 'rejected', reason }),
      );
    });
  });
}`,
    tests: `
test('reports each outcome in input order', async () => {
  const r = await outcome(myPromiseAllSettled([Promise.resolve(1), Promise.reject('oops'), 3]));
  expectEqual(r, { status: 'fulfilled', value: [
    { status: 'fulfilled', value: 1 },
    { status: 'rejected', reason: 'oops' },
    { status: 'fulfilled', value: 3 },
  ] });
});
test('fulfils even when every input rejects', async () => {
  const r = await outcome(myPromiseAllSettled([Promise.reject('a'), Promise.reject('b')]));
  expectEqual(r.status, 'fulfilled', 'status');
  expectEqual(r.value.map((x) => x.reason), ['a', 'b'], 'reasons');
});
test('keeps input order when inputs settle out of order', async () => {
  const r = await outcome(myPromiseAllSettled([resolveAfter(40, 'slow'), rejectAfter(10, 'fast')]));
  expectEqual(r.value, [{ status: 'fulfilled', value: 'slow' }, { status: 'rejected', reason: 'fast' }]);
});
test('waits for the slowest input', async () => {
  const r = await outcome(myPromiseAllSettled([Promise.resolve(1), resolveAfter(300, 2)]), 100);
  expectEqual(r.status, 'pending', 'status after 100ms');
});
test('empty iterable fulfils with []', async () => {
  expectEqual(await outcome(myPromiseAllSettled([])), { status: 'fulfilled', value: [] });
});
test('accepts any iterable', async () => {
  function* gen() { yield Promise.reject('x'); }
  const r = await outcome(myPromiseAllSettled(gen()));
  expectEqual(r, { status: 'fulfilled', value: [{ status: 'rejected', reason: 'x' }] });
});
test('non-iterable input rejects with a TypeError', async () => {
  let r;
  try { r = await outcome(myPromiseAllSettled(42)); } catch (e) { throw new Error('threw synchronously instead of returning a rejected promise'); }
  expectTrue(r.status === 'rejected' && r.reason instanceof TypeError, 'expected a rejection with a TypeError, got ' + show(r));
});`,
    hints: [
      "Same index-and-counter shape as Promise.all, but both the fulfilment and the rejection handler record a result.",
      "The result objects have exactly two keys: status and value, or status and reason.",
    ],
    explanation:
      "allSettled is Promise.all where a rejection is just another result. Give then() two handlers that both store a status object at the input's index and decrement the counter; resolve when everything has settled. The only way the returned promise rejects is a bad (non-iterable) input.",
    keyInsight:
      "Handle rejection in then's second argument and turn it into data. allSettled waits for everything and never short-circuits.",
  }),

  q({
    slug: "polyfill-1014-implement-promise-race",
    title: "Implement Promise.race",
    methodName: "myPromiseRace",
    category: "Promise Methods",
    difficulty: "core",
    tags: ["promise", "Promise.race", "async", "timeout"],
    question: `Implement myPromiseRace(iterable), a polyfill for Promise.race, without calling Promise.all, allSettled, any or race.

Requirements:
• Settle the same way as the first input to settle: fulfil with its value or reject with its reason.
• Plain values count as already resolved, so they win over pending promises.
• When several inputs are already settled, the first one in iteration order wins.
• An empty iterable returns a promise that stays pending forever.
• A non-iterable makes the returned promise reject with a TypeError.`,
    starterCode: `function myPromiseRace(iterable) {
  return new Promise((resolve, reject) => {
    // Your implementation here
  });
}`,
    solutionCode: `function myPromiseRace(iterable) {
  return new Promise((resolve, reject) => {
    // A promise settles only once, so the first call to resolve/reject wins
    // and later ones are ignored. An empty iterable never settles.
    for (const item of iterable) {
      Promise.resolve(item).then(resolve, reject);
    }
  });
}`,
    tests: `
test('the fastest fulfilment wins', async () => {
  const r = await outcome(myPromiseRace([resolveAfter(50, 'slow'), resolveAfter(10, 'fast')]));
  expectEqual(r, { status: 'fulfilled', value: 'fast' });
});
test('a faster rejection wins too', async () => {
  const r = await outcome(myPromiseRace([resolveAfter(50, 'slow'), rejectAfter(10, 'error')]));
  expectEqual(r, { status: 'rejected', reason: 'error' });
});
test('a plain value beats a pending promise', async () => {
  const r = await outcome(myPromiseRace([resolveAfter(20, 'promise'), 'value']));
  expectEqual(r, { status: 'fulfilled', value: 'value' });
});
test('if several are already settled, iteration order decides', async () => {
  expectEqual(await outcome(myPromiseRace([Promise.resolve('a'), Promise.resolve('b')])), { status: 'fulfilled', value: 'a' }, 'resolved');
  expectEqual(await outcome(myPromiseRace([Promise.reject('first'), Promise.resolve('second')])), { status: 'rejected', reason: 'first' }, 'rejected first');
});
test('empty iterable stays pending', async () => {
  expectEqual(await outcome(myPromiseRace([]), 50), { status: 'pending' });
});
test('accepts any iterable', async () => {
  function* gen() { yield resolveAfter(20, 'late'); yield 'now'; }
  expectEqual(await outcome(myPromiseRace(gen())), { status: 'fulfilled', value: 'now' });
});
test('non-iterable input rejects with a TypeError', async () => {
  let r;
  try { r = await outcome(myPromiseRace(null)); } catch (e) { throw new Error('threw synchronously instead of returning a rejected promise'); }
  expectTrue(r.status === 'rejected' && r.reason instanceof TypeError, 'expected a rejection with a TypeError, got ' + show(r));
});`,
    hints: [
      "You don't need any bookkeeping: hand the same resolve and reject to every input.",
      "Wrap inputs with Promise.resolve so plain values settle on the next microtask.",
    ],
    explanation:
      "Subscribe resolve and reject to every input. Whichever input settles first calls one of them; every later call is ignored because a promise settles only once. Iterating with for...of inside the executor turns a non-iterable into a rejection, and an empty iterable never calls either function, so the promise stays pending, exactly like the native race.",
    keyInsight:
      "race is a one-liner because a promise settles only once. Its classic use is a timeout: race(fetchSomething(), rejectAfter(5000)).",
  }),

  q({
    slug: "polyfill-1015-implement-promise-any",
    title: "Implement Promise.any",
    methodName: "myPromiseAny",
    category: "Promise Methods",
    difficulty: "advanced",
    tags: ["promise", "Promise.any", "AggregateError", "async"],
    question: `Implement myPromiseAny(iterable), a polyfill for Promise.any, without calling Promise.all, allSettled, any or race.

Requirements:
• Fulfil with the first input to fulfil, ignoring rejections that come before it.
• If every input rejects, reject with an AggregateError whose errors array holds the reasons in input order (not the order they rejected).
• An empty iterable rejects with an AggregateError with an empty errors array.
• Plain values count as fulfilled. Accept any iterable.`,
    starterCode: `function myPromiseAny(iterable) {
  return new Promise((resolve, reject) => {
    // Resolve on the first success; reject with an AggregateError if all fail
  });
}`,
    solutionCode: `function myPromiseAny(iterable) {
  return new Promise((resolve, reject) => {
    const items = [...iterable];
    const errors = new Array(items.length);
    let remaining = items.length;
    const fail = () => reject(new AggregateError(errors, 'All promises were rejected'));
    if (remaining === 0) {
      fail();
      return;
    }
    items.forEach((item, i) => {
      Promise.resolve(item).then(resolve, (reason) => {
        errors[i] = reason; // by index, not by arrival order
        remaining -= 1;
        if (remaining === 0) fail();
      });
    });
  });
}`,
    tests: `
test('fulfils with the first fulfilment', async () => {
  const r = await outcome(myPromiseAny([resolveAfter(30, 'slow'), resolveAfter(10, 'fast')]));
  expectEqual(r, { status: 'fulfilled', value: 'fast' });
});
test('ignores rejections that happen first', async () => {
  const r = await outcome(myPromiseAny([Promise.reject('a'), resolveAfter(20, 'ok')]));
  expectEqual(r, { status: 'fulfilled', value: 'ok' });
});
test('rejects with an AggregateError when all reject', async () => {
  const r = await outcome(myPromiseAny([Promise.reject('a'), Promise.reject('b')]));
  expectTrue(r.status === 'rejected' && r.reason instanceof AggregateError, 'expected a rejection with an AggregateError, got ' + show(r));
});
test('errors are in input order, not rejection order', async () => {
  const r = await outcome(myPromiseAny([rejectAfter(40, 'first input'), rejectAfter(10, 'second input')]));
  expectEqual(r.reason && r.reason.errors, ['first input', 'second input']);
});
test('empty iterable rejects with an empty AggregateError', async () => {
  const r = await outcome(myPromiseAny([]));
  expectTrue(r.status === 'rejected' && r.reason instanceof AggregateError, 'expected a rejection with an AggregateError, got ' + show(r));
  expectEqual(r.reason.errors, [], 'errors');
});
test('a plain value counts as fulfilled', async () => {
  expectEqual(await outcome(myPromiseAny([Promise.reject('x'), 'value'])), { status: 'fulfilled', value: 'value' });
});
test('accepts any iterable', async () => {
  function* gen() { yield Promise.reject('no'); yield Promise.resolve('yes'); }
  expectEqual(await outcome(myPromiseAny(gen())), { status: 'fulfilled', value: 'yes' });
});`,
    hints: [
      "It's Promise.all turned inside out: resolve on the first success, count the failures.",
      "Store each reason at its input index so errors come out in input order.",
      "new AggregateError(errors, message) creates the error; its .errors property is the array.",
    ],
    explanation:
      "Pass resolve as every input's fulfilment handler, so the first success wins. Each rejection is stored at its index and counted; when all have rejected, reject with an AggregateError built from the reasons in input order. With no inputs there can never be a success, so reject at once.",
    keyInsight:
      "any is the mirror of all: all fails fast and succeeds when everything succeeds; any succeeds fast and fails when everything fails.",
  }),

  // ─── UTILITY FUNCTIONS ─────────────────────────────────────────────────────
  q({
    slug: "polyfill-1016-implement-debounce",
    title: "Implement debounce",
    methodName: "debounce",
    category: "Utility Functions",
    difficulty: "advanced",
    tags: ["debounce", "timers", "closure", "leading", "trailing"],
    question: `Implement debounce(fn, wait, options), which delays calling fn until wait ms have passed without another call.

options is { leading = false, trailing = true }.

Requirements:
• Trailing (the default): call fn once, wait ms after the last call of a burst, with the last call's arguments and "this".
• Every call restarts the wait.
• leading: true calls fn immediately on the first call of a burst.
• With leading and trailing both true, fn runs at the start of a burst and again at the end, but only if it was called more than once.
• The returned function has a cancel() method that drops a pending call.`,
    starterCode: `function debounce(fn, wait, { leading = false, trailing = true } = {}) {
  // Return a debounced function with a cancel() method
}`,
    solutionCode: `function debounce(fn, wait, { leading = false, trailing = true } = {}) {
  let timer = null;
  let lastArgs = null;
  let lastThis = null;

  function debounced(...args) {
    const startsBurst = timer === null;
    lastArgs = args;
    lastThis = this;

    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      // Skip the trailing call if the leading call already used the only args
      if (trailing && lastArgs) fn.apply(lastThis, lastArgs);
      lastArgs = lastThis = null;
    }, wait);

    if (leading && startsBurst) {
      fn.apply(this, args);
      lastArgs = lastThis = null; // used by the leading call
    }
  }

  debounced.cancel = () => {
    clearTimeout(timer);
    timer = null;
    lastArgs = lastThis = null;
  };
  return debounced;
}`,
    tests: `
test('calls once after a burst, not before', async () => {
  let calls = 0;
  const d = debounce(() => calls++, 30);
  d(); d(); d(); d();
  expectEqual(calls, 0, 'calls right away');
  await sleep(70);
  expectEqual(calls, 1, 'calls after the wait');
});
test('every call restarts the wait', async () => {
  let calls = 0;
  const d = debounce(() => calls++, 40);
  d();
  await sleep(25);
  d();
  await sleep(25);
  expectEqual(calls, 0, 'calls 50ms in, 25ms after the last call');
  await sleep(50);
  expectEqual(calls, 1, 'calls after the wait');
});
test('uses the last call\\'s arguments and this', async () => {
  const seen = [];
  const obj = { id: 'obj', log: debounce(function (x) { seen.push([this && this.id, x]); }, 20) };
  obj.log(1); obj.log(2); obj.log(3);
  await sleep(50);
  expectEqual(seen, [['obj', 3]]);
});
test('separate bursts each call fn', async () => {
  let calls = 0;
  const d = debounce(() => calls++, 20);
  d();
  await sleep(50);
  d();
  await sleep(50);
  expectEqual(calls, 2);
});
test('leading: true calls immediately and not again at the end', async () => {
  const seen = [];
  const d = debounce((x) => seen.push(x), 30, { leading: true, trailing: false });
  d(1); d(2); d(3);
  expectEqual(seen, [1], 'right away');
  await sleep(60);
  expectEqual(seen, [1], 'after the wait');
  d(4);
  expectEqual(seen, [1, 4], 'next burst');
});
test('leading and trailing: start and end of a burst', async () => {
  const seen = [];
  const d = debounce((x) => seen.push(x), 30, { leading: true });
  d(1); d(2); d(3);
  expectEqual(seen, [1], 'right away');
  await sleep(60);
  expectEqual(seen, [1, 3], 'after the wait');
});
test('leading and trailing: a single call runs only once', async () => {
  let calls = 0;
  const d = debounce(() => calls++, 30, { leading: true });
  d();
  await sleep(60);
  expectEqual(calls, 1);
});
test('cancel() drops the pending call', async () => {
  let calls = 0;
  const d = debounce(() => calls++, 20);
  expectTrue(typeof d.cancel === 'function', 'debounced function has no cancel() method');
  d();
  d.cancel();
  await sleep(50);
  expectEqual(calls, 0);
});`,
    hints: [
      "Keep the timer id in the closure: clearTimeout it on every call, then start a new one.",
      "Save the latest args and this on every call; the trailing call uses them.",
      "A burst starts when no timer is pending. That's when a leading call fires.",
      "After a leading call, clear the saved args so a single call doesn't also fire a trailing call.",
    ],
    explanation:
      "Each call records its arguments and this, clears the pending timer and starts a new one, so fn only runs after wait ms of silence. The timer callback makes the trailing call with the latest arguments. With leading, the first call of a burst (no timer pending) runs fn right away and clears the saved arguments, so the trailing call only happens if more calls arrived during the burst. cancel() clears the timer and the saved arguments.",
    keyInsight:
      "Debounce waits for silence; throttle guarantees a steady rate. Lodash's defaults are leading: false, trailing: true, and with both on, a single call fires only once.",
  }),

  q({
    slug: "polyfill-1017-implement-throttle",
    title: "Implement throttle",
    methodName: "throttle",
    category: "Utility Functions",
    difficulty: "advanced",
    tags: ["throttle", "timers", "closure", "leading", "trailing"],
    question: `Implement throttle(fn, wait, options), which calls fn at most once every wait ms.

options is { leading = true, trailing = true }.

Requirements:
• leading (default true): the first call runs fn immediately and opens a wait ms window.
• trailing (default true): if it was called again during the window, call fn once at the end of the window, with the latest arguments and "this". That trailing call opens a new window.
• leading: false delays the first call to the end of the window.
• trailing: false drops calls made during the window.
• The returned function has a cancel() method that drops a pending trailing call.`,
    starterCode: `function throttle(fn, wait, { leading = true, trailing = true } = {}) {
  // Return a throttled function with a cancel() method
}`,
    solutionCode: `function throttle(fn, wait, { leading = true, trailing = true } = {}) {
  let timer = null;
  let lastArgs = null;
  let lastThis = null;

  function startWindow() {
    timer = setTimeout(() => {
      if (trailing && lastArgs) {
        fn.apply(lastThis, lastArgs);
        lastArgs = lastThis = null;
        startWindow(); // the trailing call opens a new window
      } else {
        timer = null;
      }
    }, wait);
  }

  function throttled(...args) {
    if (timer === null) {
      if (leading) {
        fn.apply(this, args);
      } else {
        lastArgs = args;
        lastThis = this;
      }
      startWindow();
    } else {
      lastArgs = args; // remember the latest call for the trailing edge
      lastThis = this;
    }
  }

  throttled.cancel = () => {
    clearTimeout(timer);
    timer = null;
    lastArgs = lastThis = null;
  };
  return throttled;
}`,
    tests: `
test('runs the first call immediately', () => {
  const seen = [];
  const t = throttle((x) => seen.push(x), 40);
  t(1);
  expectEqual(seen, [1]);
});
test('at most once per window, then a trailing call with the latest args', async () => {
  const seen = [];
  const t = throttle((x) => seen.push(x), 40);
  t(1); t(2); t(3);
  expectEqual(seen, [1], 'right away');
  await sleep(70);
  expectEqual(seen, [1, 3], 'after the window');
});
test('the trailing call opens a new window', async () => {
  const seen = [];
  const t = throttle((x) => seen.push(x), 60);
  t(1); t(2);          // 1 now, 2 at 60ms
  await sleep(85);
  t(3);                // inside the window the trailing call opened
  expectEqual(seen, [1, 2], 'right after the trailing call');
  await sleep(80);
  expectEqual(seen, [1, 2, 3], 'after the second window');
});
test('trailing: false drops calls made during the window', async () => {
  const seen = [];
  const t = throttle((x) => seen.push(x), 40, { trailing: false });
  t(1); t(2);
  await sleep(70);
  expectEqual(seen, [1], 'after the window');
  t(3);
  expectEqual(seen, [1, 3], 'next call');
});
test('leading: false delays the first call to the end of the window', async () => {
  const seen = [];
  const t = throttle((x) => seen.push(x), 40, { leading: false });
  t(1); t(2);
  expectEqual(seen, [], 'right away');
  await sleep(70);
  expectEqual(seen, [2], 'after the window');
});
test('keeps this', async () => {
  const seen = [];
  const obj = { id: 'obj', t: throttle(function () { seen.push(this && this.id); }, 30) };
  obj.t(); obj.t();
  await sleep(50);
  expectEqual(seen, ['obj', 'obj']);
});
test('cancel() drops the pending trailing call', async () => {
  let calls = 0;
  const t = throttle(() => calls++, 30);
  expectTrue(typeof t.cancel === 'function', 'throttled function has no cancel() method');
  t(); t();
  t.cancel();
  await sleep(60);
  expectEqual(calls, 1);
});`,
    hints: [
      "A window is open while a timer is pending. No timer means the next call starts a window.",
      "Calls during the window only save their arguments and this.",
      "When the window's timer fires, make the trailing call if one was saved, and if so open another window.",
    ],
    explanation:
      "The pending timer is the window. A call with no window open runs fn (leading) or saves its arguments (no leading) and starts the window. Calls inside the window overwrite the saved arguments. When the timer fires, a saved call runs and starts a fresh window, so two calls can never be less than wait ms apart; with nothing saved, the window just closes.",
    keyInsight:
      "Throttle keeps a steady rate; debounce waits for quiet. Without a trailing call, the last event of a burst (the final scroll position, say) is lost.",
  }),

  q({
    slug: "polyfill-1018-implement-memoize",
    title: "Implement memoize",
    methodName: "memoize",
    category: "Utility Functions",
    difficulty: "core",
    tags: ["memoize", "cache", "Map", "closure"],
    question: `Implement memoize(fn, resolver), which returns a function that caches fn's results.

Requirements:
• Two calls share a cache entry only when they have the same number of arguments and every argument is the same value (as Map compares keys: objects by reference, NaN equals NaN).
• undefined and null are different arguments, and so are 1 and '1'.
• Cache every result, including undefined and other falsy values.
• Pass the call's "this" and arguments to fn.
• If resolver is given, resolver(...args) returns the cache key instead.`,
    starterCode: `function memoize(fn, resolver) {
  // Return a function that caches fn's results
}`,
    solutionCode: `function memoize(fn, resolver) {
  const RESULT = Symbol('result');
  const root = new Map();

  return function (...args) {
    const path = resolver ? [resolver.apply(this, args)] : args;
    // One nested Map level per argument: no serialising, so objects compare
    // by reference and undefined/null or 1/'1' can't collide.
    let node = root;
    for (const arg of path) {
      if (!node.has(arg)) node.set(arg, new Map());
      node = node.get(arg);
    }
    if (!node.has(RESULT)) node.set(RESULT, fn.apply(this, args));
    return node.get(RESULT);
  };
}`,
    tests: `
test('caches by arguments', () => {
  let calls = 0;
  const double = memoize((n) => { calls++; return n * 2; });
  expectEqual([double(5), double(5), double(5)], [10, 10, 10], 'results');
  expectEqual(calls, 1, 'fn calls');
});
test('different arguments call fn again', () => {
  let calls = 0;
  const add = memoize((a, b) => { calls++; return a + b; });
  add(1, 2); add(2, 1); add(1, 2);
  expectEqual(calls, 2);
});
test('caches falsy results like 0 and undefined', () => {
  let calls = 0;
  const zero = memoize(() => { calls++; return 0; });
  const nothing = memoize(() => { calls++; });
  zero(); zero(); nothing(); nothing();
  expectEqual(calls, 2);
});
test('undefined and null are different arguments, and so are 1 and "1"', () => {
  let calls = 0;
  const id = memoize((x) => { calls++; return x; });
  expectEqual([id(undefined), id(null), id(1), id('1')], [undefined, null, 1, '1'], 'results');
  expectEqual(calls, 4, 'fn calls');
});
test('object arguments are compared by reference', () => {
  let calls = 0;
  const keys = memoize((o) => { calls++; return Object.keys(o).length; });
  const obj = { a: 1 };
  keys(obj); keys(obj); keys({ a: 1 });
  expectEqual(calls, 2);
});
test('passes this to fn', () => {
  const obj = { base: 100, add: memoize(function (x) { return this.base + x; }) };
  expectEqual(obj.add(1), 101);
});
test('resolver decides the cache key', () => {
  let calls = 0;
  const byId = memoize((user) => { calls++; return user.name.toUpperCase(); }, (user) => user.id);
  byId({ id: 1, name: 'ada' });
  expectEqual(byId({ id: 1, name: 'ada' }), 'ADA', 'result');
  expectEqual(calls, 1, 'fn calls');
});`,
    hints: [
      "JSON.stringify(args) is the common answer, but it turns undefined into null and can't compare objects by reference.",
      "A Map can use any value as a key. Nest one Map per argument position.",
      "Store the result under a private Symbol key so even an undefined result counts as cached (check with has, not get).",
    ],
    explanation:
      "Walk a tree of Maps, one level per argument, creating levels as needed; the leaf stores the result under a private Symbol. Map keys use SameValueZero, so objects compare by reference, NaN matches NaN, and undefined, null, 1 and '1' are all distinct, which JSON.stringify keys get wrong. Checking with has() rather than the stored value means falsy and undefined results are cached too.",
    keyInsight:
      "JSON.stringify keys collide (undefined vs null, objects with the same content) and leak memory. A Map per argument position avoids both problems; use a WeakMap for object-only arguments if entries must be freed.",
  }),

  q({
    slug: "polyfill-1019-implement-curry",
    title: "Implement curry",
    methodName: "curry",
    category: "Utility Functions",
    difficulty: "advanced",
    tags: ["curry", "closure", "partial-application", "fn.length"],
    question: `Implement curry(fn). The curried function collects arguments over any number of calls and calls fn once it has at least fn.length of them.

Requirements:
• curry(add)(1)(2)(3), curry(add)(1, 2)(3) and curry(add)(1, 2, 3) all return add(1, 2, 3).
• Each partial function is reusable: calling it doesn't change it.
• A call with no arguments adds nothing.
• Extra arguments in the completing call are passed on to fn.
• A function with fn.length 0 is called on the first call.`,
    starterCode: `function curry(fn) {
  // Collect arguments until there are fn.length of them
}`,
    solutionCode: `function curry(fn) {
  return function curried(...args) {
    if (args.length >= fn.length) return fn.apply(this, args);
    // Not enough yet: return a new function that remembers what we have
    return function (...more) {
      return curried.apply(this, [...args, ...more]);
    };
  };
}`,
    tests: `
const add3 = (a, b, c) => a + b + c;
test('all arguments at once', () => {
  expectEqual(curry(add3)(1, 2, 3), 6);
});
test('one argument at a time', () => {
  expectEqual(curry(add3)(1)(2)(3), 6);
});
test('any grouping of arguments', () => {
  expectEqual(curry(add3)(1, 2)(3), 6, '(1, 2)(3)');
  expectEqual(curry(add3)(1)(2, 3), 6, '(1)(2, 3)');
});
test('partials are reusable and independent', () => {
  const add1 = curry(add3)(1);
  const add1and2 = add1(2);
  expectEqual(add1and2(3), 6, 'add1(2)(3)');
  expectEqual(add1(10)(10), 21, 'add1(10)(10)');
  expectEqual(add1and2(100), 103, 'add1and2(100)');
});
test('an empty call adds nothing', () => {
  expectEqual(curry(add3)()(1)()(2, 3), 6);
});
test('extra arguments are passed on', () => {
  function countArgs(a, b) { return arguments.length; }
  expectEqual(curry(countArgs)(1)(2, 3, 4), 4);
});
test('a zero-argument function runs on the first call', () => {
  expectEqual(curry(() => 'ran')(), 'ran');
});`,
    hints: [
      "fn.length is the number of parameters fn declares (before any default or rest parameter).",
      "If you have enough arguments, call fn. If not, return a function that concatenates the next call's arguments and tries again.",
      "Never push into a shared array, or partials stop being independent.",
    ],
    explanation:
      "curried checks whether it has collected fn.length arguments. If so it calls fn with all of them, extras included. If not, it returns a new function closing over a copy of the arguments so far, which calls curried again with the new ones appended. Because every partial closes over its own array, partials can be reused and branched freely.",
    keyInsight:
      "fn.length drives currying, so functions with default or rest parameters report fewer parameters. Real libraries (lodash, Ramda) let you pass the arity explicitly for that reason.",
  }),

  q({
    slug: "polyfill-1020-implement-compose-and-pipe",
    title: "Implement compose and pipe",
    methodName: "compose / pipe",
    category: "Utility Functions",
    difficulty: "core",
    tags: ["compose", "pipe", "functional-programming", "reduce"],
    question: `Implement compose(...fns) and pipe(...fns).

Requirements:
• compose(f, g, h)(x) === f(g(h(x))): functions run right to left.
• pipe(f, g, h)(x) === h(g(f(x))): functions run left to right.
• The first function to run receives all the arguments; every later one receives the previous result.
• With no functions, both return a function that returns its first argument.
• Nothing runs until the composed function is called.`,
    starterCode: `function compose(...fns) {
  // Right to left: compose(f, g, h)(x) === f(g(h(x)))
}

function pipe(...fns) {
  // Left to right: pipe(f, g, h)(x) === h(g(f(x)))
}`,
    solutionCode: `function pipe(...fns) {
  if (fns.length === 0) return (x) => x;
  return function (...args) {
    let result = fns[0].apply(this, args); // the first one gets every argument
    for (let i = 1; i < fns.length; i++) result = fns[i].call(this, result);
    return result;
  };
}

function compose(...fns) {
  return pipe(...fns.reverse()); // fns is our own copy, so reversing is safe
}`,
    tests: `
const double = (x) => x * 2;
const addOne = (x) => x + 1;
const square = (x) => x * x;
test('compose runs right to left', () => {
  expectEqual(compose(double, addOne, square)(3), 20);
});
test('pipe runs left to right', () => {
  expectEqual(pipe(double, addOne, square)(3), 49);
});
test('a single function', () => {
  expectEqual(compose(double)(5), 10, 'compose');
  expectEqual(pipe(double)(5), 10, 'pipe');
});
test('no functions returns the first argument', () => {
  expectEqual(compose()(7), 7, 'compose');
  expectEqual(pipe()(7), 7, 'pipe');
});
test('the first function to run gets every argument', () => {
  const add = (a, b) => a + b;
  expectEqual(compose(double, add)(2, 3), 10, 'compose');
  expectEqual(pipe(add, double)(2, 3), 10, 'pipe');
});
test('nothing runs until called', () => {
  let calls = 0;
  const spy = (x) => { calls++; return x; };
  const composed = compose(spy, spy);
  pipe(spy, spy);
  expectEqual(calls, 0, 'calls before invoking');
  composed(1);
  expectEqual(calls, 2, 'calls after invoking');
});`,
    hints: [
      "pipe is a loop (or reduce) from left to right; compose is the same thing from right to left.",
      "Only the first function to run should receive all the arguments, so handle it before the loop.",
      "Return a function: building the composition must not call anything.",
    ],
    explanation:
      "pipe calls the first function with all the arguments and feeds each result into the next function. compose is pipe with the list reversed. With no functions there is nothing to apply, so return the identity function. Redux's compose and lodash's flow/flowRight follow these exact rules.",
    keyInsight:
      "compose is reduceRight, pipe is reduce. The detail most answers miss: the first function to run may take several arguments.",
  }),

  // ─── OBJECT METHODS ────────────────────────────────────────────────────────
  q({
    slug: "polyfill-1021-implement-object-assign",
    title: "Implement Object.assign",
    methodName: "Object.myAssign",
    category: "Object Methods",
    difficulty: "core",
    tags: ["object", "Object.assign", "symbols", "enumerable"],
    question: `Implement Object.myAssign(target, ...sources), a polyfill for Object.assign, without calling Object.assign or using spread on objects.

Requirements:
• Copy every own enumerable property, string and Symbol keys alike, from each source to target, left to right, so later sources win.
• Skip inherited and non-enumerable properties.
• Read source properties with normal gets (getters run) and write with normal sets (setters run).
• Skip null and undefined sources. A string source copies its characters by index.
• Return target itself. Throw a TypeError if target is null or undefined; box a primitive target.`,
    starterCode: `Object.myAssign = function (target, ...sources) {
  // Copy own enumerable properties from each source onto target
};`,
    solutionCode: `Object.myAssign = function (target, ...sources) {
  if (target == null) {
    throw new TypeError('Cannot convert undefined or null to object');
  }
  const to = Object(target);
  for (const source of sources) {
    if (source == null) continue;
    const from = Object(source); // strings become String objects with index keys
    for (const key of Reflect.ownKeys(from)) { // strings and symbols
      if (Object.prototype.propertyIsEnumerable.call(from, key)) {
        to[key] = from[key]; // runs getters on from and setters on to
      }
    }
  }
  return to;
};`,
    tests: `
test('copies properties from several sources', () => {
  expectEqual(Object.myAssign({}, { a: 1 }, { b: 2 }), { a: 1, b: 2 });
});
test('later sources win', () => {
  expectEqual(Object.myAssign({ a: 1, b: 1 }, { b: 2, c: 2 }, { c: 3 }), { a: 1, b: 2, c: 3 });
});
test('returns the target itself', () => {
  const target = {};
  expectTrue(Object.myAssign(target, { a: 1 }) === target, 'did not return the target');
});
test('copies enumerable Symbol keys', () => {
  const sym = Symbol('id');
  const result = Object.myAssign({}, { [sym]: 42 });
  expectEqual(result[sym], 42);
});
test('skips inherited and non-enumerable properties', () => {
  const source = Object.create({ inherited: true });
  source.own = true;
  Object.defineProperty(source, 'hidden', { value: true, enumerable: false });
  expectEqual(Object.myAssign({}, source), { own: true });
});
test('skips null and undefined sources', () => {
  expectEqual(Object.myAssign({ a: 1 }, null, undefined, { b: 2 }), { a: 1, b: 2 });
});
test('runs getters on sources and setters on the target', () => {
  const log = [];
  const target = { set x(v) { log.push('set ' + v); } };
  Object.myAssign(target, { get x() { return 'value'; } });
  expectEqual(log, ['set value']);
});
test('a string source copies its characters by index', () => {
  expectEqual(Object.myAssign({}, 'hi'), { 0: 'h', 1: 'i' });
});
test('null or undefined target throws a TypeError; primitives are boxed', () => {
  expectThrows(() => Object.myAssign(null, { a: 1 }), TypeError, 'myAssign(null)');
  expectEqual(typeof Object.myAssign(1, { a: 1 }), 'object', 'typeof myAssign(1, ...)');
});`,
    hints: [
      "Object.keys skips Symbol keys. Reflect.ownKeys returns both strings and symbols.",
      "Check enumerability with Object.prototype.propertyIsEnumerable.call(source, key).",
      "Use plain assignment (to[key] = from[key]) so getters and setters run, like the native method.",
    ],
    explanation:
      "Box the target (throwing for null/undefined), then for each non-null source, walk Reflect.ownKeys and copy the enumerable ones with ordinary assignment. That is exactly the spec: own, enumerable, string and symbol keys, read with [[Get]] and written with [[Set]]. Boxing the source is what makes a string source copy its characters.",
    keyInsight:
      "Object.assign is a shallow copy that invokes getters and setters, and it copies Symbol keys, which Object.keys and for...in miss.",
  }),

  q({
    slug: "polyfill-1022-implement-object-create",
    title: "Implement Object.create",
    methodName: "Object.myCreate",
    category: "Object Methods",
    difficulty: "core",
    tags: ["object", "Object.create", "prototype", "inheritance"],
    question: `Implement Object.myCreate(proto, propertiesObject), a polyfill for Object.create, without calling Object.create.

Requirements:
• Return a new object whose prototype is proto, with no own properties.
• proto may be null, which gives an object with no prototype at all.
• Throw a TypeError if proto is anything other than an object, a function or null (undefined included).
• If propertiesObject is given, define its property descriptors on the new object, as Object.defineProperties does.`,
    starterCode: `Object.myCreate = function (proto, propertiesObject) {
  // Return a new object whose prototype is proto
};`,
    solutionCode: `Object.myCreate = function (proto, propertiesObject) {
  if (proto !== null && typeof proto !== 'object' && typeof proto !== 'function') {
    throw new TypeError('Object prototype may only be an Object or null: ' + proto);
  }
  function F() {}        // empty, so no constructor side effects
  F.prototype = proto;
  const obj = new F();   // obj's prototype is F.prototype, i.e. proto
  // new F() can't produce a null prototype: with a non-object F.prototype it
  // falls back to Object.prototype, so fix that case up explicitly.
  if (proto === null) Object.setPrototypeOf(obj, null);
  if (propertiesObject !== undefined) Object.defineProperties(obj, propertiesObject);
  return obj;
};`,
    tests: `
test('sets the prototype', () => {
  const proto = { greet() { return 'hi ' + this.name; } };
  const obj = Object.myCreate(proto);
  obj.name = 'Ada';
  expectTrue(Object.getPrototypeOf(obj) === proto, 'prototype is not proto');
  expectEqual(obj.greet(), 'hi Ada', 'inherited method');
});
test('creates an object with no own properties', () => {
  expectEqual(Reflect.ownKeys(Object.myCreate({ a: 1 })), []);
});
test('null gives an object with no prototype', () => {
  const obj = Object.myCreate(null);
  expectTrue(Object.getPrototypeOf(obj) === null, 'prototype is not null');
  expectEqual('toString' in obj, false, "'toString' in obj");
});
test('throws a TypeError for an invalid proto', () => {
  expectThrows(() => Object.myCreate(undefined), TypeError, 'myCreate(undefined)');
  expectThrows(() => Object.myCreate(42), TypeError, 'myCreate(42)');
  expectThrows(() => Object.myCreate('str'), TypeError, "myCreate('str')");
});
test('accepts a function as proto', () => {
  function fn() {}
  expectTrue(Object.getPrototypeOf(Object.myCreate(fn)) === fn, 'prototype is not the function');
});
test('defines properties from the second argument', () => {
  const obj = Object.myCreate({}, {
    shown: { value: 1, enumerable: true },
    hidden: { value: 2 },
  });
  expectEqual([obj.shown, obj.hidden], [1, 2], 'values');
  expectEqual(Object.keys(obj), ['shown'], 'enumerable keys');
  obj.hidden = 99;
  expectEqual(obj.hidden, 2, 'non-writable by default');
});`,
    hints: [
      "The classic ES5 trick: an empty constructor function whose prototype is proto. new F() inherits from it.",
      "new F() can't produce a null prototype, so that case needs Object.setPrototypeOf(obj, null).",
      "Object.defineProperties handles the second argument; descriptors default to non-writable and non-enumerable.",
    ],
    explanation:
      "Before Object.create existed, the way to get an object with a chosen prototype was to set it as an empty function's prototype and call new on the function. The function body is empty, so there are no side effects and no own properties. A null prototype can't come from new, so set it explicitly, validate proto first, and pass any descriptors to Object.defineProperties.",
    keyInsight:
      "Object.create(null) makes a true dictionary with no inherited keys like toString or __proto__, which is why it's used for lookup tables.",
  }),

  q({
    slug: "polyfill-1023-implement-object-keys-values-and-entries",
    title: "Implement Object.keys, values, and entries",
    methodName: "Object.myKeys / myValues / myEntries",
    category: "Object Methods",
    difficulty: "beginner",
    tags: ["object", "Object.keys", "Object.values", "Object.entries", "for-in"],
    question: `Implement Object.myKeys(obj), Object.myValues(obj) and Object.myEntries(obj) without calling the built-in versions or Reflect.ownKeys.

Requirements:
• Return the own enumerable string-keyed properties: no inherited properties, no non-enumerable ones, no Symbols.
• Use the native key order: integer-like keys ascending first, then other strings in insertion order.
• Strings and arrays work too (Object.myKeys('ab') is ['0', '1']); other primitives give [].
• Throw a TypeError for null or undefined.`,
    starterCode: `Object.myKeys = function (obj) {
  // Own enumerable string keys only
};

Object.myValues = function (obj) {
  // The values, in the same order
};

Object.myEntries = function (obj) {
  // [key, value] pairs
};`,
    solutionCode: `Object.myKeys = function (obj) {
  if (obj == null) {
    throw new TypeError('Cannot convert undefined or null to object');
  }
  const object = Object(obj);
  const keys = [];
  // for...in visits enumerable string keys (own and inherited) in the native
  // order and skips symbols; hasOwnProperty drops the inherited ones.
  for (const key in object) {
    if (Object.prototype.hasOwnProperty.call(object, key)) keys.push(key);
  }
  return keys;
};

Object.myValues = function (obj) {
  const object = Object(obj);
  return Object.myKeys(obj).map((key) => object[key]);
};

Object.myEntries = function (obj) {
  const object = Object(obj);
  return Object.myKeys(obj).map((key) => [key, object[key]]);
};`,
    tests: `
test('keys, values and entries of a plain object', () => {
  const obj = { a: 1, b: 2 };
  expectEqual(Object.myKeys(obj), ['a', 'b'], 'keys');
  expectEqual(Object.myValues(obj), [1, 2], 'values');
  expectEqual(Object.myEntries(obj), [['a', 1], ['b', 2]], 'entries');
});
test('integer keys come first, ascending', () => {
  expectEqual(Object.myKeys({ b: 1, 2: 1, a: 1, 1: 1 }), ['1', '2', 'b', 'a']);
});
test('only own properties', () => {
  const child = Object.create({ inherited: 1 });
  child.own = 2;
  expectEqual(Object.myKeys(child), ['own']);
});
test('skips non-enumerable properties and symbols', () => {
  const obj = { visible: 1, [Symbol('s')]: 2 };
  Object.defineProperty(obj, 'hidden', { value: 3, enumerable: false });
  expectEqual(Object.myKeys(obj), ['visible']);
});
test('works on strings and arrays', () => {
  expectEqual(Object.myKeys('ab'), ['0', '1'], "keys('ab')");
  expectEqual(Object.myValues('ab'), ['a', 'b'], "values('ab')");
  expectEqual(Object.myEntries(['x']), [['0', 'x']], "entries(['x'])");
});
test('other primitives give an empty array', () => {
  expectEqual(Object.myKeys(42), []);
});
test('throws a TypeError for null or undefined', () => {
  expectThrows(() => Object.myKeys(null), TypeError, 'myKeys(null)');
  expectThrows(() => Object.myValues(undefined), TypeError, 'myValues(undefined)');
  expectThrows(() => Object.myEntries(null), TypeError, 'myEntries(null)');
});`,
    hints: [
      "for...in gives enumerable string keys in the right order, but includes inherited ones.",
      "Filter with Object.prototype.hasOwnProperty.call(obj, key): obj.hasOwnProperty may not exist (Object.create(null)) or be overridden.",
      "Build values and entries on top of keys.",
    ],
    explanation:
      "for...in already enumerates string keys in the spec order and ignores symbols and non-enumerable properties; the only thing to remove is inherited keys, with hasOwnProperty called from Object.prototype. Converting the input with Object() makes strings and other primitives behave like the built-ins, and values/entries map over the keys.",
    keyInsight:
      "for...in includes inherited properties; Object.keys doesn't. Always call Object.prototype.hasOwnProperty.call(obj, key), never obj.hasOwnProperty(key).",
  }),

  q({
    slug: "polyfill-1024-implement-deep-clone",
    title: "Implement deep clone",
    methodName: "deepClone",
    category: "Utility Functions",
    difficulty: "expert",
    tags: ["deep-clone", "recursion", "WeakMap", "circular-references", "Map", "Set"],
    question: `Implement deepClone(value) without using structuredClone or JSON.

Requirements:
• Primitives and functions are returned as they are.
• Arrays and plain objects are copied deeply: changing the clone never changes the original.
• Dates and RegExps become new, equal instances.
• Maps and Sets become new Maps and Sets with deeply cloned values (Map keys may be kept as they are).
• Circular references work, and an object referenced twice is cloned once and referenced twice in the clone.
• Keep each object's prototype, and copy enumerable Symbol keys too.`,
    starterCode: `function deepClone(value, seen = new WeakMap()) {
  // seen maps each original object to its clone
}`,
    solutionCode: `function deepClone(value, seen = new WeakMap()) {
  if (value === null || typeof value !== 'object') return value; // primitives, functions
  if (seen.has(value)) return seen.get(value); // cycles and shared references

  if (value instanceof Date) return new Date(value.getTime());
  if (value instanceof RegExp) {
    const copy = new RegExp(value.source, value.flags);
    copy.lastIndex = value.lastIndex;
    return copy;
  }
  if (value instanceof Map) {
    const copy = new Map();
    seen.set(value, copy); // register before recursing, for cycles
    value.forEach((v, k) => copy.set(k, deepClone(v, seen)));
    return copy;
  }
  if (value instanceof Set) {
    const copy = new Set();
    seen.set(value, copy);
    value.forEach((v) => copy.add(deepClone(v, seen)));
    return copy;
  }

  const copy = Array.isArray(value)
    ? new Array(value.length)
    : Object.create(Object.getPrototypeOf(value));
  seen.set(value, copy);
  for (const key of Reflect.ownKeys(value)) { // strings and symbols
    if (Object.prototype.propertyIsEnumerable.call(value, key)) {
      copy[key] = deepClone(value[key], seen);
    }
  }
  return copy;
}`,
    tests: `
test('copies nested objects and arrays deeply', () => {
  const original = { a: 1, b: { c: [1, 2, { d: 3 }] } };
  const clone = deepClone(original);
  clone.b.c[2].d = 99;
  clone.b.c.push(4);
  expectEqual(original, { a: 1, b: { c: [1, 2, { d: 3 }] } }, 'original after editing the clone');
  expectEqual(deepClone(original), original, 'clone');
});
test('returns primitives and functions as they are', () => {
  const fn = () => 1;
  expectEqual([deepClone(1), deepClone('s'), deepClone(null), deepClone(undefined)], [1, 's', null, undefined], 'primitives');
  expectTrue(deepClone({ fn }).fn === fn, 'function was not kept by reference');
});
test('clones Dates and RegExps', () => {
  const date = new Date('2024-01-01T00:00:00Z');
  const re = /ab+c/gi;
  const clone = deepClone({ date, re });
  expectTrue(clone.date instanceof Date && clone.date !== date, 'Date is not a new Date');
  expectEqual(clone.date.getTime(), date.getTime(), 'Date time');
  expectTrue(clone.re instanceof RegExp && clone.re !== re, 'RegExp is not a new RegExp');
  expectEqual(String(clone.re), '/ab+c/gi', 'RegExp');
});
test('clones Maps and Sets deeply', () => {
  const inner = { n: 1 };
  const original = { map: new Map([['k', inner]]), set: new Set([inner]) };
  const clone = deepClone(original);
  expectTrue(clone.map instanceof Map && clone.map !== original.map, 'Map is not a new Map');
  expectTrue(clone.set instanceof Set && clone.set !== original.set, 'Set is not a new Set');
  clone.map.get('k').n = 2;
  expectEqual(inner.n, 1, 'original object inside the Map');
  expectEqual([...clone.set][0].n, 2, 'shared object inside the Set (cloned once)');
});
test('handles circular references', () => {
  const obj = { name: 'loop' };
  obj.self = obj;
  obj.list = [obj];
  const clone = deepClone(obj);
  expectTrue(clone !== obj, 'returned the original');
  expectTrue(clone.self === clone, 'clone.self is not the clone');
  expectTrue(clone.list[0] === clone, 'clone.list[0] is not the clone');
});
test('an object referenced twice is cloned once', () => {
  const shared = { x: 1 };
  const clone = deepClone({ a: shared, b: shared });
  expectTrue(clone.a === clone.b, 'clone.a and clone.b are different objects');
  expectTrue(clone.a !== shared, 'shared object was not cloned');
});
test('keeps the prototype', () => {
  class Point { constructor(x) { this.x = x; } double() { return this.x * 2; } }
  const clone = deepClone(new Point(2));
  expectTrue(clone instanceof Point, 'clone is not a Point');
  expectEqual(clone.double(), 4, 'inherited method');
});
test('copies Symbol keys', () => {
  const sym = Symbol('id');
  expectEqual(deepClone({ [sym]: 7 })[sym], 7);
});`,
    hints: [
      "Handle primitives first: anything that isn't an object (functions included) is returned as is.",
      "A WeakMap from original to clone solves both cycles and shared references. Store the clone before recursing into it.",
      "Dates, RegExps, Maps and Sets keep their data in internal slots, so copying properties isn't enough: construct new ones.",
      "Object.create(Object.getPrototypeOf(value)) keeps the prototype; Reflect.ownKeys includes Symbol keys.",
    ],
    explanation:
      "Return primitives and functions as they are. For objects, consult a WeakMap of already-cloned originals first: that one check handles cycles and shared references. Special-case the built-ins whose data lives in internal slots (Date, RegExp, Map, Set), registering Maps and Sets before recursing into them. Everything else becomes an array or an object with the same prototype, filled with clones of each enumerable own property, Symbol keys included.",
    keyInsight:
      "Put the clone in the WeakMap before recursing, or cycles recurse forever. JSON.parse(JSON.stringify(x)) loses Dates, Maps, Sets, undefined and prototypes, and throws on cycles.",
  }),

  q({
    slug: "polyfill-1025-implement-eventemitter",
    title: "Implement EventEmitter",
    methodName: "EventEmitter",
    category: "Utility Functions",
    difficulty: "advanced",
    tags: ["EventEmitter", "pub-sub", "observer", "class"],
    question: `Implement an EventEmitter class with on, off, emit and once.

Requirements:
• on(event, listener) registers a listener and returns this, so calls can be chained.
• emit(event, ...args) calls the event's listeners in registration order with args and "this" set to the emitter. It returns true if the event had listeners, else false.
• Registering the same listener twice means it's called twice; off(event, listener) removes one registration, the most recent.
• once(event, listener) registers a listener that runs on the next emit only. off(event, listener) with the original listener also removes it.
• Adding or removing listeners during an emit doesn't change which listeners that emit calls.`,
    starterCode: `class EventEmitter {
  constructor() {
    // Listener storage
  }

  on(event, listener) {}

  off(event, listener) {}

  emit(event, ...args) {}

  once(event, listener) {}
}`,
    solutionCode: `class EventEmitter {
  constructor() {
    this.listeners = new Map(); // event -> array of listeners
  }

  on(event, listener) {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event).push(listener);
    return this;
  }

  off(event, listener) {
    const list = this.listeners.get(event);
    if (!list || typeof listener !== 'function') return this;
    // Remove the most recent registration; once() wrappers match their original
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i] === listener || list[i].listener === listener) {
        list.splice(i, 1);
        break;
      }
    }
    if (list.length === 0) this.listeners.delete(event);
    return this;
  }

  emit(event, ...args) {
    const list = this.listeners.get(event);
    if (!list || list.length === 0) return false;
    // Iterate over a copy so listeners added or removed now don't affect this emit
    for (const listener of [...list]) listener.apply(this, args);
    return true;
  }

  once(event, listener) {
    const wrapper = (...args) => {
      this.off(event, wrapper); // remove first, so a re-emit inside can't run it again
      listener.apply(this, args);
    };
    wrapper.listener = listener;
    return this.on(event, wrapper);
  }
}`,
    tests: `
test('on and emit call listeners in order with the arguments', () => {
  const e = new EventEmitter();
  const seen = [];
  e.on('data', (a, b) => seen.push('first ' + a + b));
  e.on('data', (a, b) => seen.push('second ' + a + b));
  e.emit('data', 1, 2);
  expectEqual(seen, ['first 12', 'second 12']);
});
test('emit returns whether there were listeners', () => {
  const e = new EventEmitter();
  expectEqual(e.emit('nothing'), false, 'no listeners');
  e.on('x', () => {});
  expectEqual(e.emit('x'), true, 'with a listener');
});
test('on returns the emitter for chaining, and this is the emitter', () => {
  const e = new EventEmitter();
  let self;
  const returned = e.on('a', function () { self = this; });
  expectTrue(returned === e, 'on() did not return the emitter');
  e.emit('a');
  expectTrue(self === e, 'listener this is not the emitter');
});
test('off removes a listener', () => {
  const e = new EventEmitter();
  let calls = 0;
  const handler = () => calls++;
  e.on('x', handler);
  e.emit('x');
  e.off('x', handler);
  e.emit('x');
  expectEqual(calls, 1);
});
test('a listener added twice runs twice; off removes one registration', () => {
  const e = new EventEmitter();
  let calls = 0;
  const handler = () => calls++;
  e.on('x', handler).on('x', handler);
  e.emit('x');
  e.off('x', handler);
  e.emit('x');
  expectEqual(calls, 3);
});
test('once runs on the next emit only', () => {
  const e = new EventEmitter();
  const seen = [];
  e.once('x', (v) => seen.push(v));
  e.emit('x', 1); e.emit('x', 2);
  expectEqual(seen, [1]);
});
test('off with the original listener removes a once listener', () => {
  const e = new EventEmitter();
  let calls = 0;
  const handler = () => calls++;
  e.once('x', handler);
  e.off('x', handler);
  e.emit('x');
  expectEqual(calls, 0);
});
test('removing a listener during emit does not skip the others', () => {
  const e = new EventEmitter();
  const seen = [];
  const a = () => { seen.push('a'); e.off('x', a); };
  const b = () => seen.push('b');
  e.on('x', a);
  e.on('x', b);
  e.emit('x');
  e.emit('x');
  expectEqual(seen, ['a', 'b', 'b']);
});
test('a once listener that re-emits runs only once', () => {
  const e = new EventEmitter();
  let calls = 0;
  e.once('x', () => { calls++; e.emit('x'); });
  e.emit('x');
  expectEqual(calls, 1);
});`,
    hints: [
      "Store an array of listeners per event, in a Map or a plain object created with Object.create(null).",
      "In emit, loop over a copy of the array, so off() during an emit can't shift the indexes you're iterating.",
      "once wraps the listener; the wrapper removes itself before calling the original. Store the original on the wrapper so off() can find it.",
    ],
    explanation:
      "Keep an array of listeners per event. emit iterates over a copy, so listeners that remove themselves (including once wrappers) can't make it skip the next one. once registers a wrapper that unregisters itself before calling the original, which also makes re-emitting from inside safe, and it records the original listener so off() can remove a once listener before it fires.",
    keyInsight:
      "Iterate over a copy in emit. Removing during iteration over the live array silently skips the next listener, the bug interviewers look for.",
  }),
];

/** What the sync writes to each question's Firestore document. */
export function jsPolyfillQuestionFields(source: JsPolyfillSource, order: number) {
  return {
    slug: source.slug,
    type: "polyfill" as const,
    track: "javascript" as const,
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

export const jsPolyfillQuestions = jsPolyfillSources.map((s, i) =>
  jsPolyfillQuestionFields(s, i),
);
