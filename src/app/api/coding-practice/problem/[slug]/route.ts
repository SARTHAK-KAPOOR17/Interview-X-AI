import type { NextRequest } from "next/server";
import { handle, refuse, replyCached } from "@/lib/coding-practice/api";
import { getProblem } from "@/lib/coding-practice/bank";

/** Hidden test inputs, without the answers. The browser runs them and the server checks the results. */
export async function GET(_request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  return handle("load the tests", async () => {
    const problem = await getProblem((await context.params).slug);
    return problem ? replyCached({ inputs: problem.tests.map(([args]) => args) }, 300, 86_400) : refuse("Problem not found.", 404);
  });
}
