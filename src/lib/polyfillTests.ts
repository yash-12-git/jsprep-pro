/**
 * src/lib/polyfillTests.ts
 *
 * Runs a polyfill answer against its tests and reads the result. Test code
 * reports one console.log line per test:
 *   PASS: <name>
 *   FAIL: <name> — <details>
 * Anything else the code logs is the user's own console output, kept apart so
 * a stray console.log never shows up as a failing test.
 */

import type { RunResult } from "@/lib/codeRunner";

export interface TestResult {
  name: string;
  passed: boolean;
  detail?: string;
}

export interface TestRun {
  results: TestResult[];
  /** Lines the user's code logged that aren't test results. */
  logs: string[];
  error: string | null;
  timedOut: boolean;
  /** Tests that should have reported but didn't (run stopped early). */
  missing: number;
  allPassed: boolean;
}

export function parseTestOutput(output: string[]): {
  results: TestResult[];
  logs: string[];
} {
  const results: TestResult[] = [];
  const logs: string[] = [];
  for (const line of output) {
    const m = /^(PASS|FAIL):\s*([\s\S]*)$/.exec(line);
    if (!m) {
      logs.push(line);
      continue;
    }
    // " — " separates the test name from the failure details. Older tests
    // used ", ", so fall back to it when there is no dash.
    const body = m[2];
    const sep = body.includes(" — ") ? " — " : ", ";
    const [name, ...rest] = body.split(sep);
    results.push({
      name: name.trim(),
      passed: m[1] === "PASS",
      detail: rest.length ? rest.join(sep).trim() : undefined,
    });
  }
  return { results, logs };
}

export function summarizeRun(run: RunResult, expectedCount?: number): TestRun {
  const { results, logs } = parseTestOutput(run.output);
  const missing =
    expectedCount && expectedCount > results.length
      ? expectedCount - results.length
      : 0;
  // A run that throws or times out can produce no output, and [].every() is
  // true, so those cases are ruled out explicitly.
  const allPassed =
    !run.error &&
    !run.timed_out &&
    results.length > 0 &&
    missing === 0 &&
    results.every((r) => r.passed);
  return {
    results,
    logs,
    error: run.error,
    timedOut: run.timed_out,
    missing,
    allPassed,
  };
}

export async function runPolyfillTests(
  userCode: string,
  testCode: string,
  expectedCount?: number,
): Promise<TestRun> {
  const { runCode } = await import("@/lib/codeRunner");
  const run = await runCode(userCode + "\n\n" + testCode);
  return summarizeRun(run, expectedCount);
}

/** One line explaining a run that didn't finish normally, or null. */
export function runProblem(run: TestRun): string | null {
  if (run.error) {
    return `Your code threw before the tests could run: ${run.error}`;
  }
  if (run.timedOut) {
    return "Stopped after 3 seconds. Look for an infinite loop, or a timer or interval that never stops.";
  }
  if (run.results.length === 0) {
    return "No tests reported a result. Check that you kept the function name and signature from the starter code.";
  }
  if (run.missing > 0) {
    return `${run.missing} test${run.missing === 1 ? "" : "s"} didn't report a result.`;
  }
  return null;
}
