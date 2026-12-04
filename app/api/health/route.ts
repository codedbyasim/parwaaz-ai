import { getHealth } from "@/lib/health";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const status = await getHealth();
  return Response.json(status, { status: status.database === "unavailable" ? 503 : 200 });
}
