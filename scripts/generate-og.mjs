// Saves every page's social card to public/og/ (home.jpg, resume.jpg, work/<slug>.jpg).
// Run after `npm run build`: npm run generate:og
// Rerun when a title, the hero copy or a project's visual changes. The cards are
// static files so link previews never depend on the server function.
// `npm run verify` fails if a page's card is missing or the wrong size.

import fs from "node:fs";
import path from "node:path";
import { root, startSite } from "./lib/site.mjs";

process.env.OG_RENDER = "1"; // lets the /og route draw (it is a 404 on the live site)
const site = await startSite(3124);
try {
  const sitemap = await (await fetch(`${site.url}/sitemap.xml`)).text();
  const routes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname.replace(/\/$/, "") || "/");
  const outDir = path.join(root, "public/og");
  fs.rmSync(outDir, { recursive: true, force: true });
  for (const route of routes) {
    const card = route === "/" ? "/home" : route;
    const res = await fetch(`${site.url}/og${card}`);
    if (!res.ok || res.headers.get("content-type") !== "image/jpeg") throw new Error(`${route}: card returned HTTP ${res.status}`);
    const file = path.join(outDir, `${card}.jpg`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    console.log(`Wrote ${path.relative(root, file)} (${(fs.statSync(file).size / 1024).toFixed(0)} KB)`);
  }
} finally {
  site.stop();
}
