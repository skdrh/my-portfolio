"use client";

import Image from "next/image";
import {type CSSProperties, type PointerEvent, useCallback, useEffect, useRef, useState} from "react";
import type * as MatterNS from "matter-js";
import {GLYPHS} from "@/data/glyphs";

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

const STEP = 1000 / 60;
const MAX_SPEED = 45;
/** String length above the photo, in px. Matches the SVG below. */
const STRING = 56;
/** The sides stick out 56 units down-right; collide with those too. */
const DEPTH = {w: 36, h: 52};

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
 * The wall: a sign you can take apart, a photo on a nail, and the headline,
 * which the letters land on.
 *
 * Nothing runs until someone touches it. The physics library loads when the
 * page is idle, the world is built from wherever the elements are on screen
 * at that moment, and the loop stops again once everything lies still.
 */
export function Wall() {
    const wall = useRef<HTMLElement>(null);
    const letters = useRef<(HTMLDivElement | null)[]>([]);
    const photo = useRef<HTMLDivElement>(null);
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

        const {Bodies, Body, Composite, Constraint, Engine, Events} = M;
        const box = root.getBoundingClientRect();
        const W = box.width;
        const H = box.height;
        // Leave room at the bottom for the sides of a letter lying on its head.
        const floor = H - 14;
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
            const parts = g.hit.map(([x, y, w0, h0]) => {
                const w = w0 + DEPTH.w;
                const h = h0 + DEPTH.h;
                return Bodies.rectangle(left + (x + w / 2) * k, top + (y + h / 2) * k, w * k, h * k, skin);
            });
            const body = parts.length > 1 ? Body.create({parts, ...skin}) : parts[0];
            // Created loose and then pinned, so unpinning restores its mass.
            Body.setStatic(body, true);
            add(el, body, left, top, true);
        });

        const frame = photo.current;
        let nail: MatterNS.Constraint[] = [];
        if (frame) {
            const r = frame.getBoundingClientRect();
            const left = r.left - box.left;
            const top = r.top - box.top;
            const body = Bodies.rectangle(left + r.width / 2, top + r.height / 2, r.width, r.height, {
                ...skin,
                frictionAir: 0.02,
            });
            nail = [
                Constraint.create({
                    pointA: {x: left + r.width / 2, y: top - STRING},
                    bodyB: body,
                    pointB: {x: 0, y: -r.height / 2 - STRING},
                    length: 0,
                    stiffness: 0.9,
                }),
            ];
            add(frame, body, left, top, false);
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

        Composite.add(engine.world, [...ledges, ...pieces.map((p) => p.body), ...nail]);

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

    const grab = async (e: PointerEvent<HTMLElement>, index: number | "photo") => {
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
        const el = index === "photo" ? photo.current : letters.current[index];
        const piece = w.pieces.find((p) => p.el === el);
        if (!piece) return release();

        if (piece.letter) {
            if (piece.body.isStatic) M.Body.setStatic(piece.body, false);
            setFallen(true);
        }
        if (!released) {
            const box = root.getBoundingClientRect();
            const point = {x: at.x - box.left, y: at.y - box.top};
            w.drag = M.Constraint.create({
                pointA: point,
                bodyB: piece.body,
                pointB: {x: point.x - piece.body.position.x, y: point.y - piece.body.position.y},
                length: 0,
                stiffness: piece.letter ? 0.18 : 0.03,
                damping: 0.08,
            });
            M.Composite.add(w.engine.world, w.drag);
            root.classList.add("dragging");
        }
        play();
    };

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
            <div className="gutter pt-2 md:pt-[7vh]">
                <div className="sign" role="img" aria-label="skdrh">
                    {GLYPHS.map((g, i) => (
                        <div
                            key={g.char}
                            ref={(el) => {
                                letters.current[i] = el;
                            }}
                            className={g.char === "_" ? "letter letter-cursor" : "letter"}
                            style={
                                {
                                    "--x": g.x,
                                    "--y": g.y,
                                    "--w": g.w,
                                    "--mx": i > 2 ? g.x - 1721 : g.x,
                                    "--my": i > 2 ? g.y + 905 : g.y,
                                } as CSSProperties
                            }
                            onPointerDown={(e) => void grab(e, i)}
                        >
                            <svg viewBox={`0 0 ${g.w} ${g.h}`} aria-hidden>
                                <defs>
                                    <path id={`glyph-${i}`} d={g.d} />
                                </defs>
                                <g className="side">
                                    {[56, 48, 40, 32, 24, 16, 8].map((n) => (
                                        <use key={n} href={`#glyph-${i}`} x={n} y={n} />
                                    ))}
                                </g>
                                <use className="face" href={`#glyph-${i}`} />
                            </svg>
                        </div>
                    ))}
                </div>
            </div>

            <div
                ref={photo}
                className="hang right-[calc(var(--gutter)+0.5rem)] top-[calc(5.75rem+min(100vw-2*var(--gutter),46svh)+4.25rem)] [--photo:6.5rem] md:right-[calc(var(--gutter)+1vw)] md:top-[calc(7vh+9.5rem)] md:[--photo:clamp(10rem,19vw,19rem)]"
                onPointerDown={(e) => void grab(e, "photo")}
            >
                <svg
                    viewBox="0 0 100 56"
                    preserveAspectRatio="none"
                    className="absolute bottom-full left-0 h-14 w-full overflow-visible"
                    aria-hidden
                >
                    <path d="M12 56 L50 0 L88 56" fill="none" stroke="var(--ink)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                </svg>
                <span className="absolute -top-[3.9rem] left-1/2 size-3 -translate-x-1/2 rounded-full bg-ink" aria-hidden />
                <Image
                    src="/skdrh.jpg"
                    alt="Salman Khan (skdrh), founder of dragondevs"
                    width={1189}
                    height={1280}
                    preload
                    draggable={false}
                    sizes="(min-width: 720px) 19vw, 104px"
                    className="aspect-square w-full border-4 border-ink object-cover object-top md:border-8"
                />
            </div>

            <div className="gutter mt-auto grid items-end gap-6 pb-8 pt-52 md:pt-40 md:grid-cols-[1fr_auto] md:pb-12">
                <h1
                    data-shelf
                    className="max-w-[23ch] text-[clamp(1.9rem,4.4vw,4rem)] font-semibold leading-[1.08] tracking-[-0.02em]"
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
