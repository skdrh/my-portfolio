import type {Metadata} from "next";
import {Header} from "@/components/header";
import {JsonLd} from "@/components/json-ld";
import {PageFade} from "@/components/page-fade";
import {SayHi} from "@/components/say-hi";
import {CURIOSITY, FAQS, JOBS, QUOTE, RULES, STORY, TEACHERS, TOOLS} from "@/data/about";
import {faqSchema} from "@/lib/schema";

export const metadata: Metadata = {
    title: "About",
    description:
        "How Salman Khan (skdrh) went from making 3D signage to building software: the jobs, the rules, the tools, and answers to common questions.",
    alternates: {canonical: "/about"},
};

const H2 = "text-3xl font-bold tracking-tight md:text-4xl";
const ROW = "grid gap-6 md:grid-cols-[1fr_2fr] md:gap-12";

export default function About() {
    return (
        <PageFade>
            <JsonLd data={faqSchema} />
            <Header />
            <main className="gutter space-y-20 pt-8 md:space-y-28 md:pt-14">
                <div>
                    <h1 className="max-w-[16ch] text-[clamp(2.75rem,8vw,6.5rem)] font-extrabold leading-[0.95] tracking-[-0.04em]">
                        I used to make signs. Now I make software.
                    </h1>
                    <div className="mt-10 max-w-[58ch] space-y-5 text-xl leading-normal md:text-2xl md:leading-snug">
                        {STORY.map((p) => (
                            <p key={p}>{p}</p>
                        ))}
                    </div>
                </div>

                <section className={ROW}>
                    <h2 className={H2}>How I work</h2>
                    <ul className="space-y-5 text-xl leading-snug">
                        {RULES.map((r) => (
                            <li key={r.rule}>
                                <strong className="font-bold">{r.rule}</strong> <span className="text-soft">{r.why}</span>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className={ROW}>
                    <h2 className={H2}>Where I&rsquo;ve been</h2>
                    <ol className="space-y-8">
                        {JOBS.map((j) => (
                            <li key={j.when} className="grid gap-1 leading-snug sm:grid-cols-[9rem_1fr]">
                                <span className="text-soft">{j.when}</span>
                                <div>
                                    <h3 className="text-xl font-bold">
                                        {[j.what, j.where].filter(Boolean).join(", ")}
                                    </h3>
                                    <p className="text-soft">{j.note}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </section>

                <section className={ROW}>
                    <h2 className={H2}>What I do for fun</h2>
                    <ul className="max-w-[58ch] space-y-5 text-xl leading-snug">
                        {CURIOSITY.map((c) => (
                            <li key={c.what}>
                                <strong className="font-bold">{c.what}</strong> <span className="text-soft">{c.how}</span>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className={ROW}>
                    <h2 className={H2}>Who I learn from</h2>
                    <ul className="space-y-9">
                        {TEACHERS.map((t) => (
                            <li key={t.why}>
                                {t.who.map((name) => (
                                    <h3 key={name} className="text-2xl font-bold leading-tight tracking-tight md:text-4xl">
                                        {name}
                                    </h3>
                                ))}
                                <p className="mt-2 max-w-[48ch] text-lg leading-snug text-soft">{t.why}</p>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className={ROW}>
                    <h2 className={H2}>What I use</h2>
                    <dl className="space-y-4 leading-snug">
                        {TOOLS.map((t) => (
                            <div key={t.job} className="grid gap-1 sm:grid-cols-[9rem_1fr]">
                                <dt className="text-soft">{t.job}</dt>
                                <dd>{t.items}</dd>
                            </div>
                        ))}
                    </dl>
                </section>

                <section className={ROW}>
                    <h2 className={H2}>People ask</h2>
                    <div>
                        {FAQS.map((f, i) => (
                            <details key={f.q} className="faq group" open={i === 0}>
                                <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-4 text-xl font-semibold leading-snug [&::-webkit-details-marker]:hidden">
                                    {f.q}
                                    <span className="text-2xl leading-none text-soft transition-transform group-open:rotate-45" aria-hidden>
                                        +
                                    </span>
                                </summary>
                                <p className="max-w-[58ch] pb-6 text-soft">{f.a}</p>
                            </details>
                        ))}
                    </div>
                </section>

                <figure>
                    <blockquote className="max-w-[14ch] text-[clamp(2.75rem,8vw,6.5rem)] font-extrabold leading-[0.95] tracking-[-0.04em]">
                        &ldquo;{QUOTE.text}&rdquo;
                    </blockquote>
                    <figcaption className="mt-5 text-xl text-soft">{QUOTE.who}, and how I like everything I build</figcaption>
                </figure>
            </main>
            <SayHi />
        </PageFade>
    );
}
