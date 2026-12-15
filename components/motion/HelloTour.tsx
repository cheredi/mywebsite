"use client";

import { useEffect, useRef, useState } from "react";
import { DICTS, LANGS } from "@/content/i18n";
import { usePrefs } from "@/components/prefs/Prefs";
import { gsap, reducedMotion } from "@/lib/motion";

/** Fired by the nav monogram (components/layout/Nav.tsx) with the tap count. */
export const MONOGRAM_EVENT = "ta:monogram";

const STEP = 0.62; // seconds per greeting

/**
 * Five quick taps on the monogram: a small type-specimen card drops from the nav
 * and says hello in each of the site's languages, ending on the visitor's own.
 * Decorative only (the same words are in the language menu).
 */
export default function HelloTour() {
  const { lang } = usePrefs();
  const [running, setRunning] = useState(false);
  const [index, setIndex] = useState(0);
  const card = useRef<HTMLDivElement>(null);
  // Start after the current language and come back round to it.
  const order = [...LANGS.slice(LANGS.indexOf(lang) + 1), ...LANGS.slice(0, LANGS.indexOf(lang) + 1)];

  useEffect(() => {
    const onTap = (e: Event) => {
      if ((e as CustomEvent<number>).detail === 5) {
        setIndex(0);
        setRunning(true);
      }
    };
    window.addEventListener(MONOGRAM_EVENT, onTap);
    return () => window.removeEventListener(MONOGRAM_EVENT, onTap);
  }, []);

  useEffect(() => {
    if (!running || !card.current) return undefined;
    const still = reducedMotion();
    const el = card.current;
    const tl = gsap.timeline({ onComplete: () => setRunning(false) });
    tl.fromTo(el, { autoAlpha: 0, y: still ? 0 : -16 }, { autoAlpha: 1, y: 0, duration: still ? 0.01 : 0.5, ease: "power3.out" });
    order.forEach((_, i) => {
      tl.call(() => setIndex(i), [], 0.15 + i * STEP);
    });
    tl.to(el, { autoAlpha: 0, y: still ? 0 : -10, duration: still ? 0.01 : 0.45, ease: "power2.in" }, 0.15 + order.length * STEP + 0.5);
    return () => {
      tl.kill();
    };
    // order is derived from lang; re-running on lang change mid-tour isn't wanted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  // Each word rises into its line, like the intro specimen.
  useEffect(() => {
    if (!running || reducedMotion()) return;
    const word = card.current?.querySelector(".hello-tour__word");
    if (word) gsap.fromTo(word, { yPercent: 110 }, { yPercent: 0, duration: 0.45, ease: "power3.out" });
  }, [index, running]);

  if (!running) return null;
  const code = order[index];
  const d = DICTS[code];
  return (
    <div ref={card} className="hello-tour" aria-hidden="true">
      <span className="mono hello-tour__count">
        {String(index + 1).padStart(2, "0")} / {String(order.length).padStart(2, "0")}
      </span>
      <span className="hello-tour__line">
        <span className="hello-tour__word" lang={d.htmlLang}>
          {d.hero.hello}
        </span>
      </span>
      <span className="mono hello-tour__lang">{d.nativeName}</span>
    </div>
  );
}
