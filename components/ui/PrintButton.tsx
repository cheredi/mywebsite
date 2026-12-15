import Arrow from "@/components/ui/Arrow";

/**
 * The résumé as a real PDF (public/resume.pdf, printed from /resume by
 * `npm run generate:resume`), so it works without JavaScript and can be forwarded.
 */
export default function PrintButton({ label = "Download PDF" }: { label?: string }) {
  return (
    <a className="btn btn--ink no-print" href="/resume.pdf" download="Tatyana-Amugo-Resume.pdf">
      {label}
      <span className="btn__icon">
        <Arrow dir="down" />
      </span>
    </a>
  );
}
