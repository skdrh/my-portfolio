import {FAQS} from "@/data/about";
import type {Project} from "@/data/projects";
import {LINKS, SITE} from "@/data/site";

const PERSON = `${SITE.url}/#person`;
const ORG = `${LINKS.company}/#organization`;
const graph = (...nodes: object[]) => ({"@context": "https://schema.org", "@graph": nodes});

/** dragondevs.co names its founder by PERSON, so change the two together. */
export const homeSchema = graph(
    {
        "@type": "Person",
        "@id": PERSON,
        name: SITE.name,
        alternateName: [SITE.handle, "skdrh_", `${SITE.name} (${SITE.handle})`],
        url: SITE.url,
        image: [`${SITE.url}${SITE.portrait}`, `${SITE.url}/skdrh.jpg`],
        jobTitle: ["Software Architect", "Product Builder", "Founder"],
        description: SITE.description,
        email: `mailto:${SITE.email}`,
        sameAs: [LINKS.x, LINKS.linkedin, LINKS.github],
        worksFor: {"@type": "Organization", "@id": ORG, name: "dragondevs", url: LINKS.company},
        knowsLanguage: ["en", "ur"],
    },
    {
        "@type": "WebSite",
        "@id": `${SITE.url}/#website`,
        url: SITE.url,
        name: `${SITE.name} (${SITE.handle})`,
        description: SITE.description,
        inLanguage: "en",
        publisher: {"@id": PERSON},
    },
    {
        "@type": "ProfilePage",
        "@id": `${SITE.url}/#profilepage`,
        url: SITE.url,
        name: SITE.title,
        mainEntity: {"@id": PERSON},
        primaryImageOfPage: {"@type": "ImageObject", url: `${SITE.url}${SITE.portrait}`, width: 1200, height: 1200},
        isPartOf: {"@id": `${SITE.url}/#website`},
    },
);

export const faqSchema = graph({
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: {"@type": "Answer", text: f.a},
    })),
});

export const projectSchema = (p: Project) =>
    graph({
        "@type": "CreativeWork",
        name: p.name,
        headline: p.line,
        description: p.intro,
        url: `${SITE.url}/work/${p.slug}`,
        sameAs: p.link ? [p.link.href, p.caseStudy] : [p.caseStudy],
        dateCreated: p.when.slice(0, 4),
        keywords: p.stack,
        creator: {"@type": "Person", "@id": PERSON, name: SITE.name},
    });
