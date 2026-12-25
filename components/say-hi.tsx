"use client";

import {useState} from "react";
import {LINKS, SITE} from "@/data/site";
import {useMyTime} from "@/lib/use-my-time";

function Clock() {
    const time = useMyTime();
    if (!time) return <>I&rsquo;m on UTC+5.</>;
    const {hour, label} = time;
    const mood =
        hour < 7 ? "so I’m probably asleep." : hour < 10 ? "so I’m on my first tea." : hour < 23 ? "so I’m probably at my desk." : "so I should be asleep.";
    return (
        <>
            It&rsquo;s {label} where I am (UTC+5), {mood}
        </>
    );
}

export function SayHi() {
    const [copied, setCopied] = useState(false);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(SITE.email);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            window.location.href = `mailto:${SITE.email}`;
        }
    };

    return (
        <footer id="say-hi" className="gutter pb-24 pt-24 md:pt-36 lg:pb-10">
            <h2 className="text-[clamp(3.25rem,10vw,9rem)] font-extrabold leading-[0.95] tracking-[-0.035em]">Say hi</h2>
            <p className="mt-6 max-w-[34ch] text-xl leading-snug md:text-2xl">
                Tell me the problem. I&rsquo;ll tell you honestly whether I&rsquo;m the right person for it.
            </p>
            {/* Phones: the buttons fill the screen edge to edge, WhatsApp on a row of its own. */}
            <div className="mt-8 grid grid-cols-[auto_1fr] gap-3 min-[30rem]:flex">
                <a href={`mailto:${SITE.email}`} className="btn">
                    Email me
                </a>
                <button type="button" onClick={() => void copy()} className="btn btn-quiet">
                    <span aria-live="polite">{copied ? "Copied" : "Copy my email"}</span>
                </button>
                <a href={LINKS.whatsapp} className="btn btn-quiet col-span-2">
                    WhatsApp
                </a>
            </div>
            <div className="mt-20 flex flex-wrap items-center justify-between gap-x-10 gap-y-4 text-soft">
                <p>
                    <Clock />
                </p>
                <ul className="flex flex-wrap gap-3">
                    <li><a className="btn btn-quiet btn-tab" href={LINKS.github}>GitHub</a></li>
                    <li><a className="btn btn-quiet btn-tab" href={LINKS.linkedin}>LinkedIn</a></li>
                    <li><a className="btn btn-quiet btn-tab" href={LINKS.x}>X</a></li>
                    <li><a className="btn btn-quiet btn-tab" href={LINKS.company}>dragondevs</a></li>
                </ul>
            </div>
        </footer>
    );
}
