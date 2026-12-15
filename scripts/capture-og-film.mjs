// Records the home page's link-preview film (public/videos/hello.mp4) from the
// real intro: the "Hello" type specimen, the berry slit opening onto her
// portrait, the curtain sliding into the hero, then her name.
//
// Run after `npm run build`: npm run capture:film   (needs Playwright and ffmpeg)
//
// The page runs on Playwright's fake clock and is advanced exactly one frame
// between screenshots, so every frame is rendered (no dropped frames) and the
// result is the same on every machine. Toronto time is fixed at 12:15.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { loadPlaywright, root, startSite } from "./lib/site.mjs";

const FPS = 24;
const SECONDS = 10;
const WIDTH = 1280;
const HEIGHT = 720;
const out = path.join(root, "public/videos/hello.mp4");

const frames = fs.mkdtempSync(path.join(os.tmpdir(), "og-film-"));
const { chromium } = loadPlaywright();
const site = await startSite();
const browser = await chromium.launch();
try {
  const context = await browser.newContext({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 1,
    colorScheme: "light",
    reducedMotion: "no-preference",
    locale: "en-CA",
    timezoneId: "America/Toronto",
  });
  const page = await context.newPage();
  // A first visit, in English and light theme: the full intro plays.
  await page.clock.install({ time: new Date("2026-12-15T12:15:00-05:00") });
  await page.clock.pauseAt(new Date("2026-12-15T12:15:00-05:00"));
  await page.goto(site.url, { waitUntil: "load" });
  // Fonts and the eagerly loaded images (her portrait). Lazy images below the fold never
  // load in a 720 px viewport, and decode() would wait for them forever.
  await page.evaluate(() =>
    Promise.all([document.fonts.ready, ...[...document.images].filter((img) => img.loading !== "lazy").map((img) => img.decode().catch(() => {}))])
  );

  // Let React hydrate (on the fake clock) until the intro has started.
  for (let i = 0; i < 400; i++) {
    if (await page.evaluate(() => document.documentElement.classList.contains("is-loading"))) break;
    await page.clock.runFor(10);
    if (i === 399) throw new Error("The intro never started (is it disabled for this visit?)");
  }

  const total = FPS * SECONDS;
  for (let i = 0; i < total; i++) {
    await page.screenshot({ path: path.join(frames, `${String(i).padStart(4, "0")}.png`) });
    await page.clock.runFor(1000 / FPS);
  }

  fs.mkdirSync(path.dirname(out), { recursive: true });
  // Silent, single-track H.264 with the movie header first (faststart), which
  // link-preview services fetch and play without waiting for the whole file.
  execFileSync(
    "ffmpeg",
    ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(frames, "%04d.png"),
      "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-profile:v", "high", "-pix_fmt", "yuv420p",
      "-movflags", "+faststart", "-an", out],
    { stdio: "inherit" }
  );
  console.log(`Wrote ${path.relative(root, out)} (${(fs.statSync(out).size / 1024).toFixed(0)} KB, ${SECONDS}s at ${FPS} fps)`);
} finally {
  await browser.close();
  site.stop();
  fs.rmSync(frames, { recursive: true, force: true });
}
