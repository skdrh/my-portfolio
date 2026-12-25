"use client";

import {useEffect, useState} from "react";

const PLACES = [
    {name: "Shop", size: 0.62},
    {name: "House", size: 0.7},
    {name: "Guest house", size: 0.78},
    {name: "Farm", size: 0.9},
    {name: "Warehouse", size: 1},
];
const HOT = 46;
const COOL = 24;

/** Al Nada in miniature: say where it's going, and the room cools down. */
export function Cooler() {
    const [place, setPlace] = useState<number | null>(null);
    const [temp, setTemp] = useState(HOT);
    const target = place === null ? HOT : COOL;

    useEffect(() => {
        if (temp === target) return;
        const id = window.setTimeout(() => setTemp(temp + Math.sign(target - temp)), 90);
        return () => window.clearTimeout(id);
    }, [temp, target]);

    const pick = (i: number) => {
        // A new room starts hot again; the same one again switches off.
        if (i === place) return setPlace(null);
        setPlace(i);
        setTemp(HOT);
    };

    const heat = ((temp - COOL) / (HOT - COOL)) * 100;
    const size = place === null ? 0.62 : PLACES[place].size;

    return (
        <div
            className="grid gap-8 overflow-hidden rounded-[1.75rem] p-5 text-[#101c26] md:grid-cols-[1fr_auto] md:items-end md:p-10"
            style={{background: `color-mix(in oklab, #ff8a5c ${heat}%, #eaf8ff)`}}
        >
            <div>
                <p className="text-[clamp(5rem,16vw,12rem)] font-extrabold leading-[0.85] tracking-[-0.05em] tabular-nums">
                    {temp}°
                </p>
                <p className="mt-4 min-h-14 max-w-[30ch] text-xl leading-snug" aria-live="polite">
                    {place === null
                        ? "Where does it need to be cooler?"
                        : temp > COOL
                          ? `Cooling the ${PLACES[place].name.toLowerCase()} down.`
                          : `The ${PLACES[place].name.toLowerCase()} is fine now. Bigger place, bigger cooler.`}
                </p>
                {/* This panel stays light at night, so its buttons keep their daytime colours. */}
                <div className="mt-5 flex flex-wrap gap-2 [--glow:transparent] [--ground:#fff] [--ink:#101c26]">
                    {PLACES.map((p, i) => (
                        <button
                            key={p.name}
                            type="button"
                            aria-pressed={i === place}
                            onClick={() => pick(i)}
                            className="btn btn-quiet"
                        >
                            {p.name}
                        </button>
                    ))}
                </div>
            </div>
            <svg
                viewBox="0 0 200 250"
                className="h-48 w-auto justify-self-center transition-transform duration-500 md:h-80"
                style={{transform: `scale(${size})`, transformOrigin: "50% 100%"}}
                aria-hidden
            >
                <rect x="10" y="10" width="180" height="220" rx="16" fill="#101c26" />
                <circle cx="100" cy="100" r="74" fill="#fff" />
                <g
                    style={{
                        transformOrigin: "100px 100px",
                        animation: "fan 0.5s linear infinite",
                        animationPlayState: place === null ? "paused" : "running",
                    }}
                >
                    {[0, 90, 180, 270].map((a) => (
                        <path key={a} d="M100 100C84 70 92 34 120 34c26 0 26 36-20 66z" fill="#2b9fdd" transform={`rotate(${a} 100 100)`} />
                    ))}
                </g>
                <circle cx="100" cy="100" r="13" fill="#101c26" />
                <path d="M34 192h132M34 208h132" stroke="#86cdf7" strokeWidth="6" strokeLinecap="round" />
                <circle cx="38" cy="238" r="10" fill="#101c26" />
                <circle cx="162" cy="238" r="10" fill="#101c26" />
            </svg>
        </div>
    );
}
