import {CURIOSITY, FAQS, JOBS, QUOTE, STORY, TEACHERS, TOOLS} from "@/data/about";
import {PROJECTS} from "@/data/projects";
import {EARLIER, LINKS, SITE} from "@/data/site";

/** The site as plain Markdown for AI assistants, built from the same data. */
export const dynamic = "force-static";

export function GET() {
    const lines = [
        `# ${SITE.name} (${SITE.handle})`,
        "",
        `> ${SITE.role}, founder of dragondevs. Not the actor of the same name.`,
        "",
        ...STORY,
        "",
        "## Projects",
        ...PROJECTS.map((p) => `- [${p.name}](${SITE.url}/work/${p.slug}) (${p.when}. ${p.status}): ${p.line} ${p.intro} Built with ${p.stack}.`),
        "",
        "## Earlier projects",
        ...EARLIER.map((e) => `- ${e.name}: ${e.line}${(e.source ?? []).map((s) => ` ${s.href}`).join("")}`),
        "",
        "## Experience",
        ...JOBS.map((j) => `- ${j.when}: ${[j.what, j.where].filter(Boolean).join(", ")}. ${j.note}`),
        "",
        "## For fun",
        ...CURIOSITY.map((c) => `- ${c.what} ${c.how}`),
        "",
        "## Learns from",
        ...TEACHERS.map((t) => `- ${t.who.join(", ")}: ${t.why}`),
        `- Favourite quote: “${QUOTE.text}” (${QUOTE.who})`,
        "",
        "## Tools",
        ...TOOLS.map((t) => `- ${t.job}: ${t.items}`),
        "",
        "## Questions",
        ...FAQS.flatMap((f) => [`### ${f.q}`, f.a, ""]),
        "## Contact",
        `- Email: ${SITE.email}`,
        `- WhatsApp: ${LINKS.whatsapp}`,
        `- GitHub: ${LINKS.github}`,
        `- LinkedIn: ${LINKS.linkedin}`,
        `- X: ${LINKS.x}`,
        "",
    ];
    return new Response(lines.join("\n"), {headers: {"Content-Type": "text/plain; charset=utf-8"}});
}
