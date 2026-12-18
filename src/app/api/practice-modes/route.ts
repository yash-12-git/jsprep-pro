import { getQuestionTotals } from "@/lib/questionTotals";
import { availableModes } from "@/lib/practiceModes";

export async function GET() {
  const totals = await getQuestionTotals();
  const modes = availableModes({
    theory: totals.theoryTotal,
    output: totals.outputTotal,
    debug: totals.debugTotal,
    polyfill: totals.polyfillTotal,
  });
  return Response.json(
    { track: totals.track, paths: modes.map((m) => m.path) },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
