import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/people";
import { getSnapshots } from "@/server/live/snapshot";
import { rollCallHref } from "@/server/rollcall";

const CHUNK = 45000; // under Google's 50,000-URL-per-sitemap limit

let cached: string[] | undefined;
const votePaths = () => (cached ??= getSnapshots().flatMap((s) => s.rollCalls.map((r) => rollCallHref(s.file!, r.id))));

export async function generateSitemaps() {
  return Array.from({ length: Math.ceil(votePaths().length / CHUNK) }, (_, id) => ({ id }));
}

export default async function sitemap(props: { id: Promise<string> }): Promise<MetadataRoute.Sitemap> {
  const id = Number(await props.id);
  return votePaths().slice(id * CHUNK, (id + 1) * CHUNK).map((path) => ({ url: `${SITE_URL}${path}` }));
}
