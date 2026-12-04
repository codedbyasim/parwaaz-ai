import { auditIdSchema } from "@/lib/api-schemas";
import { getAudit } from "@/lib/db/repository";
import { readOwnerHash } from "@/lib/owner";
import { auditReportPdf } from "@/lib/report";
import { logError } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!auditIdSchema.safeParse(id).success) {
    return Response.json({ error: "That reading address is not valid." }, { status: 400 });
  }
  try {
    const found = await getAudit(id, await readOwnerHash());
    if (!found) return Response.json({ error: "This reading is not available." }, { status: 404 });
    const pdf = auditReportPdf(found.audit);
    return new Response(Buffer.from(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${id}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    logError("report", error);
    return Response.json({ error: "Could not build the report." }, { status: 500 });
  }
}
