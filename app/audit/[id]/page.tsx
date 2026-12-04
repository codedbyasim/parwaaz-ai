import { AuditView, MissingAudit } from "@/components/audit-view";
import { getAudit } from "@/lib/db/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: id };
}

export default async function AuditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const audit = await getAudit(id).catch(() => null);
  if (!audit) return <MissingAudit id={id} />;
  return <AuditView audit={audit} />;
}
