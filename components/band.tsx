import Link from "next/link";
import {ViewTransition} from "react";
import {Mark} from "@/components/marks";
import {openType, type Project} from "@/data/projects";

/** One project, one stripe of its colour. The colour becomes the page. */
export function Band({project, as: Name = "h2"}: {project: Project; as?: "h2" | "p"}) {
    const type = openType(project.slug);
    return (
        <Link href={`/work/${project.slug}`} transitionTypes={[type]} className={`band p-${project.slug}`}>
            <ViewTransition name={`ground-${project.slug}`} share={{[type]: "flood", default: "none"}} default="none">
                <span className="band-ground" />
            </ViewTransition>
            <span className="gutter grid items-center gap-x-10 gap-y-3 py-8 md:grid-cols-[1fr_minmax(0,22rem)_auto] md:py-10">
                <ViewTransition name={`name-${project.slug}`} share={{[type]: "name", default: "none"}} default="none">
                    <Name className="w-fit text-title text-[clamp(3.25rem,10vw,9rem)] font-extrabold leading-[0.95] tracking-[-0.035em]">
                        {project.name}
                    </Name>
                </ViewTransition>
                <span className="flex items-center justify-between gap-6 text-xl leading-snug md:contents md:text-2xl">
                    <span className="max-w-[24ch] md:max-w-none">{project.line}</span>
                    <Mark slug={project.slug} />
                </span>
            </span>
        </Link>
    );
}
