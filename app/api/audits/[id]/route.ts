import { getAudit } from "@/lib/db/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  try {
    const audit = await getAudit(id);
    if (!audit) return Response.json({ error: "Audit not found." }, { status: 404 });
    return Response.json(audit);
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Could not read the audit." }, { status: 500 });
  }
}
