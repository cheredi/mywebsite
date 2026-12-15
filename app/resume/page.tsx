import type { Metadata } from "next";
import { HERO, PERSON } from "@/content/site";
import { JsonLd, PERSON_ID, breadcrumbs, pageMetadata, personSchema, webPage, websiteSchema } from "@/lib/seo";
import ResumeView from "@/components/pages/ResumeView";

const description = `${PERSON.name} — ${HERO.summary} Experience, projects, education and skills.`;

export const metadata: Metadata = pageMetadata({ path: "/resume", title: "Resume", description, type: "profile" });

export default function ResumePage() {
  return (
    <>
      <JsonLd
        data={[
          webPage({ path: "/resume", name: `Resume — ${PERSON.name}`, description, type: "ProfilePage", mainEntity: PERSON_ID, breadcrumb: true }),
          breadcrumbs("/resume", [
            { name: "Home", path: "/" },
            { name: "Resume", path: "/resume" },
          ]),
          personSchema,
          websiteSchema,
        ]}
      />
      <ResumeView />
    </>
  );
}
