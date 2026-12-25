"use client";

import {useSyncExternalStore} from "react";

const onScroll = (tick: () => void) => {
    window.addEventListener("scroll", tick, {passive: true});
    return () => window.removeEventListener("scroll", tick);
};
const isDown = () => window.scrollY > window.innerHeight * 0.8;

/** Shows up once the first screen is out of sight. */
export function ToTop() {
    const shown = useSyncExternalStore(onScroll, isDown, () => false);

    const go = () => {
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({top: 0, behavior: calm ? "auto" : "smooth"});
    };

    return (
        <button type="button" onClick={go} aria-label="Back to top" className={shown ? "to-top to-top-shown" : "to-top"}>
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
                <path d="M5 20l7-7 7 7" />
                <path d="M5 12l7-7 7 7" />
            </svg>
        </button>
    );
}
