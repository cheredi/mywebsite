// Builds every icon from the TCA monogram: cream on berry, the same pairing as
// the hero panel. The source is an alpha mask of her original logo
// (assets/monogram-mask.png), so the colours live here, not in the artwork.
//
// Run with: npm run generate:favicons
//
// Outputs:
//   app/icon.png                       512, rounded berry badge (Next.js <link rel="icon">)
//   app/apple-icon.png                 180, full-bleed square (iOS rounds it itself)
//   public/favicon-16x16.png, -32x32   small rounded badges
//   app/favicon.ico                    16, 32 and 48 px frames for old browsers and crawlers
//   public/icons/icon-192.png, -512    manifest icons
//   public/icons/maskable-512.png      manifest icon with the mark inside the 80% safe zone

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import pngToIco from "png-to-ico";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const MASK = path.join(root, "assets", "monogram-mask.png");
const BERRY = "#6b1934";
const CREAM = { r: 241, g: 236, b: 228 };

/** The cream mark, scaled to fit inside `box` × `box`. */
async function mark(box) {
  const alpha = await sharp(MASK).resize(box, box, { fit: "inside" }).extractChannel(0).raw().toBuffer({ resolveWithObject: true });
  const { width, height } = alpha.info;
  return sharp({ create: { width, height, channels: 3, background: CREAM } })
    .joinChannel(alpha.data, { raw: { width, height, channels: 1 } })
    .png()
    .toBuffer();
}

/** A berry square (optionally rounded) with the mark centred, using `fill` of its width. */
async function icon(size, { fill, radius = 0 }) {
  const shape = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius * size}" fill="${BERRY}"/></svg>`
  );
  const m = await mark(Math.round(size * fill));
  return sharp(shape).composite([{ input: m, gravity: "centre" }]).png().toBuffer();
}

async function write(file, buffer) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, buffer);
  console.log(`Wrote ${path.relative(root, file)}`);
}

async function main() {
  if (!fs.existsSync(MASK)) throw new Error(`Monogram mask not found at ${MASK}`);

  const badge = (size) => icon(size, { fill: 0.68, radius: 0.22 });
  await write(path.join(root, "app/icon.png"), await badge(512));
  await write(path.join(root, "app/apple-icon.png"), await icon(180, { fill: 0.64 }));
  // Small sizes get a larger mark: detail is lost below 32 px anyway.
  const small = { 16: await icon(16, { fill: 0.82, radius: 0.18 }), 32: await icon(32, { fill: 0.78, radius: 0.2 }), 48: await icon(48, { fill: 0.74, radius: 0.2 }) };
  await write(path.join(root, "public/favicon-16x16.png"), small[16]);
  await write(path.join(root, "public/favicon-32x32.png"), small[32]);
  await write(path.join(root, "app/favicon.ico"), await pngToIco([small[16], small[32], small[48]]));
  await write(path.join(root, "public/icons/icon-192.png"), await badge(192));
  await write(path.join(root, "public/icons/icon-512.png"), await badge(512));
  // Maskable: launchers crop to any shape inside the central 80% circle.
  await write(path.join(root, "public/icons/maskable-512.png"), await icon(512, { fill: 0.5 }));
}

main().catch((error) => {
  console.error("Failed to generate favicons:", error);
  process.exit(1);
});
