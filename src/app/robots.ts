import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/people";
import { generateSitemaps } from "./vote/sitemap";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const votes = await generateSitemaps();
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: [`${SITE_URL}/sitemap.xml`, ...votes.map(({ id }) => `${SITE_URL}/vote/sitemap/${id}.xml`)],
  };
}
