import { AuditView, MissingAudit } from "@/components/audit-view";
import { getAudit } from "@/lib/db/repository";
import { readOwnerHash } from "@/lib/owner";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: id.startsWith("pw_") ? "Reading" : id };
}

export default async function AuditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const found = await getAudit(id, await readOwnerHash()).catch(() => null);
  if (!found) return <MissingAudit />;
  return <AuditView audit={found.audit} canDelete={found.canDelete} />;
}
