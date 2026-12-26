"use client";

import Image from "next/image";
import {type PointerEvent, useCallback, useEffect, useRef, useState} from "react";

type Point = {x: number; y: number};
/** One step of a tear: the two edges of the strip, and how far the white inside of the paper shows. */
type Rip = {left: Point; right: Point; bare: [number, number]};
type Tear = {
    grip: Point;
    finger: Point;
    /** Where the paper bends, and which way it goes from there. */
    tip: Point;
    way: Point;
    half: number;
    pull: number;
    done: number;
    rips: Rip[];
};
type Scrap = {
    el: HTMLElement;
    at: Point;
    speed: Point;
    axis: Point;
    turn: number;
    tumble: number;
    spin: number;
    spinning: number;
    held: boolean;
};
type Sheet = {
    w: number;
    h: number;
    k: number;
    paper: HTMLCanvasElement;
    piece: HTMLCanvasElement;
    stage: HTMLCanvasElement;
    scraps: Scrap[];
    frame: number;
};

/** Room around the poster for the part that hangs over, in poster widths. app/globals.css has it too. */
const ROOM = 0.6;
const STEP = 3;
const LITTER = 7;
const BACK = "#d6d3cc";
const BARE = "#f3f1ec";

const between = (a: number, b: number) => a + Math.random() * (b - a);
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function canvas(w: number, h: number) {
    const el = document.createElement("canvas");
    el.width = Math.ceil(w);
    el.height = Math.ceil(h);
    return el;
}

/** Tears on for one step. The edges are never straight, and never quite parallel. */
function rip(t: Tear, half = t.half) {
    const last = t.rips.at(-1);
    const side = {x: -t.way.y, y: t.way.x};
    const wander = (from: number | undefined) => Math.max(-0.22, Math.min(0.22, (from ?? 0) + between(-0.045, 0.045))) * t.half;
    const off = last ? [last.left, last.right].map((p) => Math.abs((p.x - t.tip.x) * side.x + (p.y - t.tip.y) * side.y) / t.half - 1) : [];
    const [l, r] = [half + wander(off[0]) + between(-0.7, 0.7), half + wander(off[1]) + between(-0.7, 0.7)].map((v) => Math.max(0, half < t.half ? Math.min(v, half) : v));
    const bare = (was = 1.5) => Math.max(0.6, Math.min(4.5, was + between(-1, 1)));
    t.rips.push({
        left: {x: t.tip.x + side.x * l, y: t.tip.y + side.y * l},
        right: {x: t.tip.x - side.x * r, y: t.tip.y - side.y * r},
        bare: [bare(last?.bare[0]), bare(last?.bare[1])],
    });
}

function trace(c: CanvasRenderingContext2D, t: Tear) {
    c.beginPath();
    t.rips.forEach(({left}) => c.lineTo(left.x, left.y));
    for (let i = t.rips.length - 1; i >= 0; i--) c.lineTo(t.rips[i].right.x, t.rips[i].right.y);
    c.closePath();
}

/** Takes the strip out of what is painted so far, and leaves its torn, white edges. */
function cut(c: CanvasRenderingContext2D, t: Tear) {
    c.save();
    c.globalCompositeOperation = "source-atop";
    c.fillStyle = BARE;
    for (const [edge, other, n] of [["left", "right", 0], ["right", "left", 1]] as const) {
        c.beginPath();
        t.rips.forEach((s) => c.lineTo(s[edge].x, s[edge].y));
        for (let i = t.rips.length - 1; i >= 0; i--) {
            const [a, b] = [t.rips[i][edge], t.rips[i][other]];
            const long = Math.hypot(a.x - b.x, a.y - b.y) || 1;
            c.lineTo(a.x + ((a.x - b.x) / long) * t.rips[i].bare[n], a.y + ((a.y - b.y) / long) * t.rips[i].bare[n]);
        }
        c.fill();
    }
    c.globalCompositeOperation = "destination-out";
    trace(c, t);
    c.fill();
    c.restore();
}

/**
 * A poster on a wall: my photo, in black and white. Pull at it and it tears the
 * way paper does, in a strip that bends over your finger, comes off and
 * flutters down to the street. What an older poster left on the wall shows
 * where it was.
 *
 * Until someone touches it, it is a picture and nothing else. Then the picture
 * is copied to a canvas, and frames are drawn only while paper moves.
 */
export function Poster() {
    const root = useRef<HTMLDivElement>(null);
    const sheet = useRef<Sheet | null>(null);
    const [torn, setTorn] = useState(false);
    const [copy, setCopy] = useState(0);

    /** Everything that was made of the old one is gone. */
    const sweep = useCallback(() => {
        const s = sheet.current;
        sheet.current = null;
        if (!s) return;
        cancelAnimationFrame(s.frame);
        s.stage.remove();
        s.scraps.forEach(({el}) => el.remove());
    }, []);
    useEffect(() => sweep, [sweep]);

    const paste = () => {
        sweep();
        root.current?.classList.remove("touched");
        setCopy(copy + 1);
        setTorn(false);
    };

    /** From picture to paper. */
    const touch = () => {
        const el = root.current;
        const img = el?.querySelector("img");
        if (!el || !img?.complete || !img.naturalWidth) return null;
        if (sheet.current) return sheet.current;
        const [w, h] = [el.offsetWidth, el.offsetHeight];
        const k = Math.min(2, window.devicePixelRatio || 1);
        const [paper, piece] = [canvas(w * k, h * k), canvas(w * k, h * k)];
        const stage = canvas((w + 2 * ROOM * w) * k, (h + 2 * ROOM * w) * k);
        const c = paper.getContext("2d", {willReadFrequently: true});
        if (!c) return null;
        c.drawImage(img, 0, 0, paper.width, paper.height);
        stage.className = "paper";
        sheet.current = {w, h, k, paper, piece, stage, scraps: [], frame: 0};
        draw(sheet.current, null);
        img.parentElement?.append(stage);
        el.classList.add("touched");
        return sheet.current;
    };

    /** The paper on the wall and, while it is being pulled, the part that has let go of it. */
    const draw = (s: Sheet, t: Tear | null) => {
        const c = s.stage.getContext("2d");
        const p = s.piece.getContext("2d");
        if (!c || !p) return;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, s.stage.width, s.stage.height);
        c.setTransform(s.k, 0, 0, s.k, ROOM * s.w * s.k, ROOM * s.w * s.k);
        c.drawImage(s.paper, 0, 0, s.w, s.h);
        if (!t || t.rips.length < 2) return;
        cut(c, t);
        lift(s, t);

        // Folded over the line it tears along, so you look at the back of it.
        const {x: ux, y: uy} = t.way;
        const m = t.tip.x * ux + t.tip.y * uy;
        c.save();
        c.shadowColor = "rgb(0 0 0 / 0.5)";
        c.shadowBlur = 9 * s.k;
        c.shadowOffsetY = 5 * s.k;
        c.transform(1 - 2 * ux * ux, -2 * ux * uy, -2 * ux * uy, 1 - 2 * uy * uy, 2 * m * ux, 2 * m * uy);
        p.save();
        p.setTransform(s.k, 0, 0, s.k, 0, 0);
        p.globalCompositeOperation = "source-atop";
        p.globalAlpha = 0.93;
        p.fillStyle = BACK;
        p.fillRect(0, 0, s.w, s.h);
        // Dark where it bends, then bright, then flat.
        const round = p.createLinearGradient(t.tip.x, t.tip.y, t.tip.x - ux * 34, t.tip.y - uy * 34);
        round.addColorStop(0, "rgb(30 32 38 / 0.62)");
        round.addColorStop(0.3, "rgb(60 62 68 / 0.12)");
        round.addColorStop(0.5, "rgb(255 255 255 / 0.55)");
        round.addColorStop(1, "rgb(255 255 255 / 0)");
        p.globalAlpha = 1;
        p.fillStyle = round;
        p.fillRect(0, 0, s.w, s.h);
        p.restore();
        c.drawImage(s.piece, 0, 0, s.w, s.h);
        c.restore();
    };

    /** Copies the strip, and only the strip, to `piece`. */
    const lift = (s: Sheet, t: Tear) => {
        const p = s.piece.getContext("2d");
        if (!p) return;
        p.setTransform(1, 0, 0, 1, 0, 0);
        p.clearRect(0, 0, s.piece.width, s.piece.height);
        p.save();
        p.setTransform(s.k, 0, 0, s.k, 0, 0);
        trace(p, t);
        p.clip();
        p.drawImage(s.paper, 0, 0, s.w, s.h);
        p.restore();
    };

    /** The strip is off. It becomes a thing of its own, with a front and a back. */
    const free = (s: Sheet, t: Tear): Scrap | null => {
        const litter = root.current?.closest(".wall")?.querySelector(".in-air");
        const c = s.paper.getContext("2d");
        if (!root.current || !litter || !c) return null;
        lift(s, t);
        c.setTransform(s.k, 0, 0, s.k, 0, 0);
        cut(c, t);
        draw(s, null);
        const all = t.rips.flatMap(({left, right}) => [left, right]);
        const [xs, ys] = [all.map((p) => Math.min(s.w, Math.max(0, p.x))), all.map((p) => Math.min(s.h, Math.max(0, p.y)))];
        const [x, y] = [Math.min(...xs), Math.min(...ys)];
        const [w, h] = [Math.max(...xs) - x, Math.max(...ys) - y];
        if (w < 3 || h < 3) return null;

        const scrap = document.createElement("div");
        scrap.className = "scrap";
        const [from, to] = [root.current.getBoundingClientRect(), litter.getBoundingClientRect()];
        scrap.style.cssText = `left:${from.left - to.left + x}px;top:${from.top - to.top + y}px;width:${w}px;height:${h}px`;
        for (const side of ["back", "front"]) {
            const face = canvas(w * s.k, h * s.k);
            const f = face.getContext("2d");
            f?.drawImage(s.piece, x * s.k, y * s.k, w * s.k, h * s.k, 0, 0, face.width, face.height);
            if (f && side === "back") {
                f.globalCompositeOperation = "source-atop";
                f.globalAlpha = 0.93;
                f.fillStyle = BACK;
                f.fillRect(0, 0, face.width, face.height);
            }
            face.className = side;
            scrap.append(face);
        }
        litter.append(scrap);
        const far = 2 * ((t.tip.x - x - w / 2) * t.way.x + (t.tip.y - y - h / 2) * t.way.y);
        const made: Scrap = {
            el: scrap,
            at: {x: far * t.way.x, y: far * t.way.y},
            speed: {x: 0, y: 0},
            axis: {x: -t.way.y, y: t.way.x},
            turn: Math.PI,
            tumble: between(1.6, 3.4) * Math.sign(between(-1, 1)),
            spin: 0,
            spinning: between(-0.9, 0.9),
            held: true,
        };
        s.scraps.push(made);
        pose(made);
        while (s.scraps.length > LITTER) s.scraps.shift()?.el.remove();
        return made;
    };

    const pose = ({el, at, axis, turn, spin}: Scrap) => {
        el.style.transform = `translate(${at.x}px, ${at.y}px) rotate(${spin}rad) rotate3d(${axis.x}, ${axis.y}, 0, ${turn}rad)`;
    };

    /** Paper falls slowly when it lies flat on the air, fast on its edge, and slides to the side in between. */
    const fall = useCallback((s: Sheet) => {
        const wall = root.current?.closest(".wall");
        const street = wall?.querySelector(".litter");
        if (s.frame || !wall || !street) return;
        const ground = wall.clientHeight;
        let last = performance.now();
        const tick = (now: number) => {
            const dt = Math.min(0.034, (now - last) / 1000);
            last = now;
            let busy = false;
            for (const p of s.scraps) {
                if (p.held || p.el.classList.contains("down")) continue;
                const flat = Math.abs(Math.cos(p.turn));
                p.speed.y += (950 - (1.4 + 3.6 * flat) * p.speed.y) * dt;
                p.speed.x += (Math.sin(2 * p.turn) * 420 - 1.6 * p.speed.x) * dt;
                p.at.x += p.speed.x * dt;
                p.at.y += p.speed.y * dt;
                p.turn += p.tumble * dt;
                p.spin += p.spinning * dt;
                pose(p);
                const middle = p.el.offsetTop + p.el.offsetHeight / 2 + p.at.y;
                if (middle > ground - 18 - (p.el.offsetLeft % 23)) {
                    // Down, on whichever side is nearer.
                    p.el.classList.add("down");
                    window.setTimeout(() => p.el.isConnected && street.append(p.el), 320);
                    p.el.style.transform = `translate(${p.at.x + p.speed.x * 0.12}px, ${p.at.y}px) scaleY(0.3) rotate(${p.spin * 2}rad) rotate3d(${p.axis.x}, ${p.axis.y}, 0, ${Math.round(p.turn / Math.PI) * Math.PI}rad)`;
                } else busy = true;
            }
            s.frame = busy ? requestAnimationFrame(tick) : 0;
        };
        s.frame = requestAnimationFrame(tick);
    }, []);

    const grab = (e: PointerEvent<HTMLElement>) => {
        const el = root.current;
        const s = touch();
        if (e.button !== 0 || !el || !s) return;
        const place = (p: {clientX: number; clientY: number}) => {
            const box = el.getBoundingClientRect();
            return {x: ((p.clientX - box.left) / box.width) * s.w, y: ((p.clientY - box.top) / box.width) * s.w};
        };
        const grip = place(e);
        const [px, py] = [Math.floor(grip.x * s.k), Math.floor(grip.y * s.k)];
        // Nothing to hold on to where the paper is gone.
        if (!s.paper.getContext("2d")?.getImageData(px, py, 1, 1).data[3]) return;
        e.preventDefault();

        const id = e.pointerId;
        const wall = el.closest(".wall");
        const stop = new AbortController();
        let t: Tear | null = null;
        let off: Scrap | null = null;
        let queued = 0;
        let speed = {x: 0, y: 0};
        let then = {at: grip, time: performance.now()};
        wall?.classList.add("dragging");
        el.classList.add("pulled");

        const begin = (to: Point) => {
            const long = Math.hypot(to.x - grip.x, to.y - grip.y);
            if (long < 5) return null;
            const way = {x: (to.x - grip.x) / long, y: (to.y - grip.y) / long};
            // It has to start somewhere: at the edge of the sheet, behind the finger.
            const edge = Math.min(...([[way.x, grip.x, s.w], [way.y, grip.y, s.h]] as const).map(([v, at, size]) => (Math.abs(v) < 1e-3 ? Infinity : (v > 0 ? at : at - size) / v)));
            const made: Tear = {grip, finger: to, tip: {x: grip.x - way.x * (edge + 8), y: grip.y - way.y * (edge + 8)}, way, half: s.w * between(0.13, 0.22), pull: 0, done: 0, rips: []};
            for (let i = 0; i < (edge + 8) / STEP; i++) {
                rip(made);
                made.tip = {x: made.tip.x + way.x * STEP, y: made.tip.y + way.y * STEP};
            }
            setTorn(true);
            return made;
        };

        const finish = () => {
            if (!t) return;
            // The last bit gives way all at once.
            for (let i = 1; i <= 7; i++) {
                t.tip = {x: t.tip.x + t.way.x * STEP * 0.8, y: t.tip.y + t.way.y * STEP * 0.8};
                rip(t, t.half * (1 - i / 7) ** 0.8);
            }
            off = free(s, t);
            t = null;
        };

        const follow = () => {
            queued = 0;
            if (off) return pose(off);
            if (!t) return;
            const {finger} = t;
            // The paper bends halfway between where you took it and where your finger is now.
            while (t.done * 2 < t.pull) {
                const [dx, dy] = [finger.x - t.tip.x, finger.y - t.tip.y];
                const swing = Math.atan2(t.way.x * dy - t.way.y * dx, t.way.x * dx + t.way.y * dy);
                const a = Math.max(-0.05, Math.min(0.05, swing * 0.2));
                t.way = {x: t.way.x * Math.cos(a) - t.way.y * Math.sin(a), y: t.way.x * Math.sin(a) + t.way.y * Math.cos(a)};
                t.tip = {x: t.tip.x + t.way.x * STEP, y: t.tip.y + t.way.y * STEP};
                t.done += STEP;
                rip(t);
                if (t.tip.x < -4 || t.tip.y < -4 || t.tip.x > s.w + 4 || t.tip.y > s.h + 4) return finish();
            }
            draw(s, t);
        };

        const move = (m: globalThis.PointerEvent) => {
            if (m.pointerId !== id) return;
            const to = place(m);
            const now = performance.now();
            if (now - then.time > 24) {
                const dt = (now - then.time) / 1000;
                speed = {x: (to.x - then.at.x) / dt, y: (to.y - then.at.y) / dt};
                then = {at: to, time: now};
            }
            if (off) {
                off.at.x += to.x - last.x;
                off.at.y += to.y - last.y;
            } else if (t) {
                t.pull = Math.max(t.pull, t.pull + (to.x - last.x) * t.way.x + (to.y - last.y) * t.way.y);
                t.finger = to;
            } else t = begin(to);
            last = to;
            queued ||= requestAnimationFrame(follow);
        };
        let last = grip;

        const release = (u: globalThis.PointerEvent) => {
            if (u.pointerId !== id) return;
            stop.abort();
            cancelAnimationFrame(queued);
            wall?.classList.remove("dragging");
            el.classList.remove("pulled");
            if (sheet.current !== s) return;
            if (t) finish();
            if (!off) return;
            off.held = false;
            if (calm()) {
                off.el.remove();
                return;
            }
            const fast = Math.min(1, 900 / (Math.hypot(speed.x, speed.y) || 1));
            off.speed = {x: speed.x * fast, y: speed.y * fast};
            fall(s);
        };
        window.addEventListener("pointermove", move, {signal: stop.signal});
        window.addEventListener("pointerup", release, {signal: stop.signal});
        window.addEventListener("pointercancel", release, {signal: stop.signal});
    };

    return (
        <div ref={root} className="poster" onPointerDown={grab} onPointerEnter={() => root.current?.classList.add("near")}>
            <span key={copy} className="print">
                <Image
                    src="/poster-city.webp"
                    alt="A poster of Salman Khan (skdrh), founder of dragondevs. It says: I build this city."
                    width={1000}
                    height={1300}
                    preload
                    quality={90}
                    draggable={false}
                    sizes="(min-aspect-ratio: 11/10) 15vw, 28vw"
                />
            </span>
            {torn && (
                <button type="button" className="btn btn-tab" onPointerDown={(e) => e.stopPropagation()} onClick={paste}>
                    New poster
                </button>
            )}
        </div>
    );
}
