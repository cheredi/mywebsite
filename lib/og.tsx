import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import type { ReactNode } from "react";
import { ARCADE_EN } from "@/content/arcade";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/jpeg";

/**
 * Satori renders PNG; a card with her portrait comes out near 380 KB, and some
 * messaging apps skip previews over 300 KB. Re-encode as a high-quality JPEG
 * (full chroma, so small type stays crisp). Cards are prerendered at build time.
 */
async function asJpeg(image: ImageResponse) {
  const jpeg = await sharp(Buffer.from(await image.arrayBuffer()))
    .jpeg({ quality: 86, chromaSubsampling: "4:4:4", progressive: true, mozjpeg: true })
    .toBuffer();
  return new Response(new Uint8Array(jpeg), { headers: { "Content-Type": OG_CONTENT_TYPE } });
}

const C = { cream: "#f1ece4", paper: "#f8f5f0", ink: "#121010", ink2: "#2a2423", muted: "#776d68", berry: "#6b1934", dark: "#221e1d", onDarkMuted: "rgba(241,236,228,0.6)" };

// Cards are prerendered at build time, so these reads never run in a deployed
// function: keep the tracer from pulling the whole project into its bundle.
const file = (...p: string[]) => readFile(join(/* turbopackIgnore: true */ process.cwd(), ...p));
const dataUrl = (buf: Buffer, type: string) => `data:${type};base64,${buf.toString("base64")}`;

async function fonts() {
  const [inter, serif, mono] = await Promise.all([
    file("node_modules/@fontsource/inter/files/inter-latin-600-normal.woff"),
    file("node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff"),
    file("node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff"),
  ]);
  return [
    { name: "Inter", data: inter, weight: 600 as const, style: "normal" as const },
    { name: "Serif", data: serif, weight: 400 as const, style: "italic" as const },
    { name: "Mono", data: mono, weight: 500 as const, style: "normal" as const },
  ];
}

const Mono = ({ children, color = C.muted }: { children: ReactNode; color?: string }) => (
  <div style={{ display: "flex", fontFamily: "Mono", fontSize: 18, letterSpacing: 2, color }}>{children}</div>
);

/**
 * Home and resume card: cream page, an italic serif word ("Hello", "Resume"),
 * her name, and the berry panel with her portrait.
 */
export async function renderOg({ script, eyebrow, title, subtitle }: { script: string; eyebrow: string; title: string; subtitle: string }) {
  const portrait = dataUrl(await file("assets/og-portrait.png"), "image/png");

  const image = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: C.cream, color: C.ink, fontFamily: "Inter" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 0 52px 64px", width: 760 }}>
          <Mono>{eyebrow}</Mono>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontFamily: "Serif", fontStyle: "italic", fontSize: 110, color: C.berry, lineHeight: 0.9 }}>{script}</div>
            <div style={{ marginTop: 18, fontSize: title.length > 24 ? 52 : 72, letterSpacing: -3, lineHeight: 1, textTransform: "uppercase" }}>{title}</div>
            <div style={{ marginTop: 20, fontSize: 26, lineHeight: 1.3, color: C.ink2, maxWidth: 640 }}>{subtitle}</div>
          </div>
          <Mono color={C.ink}>TATYANAAMUGO.COM</Mono>
        </div>
        <div style={{ display: "flex", flex: 1, margin: "28px 28px 0 0", borderRadius: 8, background: C.berry, alignItems: "flex-end", justifyContent: "center", overflow: "hidden" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Satori renders plain <img>. */}
          <img src={portrait} alt="" height={580} style={{ height: 580 }} />
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await fonts() }
  );
  return asJpeg(image);
}

/** The same visual each project card shows on the home page, redrawn for Satori. */
async function projectVisual(slug: string): Promise<ReactNode> {
  const shots: Record<string, string> = { "shipping-setup-assistant": "shipping", "ona-assistive-ai": "ona", privacylens: "privacylens" };
  if (shots[slug]) {
    const src = dataUrl(await file("assets/og", `${shots[slug]}.jpg`), "image/jpeg");
    return (
      <div style={{ display: "flex", width: 452, borderRadius: 10, overflow: "hidden", boxShadow: "0 24px 60px rgba(0,0,0,0.35)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- Satori renders plain <img>. */}
        <img src={src} alt="" width={452} style={{ width: 452 }} />
      </div>
    );
  }
  if (slug === "rag-interview-prep") {
    // A question and rubric line from her Interview Arcade (ML Engineer track).
    const q = ARCADE_EN.ml_engineer[0];
    const bubble = { display: "flex", flexDirection: "column" as const, padding: "18px 20px", borderRadius: 16, background: C.dark, color: C.cream, fontSize: 19, lineHeight: 1.4 };
    const label = { fontFamily: "Mono", fontSize: 12, letterSpacing: 1.5, color: C.onDarkMuted, marginBottom: 8 };
    return (
      <div style={{ display: "flex", flexDirection: "column", width: 420, gap: 14 }}>
        <div style={bubble}>
          <div style={label}>QUESTION</div>
          <div>{q.question}</div>
        </div>
        <div style={{ ...bubble, alignSelf: "flex-end", maxWidth: 330, background: "#4c0f24", border: "1px solid rgba(241,236,228,0.25)" }}>{q.rubric[0]}</div>
        <div style={bubble}>
          <div style={label}>IDEAL RUBRIC</div>
          <div>{q.rubric[1]}</div>
        </div>
      </div>
    );
  }
  // Anomaly detection: a strip of frames with one flagged.
  return (
    <div style={{ display: "flex", flexWrap: "wrap", width: 436, gap: 12 }}>
      {Array.from({ length: 12 }, (_, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            width: 100,
            height: 75,
            borderRadius: 8,
            background: "linear-gradient(135deg, #e7d9d3, #d8c5be)",
            alignItems: "center",
            justifyContent: "center",
            ...(i === 6 ? { border: `3px solid ${C.cream}` } : {}),
          }}
        >
          {i === 6 ? <div style={{ width: 46, height: 34, borderRadius: 30, background: "radial-gradient(circle, rgba(200,30,60,0.9), rgba(240,160,60,0.5) 55%, rgba(240,160,60,0) 75%)" }} /> : null}
        </div>
      ))}
    </div>
  );
}

/** Project card: the project's own title is the headline, her name signs it. */
export async function renderProjectOg({ slug, title, eyebrow, index }: { slug: string; title: string; eyebrow: string; index: number }) {
  const size = title.length > 48 ? 50 : title.length > 30 ? 58 : 68;
  const image = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: C.cream, color: C.ink, fontFamily: "Inter" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 40px 52px 64px", width: 640 }}>
          <Mono>{`(${String(index).padStart(2, "0")}) ${eyebrow}`}</Mono>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: size, letterSpacing: -2, lineHeight: 1.02 }}>{title}</div>
            <div style={{ display: "flex", alignItems: "baseline", marginTop: 26, fontSize: 24, color: C.ink2 }}>
              <span style={{ fontFamily: "Serif", fontStyle: "italic", fontSize: 34, color: C.berry, marginRight: 12 }}>by</span>
              Tatyana Amugo · Product &amp; AI Builder
            </div>
          </div>
          <Mono color={C.ink}>TATYANAAMUGO.COM/WORK</Mono>
        </div>
        <div style={{ display: "flex", flex: 1, margin: "28px 28px 28px 0", borderRadius: 8, background: C.berry, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
          {await projectVisual(slug)}
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await fonts() }
  );
  return asJpeg(image);
}
