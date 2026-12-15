import { OG_CONTENT_TYPE, OG_SIZE, renderOg } from "@/lib/og";
import { HERO, PERSON } from "@/content/site";

export const alt = `${PERSON.name} — Product & AI Builder in Toronto`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return renderOg({ script: HERO.hello, eyebrow: HERO.kicker, title: PERSON.name, subtitle: HERO.summary });
}
