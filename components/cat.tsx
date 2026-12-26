"use client";

import {useEffect, useRef} from "react";

/** One picture: where it is on the sheet (x, y, wide, high), where it goes in the street (x, y), the ground under the cat (x, y), how long a metre of cat is there, and how many centimetres it is in the air. */
type Shot = [number, number, number, number, number, number, number, number, number, number];
type Clip = {fps: number; at: Shot[]};
type Book = {wide: number} & Record<string, Clip>;
type Sky = "day" | "night";
type Place = "home" | "spot";
/** What it is doing: a clip, which way through it, and how often. */
type Act = {clip: string; back?: boolean; times?: number; then?: () => void};

const WIDE = "(min-aspect-ratio: 11/10)";
const FADE = 1400;
/** Of the camera in scripts/city/kit.py: how low the horizon is, and the length of the lens, in picture widths. */
const LENS = {desk: {horizon: 0.3431, focal: 0.72}, phone: {horizon: 1.1407, focal: 1.1}};
/** How far it turns its head to look straight at you. `clips()` in motion.py says how it sits. */
const YOU = {desk: {home: 0.55, spot: 0.5}, phone: {home: 1.05, spot: -0.5}};
/** The pictures of a sitting cat: eleven ways to look, from its right to its left, and then these. */
const TURNS = 11;
const FAR = 1.05;
const [DROWSY, SHUT, EARS, DOWN] = [11, 12, 13, 14];

const between = (a: number, b: number) => a + Math.random() * (b - a);
const sky = (): Sky => (document.documentElement.dataset.lights === "off" ? "night" : "day");

/**
 * The cat that lives here. It is always somewhere: on its high place (the cabinet
 * in the street, or on a phone the wall) or down on the road, and it goes from
 * one to the other on its own paws. scripts/city/motion.py made the pictures;
 * this is its mind. It has no plan and no round. It looks where your pointer is,
 * gets bored, and then does what it feels like. Touch it and it moves.
 */
export function Cat() {
    const canvas = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const el = canvas.current;
        const city = el?.closest(".city");
        const pen = el?.getContext("2d");
        if (!el || !city || !pen) return;
        const wide = window.matchMedia(WIDE);
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
        let stop = () => {};

        const live = (format: "desk" | "phone") => {
            let book: Book | null = null;
            let gone = false;
            let timer = 0;
            const files = new Map<string, Promise<Blob>>();
            const sheets = new Map<string, ImageBitmap>();
            const small = window.matchMedia("(max-width: 27rem) and (max-resolution: 2dppx)").matches && format === "phone" ? "-small" : "";

            const file = (name: string) => {
                let blob = files.get(name);
                if (!blob) {
                    blob = fetch(`/city/${format}-cat-${name}${small}.webp`).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(name))));
                    blob.catch(() => files.delete(name));
                    files.set(name, blob);
                }
                return blob;
            };
            /** Pictures take a lot of memory once unpacked, so only what is on now stays that way. */
            const unpack = async (clip: string, mode: Sky) => {
                const name = `${clip}-${mode}`;
                if (sheets.has(name)) return;
                const sheet = await createImageBitmap(await file(name));
                if (gone || sheets.has(name)) return sheet.close();
                sheets.set(name, sheet);
            };
            const pack = (keep: string[]) => {
                for (const [name, sheet] of sheets) {
                    if (keep.some((clip) => name.startsWith(`${clip}-`)) && (name.endsWith(now) || fade < 1)) continue;
                    sheet.close();
                    sheets.delete(name);
                }
            };

            let now = sky();
            let was = now;
            let fade = 1;
            let place: Place = "home";
            let act: (Act & {since: number}) | null = null;
            let resting: string | null = null;  // The clip whose last picture it is in, when it is not sitting.
            let waiting = false;
            let nextAct = performance.now() + between(3500, 6000);
            let last = "";
            let look = YOU[format].home;
            let head = look;
            let bored = 0;
            let eyes = performance.now() + 2000;
            let special = -1;
            let specialTo = 0;
            let tail = -1;
            let tailAt = performance.now() + 1500;
            let mouse: {x: number; y: number; at: number} | null = null;
            let drawn = "";
            let dirty = [0, 0, 0, 0];
            let [offX, offY] = [0, 0];
            let hit = [0, 0, 0, 0];

            const sitting = () => [`${place}-look`, `${place}-tail`];

            /** Draws pictures of the current sky, and while the light changes the old ones under them. */
            const draw = (shots: [string, number][], key: string) => {
                if (!book || key === drawn) return;
                const has = (mode: Sky) => shots.every(([clip]) => sheets.has(`${clip}-${mode}`));
                const layers: [Sky, number][] = fade < 1 && has(was) ? (has(now) ? [[was, 1], [now, fade]] : [[was, 1]]) : has(now) ? [[now, 1]] : has(was) ? [[was, 1]] : [];
                if (!layers.length) return;
                drawn = key;
                pen.clearRect(dirty[0], dirty[1], dirty[2], dirty[3]);
                let [x0, y0, x1, y1] = [1e9, 1e9, 0, 0];
                const [, , , , , , footX, footY, metre, lift] = book[shots[shots.length - 1][0]].at[shots[shots.length - 1][1]];
                // Where it keeps the light off the ground. The higher it jumps, the less.
                const flat = (footY / book.wide - LENS[format].horizon) / LENS[format].focal;
                const dark = Math.max(0, 1 - lift / 70);
                if (flat > 0.02 && dark > 0.02) {
                    const [cx, cy, r] = [footX - offX, footY - offY, metre * (0.2 + lift / 500)];
                    pen.save();
                    pen.translate(cx, cy);
                    pen.scale(1, flat);
                    const shade = pen.createRadialGradient(0, 0, 0, 0, 0, r);
                    shade.addColorStop(0, `rgb(0 0 0 / ${0.6 * dark})`);
                    shade.addColorStop(0.5, `rgb(0 0 0 / ${0.34 * dark})`);
                    shade.addColorStop(1, "transparent");
                    pen.fillStyle = shade;
                    pen.fillRect(-r, -r, 2 * r, 2 * r);
                    pen.restore();
                    [x0, y0, x1, y1] = [cx - r, cy - r * flat, cx + r, cy + r * flat];
                }
                for (const [mode, strength] of layers) {
                    pen.globalAlpha = strength;
                    for (const [clip, k] of shots) {
                        const [sx, sy, w, h, x, y] = book[clip].at[k];
                        pen.drawImage(sheets.get(`${clip}-${mode}`)!, sx, sy, w, h, x - offX, y - offY, w, h);
                        [x0, y0, x1, y1] = [Math.min(x0, x - offX), Math.min(y0, y - offY), Math.max(x1, x - offX + w), Math.max(y1, y - offY + h)];
                    }
                }
                pen.globalAlpha = 1;
                hit = [x0, y0, x1, y1];
                dirty = [Math.floor(x0) - 2, Math.floor(y0) - 2, Math.ceil(x1 - x0) + 4, Math.ceil(y1 - y0) + 4];
            };

            /** Gets the pictures, waits until it looks ahead again, and starts. */
            const begin = async (next: Act) => {
                waiting = true;
                try {
                    await unpack(next.clip, now);
                } catch {
                    waiting = false;
                    nextAct = performance.now() + 8000;
                    return;
                }
                if (gone) return;
                const start = () => {
                    waiting = false;
                    act = {...next, since: performance.now()};
                    el.dataset.does = next.clip;
                    pack([next.clip, ...sitting()]);
                };
                if (resting) return start();
                const settle = () => {
                    if (gone) return;
                    look = 0;
                    special = -1;
                    if (Math.abs(head) < 0.06 && tail < 0) return start();
                    settling = window.setTimeout(settle, 40);
                };
                settle();
            };
            let settling = 0;

            const sit = (at: Place, patience: [number, number]) => () => {
                place = at;
                resting = null;
                el.dataset.does = `${at}-look`;
                head = 0;
                look = YOU[format][at];
                bored = performance.now() + 1500;
                nextAct = performance.now() + between(...patience);
            };
            const go = () => {
                const to: Place = place === "home" ? "spot" : "home";
                // Where it will sit has to be there before it leaves.
                void Promise.all([unpack(`${to}-look`, now), unpack(`${to}-tail`, now)]).then(() => {
                    if (gone) return;
                    void begin({clip: to === "spot" ? "down" : "up", then: sit(to, to === "spot" ? [6000, 13000] : [5000, 11000])});
                }, () => { nextAct = performance.now() + 8000; waiting = false; });
                waiting = true;
            };
            const awake = sit("home", [4000, 8000]);
            const wake = () => void begin({clip: "doze", back: true, then: () => {
                resting = "lie";
                void begin({clip: "lie", back: true, then: () => {
                    awake();
                    if (Math.random() < 0.75) void begin({clip: "stretch", then: awake});
                }});
            }});
            const moods: Record<string, () => void> = {
                go,
                wash: () => void begin({clip: "wash", then: awake}),
                stretch: () => void begin({clip: "stretch", then: awake}),
                nap: () => void begin({clip: "lie", then: () => {
                    resting = "lie";
                    void begin({clip: "doze", then: () => {
                        resting = "doze";
                        void begin({clip: "sleep", times: Math.round(between(5, 11)), then: () => { resting = "doze"; wake(); }});
                    }});
                }}),
            };
            const decide = () => {
                if (city.classList.contains("city-still")) return void (nextAct = Infinity);
                if (place === "spot") return go();
                const bag = ["go", "go", "go", "wash", "wash", "nap", "stretch"].filter((mood) => mood !== last);
                last = bag[Math.floor(Math.random() * bag.length)];
                moods[last]();
            };

            const tick = () => {
                if (gone || !book) return;
                const t = performance.now();
                const asleep = document.hidden || city.classList.contains("city-away");
                timer = window.setTimeout(tick, asleep ? 400 : act ? 1000 / Math.max(12, book[act.clip].fps) / 2 : fade < 1 ? 40 : 66);
                if (asleep) return void (act && (act.since += 400));
                if (fade < 1) {
                    fade = Math.min(1, (t - turned) / FADE);
                    if (fade === 1) pack([...(act ? [act.clip] : []), ...sitting()]);
                }
                if (act) {
                    const {clip, back, times = 1, then, since} = act;
                    const n = book[clip].at.length;
                    const step = Math.floor(((t - since) / 1000) * book[clip].fps);
                    if (step < n * times) {
                        const k = step % n;
                        const shot = back ? n - 1 - k : k;
                        draw([[clip, shot]], `${clip} ${shot} ${fade} ${now}`);
                        return;
                    }
                    act = null;
                    then?.();
                    if (act || resting) return;
                }
                if (resting) {
                    const k = book[resting].at.length - 1;
                    return draw([[resting, k]], `${resting} ${k} ${fade} ${now}`);
                }

                // Sitting. The head follows your pointer, or else whatever a cat sees.
                if (!waiting) {
                    if (mouse && t - mouse.at < 2500) {
                        const box = el.getBoundingClientRect();
                        const k = box.width / el.width;
                        const [x, y] = [box.left + ((hit[0] + hit[2]) / 2) * k, box.top + hit[1] * k];
                        look = YOU[format][place] + Math.atan2(mouse.x - x, 260 + Math.abs(mouse.y - y) * 0.4);
                        bored = t + between(1200, 2600);
                    } else if (t > bored) {
                        look = Math.random() < 0.35 ? YOU[format][place] : between(-FAR, FAR);
                        bored = t + between(1400, 4600);
                        if (Math.random() < 0.25) [special, specialTo] = [Math.random() < 0.5 ? EARS : DOWN, t + 420];
                    }
                    if (t > nextAct) {
                        nextAct = Infinity;
                        decide();
                    }
                }
                look = Math.max(-FAR, Math.min(FAR, look));
                head += Math.max(-0.3, Math.min(0.3, (look - head) * 0.42));
                if (Math.abs(look - head) < 0.02) head = look;
                let shot = Math.round(((head + FAR) / (2 * FAR)) * (TURNS - 1));
                if (shot === (TURNS - 1) / 2) {
                    // These were only taken looking ahead.
                    if (t > eyes) shot = t - eyes < 70 || t - eyes > 170 ? DROWSY : SHUT;
                    else if (special >= 0 && t < specialTo) shot = special;
                }
                if (t > eyes + 240) eyes = t + between(1800, 6500);
                // The tail has a mind of its own.
                if (tail < 0 && t > tailAt && !waiting) tail = t;
                const swing = book[`${place}-tail`];
                let curl = tail < 0 ? 0 : Math.floor(((t - tail) / 1000) * swing.fps * (waiting ? 2 : 1));
                if (curl >= swing.at.length) [curl, tail, tailAt] = [0, -1, t + between(300, 5000)];
                draw([[`${place}-tail`, curl], [`${place}-look`, shot]], `${place} ${curl} ${shot} ${fade} ${now}`);
            };

            let turned = 0;
            const turn = new MutationObserver(() => {
                if (sky() === now) return;
                [was, now] = [now, sky()];
                const on = [...(act ? [act.clip] : []), ...(resting ? [resting] : []), ...sitting()];
                void Promise.all(on.map((clip) => unpack(clip, now))).finally(() => { drawn = ""; });
                [turned, fade] = [performance.now(), 0];
            });
            const move = (e: globalThis.PointerEvent) => { mouse = {x: e.clientX, y: e.clientY, at: performance.now()}; };
            const inside = (e: globalThis.PointerEvent) => {
                const box = el.getBoundingClientRect();
                const k = box.width / el.width;
                const room = e.pointerType === "touch" ? 14 : 4;
                return e.clientX > box.left + hit[0] * k - room && e.clientX < box.left + hit[2] * k + room && e.clientY > box.top + hit[1] * k - room && e.clientY < box.top + hit[3] * k + room;
            };
            /** Touched: awake if it slept, off if it sat. */
            const touch = (e: globalThis.PointerEvent) => {
                move(e);
                if (calm.matches || !book || !inside(e) || (e.target as Element).closest?.("a, button")) return;
                if (act?.clip === "sleep") {
                    act = null;
                    resting = "doze";
                    wake();
                } else if (!act && !resting && !waiting) {
                    nextAct = Infinity;
                    go();
                }
            };

            const start = async () => {
                const found = (await (await fetch(`/city/${format}-cat${small}.json`)).json()) as Book;
                await Promise.all(sitting().map((clip) => unpack(clip, now)));
                if (gone) return;
                // The canvas is as big as everywhere it can be.
                const shots = Object.values(found).filter((clip): clip is Clip => typeof clip === "object").flatMap((clip) => clip.at);
                offX = Math.min(...shots.map((s) => s[4])) - 8;
                offY = Math.min(...shots.map((s) => s[5])) - 8;
                el.width = Math.max(...shots.map((s) => s[4] + s[2])) + 8 - offX;
                el.height = Math.max(...shots.map((s) => Math.max(s[5] + s[3], s[7] + 8))) + 8 - offY;
                const high = format === "desk" ? (found.wide * 1440) / 2560 : (found.wide * 2200) / 1080;
                Object.assign(el.style, {left: `${(offX / found.wide) * 100}%`, top: `${(offY / high) * 100}%`, width: `${(el.width / found.wide) * 100}%`, height: `${(el.height / high) * 100}%`});
                book = found;
                if (calm.matches) {
                    const still = () => draw([[`home-tail`, 0], [`home-look`, Math.round(((YOU[format].home + FAR) / (2 * FAR)) * (TURNS - 1))]], `still ${now} ${fade}`);
                    still();
                    turn.disconnect();
                    const swap = new MutationObserver(() => { now = sky(); fade = 1; void Promise.all(sitting().map((clip) => unpack(clip, now))).then(still); });
                    swap.observe(document.documentElement, {attributeFilter: ["data-lights"]});
                    clean.push(() => swap.disconnect());
                    return;
                }
                tick();
                // The rest comes one after the other, so that nothing else has to wait for it.
                for (const clip of ["down", "spot-look", "spot-tail", "up", "wash", "stretch", "lie", "doze", "sleep"]) {
                    if (gone) return;
                    await file(`${clip}-${now}`).catch(() => {});
                }
            };
            const clean: (() => void)[] = [];
            turn.observe(document.documentElement, {attributeFilter: ["data-lights"]});
            window.addEventListener("pointermove", move, {passive: true});
            window.addEventListener("pointerdown", touch, {passive: true});
            start().catch(() => {});

            stop = () => {
                gone = true;
                window.clearTimeout(timer);
                window.clearTimeout(settling);
                turn.disconnect();
                clean.forEach((f) => f());
                window.removeEventListener("pointermove", move);
                window.removeEventListener("pointerdown", touch);
                sheets.forEach((sheet) => sheet.close());
                sheets.clear();
                pen.clearRect(0, 0, el.width, el.height);
            };
        };

        // Like everything that is not the street itself, it waits until the page is quiet.
        const again = () => {
            stop();
            live(wide.matches ? "desk" : "phone");
        };
        const wait = window.setTimeout(again, 2500);
        wide.addEventListener("change", again);
        return () => {
            window.clearTimeout(wait);
            wide.removeEventListener("change", again);
            stop();
        };
    }, []);

    return <canvas ref={canvas} className="cat" width={1} height={1} />;
}
