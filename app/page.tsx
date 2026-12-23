import type {Metadata} from "next";
import {Band} from "@/components/band";
import {Header} from "@/components/header";
import {JsonLd} from "@/components/json-ld";
import {PageFade} from "@/components/page-fade";
import {SayHi} from "@/components/say-hi";
import {Wall} from "@/components/wall";
import {PROJECTS} from "@/data/projects";
import {EARLIER} from "@/data/site";
import {homeSchema} from "@/lib/schema";

export const metadata: Metadata = {alternates: {canonical: "/"}};

export default function Home() {
    return (
        <PageFade>
            <JsonLd data={homeSchema} />
            <Header home />
            <main>
                <Wall />
                <section aria-label="Projects">
                    {PROJECTS.map((p) => (
                        <Band key={p.slug} project={p} />
                    ))}
                </section>
                <section className="gutter pt-24 md:pt-36">
                    <h2 className="text-3xl font-bold tracking-tight md:text-4xl">Before those</h2>
                    <ul className="mt-8 grid gap-x-12 gap-y-7 md:grid-cols-3">
                        {EARLIER.map((e) => (
                            <li key={e.name} className="leading-snug">
                                <h3 className="text-xl font-bold">{e.name}</h3>
                                <p className="text-soft">{e.line}</p>
                                {e.source?.map((s) => (
                                    <a key={s.href} className="link mr-5 mt-1 inline-block font-semibold" href={s.href}>
                                        {s.label}<span className="sr-only"> of {e.name}</span>
                                    </a>
                                ))}
                            </li>
                        ))}
                    </ul>
                </section>
            </main>
            <SayHi />
        </PageFade>
    );
}
