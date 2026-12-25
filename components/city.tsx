"use client";

import {useEffect, useRef} from "react";

/** What each light adds to the street at night, in the order they come on. */
const LIGHTS = ["dark", "city", "blue", "rose"];

/**
 * The street the sign hangs in. The pictures are rendered by scripts/city, one
 * street under two skies. At night the light of the city and of the sign are
 * pictures of their own, laid over the dark one, so they can come on in turn.
 */
export function City() {
    const city = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = city.current;
        if (!el) return;
        // The other sky loads once the page is quiet, so the switch has it ready.
        const idle = window.setTimeout(() => el.classList.add("city-ready"), 2500);
        /*
         * Some machines draw slowly. Once the lights are on, look at a second of
         * frames: if half of them take twice as long as they should, stop the rain.
         */
        let look = 0;
        const probe = () => {
            window.clearTimeout(look);
            if (document.documentElement.dataset.lights !== "off") return;
            look = window.setTimeout(() => {
                const times: number[] = [];
                const frame = (now: number) => {
                    if (document.hidden || el.classList.contains("city-away")) return;
                    if (times.push(now) <= 45) return void requestAnimationFrame(frame);
                    const gaps = times.slice(1).map((time, i) => time - times[i]).sort((a, b) => a - b);
                    if (gaps[22] > 30) el.classList.add("city-calm");
                };
                requestAnimationFrame(frame);
            }, 4500);
        };
        probe();
        const sky = new MutationObserver(probe);
        sky.observe(document.documentElement, {attributeFilter: ["data-lights"]});
        // Rain nobody can see is not worth a battery.
        const view = new IntersectionObserver(([entry]) => el.classList.toggle("city-away", !entry.isIntersecting));
        view.observe(el);
        return () => {
            window.clearTimeout(idle);
            window.clearTimeout(look);
            sky.disconnect();
            view.disconnect();
        };
    }, []);

    return (
        <div ref={city} className="city" aria-hidden>
            <div className="street">
                <div className="street-day" />
                <div className="street-night">
                    {LIGHTS.map((name) => (
                        <i key={name} className={`light-${name}`} />
                    ))}
                </div>
            </div>
            <div className="rain" />
            <div className="rain rain-near" />
            <div className="dusk" />
            <div className="shade" />
        </div>
    );
}
