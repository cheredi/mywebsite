import { projects } from "@/content/projects";
import { HERO, PERSON } from "@/content/site";

// Draws the social cards for `npm run generate:og`, which saves them to public/og/.
// The live site serves those files, so this route only answers when the script
// starts the server with OG_RENDER=1, and is a 404 everywhere else. lib/og is
// imported only then: sharp's native module fails to load in Netlify's function.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ card: string[] }> };

export async function GET(_req: Request, { params }: Props) {
  const notFound = new Response("Not found", { status: 404 });
  if (process.env.OG_RENDER !== "1") return notFound;
  const { renderOg, renderProjectOg } = await import("@/lib/og");
  const [kind, slug] = (await params).card;
  if (kind === "home") return renderOg({ script: HERO.hello, eyebrow: HERO.kicker, title: PERSON.name, subtitle: HERO.summary });
  if (kind === "resume") return renderOg({ script: "Resume", eyebrow: HERO.kicker, title: PERSON.name, subtitle: HERO.summary });
  const index = projects.findIndex((p) => p.slug === slug);
  if (kind !== "work" || index < 0) return notFound;
  const project = projects[index];
  return renderProjectOg({
    slug: project.slug,
    title: project.title,
    eyebrow: (project.badge ? `${project.badge} project` : "Featured project").toUpperCase(),
    index: index + 1,
  });
}
