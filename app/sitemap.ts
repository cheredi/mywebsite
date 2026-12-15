import type { MetadataRoute } from "next";
import { projects } from "@/content/projects";
import { CONTENT_UPDATED, SITE_URL } from "@/content/site";

// lastModified is when the copy changed (content/site.ts CONTENT_UPDATED), not
// the build time: a date that moves on every deploy tells crawlers nothing.
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(`${CONTENT_UPDATED}T00:00:00-05:00`);
  return [
    { url: SITE_URL, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/resume`, lastModified, changeFrequency: "monthly", priority: 0.9 },
    ...projects.map((p) => ({ url: `${SITE_URL}/work/${p.slug}`, lastModified, changeFrequency: "monthly" as const, priority: 0.8 })),
  ];
}
