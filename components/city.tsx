"use client";

import {useEffect, useRef} from "react";

/** What each light adds to the street at night, in the order they come on. */
const LIGHTS = ["dark", "city", "blue", "rose"];

/** Who walks past, the furthest first. scripts/city/creatures.py made them. */
const PASSERS_BY = ["rover", "drone", "robot", "cat"];

/** A page can know a little about the machine it is on, before it has drawn anything. */
function weak() {
    const {hardwareConcurrency, deviceMemory = 8, connection} = navigator as Navigator & {deviceMemory?: number; connection?: {saveData?: boolean}};
    return hardwareConcurrency <= 2 || deviceMemory <= 2 || Boolean(connection?.saveData);
}

/** One of them, and what the wet road shows of it. */
function Creature({name}: {name: string}) {
    return (
        <div className={`creature ${name}`}>
            <b className="wet"><i className="gait" /></b>
            <b><i className="gait" /></b>
        </div>
    );
}

/**
 * The street the sign hangs in. The pictures are rendered by scripts/city, one
 * street under two skies. At night the light of the city and of the sign are
 * pictures of their own, laid over the dark one, so they can come on in turn.
 * Then there is what keeps it alive: the screens in the office change, and cats
 * and small robots have business in the street.
 */
export function City() {
    const city = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = city.current;
        if (!el) return;
        // The other sky loads once the page is quiet, so the switch has it ready.
        const idle = window.setTimeout(() => el.classList.add("city-ready"), 2500);
        /*
         * Some machines draw slowly. Look at a second of frames, and if half of them take
         * twice as long as they should, let go of something: first the rain, the screens and
         * the robots, and if that is not enough the cats too.
         */
        if (weak()) el.classList.add("city-calm");
        let look = 0;
        const probe = () => {
            window.clearTimeout(look);
            if (el.classList.contains("city-still")) return;
            look = window.setTimeout(() => {
                const times: number[] = [];
                const frame = (now: number) => {
                    if (document.hidden || el.classList.contains("city-away")) return;
                    if (times.push(now) <= 45) return void requestAnimationFrame(frame);
                    const gaps = times.slice(1).map((time, i) => time - times[i]).sort((a, b) => a - b);
                    if (gaps[22] <= 30) return;
                    el.classList.add(el.classList.contains("city-calm") ? "city-still" : "city-calm");
                    probe();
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
                <i className="live" />
                <div className="alive">
                    {PASSERS_BY.map((name) => <Creature key={name} name={name} />)}
                </div>
                <Creature name="bench" />
            </div>
            <div className="rain" />
            <div className="rain rain-near" />
            <div className="dusk" />
            <div className="shade" />
        </div>
    );
}
