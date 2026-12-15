import type { MetadataRoute } from "next";
import { PERSON, SEO } from "@/content/site";

// Added to a home screen, the site opens on its own cream page with the berry monogram.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: PERSON.name,
    short_name: "Tatyana",
    description: SEO.description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f1ece4",
    theme_color: "#f1ece4",
    lang: "en-CA",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
