"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { layoutHand } from "@/lib/hand";
import { gsap, reducedMotion } from "@/lib/motion";
import { usePrefs } from "@/components/prefs/Prefs";

const SIZE = 26; // the pen's em, in px
const SPEED = 170; // px of ink per second
const STORE = "ta-notes";

/**
 * Recent: published or added within the last two calendar months, judged on the
 * visitor's clock (pages are cached, so the build date says nothing).
 */
export function isFresh(date: string | undefined, now = new Date()) {
  if (!date) return false;
  const at = new Date(date);
  if (Number.isNaN(at.getTime()) || at.getTime() > now.getTime() + 86_400_000) return false;
  const until = new Date(at);
  until.setMonth(until.getMonth() + 2);
  return now < until;
}

function written(): string[] {
  try {
    return JSON.parse(sessionStorage.getItem(STORE) ?? "[]");
  } catch {
    return [];
  }
}

function remember(id: string) {
  try {
    sessionStorage.setItem(STORE, JSON.stringify([...new Set([...written(), id])]));
  } catch {
    /* storage unavailable: the note is simply written again next page */
  }
}

/**
 * A margin note in her accent colour, written stroke by stroke with a single-line
 * pen the first time it scrolls into view this visit ("Fresh ink" beside a new
 * Substack post, "New" beside a new project), then simply there. Scripts the pen
 * can't write (Hindi, Chinese) and accessibility mode get the italic serif instead.
 */
export default function FreshNote({ date, kind, id }: { date?: string; kind: "post" | "project"; id: string }) {
  const { dict: t, a11y } = usePrefs();
  const [show, setShow] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  const text = kind === "post" ? t.ui.freshInk : t.ui.newWork;
  const hand = useMemo(() => (a11y ? null : layoutHand(text, SIZE)), [text, a11y]);

  // Freshness depends on today's date, so it is decided in the browser.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only decision (visitor's clock).
    setShow(isFresh(date));
  }, [date]);

  useEffect(() => {
    const el = root.current;
    if (!show || !el) return undefined;
    const key = `${kind}:${id}`;
    const ink = el.querySelectorAll<SVGPathElement | HTMLElement>("[data-ink]");
    if (reducedMotion() || written().includes(key)) {
      el.dataset.state = "done";
      return undefined;
    }

    let tl: gsap.core.Timeline | null = null;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        el.dataset.state = "writing";
        tl = gsap.timeline({ delay: 0.35, onComplete: () => remember(key) });
        if (hand) {
          ink.forEach((path, i) => {
            const stroke = i < hand.strokes.length ? hand.strokes[i] : null;
            const length = (path as SVGPathElement).getTotalLength();
            gsap.set(path, { strokeDasharray: length + 1, strokeDashoffset: length + 1 });
            const start = stroke ? stroke.from / SPEED : hand.length / SPEED + 0.1;
            tl!.to(path, { strokeDashoffset: 0, duration: Math.max(0.04, length / SPEED), ease: "none" }, start);
          });
        } else {
          tl.fromTo(ink, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.9, ease: "power2.out" });
        }
      },
      { threshold: 0.8 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      tl?.kill();
    };
  }, [show, hand, kind, id]);

  if (!show) return null;

  const w = hand?.width ?? 0;
  return (
    <span ref={root} className={`note${hand ? "" : " note--text"}`} data-state="waiting">
      <span className="sr-only">({text})</span>
      {hand ? (
        <svg width={w + 8} height={SIZE * 1.2} viewBox={`-4 ${-SIZE * 0.86} ${w + 8} ${SIZE * 1.2}`} aria-hidden="true" focusable="false">
          {hand.strokes.map((s, i) => (
            <path key={i} d={s.d} data-ink="" />
          ))}
          {/* A quick underline swash, the last stroke of the pen. */}
          <path d={`M${-2} ${SIZE * 0.2} C ${w * 0.3} ${SIZE * 0.1}, ${w * 0.7} ${SIZE * 0.26}, ${w + 2} ${SIZE * 0.12}`} data-ink="" />
        </svg>
      ) : (
        <span aria-hidden="true" data-ink="">
          {text}
        </span>
      )}
    </span>
  );
}
