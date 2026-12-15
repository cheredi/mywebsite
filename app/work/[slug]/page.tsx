import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { projects } from "@/content/projects";
import { PROJECT_MEDIA } from "@/content/media";
import { PERSON } from "@/content/site";
import { JsonLd, PERSON_ID, absolute, breadcrumbs, ogImagePath, pageMetadata, personSchema, webPage, websiteSchema, youtubeId } from "@/lib/seo";
import ProjectView from "@/components/pages/ProjectView";

export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

type Props = { params: Promise<{ slug: string }> };

const find = (slug: string) => projects.find((p) => p.slug === slug);

const summary = (text: string) => (text.length > 160 ? `${text.slice(0, 157).trimEnd()}…` : text);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = find((await params).slug);
  if (!project) return {};
  return pageMetadata({ path: `/work/${project.slug}`, title: project.title, description: summary(project.description), type: "article" });
}

export default async function ProjectPage({ params }: Props) {
  const project = find((await params).slug);
  if (!project) notFound();
  const path = `/work/${project.slug}`;
  const url = absolute(path);
  const media = PROJECT_MEDIA[project.slug];
  // Demo videos she links to (YouTube): described so search can show them with the project.
  const videos = (project.links ?? [])
    .map((link) => ({ link, id: youtubeId(link.href) }))
    .filter((v): v is { link: (typeof v)["link"]; id: string } => Boolean(v.id))
    .map(({ link, id }) => ({
      "@type": "VideoObject",
      name: `${project.title} — ${link.label}`,
      description: project.description,
      thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
      url: link.href,
      author: { "@id": PERSON_ID },
    }));

  return (
    <>
      <JsonLd
        data={[
          webPage({ path, name: `${project.title} — ${PERSON.name}`, description: summary(project.description), type: "ItemPage", mainEntity: `${url}#work`, breadcrumb: true }),
          {
            "@type": "CreativeWork",
            "@id": `${url}#work`,
            name: project.title,
            description: project.description,
            url,
            author: { "@id": PERSON_ID },
            creator: { "@id": PERSON_ID },
            keywords: project.tags.join(", "),
            image: absolute(media ? media.src : ogImagePath(path)),
            ...(videos.length ? { video: videos } : {}),
            ...(project.links?.length ? { sameAs: project.links.filter((l) => !youtubeId(l.href)).map((l) => l.href) } : {}),
          },
          breadcrumbs(path, [
            { name: "Home", path: "/" },
            { name: "Featured Projects", path: "/#projects" },
            { name: project.title, path },
          ]),
          personSchema,
          websiteSchema,
        ]}
      />
      <ProjectView slug={project.slug} />
    </>
  );
}
