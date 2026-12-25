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
            <span className="gutter grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 py-7 lg:gap-x-10 lg:grid-cols-[1fr_minmax(0,22rem)_auto] lg:py-10">
                <ViewTransition name={`name-${project.slug}`} share={{[type]: "name", default: "none"}} default="none">
                    <Name className="w-fit text-title text-[clamp(1.5rem,min(13.5vw,(100vw-6.75rem)/4.65),4.5rem)] lg:text-[clamp(4.5rem,8vw,7.5rem)] font-extrabold leading-[0.95] tracking-[-0.035em]">
                        {project.name}
                    </Name>
                </ViewTransition>
                {/* Phones and tablets: mark beside the name, line underneath at full width. */}
                <span className="col-span-2 row-start-2 text-pretty text-lg leading-snug lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:text-2xl">
                    {project.line}
                </span>
                <Mark slug={project.slug} />
            </span>
        </Link>
    );
}
