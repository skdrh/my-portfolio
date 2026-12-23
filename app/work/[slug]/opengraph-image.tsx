import {notFound} from "next/navigation";
import {getProject, PROJECTS} from "@/data/projects";
import {SHARE_SIZE, shareImage} from "@/lib/share";

export const alt = "The project's name on its own colour, with one line about it";
export const size = SHARE_SIZE;
export const contentType = "image/png";
export const generateStaticParams = () => PROJECTS.map(({slug}) => ({slug}));

export default async function Image({params}: {params: Promise<{slug: string}>}) {
    const project = getProject((await params).slug);
    if (!project) notFound();
    return shareImage(
        project.colour,
        <div style={{fontSize: 210, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 0.9, color: project.titleColour}}>{project.name}</div>,
            <div style={{display: "flex", justifyContent: "space-between", alignItems: "flex-end"}}>
                <div style={{fontSize: 50, lineHeight: 1.15, maxWidth: 780}}>{project.line}</div>
                <div style={{fontSize: 44, fontWeight: 800}}>skdrh.com</div>
            </div>,
    );
}
