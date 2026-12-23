import type {Project} from "@/data/projects";
import {Beam} from "./beam";
import {Cooler} from "./cooler";
import {Studio} from "./studio";
import {Business} from "./business";

const TOYS = {bizstock: Business, craftflow: Studio, "al-nada": Cooler, quickbeam: Beam};

export function Toy({slug}: {slug: Project["slug"]}) {
    const It = TOYS[slug];
    return <It />;
}
