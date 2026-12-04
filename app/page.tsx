import { HomeView } from "@/components/home-view";
import { listAudits } from "@/lib/db/repository";
import { getHealth } from "@/lib/health";
import { readOwnerHash } from "@/lib/owner";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function Page() {
  const ownerHash = await readOwnerHash();
  const [health, recent] = await Promise.all([
    getHealth({ fast: true }),
    ownerHash ? listAudits(ownerHash, 5).catch(() => []) : Promise.resolve([]),
  ]);
  return <HomeView health={health} recent={recent} />;
}
