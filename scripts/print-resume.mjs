// Prints /resume to public/resume.pdf with the site's own print stylesheet.
// Run after `npm run build`: npm run generate:resume
// Rerun whenever experience, projects, education or skills change; `npm run verify`
// fails if the PDF is missing, broken, or older than the copy it was printed from.

import fs from "node:fs";
import path from "node:path";
import { loadPlaywright, root, startSite } from "./lib/site.mjs";

const out = path.join(root, "public/resume.pdf");
const { chromium } = loadPlaywright();
const site = await startSite();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  // Saved preferences would change the language or turn on accessibility mode: start clean,
  // in English, light theme, with the intro already seen.
  await page.addInitScript(() => {
    sessionStorage.setItem("ta-intro", "1");
    localStorage.setItem("ta-theme", "light");
  });
  await page.emulateMedia({ media: "print", colorScheme: "light", reducedMotion: "reduce" });
  await page.goto(`${site.url}/resume`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const pdf = await page.pdf({
    format: "Letter",
    printBackground: false,
    margin: { top: "0.6in", bottom: "0.6in", left: "0.6in", right: "0.6in" },
    tagged: true,
    outline: true,
  });
  fs.writeFileSync(out, pdf);
  console.log(`Wrote ${path.relative(root, out)} (${(pdf.length / 1024).toFixed(0)} KB)`);
} finally {
  await browser.close();
  site.stop();
}
