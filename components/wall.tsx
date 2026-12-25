"use client";

import Image from "next/image";
import {type CSSProperties, Fragment, type MouseEvent, type PointerEvent, type RefObject, useCallback, useEffect, useRef, useState} from "react";
import type * as MatterNS from "matter-js";
import {type Glyph, GLYPHS} from "@/data/glyphs";
import {apart, bend, clamped, type Rod, RODS, without} from "@/data/rods";
import {DEPTH, sides} from "@/lib/extrude";
import {startSign} from "@/lib/glitch";
import {scrawl} from "@/data/scrawl";
import {isOpen} from "@/lib/time";
import {useMyTime} from "@/lib/use-my-time";

type Matter = typeof MatterNS;
type Point = {x: number; y: number};
type Piece = {
    el: HTMLElement;
    body: MatterNS.Body;
    home: Point & {angle: number};
    letter: boolean;
};
/** The Open tag on its two chains, as a pendulum. `from` is where it is held, when it hangs still. */
type Hinge = {
    piece: Piece;
    em: number;
    /** Where the tag's corner is on the wall. */
    corner: Point;
    turn: number;
    spin: number;
    pull: {at: Point; from: Point} | null;
};
type World = {
    engine: MatterNS.Engine;
    pieces: Piece[];
    drag: MatterNS.Constraint | null;
    /** Gone once the chains have snapped. */
    hinge: Hinge | null;
    frame: number;
};

/** Back to front. Only the face shows at rest; lib/glitch.ts moves the others. */
const GHOSTS = ["ghost ghost-cyan", "ghost ghost-pink"];
const SLICES = ["slice slice-a", "slice slice-b", "slice slice-c"];
const OUT = `translate(${-DEPTH.x} ${-DEPTH.y})`;
/** Room for the letter on the wall and its face in front of it. */
const frame = (g: Glyph) => `${-DEPTH.x} ${-DEPTH.y} ${g.w + DEPTH.x} ${g.h + DEPTH.y}`;
const SIDES = Object.fromEntries(GLYPHS.map((g) => [g.char, sides(g.d)]));
/** One picture per circuit of the dragon. Baked by scripts/bake-neon.mjs. */
const CIRCUITS = ["plaque", "body", "left", "right"];
const STEP = 1000 / 60;
const MAX_SPEED = 45;
const SKIN = {friction: 0.5, restitution: 0.3, frictionAir: 0.008};
/**
 * The Open tag, in em from its own top left corner: its size, and the two
 * chains from a bolt on the plate to a rivet on the tag. One has a link more,
 * so the tag hangs crooked by TILT.
 */
const TAG = {w: 6.9, h: 3.15};
const CHAINS = [
    {links: 4, x: 0.775, end: 0.509},
    {links: 5, x: 6.273, end: 1.009},
];
const BOLT = -1.616;
const TILT = 0.0907;
/** How many pixels the chains can be pulled before they snap. */
const GIVE = 40;

/** Only the shape of the face, for the colour fringes. */
function Ghost({glyph, className}: {glyph: Glyph; className: string}) {
    return (
        <svg className={className} viewBox={frame(glyph)} aria-hidden>
            <path d={glyph.d} transform={OUT} />
        </svg>
    );
}

/** How wide the light of a rod spreads. Faint layers, because a live blur is too slow. */
const BLOOM = [246, 208, 174, 142, 112, 84];

/** The light rods throw on the floor of the trough. Whole rods share a shape, so there is less to draw. */
function Bloom({rods}: {rods: Rod[]}) {
    const whole = rods.filter((rod) => !rod.gap && !rod.dead);
    const broken = rods.filter((rod) => rod.gap || rod.dead);
    return BLOOM.map((width) => (
        <g key={width} style={{strokeWidth: width}}>
            {whole.length > 0 && <path className="bloom" d={whole.map((rod) => bend(apart(rod, width / 4))).join("")} />}
            {broken.map((rod, i) => (
                <path key={i} className="bloom" d={bend(rod)} pathLength={1000} strokeDasharray={without(rod.gap, rod.dead)} />
            ))}
        </g>
    ));
}

/** The gas, its white heart, and the clamps that hold the glass. */
function Lit({rods}: {rods: Rod[]}) {
    return (
        <>
            {rods.map((rod, i) =>
                ["gas", "heart"].map((name) => (
                    <path key={`${i} ${name}`} className={`rod ${name}`} d={bend(rod)} pathLength={1000} strokeDasharray={without(rod.gap, rod.dead)} />
                )),
            )}
            <Clamps rods={rods} />
        </>
    );
}

function Clamps({rods}: {rods: Rod[]}) {
    return rods.map((rod, i) => (
        <g key={i}>
            <path className="clamp" d={bend(rod)} pathLength={1000} strokeDasharray={clamped(rod, 42)} />
            <path className="clamp-shine" d={bend(rod)} pathLength={1000} strokeDasharray={clamped(rod, 9)} />
        </g>
    ));
}

/**
 * A channel letter: its back is on the wall, exactly on the painted one, and
 * metal sides carry it out towards you. Inside the rim is a trough with the
 * neon in it: real rods, held by clamps, not all of them in good health.
 */
function Channel({glyph}: {glyph: Glyph}) {
    const rods = RODS[glyph.char];
    const healthy = rods.filter((rod) => !rod.faulty);
    return (
        <svg className="face" viewBox={frame(glyph)} aria-hidden>
            <g id={`letter-${glyph.char}`}>
                {SIDES[glyph.char].map((wall) => (
                    <path key={wall.d} className="side" d={wall.d} style={{"--floor": `${wall.floor * 100}%`} as CSSProperties} />
                ))}
                <g transform={OUT}>
                    <path className="trough" d={glyph.d} />
                    <g clipPath={`url(#inside-${glyph.char})`}>
                        <path className="floor" d={glyph.d} transform="translate(20 34)" />
                        <g className="light">
                            <Bloom rods={healthy} />
                        </g>
                        {rods.map((rod, i) => {
                            const d = bend(rod);
                            const dash = without(rod.gap);
                            return (
                                <g key={i}>
                                    {rod.gap && <path className="wire" d={d} />}
                                    <path className="rod shade" d={d} pathLength={1000} strokeDasharray={dash} transform="translate(12 20)" />
                                    <path className="rod pipe" d={d} pathLength={1000} strokeDasharray={dash} />
                                    <path className="rod glint" d={d} pathLength={1000} strokeDasharray={dash} transform="translate(-7 -9)" />
                                </g>
                            );
                        })}
                        <Clamps rods={rods} />
                        <g className="light">
                            <Lit rods={healthy} />
                        </g>
                        <path className="rim" d={glyph.d} />
                    </g>
                    <path className="edge" d={glyph.d} />
                </g>
            </g>
        </svg>
    );
}

/** A rod with a loose wire gets its own layer, so its stutter costs nothing. */
function Fault({glyph}: {glyph: Glyph}) {
    const faulty = RODS[glyph.char].filter((rod) => rod.faulty);
    if (!faulty.length) return null;
    return (
        <svg className="fault" viewBox={frame(glyph)} aria-hidden>
            <g transform={OUT} clipPath={`url(#inside-${glyph.char})`}>
                <Bloom rods={faulty} />
                {/* All of them, so its light falls behind its neighbours and not over them. */}
                <Lit rods={RODS[glyph.char]} />
                <path className="rim" d={glyph.d} />
            </g>
        </svg>
    );
}

/** Links seen from the front and from the side, in turn, edged so they read on rust and on neon. */
function Chain({links, className, style}: {links: number; className: string; style?: CSSProperties}) {
    return (
        <svg className={`chain ${className}`} viewBox={`0 0 10 ${links * 8 + 4}`} style={{height: `${(links * 8 + 4) / 16}em`, ...style}} aria-hidden>
            {Array.from({length: links}, (_, i) => {
                const d = i % 2 ? `M5 ${i * 8 + 1}v10` : `M2.2 ${i * 8 + 3.8}a2.8 2.8 0 0 1 5.6 0v4.4a2.8 2.8 0 0 1-5.6 0z`;
                return (
                    <g key={i}>
                        <path className="chain-edge" d={d} />
                        <path d={d} />
                    </g>
                );
            })}
        </svg>
    );
}

/**
 * Scrap metal on two chains. Says whether I'm up, by the clock where I am, and
 * goes to the Say hi section. Pull it hard enough and the chains break: a link
 * stays on each end, and one of each drops as a shard.
 */
function OpenTag({tag, snapped, onGrab, wasDragged}: {
    tag: RefObject<HTMLDivElement | null>;
    snapped: boolean;
    onGrab: (e: PointerEvent<HTMLElement>) => void;
    wasDragged: () => boolean;
}) {
    const time = useMyTime();
    const open = !time || isOpen(time.hour);
    const {width, letters} = scrawl(open ? "OPEN" : "ASLEEP");

    const go = (e: MouseEvent) => {
        // Letting go after a drag is not a click. Enter on the keyboard always is.
        if (e.detail !== 0 && wasDragged()) return e.preventDefault();
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        // The link does the rest, so the address and the keyboard focus follow.
        const root = document.documentElement;
        root.style.scrollBehavior = "smooth";
        const done = () => root.style.removeProperty("scroll-behavior");
        window.addEventListener("scrollend", done, {once: true});
        window.setTimeout(done, 2000);
    };

    return (
        <div ref={tag} className="tag" data-snapped={snapped} style={{width: `${TAG.w}em`, height: `${TAG.h}em`, "--bolt": `${BOLT}em`, "--tilt": `${TILT}rad`} as CSSProperties}>
            <a
                href="#say-hi"
                className="hang"
                data-open={open}
                draggable={false}
                aria-label={open ? "Open, say hi" : "Asleep, say hi anyway"}
                onPointerDown={onGrab}
                onClick={go}
            >
                <span className="board">
                    <Chain links={1} className="chain-left" />
                    <Chain links={1} className="chain-left chain-right" />
                    <svg className="scrawl" viewBox={`-22 -26 ${width + 44} 152`} aria-hidden>
                        {letters.map(({d, x, y}, i) => (
                            <g key={i} transform={`translate(${x} ${y})`}>
                                <path className="spray" d={d} />
                                <path className="scrawl-glass" d={d} />
                                <g className={i === 2 ? "scrawl-lit scrawl-bad" : "scrawl-lit"}>
                                    {[46, 34, 24].map((w) => (
                                        <path key={w} className="scrawl-bloom" d={d} style={{strokeWidth: w}} />
                                    ))}
                                    <path className="scrawl-gas" d={d} />
                                    <path className="scrawl-heart" d={d} />
                                </g>
                            </g>
                        ))}
                    </svg>
                </span>
            </a>
            {CHAINS.map(({links, x}) => (
                <Fragment key={x}>
                    <Chain links={links} className="chain-whole" style={{left: `${x}em`}} />
                    <Chain links={1} className="shard" style={{left: `${x}em`}} />
                    <i className="bolt" style={{left: `${x}em`}} />
                </Fragment>
            ))}
        </div>
    );
}

function place({el, body, home}: Piece, turn = body.angle - home.angle) {
    el.style.transform = `translate(${body.position.x - home.x}px, ${body.position.y - home.y}px) rotate(${turn}rad)`;
}

/** Ties an element whose untouched top left corner is at `left`, `top` to a body that is at its home. */
function attach(el: HTMLElement | SVGSVGElement, body: MatterNS.Body, left: number, top: number, letter = false): Piece {
    const home = {x: body.position.x, y: body.position.y, angle: body.angle};
    el.style.transformOrigin = `${home.x - left}px ${home.y - top}px`;
    el.style.willChange = "transform";
    return {el: el as HTMLElement, body, home, letter};
}

/** A spring between a finger and the spot it holds. */
function tie(M: Matter, w: World, body: MatterNS.Body, at: Point) {
    w.drag = M.Constraint.create({
        pointA: {...at},
        bodyB: body,
        pointB: {x: at.x - body.position.x, y: at.y - body.position.y},
        length: 0,
        stiffness: 0.18,
        damping: 0.08,
    });
    M.Composite.add(w.engine.world, w.drag);
}

const spun = ({x, y}: Point, angle: number): Point => ({
    x: x * Math.cos(angle) - y * Math.sin(angle),
    y: x * Math.sin(angle) + y * Math.cos(angle),
});

/** One step of the tag on its chains. True when it is pulled harder than they can take. */
function swing(M: Matter, hinge: Hinge) {
    const {piece, em, pull} = hinge;
    const length = 2.4 * em;
    if (pull) {
        const want = Math.atan2(pull.at.x - pull.from.x, Math.max(length + pull.at.y - pull.from.y, 1));
        hinge.spin = (Math.max(-1, Math.min(1, want)) - hinge.turn) * 0.3;
    } else {
        hinge.spin = (hinge.spin - hinge.turn * 0.014) * 0.96;
        if (Math.abs(hinge.spin) < 0.0004 && Math.abs(hinge.turn) < 0.004) hinge.spin = hinge.turn = 0;
    }
    hinge.turn += hinge.spin;
    const move = {x: Math.sin(hinge.turn) * length, y: (Math.cos(hinge.turn) - 1) * length};
    let breaks = false;
    if (pull) {
        const [x, y] = [pull.at.x - pull.from.x - move.x, pull.at.y - pull.from.y - move.y];
        breaks = Math.hypot(x, y) > GIVE;
        // The links give a little first.
        move.x += x * 0.12;
        move.y += y * 0.12;
    }
    M.Body.setAngle(piece.body, piece.home.angle - hinge.turn * 0.15);
    M.Body.setPosition(piece.body, {x: piece.home.x + move.x, y: piece.home.y + move.y});
    return breaks;
}

/** Each chain runs from its bolt to wherever its rivet on the tag is now. */
function stretch(el: HTMLElement, {piece, em, corner}: Hinge) {
    const {body, home} = piece;
    el.querySelectorAll<SVGSVGElement>(".chain-whole").forEach((chain, i) => {
        const {x, end} = CHAINS[i];
        const from = {x: corner.x + x * em, y: corner.y + BOLT * em};
        const arm = spun({x: from.x - home.x, y: corner.y + end * em - home.y}, body.angle - home.angle);
        const [dx, dy] = [body.position.x + arm.x - from.x, body.position.y + arm.y - from.y];
        chain.style.transform = `rotate(${-Math.atan2(dx, dy)}rad) scaleY(${Math.hypot(dx, dy) / ((end - BOLT) * em)})`;
    });
}

function sendHome(piece: Piece, animate: boolean, busyAgain: () => boolean) {
    const {el, body} = piece;
    el.style.willChange = "";
    if (!animate) {
        el.style.transform = "";
        return;
    }
    // Unwind whole turns so a letter takes the short way home.
    const turn = body.angle - piece.home.angle;
    place(piece, Math.atan2(Math.sin(turn), Math.cos(turn)));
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
    const tag = useRef<HTMLDivElement>(null);
    const dragged = useRef(false);
    const [fallen, setFallen] = useState(false);
    const [snapped, setSnapped] = useState(false);

    const load = useCallback(async () => {
        matter.current ??= (await import("matter-js")).default as Matter;
        return matter.current;
    }, []);

    const draw = useCallback((w: World) => {
        w.pieces.forEach((p) => place(p));
        if (w.hinge && tag.current) stretch(tag.current, w.hinge);
    }, []);

    /** The chains of the Open tag give way. */
    const snap = useCallback((w: World) => {
        const M = matter.current;
        const {hinge} = w;
        if (!M || !hinge || !tag.current) return;
        w.hinge = null;
        const {piece, em, corner, spin, pull} = hinge;
        M.Body.setStatic(piece.body, false);
        M.Body.setVelocity(piece.body, {x: spin * 30, y: 1});
        M.Body.setAngularVelocity(piece.body, -spin * 0.3);
        const moved = {x: piece.body.position.x - piece.home.x, y: piece.body.position.y - piece.home.y};
        tag.current.querySelectorAll<HTMLElement>(".chain-whole").forEach((chain) => (chain.style.transform = ""));
        tag.current.querySelectorAll<SVGSVGElement>(".shard").forEach((el, i) => {
            el.classList.remove("settling");
            // Half way down its chain, 10 by 12 sixteenths of an em.
            const [left, top] = [corner.x + (CHAINS[i].x - 0.3125) * em, corner.y + (BOLT + 0.94) * em];
            const body = M.Bodies.rectangle(left + 0.3125 * em, top + 0.375 * em, 0.38 * em, 0.65 * em, SKIN);
            w.pieces.push(attach(el, body, left, top));
            M.Body.setPosition(body, {x: body.position.x + moved.x / 2, y: body.position.y + moved.y / 2});
            M.Body.setVelocity(body, {x: (i ? 1 : -1) * (1.5 + Math.random() * 3), y: -3 - Math.random() * 4});
            M.Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.8);
            M.Composite.add(w.engine.world, body);
        });
        if (pull) tie(M, w, piece.body, pull.at);
        setSnapped(true);
        setFallen(true);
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
                if (w.hinge && swing(M, w.hinge)) snap(w);
                M.Engine.update(w.engine, STEP);
                owed -= STEP;
                let moving = Boolean(w.drag || w.hinge?.pull || w.hinge?.turn || w.hinge?.spin);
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
    }, [draw, snap]);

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

        GLYPHS.forEach((g, i) => {
            const el = letters.current[i];
            if (!el) return;
            const r = el.getBoundingClientRect();
            const left = r.left - box.left;
            const top = r.top - box.top;
            const k = r.width / g.w;
            const parts = g.hit.map(([x, y, w, h]) =>
                Bodies.rectangle(left + (x + w / 2) * k, top + (y + h / 2) * k, w * k, h * k, SKIN),
            );
            const body = parts.length > 1 ? Body.create({parts, ...SKIN}) : parts[0];
            // Created loose and then pinned, so unpinning restores its mass.
            Body.setStatic(body, true);
            pieces.push(attach(el, body, left, top, true));
        });

        const stuck = sticker.current;
        if (stuck) {
            const r = stuck.getBoundingClientRect();
            const left = r.left - box.left;
            const top = r.top - box.top;
            const body = Bodies.rectangle(left + r.width / 2, top + r.height / 2, r.width, r.height, {...SKIN, isStatic: true});
            pieces.push(attach(stuck, body, left, top));
        }

        let hinge: Hinge | null = null;
        const hang = tag.current?.querySelector<HTMLElement>(".hang");
        if (tag.current && hang) {
            // The wrapper never moves, so this is right even while the tag swings.
            const r = tag.current.getBoundingClientRect();
            const corner = {x: r.left - box.left, y: r.top - box.top};
            const body = Bodies.rectangle(corner.x + r.width / 2, corner.y + r.height / 2, r.width * 0.95, r.height * 0.9, {...SKIN, angle: TILT});
            Body.setStatic(body, true);
            const piece = attach(hang, body, corner.x, corner.y);
            pieces.push(piece);
            hinge = {piece, em: r.width / TAG.w, corner, turn: 0, spin: 0, pull: null};
            setSnapped(false);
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
        const pinned = new Set(pieces.filter((p) => p.letter || p === hinge?.piece).map((p) => p.body));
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
                if (!body?.isStatic) continue;
                const w = world.current;
                if (w?.hinge?.piece.body === body) snap(w);
                else Body.setStatic(body, false);
            }
        });

        world.current = {engine, pieces, drag: null, hinge, frame: 0};
        return world.current;
    }, [snap]);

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
        tag.current?.querySelectorAll<HTMLElement>(".chain-whole").forEach((el) => {
            if (!animate || !w.hinge) return void (el.style.transform = "");
            el.classList.add("settling");
            el.style.transform = "rotate(0rad) scaleY(1)";
            window.setTimeout(() => el.classList.remove("settling"), 800);
        });
        // The chains are whole again once their links are back.
        if (animate) window.setTimeout(() => world.current || setSnapped(false), 800);
        else setSnapped(false);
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
        // The tag gets a jolt, hangs on for a moment, then goes too.
        if (!w.hinge) return;
        w.hinge.spin = 0.045;
        play();
        window.setTimeout(() => {
            if (id !== run.current) return;
            snap(w);
            play();
        }, 620);
    };

    const grab = async (e: PointerEvent<HTMLElement>, el: HTMLElement | null) => {
        if (e.button !== 0) return;
        const root = wall.current;
        if (!root) return;
        e.preventDefault();
        const id = e.pointerId;
        const at = {x: e.clientX, y: e.clientY};
        const from = {...at};
        dragged.current = false;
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
            if (w?.hinge) w.hinge.pull = null;
        };
        const opts = {signal: stop.signal};
        window.addEventListener("pointermove", (m) => {
            if (m.pointerId !== id) return;
            at.x = m.clientX;
            at.y = m.clientY;
            if (Math.hypot(at.x - from.x, at.y - from.y) > 5) dragged.current = true;
            const held = world.current?.drag?.pointA ?? world.current?.hinge?.pull?.at;
            if (held) {
                const box = root.getBoundingClientRect();
                held.x = at.x - box.left;
                held.y = at.y - box.top;
            }
        }, opts);
        window.addEventListener("pointerup", (u) => u.pointerId === id && release(), opts);
        window.addEventListener("pointercancel", (u) => u.pointerId === id && release(), opts);

        const M = await load();
        const w = build();
        if (!w) return release();
        const piece = w.pieces.find((p) => p.el === el);
        if (!piece) return release();

        const box = root.getBoundingClientRect();
        const point = {x: at.x - box.left, y: at.y - box.top};
        if (w.hinge?.piece === piece) {
            // Still on its chains: it swings until it is pulled too hard.
            if (released) return;
            const {body, home} = piece;
            w.hinge.pull = {
                at: point,
                from: {x: from.x - box.left - body.position.x + home.x, y: from.y - box.top - body.position.y + home.y},
            };
            root.classList.add("dragging");
            play();
            return;
        }
        if (piece.body.isStatic) M.Body.setStatic(piece.body, false);
        setFallen(true);
        if (!released) {
            tie(M, w, piece.body, point);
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
        <section ref={wall} className="wall -mt-[5.25rem] pt-[5.25rem]" aria-label="Introduction" data-fallen={fallen}>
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
                    <div className="logo" aria-hidden>
                        <div className="dragon" />
                        <div className="plate">
                            <i />
                            <i />
                            <i />
                        </div>
                        <div className="glass" />
                        {CIRCUITS.map((name) => (
                            <div key={name} className={`circuit circuit-${name}`}>
                                <span />
                            </div>
                        ))}
                        <div className="eye">
                            <span />
                        </div>
                    </div>
                    <div
                        ref={sign}
                        className="sign"
                        role="img"
                        aria-label="skdrh"
                        style={{"--dx": DEPTH.x, "--dy": DEPTH.y} as CSSProperties}
                    >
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
                                        "--h": g.h,
                                        "--i": i,
                                    } as CSSProperties
                                }
                                onPointerDown={(e) => void grab(e, letters.current[i])}
                            >
                                <span className="glow" />
                                <svg className="defs" aria-hidden>
                                    <clipPath id={`inside-${g.char}`}>
                                        <path d={g.d} />
                                    </clipPath>
                                </svg>
                                {GHOSTS.map((layer) => (
                                    <Ghost key={layer} glyph={g} className={layer} />
                                ))}
                                <Channel glyph={g} />
                                <Fault glyph={g} />
                                {SLICES.map((layer) => (
                                    <svg key={layer} className={layer} viewBox={frame(g)} aria-hidden>
                                        <use href={`#letter-${g.char}`} />
                                    </svg>
                                ))}
                                <span className="shine">
                                    <svg viewBox={`0 0 ${g.w} ${g.h}`} aria-hidden>
                                        <path d={g.d} />
                                    </svg>
                                </span>
                            </div>
                        ))}
                    </div>
                    <OpenTag
                        tag={tag}
                        snapped={snapped}
                        onGrab={(e) => void grab(e, e.currentTarget)}
                        wasDragged={() => dragged.current}
                    />
                </div>
            </div>

            <div className="gutter mt-auto grid items-end gap-6 pb-10 pt-[4.75rem] md:pt-12 md:grid-cols-[1fr_auto] md:pb-12">
                <h1
                    data-shelf
                    className="max-w-[23ch] text-[clamp(1.9rem,3.2vw,3rem)] lg:max-w-[40ch] lg:text-balance font-semibold leading-[1.08] tracking-[-0.02em]"
                >
                    I&rsquo;m Salman Khan. Bring me a real problem and I&rsquo;ll hand you back a real product.
                </h1>
                <button
                    type="button"
                    className="btn btn-loose z-20 justify-self-start"
                    onClick={() => (fallen ? putBack() : void knockDown())}
                >
                    <span className="screw" aria-hidden />
                    {fallen ? "Put the sign back up" : "Knock the sign down"}
                    <span className="screw" aria-hidden />
                </button>
            </div>
        </section>
    );
}
