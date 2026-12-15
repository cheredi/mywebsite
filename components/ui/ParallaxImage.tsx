"use client";

import Image from "next/image";
import { useRef, useState, type MouseEvent } from "react";
import { usePrefs } from "@/components/prefs/Prefs";
import { EASE, gsap, reducedMotion, useGSAP } from "@/lib/motion";

type Video = { id: string; href: string; label: string };

/**
 * Image that wipes in from the bottom and drifts slightly as you scroll.
 * With `video`, it is also the poster for a YouTube demo: nothing is requested
 * from YouTube until the visitor presses play (then youtube-nocookie.com, in
 * the site's language). Without JavaScript the poster links to the video.
 */
export default function ParallaxImage({ src, width, height, alt, video }: { src: string; width: number; height: number; alt: string; video?: Video }) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [playing, setPlaying] = useState(false);
  const { lang } = usePrefs();

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || reducedMotion()) return;
      const img = el.querySelector("img");
      gsap.fromTo(el, { clipPath: "inset(30% 6% 0% 6% round 20px)" }, { clipPath: "inset(0% 0% 0% 0% round 20px)", duration: 1.6, ease: EASE, delay: 0.2 });
      gsap.fromTo(img, { scale: 1.15 }, { scale: 1, duration: 1.8, ease: EASE, delay: 0.2 });
      gsap.to(img, { yPercent: 8, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true } });
    },
    { scope: ref }
  );

  const play = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    setPlaying(true);
    requestAnimationFrame(() => frame.current?.focus());
  };

  return (
    <div ref={ref} className={`ph__media${video ? " ph__media--video" : ""}`}>
      <Image src={src} width={width} height={height} alt={alt} priority sizes="(max-width: 1400px) 94vw, 1360px" />
      {video && !playing ? (
        <a className="video__poster" href={video.href} target="_blank" rel="noopener noreferrer" onClick={play}>
          <span className="video__play" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
            </svg>
          </span>
          <span className="mono video__label">{video.label}</span>
        </a>
      ) : null}
      {video && playing ? (
        <iframe
          ref={frame}
          className="video__frame"
          src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0&playsinline=1&hl=${lang}&cc_lang_pref=${lang}`}
          title={video.label}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : null}
    </div>
  );
}
