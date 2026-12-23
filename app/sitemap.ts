import type {MetadataRoute} from "next";
import {PROJECTS} from "@/data/projects";
import {SITE} from "@/data/site";

export default function sitemap(): MetadataRoute.Sitemap {
    return [
        {url: SITE.url, priority: 1, images: [`${SITE.url}${SITE.portrait}`]},
        ...PROJECTS.map((p) => ({url: `${SITE.url}/work/${p.slug}`, priority: 0.8})),
        {url: `${SITE.url}/about`, priority: 0.6},
    ];
}
