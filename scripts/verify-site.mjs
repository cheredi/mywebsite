// Checks the production build the way a crawler, a link preview and a visitor
// without JavaScript see it. Run after `npm run build`: npm run verify
//
// Every page: unique title, description and canonical; complete Open Graph and
// Twitter tags; a 1200 × 630 JPEG card under 300 KB; one connected JSON-LD graph;
// skip link, email and résumé links; working internal links; security headers.
// Site-wide: the film only on the home page, the résumé PDF, sitemap, robots,
// manifest, favicon, redirects, and a 404 with a way out.
// Set SITE_URL to check another server (e.g. a deploy preview).

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { loadPlaywright, root, startSite } from "./lib/site.mjs";

const SITE = "https://tatyanaamugo.com";
const legacy = JSON.parse(fs.readFileSync(path.join(root, "lib/redirects.json"), "utf8")).redirects;
const failures = [];
const stats = { pages: 0, cards: 0, links: 0 };
const warnings = [];
const check = (ok, message) => {
  if (!ok) failures.push(message);
  return ok;
};

// ---------- tiny HTML helpers (the markup is our own, so attribute regexes are enough) ----------
const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], decode(m[2])]));
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "g"))].map((m) => attrs(m[0]));
function metaMap(html) {
  const out = {};
  for (const m of tags(html, "meta")) {
    const key = m.property ?? m.name;
    if (!key || m.content === undefined) continue;
    (out[key] ??= []).push(m.content);
  }
  return out;
}

function jpegSize(buf) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let at = 2;
  while (at < buf.length) {
    if (buf[at] !== 0xff) return null;
    const marker = buf[at + 1];
    const length = buf.readUInt16BE(at + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { height: buf.readUInt16BE(at + 5), width: buf.readUInt16BE(at + 7) };
    at += 2 + length;
  }
  return null;
}

/** H.264 MP4 checks: codec, faststart (moov before mdat) and the video track's size. */
function mp4Info(buf) {
  const moov = buf.indexOf("moov");
  const mdat = buf.indexOf("mdat");
  const t = buf.indexOf("tkhd");
  const extra = buf[t + 4] === 1 ? 12 : 0;
  return {
    h264: buf.indexOf("avc1") > 0 && buf.indexOf("avcC") > 0,
    faststart: moov > 0 && mdat > 0 && moov < mdat,
    audio: buf.indexOf("soun") > 0,
    width: buf.readUInt32BE(t + 80 + extra) >>> 16,
    height: buf.readUInt32BE(t + 84 + extra) >>> 16,
  };
}

const site = await startSite(3125);
const base = site.url;
const local = (url) => url.replace(SITE, base);
const cache = new Map();
async function get(url, init) {
  const key = `${url}|${init?.redirect ?? ""}`;
  if (!cache.has(key)) {
    const res = await fetch(url, init);
    cache.set(key, { status: res.status, headers: res.headers, body: Buffer.from(await res.arrayBuffer()) });
  }
  return cache.get(key);
}

try {
  // ---------- routes come from the sitemap ----------
  const sitemap = (await get(`${base}/sitemap.xml`)).body.toString();
  const routes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname.replace(/\/$/, "") || "/");
  check(routes.includes("/") && routes.includes("/resume"), "sitemap: missing / or /resume");
  const lastmods = new Set([...sitemap.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1].slice(0, 10)));
  check(lastmods.size > 0 && ![...lastmods].includes(new Date().toISOString().slice(0, 10)) || process.env.ALLOW_TODAY, "sitemap: lastmod is the build date; use CONTENT_UPDATED");

  const robots = (await get(`${base}/robots.txt`)).body.toString();
  check(robots.includes(`${SITE}/sitemap.xml`), "robots.txt: no sitemap line");

  const seen = { title: new Map(), description: new Map() };
  const internalLinks = new Set();
  const requiredHeaders = ["x-frame-options", "x-content-type-options", "referrer-policy", "permissions-policy"];

  for (const route of routes) {
    const page = await get(`${base}${route}`);
    const html = page.body.toString();
    const where = `${route}:`;
    if (!check(page.status === 200, `${where} HTTP ${page.status}`)) continue;
    stats.pages++;
    for (const h of requiredHeaders) check(page.headers.has(h), `${where} missing ${h} header`);

    const meta = metaMap(html);
    const one = (key) => {
      const v = meta[key];
      check(v?.length === 1 && v[0].trim(), `${where} expected exactly one non-empty ${key}`);
      return v?.[0];
    };

    const titles = [...html.matchAll(/<title>([^<]*)<\/title>/g)].map((m) => decode(m[1]));
    check(titles.length === 1 && titles[0].trim(), `${where} expected one <title>`);
    const description = one("description");
    for (const [kind, value] of [["title", titles[0]], ["description", description]]) {
      if (seen[kind].has(value)) failures.push(`${where} ${kind} duplicates ${seen[kind].get(value)}`);
      seen[kind].set(value, route);
    }

    const canonical = tags(html, "link").find((l) => l.rel === "canonical")?.href;
    const expected = route === "/" ? SITE : `${SITE}${route}`;
    check(canonical === expected || canonical === `${expected}/`, `${where} canonical ${canonical} ≠ ${expected}`);
    check(one("og:url") === canonical, `${where} og:url ≠ canonical`);

    for (const key of ["og:title", "og:description", "og:type", "og:site_name", "og:locale", "twitter:title", "twitter:description"]) one(key);
    check(meta["og:locale"]?.[0] === "en_CA", `${where} og:locale should be en_CA`);
    check(meta["twitter:card"]?.[0] === "summary_large_image", `${where} twitter:card`);
    check(meta["theme-color"]?.length === 2, `${where} expected light and dark theme-color tags`);

    // The social card
    const image = one("og:image");
    check(meta["twitter:image"]?.[0] === image, `${where} twitter:image ≠ og:image`);
    check(meta["og:image:width"]?.[0] === "1200" && meta["og:image:height"]?.[0] === "630", `${where} og:image size tags`);
    check(meta["og:image:type"]?.[0] === "image/jpeg", `${where} og:image:type`);
    one("og:image:alt");
    if (image) {
      check(image.startsWith(`${SITE}/`), `${where} og:image must be absolute on ${SITE}`);
      const card = await get(local(image));
      const size = jpegSize(card.body);
      stats.cards++;
      check(card.status === 200 && card.headers.get("content-type") === "image/jpeg", `${where} card ${image} is not a JPEG (HTTP ${card.status})`);
      check(size?.width === 1200 && size?.height === 630, `${where} card is ${size?.width}×${size?.height}, expected 1200×630`);
      check(card.body.length < 300_000, `${where} card is ${(card.body.length / 1024).toFixed(0)} KB; some messaging apps skip previews over 300 KB`);
    }

    // The film: home page only, and it must match the file.
    const video = meta["og:video"]?.[0];
    if (route === "/") {
      if (check(video, `${where} missing og:video`)) {
        check(meta["og:video:secure_url"]?.[0] === video && meta["og:video:type"]?.[0] === "video/mp4", `${where} og:video tags incomplete`);
        check(meta["og:video:alt"]?.[0]?.trim(), `${where} missing og:video:alt`);
        const film = await get(local(video));
        if (check(film.status === 200, `${where} film ${video} HTTP ${film.status}`)) {
          const info = mp4Info(film.body);
          check(info.h264 && info.faststart && !info.audio, `${where} film must be silent H.264 with moov before mdat`);
          check(String(info.width) === meta["og:video:width"]?.[0] && String(info.height) === meta["og:video:height"]?.[0], `${where} og:video size ≠ file (${info.width}×${info.height})`);
          check(film.body.length < 5_000_000, `${where} film is over 5 MB`);
        }
      }
    } else {
      check(!Object.keys(meta).some((k) => k.startsWith("og:video")), `${where} og:video belongs on the home page only`);
      check(!html.includes("/videos/"), `${where} references the film`);
    }

    // One connected JSON-LD graph
    const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    if (check(ld.length === 1, `${where} expected one JSON-LD script, found ${ld.length}`)) {
      let graph = [];
      try {
        graph = JSON.parse(ld[0][1])["@graph"] ?? [];
      } catch {
        failures.push(`${where} JSON-LD does not parse`);
      }
      const ids = new Set(graph.map((n) => n["@id"]).filter(Boolean));
      const pageNode = graph.find((n) => [`${expected}#webpage`, `${expected}/#webpage`].includes(n["@id"]));
      if (check(pageNode, `${where} JSON-LD has no page node for ${canonical}`)) {
        const primary = pageNode.primaryImageOfPage?.url;
        const img = primary && (await get(local(primary)));
        check(img?.status === 200 && jpegSize(img.body), `${where} primaryImageOfPage ${primary} is not a JPEG`);
      }
      check(graph.some((n) => n["@type"] === "Person") && graph.some((n) => n["@type"] === "WebSite"), `${where} JSON-LD lacks Person or WebSite`);
      const refs = JSON.stringify(graph).matchAll(/\{"@id":"([^"]+)"\}/g);
      for (const [, ref] of refs) check(ids.has(ref), `${where} JSON-LD refers to ${ref}, which is not in the graph`);
    }

    // Ways in and out
    const links = tags(html, "a").map((a) => a.href).filter(Boolean);
    check(links.includes("#main") && /id="main"/.test(html), `${where} skip link or #main missing`);
    check(links.some((h) => h.startsWith("mailto:")), `${where} no email link`);
    check(links.some((h) => h === "/resume" || h === "/resume.pdf"), `${where} no résumé link`);
    check(tags(html, "link").some((l) => l.rel === "alternate" && l.type === "application/rss+xml"), `${where} no RSS alternate`);
    check(tags(html, "link").some((l) => l.rel === "manifest"), `${where} no manifest link`);
    for (const h of links) if (h.startsWith("/") && !h.startsWith("//")) internalLinks.add(h.split("#")[0] || "/");
    // Nothing loads from YouTube until a visitor presses play.
    check(!/<iframe\b/.test(html) && !/src="https:\/\/[^"]*(youtube|ytimg)/.test(html), `${where} loads YouTube before play`);
  }

  for (const link of internalLinks) {
    const res = await get(`${base}${link}`);
    check(res.status === 200, `link ${link}: HTTP ${res.status}`);
    stats.links++;
  }

  // ---------- résumé PDF ----------
  const pdf = await get(`${base}/resume.pdf`);
  const text = pdf.body.toString("latin1");
  if (check(pdf.status === 200 && text.startsWith("%PDF-") && text.trimEnd().endsWith("%%EOF"), "/resume.pdf missing or incomplete (npm run generate:resume)")) {
    check(pdf.headers.get("content-type") === "application/pdf", "/resume.pdf content-type");
    // The PDF is printed from /resume: every heading on that page should be in it.
    const resumeHtml = (await get(`${base}/resume`)).body.toString();
    const headings = [...resumeHtml.matchAll(/<h3>(?:<a[^>]*>)?([^<]+)/g)].map((m) => decode(m[1]).trim());
    try {
      const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "resume-")), "r.pdf");
      fs.writeFileSync(file, pdf.body);
      const pdfText = execFileSync("pdftotext", ["-layout", file, "-"]).toString().replace(/\s+/g, " ");
      const missing = headings.filter((h) => !pdfText.includes(h.replace(/\s+/g, " ")));
      check(!missing.length, `/resume.pdf is out of date (missing: ${missing.slice(0, 3).join("; ")}). Run npm run generate:resume`);
    } catch {
      warnings.push("pdftotext not found: skipped checking that /resume.pdf matches /resume");
    }
  }

  // ---------- icons and manifest ----------
  const ico = await get(`${base}/favicon.ico`);
  check(ico.status === 200 && ico.body.readUInt32LE(0) === 0x00010000, "/favicon.ico missing or not an ICO");
  const manifest = JSON.parse((await get(`${base}/manifest.webmanifest`)).body.toString() || "{}");
  check(manifest.icons?.some((i) => i.purpose === "maskable"), "manifest: no maskable icon");
  for (const icon of manifest.icons ?? []) check((await get(`${base}${icon.src}`)).status === 200, `manifest icon ${icon.src} missing`);

  // ---------- redirects ----------
  // A pattern like /work/:slug/… is tried with one real project.
  const workSlug = routes.find((r) => r.startsWith("/work/"))?.split("/")[2];
  for (const [pattern, target] of legacy) {
    const from = pattern.replace(":slug", workSlug);
    const to = target.replace(":slug", workSlug);
    const res = await get(`${base}${from}`, { redirect: "manual" });
    const location = res.headers.get("location")?.replace(base, "");
    check(res.status === 301 && location === to, `${from} should 301 to ${to} (got ${res.status} ${location ?? ""})`);
    check((await get(`${base}${to.split("#")[0]}`)).status === 200, `redirect target ${to} is missing`);
  }

  // The card renderer only answers for `npm run generate:og`; the live site serves public/og/.
  check((await get(`${base}/og/home`)).status === 404, "/og/home should be a 404 outside generate:og");

  // ---------- 404 ----------
  const missingPage = await get(`${base}/no-such-page-${Date.now()}`);
  const lost = missingPage.body.toString();
  check(missingPage.status === 404, `unknown page returned ${missingPage.status}`);
  check(lost.includes('href="/"') && lost.includes("mailto:") && lost.includes('href="/resume.pdf"'), "404 lacks a way home, email or résumé");

  // ---------- without JavaScript: the page must be readable, not covered by the intro ----------
  let chromium;
  try {
    ({ chromium } = loadPlaywright());
  } catch {
    warnings.push("Playwright not found: skipped the no-JavaScript check");
  }
  if (chromium) {
    const browser = await chromium.launch();
    const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });
    for (const route of [...routes, "/no-such-page"]) {
      await page.goto(`${base}${route}`);
      const covered = await page.evaluate(() => {
        const h1 = document.querySelector("h1");
        if (!h1) return "no <h1>";
        const r = h1.getBoundingClientRect();
        const top = document.elementFromPoint(Math.min(r.left + 10, innerWidth - 1), Math.min(r.top + r.height / 2, innerHeight - 1));
        return h1.contains(top) || top?.contains(h1) ? "" : `covered by <${top?.tagName.toLowerCase()} class="${top?.className}">`;
      });
      check(!covered, `${route} without JavaScript: heading ${covered}`);
    }
    await browser.close();
  }
} finally {
  site.stop();
}

for (const w of warnings) console.warn(`warn  ${w}`);
if (failures.length) {
  for (const f of failures) console.error(`FAIL  ${f}`);
  console.error(`\n${failures.length} problem(s).`);
  process.exit(1);
}
console.log(`All checks passed: ${stats.pages} pages, ${stats.cards} social cards, ${stats.links} internal links, ${legacy.length} redirects.`);
