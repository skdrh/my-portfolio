import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {ViewTransition} from "react";
import {Band} from "@/components/band";
import {Header} from "@/components/header";
import {JsonLd} from "@/components/json-ld";
import {PageFade} from "@/components/page-fade";
import {Shot} from "@/components/shot";
import {Toy} from "@/components/toys";
import {type Block, getProject, openType, PROJECTS} from "@/data/projects";
import {projectSchema} from "@/lib/schema";

export const dynamicParams = false;
export const generateStaticParams = () => PROJECTS.map(({slug}) => ({slug}));

export async function generateMetadata({params}: PageProps<"/work/[slug]">): Promise<Metadata> {
    const project = getProject((await params).slug);
    if (!project) return {};
    return {
        title: project.name,
        description: `${project.line} ${project.intro}`,
        alternates: {canonical: `/work/${project.slug}`},
        openGraph: {title: `${project.name}, by Salman Khan (skdrh)`, description: project.line},
    };
}

function Piece({block}: {block: Block}) {
    if (block.kind === "shot") return <Shot shot={block.shot} sizes="92vw" />;
    if (block.kind === "phones")
        return (
            <div className="-mx-[var(--gutter)] flex snap-x gap-5 overflow-x-auto px-[var(--gutter)] py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:grid md:grid-cols-3 md:gap-8 md:overflow-visible md:px-0">
                {block.shots.map((s) => (
                    <div key={s.src} className="w-[62vw] shrink-0 snap-center md:w-auto">
                        <Shot shot={s} sizes="(min-width: 720px) 30vw, 62vw" />
                    </div>
                ))}
            </div>
        );
    return (
        <div className="grid gap-4 md:grid-cols-[1fr_1.4fr] md:gap-12">
            <h2 className="max-w-[18ch] text-3xl font-bold leading-[1.1] tracking-tight md:text-4xl">{block.title}</h2>
            <div className="max-w-[58ch] space-y-4 text-xl leading-normal">
                {block.body.map((p) => (
                    <p key={p}>{p}</p>
                ))}
            </div>
        </div>
    );
}

export default async function Work({params}: PageProps<"/work/[slug]">) {
    const {slug} = await params;
    const project = getProject(slug);
    if (!project) notFound();
    const type = openType(project.slug);
    const next = PROJECTS[(PROJECTS.indexOf(project) + 1) % PROJECTS.length];

    return (
        <PageFade>
            <JsonLd data={projectSchema(project)} />
            <div className={`p-${project.slug}`}>
                <ViewTransition name={`ground-${project.slug}`} share={{[type]: "flood", default: "none"}} default="none">
                    <div className="fixed inset-0 -z-10 bg-ground transition-colors duration-300" />
                </ViewTransition>
                <Header closing={type} />
                <main className="gutter pb-24 pt-8 md:pb-36 md:pt-14">
                    <ViewTransition name={`name-${project.slug}`} share={{[type]: "name", default: "none"}} default="none">
                        <h1 className="w-fit text-title text-[clamp(min(4rem,(100vw-2.5rem)/4.65),17vw,14rem)] font-extrabold leading-[0.88] tracking-[-0.05em]">
                            {project.name}
                        </h1>
                    </ViewTransition>
                    <div className="mt-8 grid gap-10 md:mt-12 md:grid-cols-[1.4fr_1fr] md:gap-16">
                        <p className="max-w-[40ch] text-2xl leading-snug md:text-[1.75rem]">{project.intro}</p>
                        <dl className="grid h-fit grid-cols-[auto_1fr] gap-x-6 gap-y-2 leading-snug">
                            <dt className="text-soft">What</dt>
                            <dd>{project.what}</dd>
                            <dt className="text-soft">When</dt>
                            <dd>{project.when}</dd>
                            <dt className="text-soft">Status</dt>
                            <dd>{project.status}</dd>
                            <dt className="text-soft">Built with</dt>
                            <dd>{project.stack}</dd>
                            <dt className="text-soft">See it</dt>
                            <dd>
                                {project.link && (
                                    <>
                                        <a className="link font-semibold" href={project.link.href}>
                                            {project.link.label}
                                        </a>
                                        {" and "}
                                    </>
                                )}
                                <a className="link font-semibold" href={project.caseStudy}>
                                    {project.link ? "the full case study" : "The full case study"}
                                </a>
                            </dd>
                        </dl>
                    </div>

                    <section className="mt-16 md:mt-24" aria-labelledby="toy">
                        <h2 id="toy" className="text-3xl font-bold tracking-tight md:text-4xl">
                            {project.toyTitle}
                        </h2>
                        <p className="mb-6 mt-1 text-xl text-soft">{project.toyHint}</p>
                        <Toy slug={project.slug} />
                    </section>

                    <article className="mt-20 space-y-16 md:mt-32 md:space-y-24">
                        {project.blocks.map((b, i) => (
                            <Piece key={i} block={b} />
                        ))}
                    </article>
                </main>
            </div>
            <nav aria-label="Next project">
                <Band project={next} as="p" />
            </nav>
        </PageFade>
    );
}
