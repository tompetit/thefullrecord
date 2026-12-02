import { getAllRaces } from "@/server/guide/load";
import { toSearchRaces } from "@/server/guide/search";

// Built once at build time (and per revalidate); keeps ~400 KB out of the /guide HTML.
export const dynamic = "force-static";
export const revalidate = 3600;

export function GET() {
  return Response.json(toSearchRaces(getAllRaces()));
}
