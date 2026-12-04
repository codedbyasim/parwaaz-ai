import { auditIdSchema } from "@/lib/api-schemas";
import { deleteAudit, getAudit } from "@/lib/db/repository";
import { readOwnerHash } from "@/lib/owner";
import { logError } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!auditIdSchema.safeParse(id).success) {
    return Response.json({ error: "That reading address is not valid." }, { status: 400 });
  }
  try {
    const ownerHash = await readOwnerHash();
    const found = await getAudit(id, ownerHash);
    if (!found) return Response.json({ error: "This reading is not available." }, { status: 404 });
    return Response.json({ ...found.audit, canDelete: found.canDelete });
  } catch (error) {
    logError("read audit", error);
    return Response.json({ error: "Could not open this reading." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!auditIdSchema.safeParse(id).success) {
    return Response.json({ error: "That reading address is not valid." }, { status: 400 });
  }
  const ownerHash = await readOwnerHash();
  if (!ownerHash) return Response.json({ error: "This reading is not available." }, { status: 404 });
  try {
    const removed = await deleteAudit(id, ownerHash);
    if (!removed) return Response.json({ error: "This reading is not available." }, { status: 404 });
    return Response.json({ deleted: true });
  } catch (error) {
    logError("delete audit", error);
    return Response.json({ error: "Could not delete this reading." }, { status: 500 });
  }
}
