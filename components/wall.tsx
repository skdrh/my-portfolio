"use client";

import Image from "next/image";
import {type CSSProperties, type PointerEvent, useCallback, useEffect, useRef, useState} from "react";
import type * as MatterNS from "matter-js";
import {type Glyph, GLYPHS} from "@/data/glyphs";
import {startSign} from "@/lib/glitch";

type Matter = typeof MatterNS;
type Piece = {
    el: HTMLElement;
    body: MatterNS.Body;
    home: {x: number; y: number};
    letter: boolean;
};
type World = {
    engine: MatterNS.Engine;
    pieces: Piece[];
    drag: MatterNS.Constraint | null;
    frame: number;
};

/** Back to front. Only the face shows at rest; lib/glitch.ts moves the others. */
const LAYERS = ["ghost ghost-cyan", "ghost ghost-pink", "face", "slice slice-a", "slice slice-b", "slice slice-c"];
const STEP = 1000 / 60;
const MAX_SPEED = 45;

function Outline({glyph, className}: {glyph: Glyph; className?: string}) {
    return (
        <svg className={className} viewBox={`0 0 ${glyph.w} ${glyph.h}`} aria-hidden>
            <path d={glyph.d} />
        </svg>
    );
}

function place({el, body, home}: Piece, angle = body.angle) {
    el.style.transform = `translate(${body.position.x - home.x}px, ${body.position.y - home.y}px) rotate(${angle}rad)`;
}

function sendHome(piece: Piece, animate: boolean, busyAgain: () => boolean) {
    const {el, body} = piece;
    el.style.willChange = "";
    if (!animate) {
        el.style.transform = "";
        return;
    }
    // Unwind whole turns so a letter takes the short way home.
    place(piece, Math.atan2(Math.sin(body.angle), Math.cos(body.angle)));
    void el.offsetWidth;
    el.classList.add("settling");
    el.style.transform = "translate(0px, 0px) rotate(0rad)";
    window.setTimeout(() => {
        el.classList.remove("settling");
        if (!busyAgain()) el.style.transform = "";
    }, 800);
}

/**
 * The wall: a sign you can take apart, a sticker you can move, and the
 * headline, which the letters land on.
 *
 * Nothing runs until someone touches it. The physics library loads when the
 * page is idle, the world is built from wherever the elements are on screen
 * at that moment, and the loop stops again once everything lies still.
 */
export function Wall() {
    const wall = useRef<HTMLElement>(null);
    const letters = useRef<(HTMLDivElement | null)[]>([]);
    const sign = useRef<HTMLDivElement>(null);
    const sticker = useRef<HTMLDivElement>(null);
    const matter = useRef<Matter | null>(null);
    const world = useRef<World | null>(null);
    const run = useRef(0);
    const [fallen, setFallen] = useState(false);

    const load = useCallback(async () => {
        matter.current ??= (await import("matter-js")).default as Matter;
        return matter.current;
    }, []);

    const draw = useCallback((w: World) => {
        w.pieces.forEach((p) => place(p));
    }, []);

    const play = useCallback(() => {
        const M = matter.current;
        const w = world.current;
        if (!M || !w || w.frame) return;
        let last = performance.now();
        let owed = 0;
        let still = 0;

        const tick = (now: number) => {
            owed += Math.min(now - last, 50);
            last = now;
            while (owed >= STEP) {
                M.Engine.update(w.engine, STEP);
                owed -= STEP;
                let moving = Boolean(w.drag);
                for (const {body} of w.pieces) {
                    if (body.isStatic) continue;
                    if (body.speed > MAX_SPEED) {
                        const k = MAX_SPEED / body.speed;
                        M.Body.setVelocity(body, {x: body.velocity.x * k, y: body.velocity.y * k});
                    }
                    if (body.speed > 0.12 || body.angularSpeed > 0.002) moving = true;
                }
                still = moving ? 0 : still + 1;
            }
            draw(w);
            w.frame = still > 60 ? 0 : requestAnimationFrame(tick);
        };
        w.frame = requestAnimationFrame(tick);
    }, [draw]);

    /** Build the world from what is on screen right now. */
    const build = useCallback(() => {
        const M = matter.current;
        const root = wall.current;
        if (!M || !root) return null;
        if (world.current) return world.current;

        const {Bodies, Body, Composite, Engine, Events} = M;
        const box = root.getBoundingClientRect();
        const W = box.width;
        const H = box.height;
        const floor = H - 6;
        const engine = Engine.create({gravity: {x: 0, y: 1.1, scale: 0.001}});
        const pieces: Piece[] = [];
        const skin = {friction: 0.5, restitution: 0.3, frictionAir: 0.008};

        const add = (el: HTMLElement, body: MatterNS.Body, left: number, top: number, letter: boolean) => {
            const home = {x: body.position.x, y: body.position.y};
            el.style.transformOrigin = `${home.x - left}px ${home.y - top}px`;
            el.style.willChange = "transform";
            pieces.push({el, body, home, letter});
        };

        GLYPHS.forEach((g, i) => {
            const el = letters.current[i];
            if (!el) return;
            const r = el.getBoundingClientRect();
            const left = r.left - box.left;
            const top = r.top - box.top;
            const k = r.width / g.w;
            const parts = g.hit.map(([x, y, w, h]) =>
                Bodies.rectangle(left + (x + w / 2) * k, top + (y + h / 2) * k, w * k, h * k, skin),
            );
            const body = parts.length > 1 ? Body.create({parts, ...skin}) : parts[0];
            // Created loose and then pinned, so unpinning restores its mass.
            Body.setStatic(body, true);
            add(el, body, left, top, true);
        });

        const stuck = sticker.current;
        if (stuck) {
            const r = stuck.getBoundingClientRect();
            const left = r.left - box.left;
            const top = r.top - box.top;
            const body = Bodies.rectangle(left + r.width / 2, top + r.height / 2, r.width, r.height, {...skin, isStatic: true});
            add(stuck, body, left, top, false);
        }

        const fixed = {isStatic: true, friction: 0.7};
        const ledges: MatterNS.Body[] = [
            Bodies.rectangle(W / 2, floor + 100, W + 800, 200, fixed),
            Bodies.rectangle(-100, H / 2, 200, H * 6, fixed),
            Bodies.rectangle(W + 100, H / 2, 200, H * 6, fixed),
        ];
        // Each line of the headline is a shelf.
        root.querySelectorAll<HTMLElement>("[data-shelf]").forEach((shelf) => {
            const range = document.createRange();
            range.selectNodeContents(shelf);
            const seen = new Set<number>();
            for (const r of range.getClientRects()) {
                const key = Math.round(r.top);
                if (r.width < 8 || seen.has(key)) continue;
                seen.add(key);
                const h = r.height * 0.74;
                ledges.push(
                    Bodies.rectangle(
                        r.left - box.left + r.width / 2,
                        r.top - box.top + r.height * 0.12 + h / 2,
                        r.width,
                        h,
                        fixed,
                    ),
                );
            }
        });

        Composite.add(engine.world, [...ledges, ...pieces.map((p) => p.body)]);

        // A loose letter that hits a pinned one hard enough takes it down too.
        const pinned = new Set(pieces.filter((p) => p.letter).map((p) => p.body));
        const knocked: MatterNS.Body[] = [];
        Events.on(engine, "collisionStart", ({pairs}) => {
            for (const pair of pairs) {
                const a = pair.bodyA.parent;
                const b = pair.bodyB.parent;
                for (const [hit, by] of [[a, b], [b, a]]) {
                    if (hit.isStatic && pinned.has(hit) && by.speed > 3) knocked.push(hit);
                }
            }
        });
        Events.on(engine, "afterUpdate", () => {
            while (knocked.length) {
                const body = knocked.pop();
                if (body?.isStatic) Body.setStatic(body, false);
            }
        });

        world.current = {engine, pieces, drag: null, frame: 0};
        return world.current;
    }, []);

    /** Everything back where it was, animated unless told otherwise. */
    const putBack = useCallback((animate = true) => {
        run.current++;
        const w = world.current;
        world.current = null;
        setFallen(false);
        if (!w) return;
        cancelAnimationFrame(w.frame);
        matter.current?.Engine.clear(w.engine);
        w.pieces.forEach((p) => sendHome(p, animate, () => world.current !== null));
    }, []);

    const knockDown = async () => {
        const id = ++run.current;
        const M = await load();
        const w = build();
        if (!w || id !== run.current) return;
        setFallen(true);
        w.pieces
            .filter((p) => p.letter)
            .forEach(({body}, i) => {
                window.setTimeout(() => {
                    if (id !== run.current || !body.isStatic) return;
                    M.Body.setStatic(body, false);
                    M.Body.setVelocity(body, {x: (Math.random() - 0.35) * 7, y: -Math.random() * 5});
                    M.Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.3);
                    play();
                }, i * 80);
            });
    };

    const grab = async (e: PointerEvent<HTMLElement>, index: number) => {
        if (e.button !== 0) return;
        const root = wall.current;
        if (!root) return;
        e.preventDefault();
        const id = e.pointerId;
        const at = {x: e.clientX, y: e.clientY};
        const stop = new AbortController();
        let released = false;

        const release = () => {
            released = true;
            stop.abort();
            root.classList.remove("dragging");
            const w = world.current;
            if (w?.drag) {
                matter.current?.Composite.remove(w.engine.world, w.drag);
                w.drag = null;
            }
        };
        const opts = {signal: stop.signal};
        window.addEventListener("pointermove", (m) => {
            if (m.pointerId !== id) return;
            at.x = m.clientX;
            at.y = m.clientY;
            const drag = world.current?.drag;
            if (drag) {
                const box = root.getBoundingClientRect();
                drag.pointA.x = at.x - box.left;
                drag.pointA.y = at.y - box.top;
            }
        }, opts);
        window.addEventListener("pointerup", (u) => u.pointerId === id && release(), opts);
        window.addEventListener("pointercancel", (u) => u.pointerId === id && release(), opts);

        const M = await load();
        const w = build();
        if (!w) return release();
        const piece = w.pieces.find((p) => p.el === letters.current[index]);
        if (!piece) return release();

        if (piece.body.isStatic) M.Body.setStatic(piece.body, false);
        setFallen(true);
        if (!released) {
            const box = root.getBoundingClientRect();
            const point = {x: at.x - box.left, y: at.y - box.top};
            w.drag = M.Constraint.create({
                pointA: point,
                bodyB: piece.body,
                pointB: {x: point.x - piece.body.position.x, y: point.y - piece.body.position.y},
                length: 0,
                stiffness: 0.18,
                damping: 0.08,
            });
            M.Composite.add(w.engine.world, w.drag);
            root.classList.add("dragging");
        }
        play();
    };

    /** The sticker has no weight: it follows the finger and sticks where it is let go. */
    const peel = async (e: PointerEvent<HTMLElement>) => {
        const root = wall.current;
        const el = sticker.current;
        if (e.button !== 0 || !root || !el) return;
        e.preventDefault();
        const id = e.pointerId;
        const from = {x: e.clientX, y: e.clientY};
        const at = {...from};
        const stop = new AbortController();
        let move = () => {};

        const release = (u: globalThis.PointerEvent) => {
            if (u.pointerId !== id) return;
            stop.abort();
            root.classList.remove("dragging");
            el.classList.remove("lifted");
        };
        const opts = {signal: stop.signal};
        window.addEventListener("pointermove", (m) => {
            if (m.pointerId !== id) return;
            at.x = m.clientX;
            at.y = m.clientY;
            move();
        }, opts);
        window.addEventListener("pointerup", release, opts);
        window.addEventListener("pointercancel", release, opts);
        root.classList.add("dragging");
        el.classList.add("lifted");

        const M = await load();
        const w = build();
        const piece = w?.pieces.find((p) => p.el === el);
        if (!piece) return;
        const start = {...piece.body.position};
        move = () => {
            if (world.current !== w) return;
            M.Body.setPosition(piece.body, {x: start.x + at.x - from.x, y: start.y + at.y - from.y});
            place(piece);
            play();
        };
        move();
    };

    useEffect(() => (sign.current ? startSign(sign.current) : undefined), []);

    useEffect(() => {
        const idle = window.setTimeout(() => void load(), 1200);
        let width = window.innerWidth;
        const onResize = () => {
            // Phones resize when the address bar hides; only width matters.
            if (window.innerWidth === width) return;
            width = window.innerWidth;
            putBack(false);
        };
        window.addEventListener("resize", onResize);
        return () => {
            window.clearTimeout(idle);
            window.removeEventListener("resize", onResize);
            putBack(false);
        };
    }, [load, putBack]);

    return (
        <section ref={wall} className="wall -mt-[5.25rem] pt-[5.25rem]" aria-label="Introduction">
            <div
                ref={sticker}
                className="sticker relative z-[5] mx-auto mt-3 w-[min(68vw,34svh)] md:absolute md:right-[calc(var(--gutter)+0.75rem)] md:mt-0 md:top-[calc(7vh+5.75rem)] md:w-[max(11rem,var(--content)*0.235)]"
                onPointerDown={(e) => void peel(e)}
            >
                <span className="print">
                    <Image
                        src="/skdrh-body.webp"
                        alt="Salman Khan (skdrh), founder of dragondevs"
                        width={960}
                        height={960}
                        preload
                        quality={90}
                        draggable={false}
                        sizes="(min-width: 1024px) 20rem, (min-width: 720px) 22vw, 68vw"
                        className="h-auto w-full"
                    />
                    <span className="caption">that&rsquo;s me</span>
                    <svg viewBox="0 0 120 36" className="tape" aria-hidden>
                        <path d="M3 0H117l3 4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 2 4H2l-2-4 3-4-3-4 3-4-3-4 3-4-3-4 3-4-3-4z" fill="#ffd76a" />
                        <path d="M3 7H117M3 27H117" stroke="#fff" strokeOpacity="0.35" strokeWidth="3" />
                    </svg>
                </span>
            </div>

            <div className="gutter">
                <div className="perch">
                    <div className="dragon" aria-hidden />
                    <div ref={sign} className="sign" role="img" aria-label="skdrh">
                        {GLYPHS.map((g, i) => (
                            <div
                                key={g.char}
                                ref={(el) => {
                                    letters.current[i] = el;
                                }}
                                className="letter"
                                style={
                                    {
                                        "--x": g.x,
                                        "--y": g.y,
                                        "--w": g.w,
                                        "--i": i,
                                    } as CSSProperties
                                }
                                onPointerDown={(e) => void grab(e, i)}
                            >
                                <span className="glow" />
                                {LAYERS.map((layer) => (
                                    <Outline key={layer} glyph={g} className={layer} />
                                ))}
                                <span className="shine">
                                    <Outline glyph={g} />
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="gutter mt-auto grid items-end gap-6 pb-10 pt-12 md:grid-cols-[1fr_auto] md:pb-12">
                <h1
                    data-shelf
                    className="max-w-[23ch] text-[clamp(1.9rem,3.2vw,3rem)] lg:max-w-[40ch] lg:text-balance font-semibold leading-[1.08] tracking-[-0.02em]"
                >
                    I&rsquo;m Salman Khan. Bring me a real problem and I&rsquo;ll hand you back a real product.
                </h1>
                <button
                    type="button"
                    className="btn relative z-20 justify-self-start"
                    onClick={() => (fallen ? putBack() : void knockDown())}
                >
                    {fallen ? "Put the sign back up" : "Knock the sign down"}
                </button>
            </div>
        </section>
    );
}
