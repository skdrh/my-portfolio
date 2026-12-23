"use client";

import {useState, useSyncExternalStore} from "react";
import {LINKS, SITE} from "@/data/site";
import {myTime} from "@/lib/time";

const everyTenSeconds = (tick: () => void) => {
    const id = window.setInterval(tick, 10_000);
    return () => window.clearInterval(id);
};
const thisMinute = () => Math.floor(Date.now() / 60_000);

function Clock() {
    const minute = useSyncExternalStore(everyTenSeconds, thisMinute, () => null);
    if (minute === null) return <>I&rsquo;m on UTC+5.</>;
    const {hour, label} = myTime(minute * 60_000);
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
        <footer id="say-hi" className="gutter pb-24 pt-24 md:pb-10 md:pt-36">
            <h2 className="text-[clamp(3.25rem,10vw,9rem)] font-extrabold leading-[0.95] tracking-[-0.035em]">Say hi</h2>
            <p className="mt-6 max-w-[34ch] text-xl leading-snug md:text-2xl">
                Tell me the problem. I&rsquo;ll tell you honestly whether I&rsquo;m the right person for it.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
                <a href={`mailto:${SITE.email}`} className="btn">
                    Email me
                </a>
                <button type="button" onClick={() => void copy()} className="btn btn-quiet">
                    <span aria-live="polite">{copied ? "Copied" : "Copy my email"}</span>
                </button>
                <a href={LINKS.whatsapp} className="btn btn-quiet">
                    WhatsApp
                </a>
            </div>
            <div className="mt-20 flex flex-wrap items-baseline justify-between gap-x-10 gap-y-4 text-soft">
                <p>
                    <Clock />
                </p>
                <ul className="flex flex-wrap gap-x-6 gap-y-2">
                    <li><a className="link" href={LINKS.github}>GitHub</a></li>
                    <li><a className="link" href={LINKS.linkedin}>LinkedIn</a></li>
                    <li><a className="link" href={LINKS.x}>X</a></li>
                    <li><a className="link" href={LINKS.company}>dragondevs</a></li>
                </ul>
            </div>
        </footer>
    );
}
