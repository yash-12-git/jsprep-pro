export const practiceModes = [
  { type: "theory", path: "/theory" },
  { type: "output", path: "/output-quiz" },
  { type: "debug", path: "/debug-lab" },
  { type: "polyfill", path: "/polyfill-lab" },
] as const;

export type Inventory = Record<(typeof practiceModes)[number]["type"], number>;
export function availableModes(counts: Inventory) {
  return practiceModes.filter((m) => counts[m.type] > 0);
}
