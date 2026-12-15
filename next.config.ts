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

const nextConfig: NextConfig = {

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
      { source: "/og/:path*", headers: publicAssetCache },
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
