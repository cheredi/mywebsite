"use client";

import TLink from "@/components/motion/TLink";
import Arrow from "@/components/ui/Arrow";
import { useDict } from "@/components/prefs/Prefs";
import { PERSON } from "@/content/site";

// Plain links throughout, so a visitor without JavaScript still has a way home,
// a way to reach her and her résumé.
export default function NotFound() {
  const t = useDict();
  return (
    <section className="lost">
      <div>
        <p className="mono" style={{ color: "var(--muted)" }}>
          (404)
        </p>
        <h1>
          {t.hero.hello} <span className="serif">👋🏾</span>
        </h1>
        <p className="lost__note">{t.ui.notFound}</p>
        <TLink href="/" className="btn btn--ink">
          {t.ui.home}
          <span className="btn__icon">
            <Arrow />
          </span>
        </TLink>
        <p className="lost__links mono">
          <a className="u-link" href={`mailto:${PERSON.email}`}>
            {PERSON.email}
          </a>
          <a className="u-link" href="/resume.pdf">
            {t.nav.resume} (PDF)
          </a>
        </p>
      </div>
    </section>
  );
}
