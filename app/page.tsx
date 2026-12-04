import { HomeView } from "@/components/home-view";
import { listAudits } from "@/lib/db/repository";
import { getHealth } from "@/lib/health";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function Page() {
  const [health, recent] = await Promise.all([
    getHealth(),
    listAudits(5).catch(() => []),
  ]);
  return <HomeView health={health} recent={recent} />;
}
