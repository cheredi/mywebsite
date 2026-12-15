import type { NextConfig } from "next";
import legacy from "./lib/redirects.json";

const securityHeaders = [
  // No other site may frame these pages.
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // The legacy XSS filter is off: it is gone from modern browsers and was exploitable in old ones.
  { key: "X-XSS-Protection", value: "0" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Nothing here needs the camera, microphone or location (read-aloud uses speech synthesis only).
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
];

// Files in public/ keep their names when replaced, so they are cached for a day
// and revalidated in the background, not marked immutable. (/_next/static is
// already hashed and immutable.)
const publicAssetCache = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];

// Social cards read fonts and images from disk (lib/og.tsx). The read path is
// excluded from tracing, so ship these files with the card routes explicitly:
// on Netlify the routes run as a server function and fail without them.
const ogFiles = [
  "./assets/**/*",
  "./node_modules/@fontsource/inter/files/inter-latin-600-normal.woff",
  "./node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff",
  "./node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff",
];

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/opengraph-image": ogFiles,
    "/resume/opengraph-image": ogFiles,
    "/work/[slug]/opengraph-image": ogFiles,
  },
  images: {
    remotePatterns: [
      // Substack serves post cover images from these CDN hosts.
      { protocol: "https", hostname: "substackcdn.com" },
      { protocol: "https", hostname: "*.substackcdn.com" },
      { protocol: "https", hostname: "substack-post-media.s3.amazonaws.com" },
    ],
  },

  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/images/:path*", headers: publicAssetCache },
      { source: "/icons/:path*", headers: publicAssetCache },
      { source: "/videos/:path*", headers: publicAssetCache },
      {
        source: "/resume.pdf",
        headers: [
          { key: "Content-Disposition", value: 'inline; filename="Tatyana-Amugo-Resume.pdf"' },
          { key: "Cache-Control", value: "public, max-age=3600" },
        ],
      },
    ];
  },

  // Earlier addresses (lib/redirects.json), so links already shared keep working.
  async redirects() {
    return legacy.redirects.map(([source, destination]) => ({ source, destination, statusCode: 301 as const }));
  },
};

export default nextConfig;
