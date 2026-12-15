/**
 * Handwriting for the margin notes ("Fresh ink", "New"): text laid out as single pen
 * strokes, so it can be written one stroke at a time. Letters come from a centre-line font
 * (handGlyphs.ts); accents are composed from the base letter and small pen marks, so French,
 * Spanish and Igbo write too. Scripts the font cannot write (Chinese, Urdu) return null and
 * the caller falls back to ordinary text.
 */
import { GLYPHS } from "./glyphs";

export interface Point {
  x: number;
  y: number;
}
export interface Stroke {
  points: Point[];
  length: number;
  d: string;
  /** Where this stroke starts and ends along the writing (pen travel included), in px. */
  from: number;
  to: number;
}
export interface Handwriting {
  text: string;
  strokes: Stroke[];
  /** Advance width in px; the baseline is y = 0, text rises to negative y. */
  width: number;
  /** Cap height in px, for placing the line. */
  cap: number;
  /** Total pen travel in px (strokes plus the lifts between them). */
  length: number;
}

const SAMPLES = 6;
const r1 = (n: number) => Math.round(n * 10) / 10;

/** A glyph's strokes in font units (y up). */
function glyphStrokes(d: string): Point[][] {
  const out: Point[][] = [];
  const tokens = d.match(/[MLC]|-?\d*\.?\d+/g) ?? [];
  let current: Point[] | null = null;
  let pen: Point = { x: 0, y: 0 };
  for (let i = 0; i < tokens.length; ) {
    const cmd = tokens[i++];
    const num = () => Number(tokens[i++]);
    if (cmd === "M") {
      pen = { x: num(), y: num() };
      current = [pen];
      out.push(current);
    } else if (cmd === "L") {
      pen = { x: num(), y: num() };
      current?.push(pen);
    } else if (cmd === "C") {
      const c1 = { x: num(), y: num() },
        c2 = { x: num(), y: num() },
        end = { x: num(), y: num() };
      const start = pen;
      for (let k = 1; k <= SAMPLES; k++) {
        const t = k / SAMPLES,
          u = 1 - t;
        current?.push({
          x: u * u * u * start.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * end.x,
          y: u * u * u * start.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * end.y,
        });
      }
      pen = end;
    } else break;
  }
  return out.filter((s) => s.length > 1 || (s.length === 1 && out.length === 1));
}

const dot = (x: number, y: number): Point[] => [
  { x: x - 6, y: y - 6 },
  { x: x + 6, y: y + 6 },
];
const wave = (x: number, y: number, w: number): Point[] =>
  Array.from({ length: 9 }, (_, k) => {
    const t = k / 8;
    return { x: x - w / 2 + t * w, y: y + Math.sin(t * Math.PI * 2) * 32 };
  });

/** Combining accents as pen marks above (or below) a base letter. */
const MARKS: Record<string, (cx: number, top: number) => Point[][]> = {
  "́": (cx, top) => [[{ x: cx - 10, y: top + 70 }, { x: cx + 70, y: top + 170 }]],
  "̀": (cx, top) => [[{ x: cx - 30, y: top + 170 }, { x: cx + 40, y: top + 70 }]],
  "̂": (cx, top) => [[{ x: cx - 55, y: top + 70 }, { x: cx + 15, y: top + 160 }, { x: cx + 75, y: top + 70 }]],
  "̌": (cx, top) => [[{ x: cx - 45, y: top + 160 }, { x: cx + 5, y: top + 70 }, { x: cx + 85, y: top + 160 }]],
  "̈": (cx, top) => [dot(cx - 55, top + 110), dot(cx + 75, top + 110)],
  "̇": (cx, top) => [dot(cx + 15, top + 110)],
  "̃": (cx, top) => [wave(cx + 15, top + 110, 150)],
  "̄": (cx, top) => [[{ x: cx - 60, y: top + 100 }, { x: cx + 90, y: top + 100 }]],
  "̣": (cx) => [dot(cx - 25, -110)],
  "̧": (cx) => [[{ x: cx, y: 0 }, { x: cx - 10, y: -70 }, { x: cx + 40, y: -120 }, { x: cx - 30, y: -170 }]],
};
const SUBSTITUTE: Record<string, string> = { "’": "'", "‘": "'", "…": "...", " ": " ", " ": " " };

/** One character: strokes in font units and its advance, or null if it cannot be written. */
function character(ch: string): { strokes: Point[][]; advance: number } | null {
  const sub = SUBSTITUTE[ch];
  if (sub) {
    let advance = 0;
    const strokes: Point[][] = [];
    for (const c of sub) {
      const g = character(c);
      if (!g) return null;
      strokes.push(...g.strokes.map((s) => s.map((p) => ({ x: p.x + advance, y: p.y }))));
      advance += g.advance;
    }
    return { strokes, advance };
  }
  if (ch === "≈") return { strokes: [wave(260, 300, 360), wave(260, 160, 360)], advance: 540 };
  const glyph = GLYPHS[ch];
  if (glyph) return { strokes: glyph[1] ? glyphStrokes(glyph[1]) : [], advance: glyph[0] };
  const parts = [...ch.normalize("NFD")];
  const base = parts[0] && GLYPHS[parts[0]];
  if (!base || parts.length < 2) return null;
  const strokes = base[1] ? glyphStrokes(base[1]) : [];
  const xs = strokes.flat().map((p) => p.x),
    ys = strokes.flat().map((p) => p.y);
  // Marks sit over the letter's middle, shifted with the italic slant at that height.
  const cx = xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : base[0] / 2;
  const top = ys.length ? Math.max(...ys) : 300;
  for (const mark of parts.slice(1)) {
    const make = MARKS[mark];
    if (!make) return null;
    strokes.push(...make(cx + (top - 300) * 0.12, top));
  }
  return { strokes, advance: base[0] };
}

/** True when every character can be handwritten. */
export function canWrite(text: string) {
  return [...text].every((ch) => ch === " " || character(ch) != null);
}

/**
 * Lays `text` out at `size` px (the em; capitals are about 0.65 of it). Returns null when a
 * character has no pen strokes, so the caller can use a font instead.
 */
export function layoutHand(text: string, size: number): Handwriting | null {
  const scale = size / 1000;
  const strokes: Stroke[] = [];
  let x = 0,
    travelled = 0;
  let last: Point | null = null;
  for (const ch of text) {
    const c = character(ch);
    if (!c) return null;
    for (const raw of c.strokes) {
      const points = raw.map((p) => ({ x: r1((x + p.x) * scale), y: r1(-p.y * scale) }));
      let length = 0;
      for (let k = 1; k < points.length; k++)
        length += Math.hypot(points[k]!.x - points[k - 1]!.x, points[k]!.y - points[k - 1]!.y);
      length = Math.max(length, 0.6);
      // Lifting the pen and moving to the next stroke takes a moment too.
      if (last) travelled += Math.max(1.5, Math.hypot(points[0]!.x - last.x, points[0]!.y - last.y) * 0.35);
      strokes.push({
        points,
        length,
        d: `M${points.map((p) => `${p.x} ${p.y}`).join("L")}`,
        from: travelled,
        to: travelled + length,
      });
      travelled += length;
      last = points[points.length - 1]!;
    }
    x += c.advance;
  }
  return { text, strokes, width: r1(x * scale), cap: r1(650 * scale), length: travelled };
}

/** How much of each stroke is drawn, and where the pen is, after `distance` px of writing. */
export function penAt(writing: Handwriting, distance: number) {
  const drawn = writing.strokes.map((s) => (distance >= s.to ? 1 : Math.max(0, Math.min(1, (distance - s.from) / s.length))));
  let pen: Point = writing.strokes[0]?.points[0] ?? { x: 0, y: 0 };
  let down = false;
  for (let i = 0; i < writing.strokes.length; i++) {
    const s = writing.strokes[i]!;
    if (distance < s.from) {
      // Between strokes: the pen travels in the air toward the next one.
      const prev = writing.strokes[i - 1];
      if (prev) {
        const a = prev.points[prev.points.length - 1]!,
          b = s.points[0]!;
        const t = Math.max(0, Math.min(1, (distance - prev.to) / Math.max(0.001, s.from - prev.to)));
        pen = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * 2 };
      }
      break;
    }
    if (distance <= s.to) {
      let left = distance - s.from;
      pen = s.points[0]!;
      for (let k = 1; k < s.points.length; k++) {
        const a = s.points[k - 1]!,
          b = s.points[k]!;
        const l = Math.hypot(b.x - a.x, b.y - a.y);
        if (left <= l) {
          const t = l ? left / l : 0;
          pen = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
          break;
        }
        left -= l;
        pen = b;
      }
      down = true;
      break;
    }
    pen = s.points[s.points.length - 1]!;
  }
  return { drawn, pen, down, done: distance >= writing.length };
}
