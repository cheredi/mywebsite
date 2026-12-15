"use client";

import Image from "next/image";
import { PROJECT_MEDIA } from "@/content/media";
import type { Dict } from "@/content/i18n";
import type { Project } from "@/content/types";

const ALT: Record<string, keyof Dict["alt"]> = { "shipping-setup-assistant": "shipping", "ona-assistive-ai": "ona", privacylens: "privacylens" };

/** The visual each project shows: her screenshot, or a drawn stand-in (RAG, anomaly detection). */
export default function ProjectVisual({ project, t }: { project: Project; t: Dict }) {
  const media = PROJECT_MEDIA[project.slug];
  if (media) {
    const alt = ALT[project.slug] ? t.alt[ALT[project.slug]] : media.alt;
    return (
      <figure className="card__shot">
        <Image src={media.src} width={media.width} height={media.height} alt={alt} sizes="(max-width: 1024px) 90vw, 640px" />
        <figcaption className="a11y-caption" style={{ padding: "8px 12px" }}>
          {t.ui.image} {alt}
        </figcaption>
      </figure>
    );
  }
  if (project.slug === "rag-interview-prep") {
    // A question and rubric line from her Interview Arcade (ML Engineer track).
    const q = t.arcade.data.ml_engineer[0];
    return (
      <div className="qa" aria-hidden="true">
        <div className="qa__bubble">
          <span className="mono">{t.arcade.question}</span>
          {q.question}
        </div>
        <div className="qa__bubble qa__bubble--me">{q.rubric[0]}</div>
        <div className="qa__bubble">
          <span className="mono">{t.arcade.rubric}</span>
          {q.rubric[1]}
        </div>
      </div>
    );
  }
  return (
    <div className="frames" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <span key={i} className={i === 6 ? "hot" : undefined} />
      ))}
    </div>
  );
}
