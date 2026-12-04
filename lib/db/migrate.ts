import { pingDatabase } from "@/lib/db/repository";

async function main() {
  const kind = await pingDatabase();
  console.log(`Parwaaz migrations applied (${kind}).`);
}

void main();
