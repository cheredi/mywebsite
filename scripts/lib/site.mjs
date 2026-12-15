// Shared by the capture scripts: serve the production build and load Playwright.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

/** Playwright isn't a project dependency (it ships its own browsers); use the copy on this machine. */
export function loadPlaywright() {
  try {
    return createRequire(import.meta.url)("playwright");
  } catch {
    throw new Error("Playwright is not installed. Run `npm i -g playwright && npx playwright install chromium`, then try again.");
  }
}

/**
 * Serve the last `npm run build` with `next start`, or use SITE_URL if it is set
 * (for example a dev server you already have running).
 */
export async function startSite(port = 3123) {
  if (process.env.SITE_URL) return { url: process.env.SITE_URL.replace(/\/$/, ""), stop: () => {} };
  const child = spawn(path.join(root, "node_modules/.bin/next"), ["start", "-p", String(port)], { cwd: root, stdio: ["ignore", "ignore", "inherit"] });
  const url = `http://localhost:${port}`;
  for (let i = 0; i < 120; i++) {
    if (child.exitCode !== null) throw new Error("`next start` exited. Run `npm run build` first.");
    try {
      if ((await fetch(url)).ok) return { url, stop: () => child.kill() };
    } catch {
      /* not listening yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  child.kill();
  throw new Error(`The site did not start on ${url}`);
}
