import { TESTS, type TestId } from "../../../data/proof.ts";
import { connected, runTest } from "../../../lib/proof-run.ts";

export const dynamic = "force-dynamic";
const LOCAL = /^(localhost|127\.0\.0\.1)(:\d+)?$/;

/** Only this laptop, and only the mockup's own page. */
function allowed(request: Request): boolean {
  const host = request.headers.get("host") ?? "", origin = request.headers.get("origin");
  return LOCAL.test(host) && (!origin || origin === `http://${host}`);
}

export async function GET(request: Request): Promise<Response> {
  if (!allowed(request)) return new Response(null, { status: 403 });
  return Response.json({ connected: await connected() });
}

export async function POST(request: Request): Promise<Response> {
  if (!allowed(request) || !request.headers.get("content-type")?.startsWith("application/json")) return new Response(null, { status: 403 });
  const body = (await request.json().catch(() => null)) as { id?: unknown; site?: unknown } | null;
  if (!TESTS.some((t) => t.id === body?.id)) return new Response(null, { status: 400 });
  const result = await runTest(body?.id as TestId, typeof body?.site === "string" ? body.site : "");
  return result ? Response.json(result) : new Response(null, { status: 400 });
}
