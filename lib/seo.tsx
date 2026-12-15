import type { Metadata } from "next";
import { educationEntries } from "@/content/education";
import { CONTENT_UPDATED, HERO, LINKS, PERSON, SEO, SITE_URL } from "@/content/site";

export const PERSON_ID = `${SITE_URL}/#person`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

export const absolute = (path = "/") => new URL(path, SITE_URL).toString();

/**
 * Each route's social card: a static 1200 × 630 JPEG in public/og/, drawn by
 * lib/og.tsx and saved by `npm run generate:og`. Static files keep link
 * previews off the server function entirely.
 */
export const OG_IMAGE = { width: 1200, height: 630, type: "image/jpeg" } as const;
export const ogImagePath = (path: string) => `/og${path === "/" ? "/home" : path}.jpg`;

function ogImageAlt(path: string) {
  if (path === "/") return `${PERSON.name} — Product & AI Builder in Toronto`;
  if (path === "/resume") return `Resume — ${PERSON.name}, Product & AI Builder in Toronto`;
  return `A project by ${PERSON.name}, Product & AI Builder in Toronto`;
}

/**
 * The link-preview film. Only the home page carries it: apps that prefer video
 * would otherwise show the same film for every project instead of its own card.
 * Rebuild it with `npm run capture:film` (scripts/capture-og-film.mjs).
 */
export const OG_VIDEO = {
  path: "/videos/hello.mp4",
  width: 1280,
  height: 720,
  type: "video/mp4",
  alt: "Tatyana Amugo’s site opening: “Hello” set as a type specimen, a berry curtain opening onto her portrait, and her name.",
} as const;

const RSS = { "application/rss+xml": [{ url: LINKS.substackFeed, title: "Lipgloss & LLMs" }] };

/**
 * Full metadata for a route. Next.js replaces (not merges) a parent's
 * `openGraph`, `twitter` and `alternates`, so every page sets all of them here.
 */
export function pageMetadata({
  path,
  title,
  description,
  type = "website",
  absoluteTitle = false,
  video = false,
}: {
  path: string;
  title: string;
  description: string;
  type?: "website" | "article" | "profile";
  absoluteTitle?: boolean;
  video?: boolean;
}): Metadata {
  const shareTitle = absoluteTitle ? title : `${title} — ${PERSON.name}`;
  const videoUrl = absolute(OG_VIDEO.path);
  const image = { url: ogImagePath(path), width: OG_IMAGE.width, height: OG_IMAGE.height, type: OG_IMAGE.type, alt: ogImageAlt(path) };
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path, types: RSS },
    openGraph: {
      type,
      siteName: PERSON.name,
      locale: "en_CA",
      url: path,
      title: shareTitle,
      description,
      images: [image],
      ...(video
        ? { videos: [{ url: videoUrl, secureUrl: videoUrl, type: OG_VIDEO.type, width: OG_VIDEO.width, height: OG_VIDEO.height }] }
        : {}),
    },
    twitter: { card: "summary_large_image", title: shareTitle, description, images: [image] },
  };
}

const schools = [...new Set(educationEntries.map((e) => e.detail.split(",")[0]).filter((s) => !s.includes("DataCamp")))];

export const personSchema = {
  "@type": "Person",
  "@id": PERSON_ID,
  name: PERSON.name,
  jobTitle: "Product & AI Builder",
  description: HERO.summary,
  url: SITE_URL,
  image: { "@type": "ImageObject", url: absolute("/images/tatyana-portrait.webp"), width: 664, height: 1037 },
  email: `mailto:${PERSON.email}`,
  address: { "@type": "PostalAddress", addressLocality: "Toronto", addressRegion: "ON", addressCountry: "CA" },
  homeLocation: { "@type": "City", name: "Toronto" },
  workLocation: { "@type": "Place", name: "Greater Toronto Area (GTA)" },
  sameAs: [LINKS.linkedin, LINKS.github, LINKS.substack],
  alumniOf: schools.map((name) => ({ "@type": "CollegeOrUniversity", name })),
  knowsAbout: ["Product Management", "Artificial Intelligence", "Prompt Engineering", "Retrieval-Augmented Generation", "Data Analysis"],
};

export const websiteSchema = {
  "@type": "WebSite",
  "@id": WEBSITE_ID,
  url: SITE_URL,
  name: PERSON.name,
  description: SEO.description,
  inLanguage: "en-CA",
  author: { "@id": PERSON_ID },
  publisher: { "@id": PERSON_ID },
};

/** The page node every route gets: what it is, whose it is, and its preview image. */
export function webPage({
  path,
  name,
  description,
  type = "WebPage",
  mainEntity,
  breadcrumb = false,
}: {
  path: string;
  name: string;
  description: string;
  type?: "WebPage" | "ProfilePage" | "ItemPage";
  mainEntity?: string;
  breadcrumb?: boolean;
}) {
  const url = absolute(path);
  return {
    "@type": type,
    "@id": `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: "en-CA",
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": PERSON_ID },
    author: { "@id": PERSON_ID },
    dateModified: CONTENT_UPDATED,
    primaryImageOfPage: { "@type": "ImageObject", url: absolute(ogImagePath(path)), width: OG_IMAGE.width, height: OG_IMAGE.height },
    ...(mainEntity ? { mainEntity: { "@id": mainEntity } } : {}),
    ...(breadcrumb ? { breadcrumb: { "@id": `${url}#breadcrumb` } } : {}),
  };
}

export function breadcrumbs(path: string, items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    "@id": `${absolute(path)}#breadcrumb`,
    itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: absolute(item.path) })),
  };
}

export { youtubeId } from "@/lib/youtube";

/** One connected JSON-LD graph per page (nodes refer to each other by @id). */
export function JsonLd({ data }: { data: Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({ "@context": "https://schema.org", "@graph": data }).replace(/</g, "\\u003c"),
      }}
    />
  );
}
