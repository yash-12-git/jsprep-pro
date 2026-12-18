export const ERROR_PATTERNS = [
  "ReferenceError",
  "TypeError",
  "SyntaxError",
  "RangeError",
  "Cannot access",
  "is not defined",
  "Cannot read propert",
  "is not a function",
  "Maximum call stack",
  "Assignment to constant",
];

// One line per log. Preserve case, indentation and commas within values.
export function matchesOutput(input: string, expected: string): boolean {
  const normalize = (s: string) =>
    s.replace(/\r\n?/g, "\n").replace(/\n+$/, "");
  if (!input.trim()) return false;
  if (normalize(input) === normalize(expected)) return true;
  // A named exception may omit its engine-specific message.
  const exception =
    expected.match(/^(Reference|Type|Syntax|Range)Error\b/)?.[0] ??
    (/Cannot access|is not defined/.test(expected)
      ? "ReferenceError"
      : /Maximum call stack/.test(expected)
        ? "RangeError"
        : /Cannot read propert|is not a function|Assignment to constant/.test(
              expected,
            )
          ? "TypeError"
          : undefined);
  return (
    !!exception &&
    !expected.trim().includes("\n") &&
    input.trim().replace(/ /g, "").toLowerCase() === exception.toLowerCase()
  );
}
