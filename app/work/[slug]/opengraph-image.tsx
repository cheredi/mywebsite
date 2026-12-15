import { OG_CONTENT_TYPE, OG_SIZE, renderProjectOg } from "@/lib/og";
import { projects } from "@/content/projects";
import { PERSON } from "@/content/site";

export const alt = `A project by ${PERSON.name}, Product & AI Builder in Toronto`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export default async function Image({ params }: Props) {
  const { slug } = await params;
  const index = projects.findIndex((p) => p.slug === slug);
  const project = projects[index];
  return renderProjectOg({
    slug,
    title: project?.title ?? "",
    eyebrow: (project?.badge ? `${project.badge} project` : "Featured project").toUpperCase(),
    index: index + 1,
  });
}
