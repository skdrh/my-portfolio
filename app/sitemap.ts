import type {MetadataRoute} from "next";
import {PROJECTS} from "@/data/projects";
import {SITE} from "@/data/site";

/** When the content last really changed. Search engines ignore dates that are always today. */
const UPDATED = "2026-12-24";

export default function sitemap(): MetadataRoute.Sitemap {
    return [
        {url: SITE.url, lastModified: UPDATED, priority: 1, images: [`${SITE.url}${SITE.portrait}`]},
        ...PROJECTS.map((p) => ({url: `${SITE.url}/work/${p.slug}`, lastModified: UPDATED, priority: 0.8})),
        {url: `${SITE.url}/about`, lastModified: UPDATED, priority: 0.6, images: [`${SITE.url}${SITE.portrait}`]},
    ];
}
