"use client";

import {useEffect, useState} from "react";
import {Panel} from "./panel";

/** The file: a 12 × 12 picture, one character per block. */
const PICTURE = [
    "............",
    "..##....##..",
    ".####..####.",
    ".##########.",
    ".##########.",
    ".##########.",
    "..########..",
    "...######...",
    "....####....",
    ".....##.....",
    "............",
    "............",
].join("");
const BLOCKS = PICTURE.length;

const ROUTES = [
    {name: "Shared Wi-Fi", note: "Fast, straight across.", perTick: 5},
    {name: "Its own hotspot", note: "The sender made a network.", perTick: 3},
    {name: "Light", note: "QR codes on a screen, filmed by a camera.", perTick: 2},
];

/** Cheap repeatable noise, so server and browser agree. */
const noise = (a: number, b = 0, c = 0) => {
    let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263) ^ Math.imul(c + 1, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    return (h ^ (h >>> 16)) >>> 0;
};

/** Over light, blocks land in whatever order they're caught. */
const SCATTER = Array.from({length: BLOCKS}, (_, i) => i).sort((a, b) => noise(a) - noise(b));

function Picture({has, label}: {has: (i: number) => boolean; label: string}) {
    return (
        <figure>
            <div className="grid aspect-square w-full grid-cols-12 bg-ink/10 shadow-[0_0_0_2px_var(--ink)]" role="img" aria-label={label}>
                {Array.from(PICTURE, (c, i) => (
                    <span key={i} className={has(i) ? (c === "#" ? "bg-ink" : "bg-ground") : ""} />
                ))}
            </div>
            <figcaption className="mt-3 text-center font-semibold">{label}</figcaption>
        </figure>
    );
}

/** One frame of a QR-looking code. Decoration, not a scannable code. */
function Code({frame}: {frame: number}) {
    const N = 13;
    const finder = (x: number, y: number) =>
        [[0, 0], [N - 5, 0], [0, N - 5]].some(([fx, fy]) => {
            const dx = x - fx;
            const dy = y - fy;
            if (dx < 0 || dy < 0 || dx > 4 || dy > 4) return false;
            return dx === 0 || dy === 0 || dx === 4 || dy === 4 || (dx === 2 && dy === 2);
        });
    const inCorner = (x: number, y: number) => (x < 6 && y < 6) || (x > N - 7 && y < 6) || (x < 6 && y > N - 7);
    const cells = [];
    for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
            if (inCorner(x, y) ? finder(x, y) : noise(x, y, frame) % 2) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" />);
        }
    return (
        <svg viewBox="-1 -1 15 15" className="mx-auto h-28 w-28 bg-white" fill="#101c26" aria-hidden>
            {cells}
        </svg>
    );
}

/** Quickbeam in miniature: cut the connections, the picture still arrives. */
export function Beam() {
    const [cut, setCut] = useState([false, false]);
    const [sending, setSending] = useState(false);
    const [got, setGot] = useState<ReadonlySet<number>>(new Set());
    const [frame, setFrame] = useState(0);

    const route = cut[0] ? (cut[1] ? 2 : 1) : 0;
    const done = got.size === BLOCKS;
    const running = sending && !done;

    useEffect(() => {
        if (!running) return;
        const id = window.setInterval(() => {
            setFrame((f) => f + 1);
            setGot((prev) => {
                const next = new Set(prev);
                const order = route === 2 ? SCATTER : SCATTER.keys();
                let left = ROUTES[route].perTick;
                for (const i of order) {
                    if (!left) break;
                    if (!next.has(i)) {
                        next.add(i);
                        left--;
                    }
                }
                return next;
            });
        }, 130);
        return () => window.clearInterval(id);
    }, [running, route]);

    const send = () => {
        setGot(new Set());
        setSending(true);
    };

    return (
        <Panel>
            <div className="grid grid-cols-2 items-center gap-6 md:grid-cols-[1fr_1.5fr_1fr] md:gap-10">
                <Picture has={() => true} label="Your laptop" />
                <ul className="order-last col-span-2 space-y-3 md:order-none md:col-span-1">
                    {ROUTES.map((r, i) => {
                        const isCut = i < 2 && cut[i];
                        const live = i === route;
                        return (
                            <li
                                key={r.name}
                                className={`flex min-h-20 items-center justify-between gap-4 rounded-2xl px-4 py-3 shadow-[inset_0_0_0_2px_var(--ink)] transition-colors ${live ? "bg-ground" : ""}`}
                            >
                                <span className="leading-tight">
                                    <span className={`block font-bold ${isCut ? "line-through" : ""}`}>{r.name}</span>
                                    <span className="text-base text-soft">{isCut ? "Cut." : live ? r.note : "Standing by."}</span>
                                </span>
                                {i < 2 ? (
                                    <button
                                        type="button"
                                        className="btn shrink-0"
                                        aria-label={`${isCut ? "Reconnect" : "Cut"} ${r.name}`}
                                        onClick={() => setCut((c) => c.map((v, j) => (j === i ? !v : v)))}
                                    >
                                        {isCut ? "Reconnect" : "Cut"}
                                    </button>
                                ) : live ? (
                                    <Code frame={frame} />
                                ) : null}
                            </li>
                        );
                    })}
                </ul>
                <Picture has={(i) => got.has(i)} label="Your phone" />
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                <button type="button" className="btn" onClick={send}>
                    {done ? "Send it again" : running ? "Start over" : "Send the picture"}
                </button>
                <p className="text-soft" aria-live="polite">
                    {done
                        ? "It arrived, every block of it."
                        : running
                          ? `Going over ${["the Wi-Fi", "its own hotspot", "light"][route]}.`
                          : "Light can’t be cut. It only needs a screen and a camera."}
                </p>
            </div>
        </Panel>
    );
}
