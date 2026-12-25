/**
 * What the sign does on its own. With the lights off the neon has a bad
 * signal; in daylight the letters catch the sun, and slip a little less often.
 *
 * Every burst is made up on the spot. Tears are cut once, then the GPU moves
 * the pieces: only `transform` and `opacity` ever animate, so it stays smooth on
 * slow phones. It moves edges and never blinks the whole sign, so it is safe to
 * look at. globals.css has the layers and colours.
 */
type Range = [number, number];

const between = (a: number, b: number) => a + Math.random() * (b - a);
const whole = (a: number, b: number) => Math.floor(between(a, b + 1));
const side = () => (Math.random() < 0.5 ? -1 : 1);

/** A clip path that shows only these bands, in percent from the top. */
const show = (bands: Range[]) =>
    `polygon(${bands.map(([a, b]) => `0 ${a}%, 100% ${a}%, 100% ${b}%, 0 ${b}%`).join(", ")})`;

/** Thin bands that never overlap, top to bottom. */
function tear(count: number): Range[] {
    const room = 100 / count;
    return Array.from({length: count}, (_, i) => {
        const height = between(2, 8);
        const top = between(i * room, (i + 1) * room - height);
        return [top, top + height];
    });
}

/** Runs while the sign is on screen, the tab is open and motion is welcome. */
export function startSign(sign: HTMLElement) {
    const letters = [...sign.querySelectorAll<HTMLElement>(".letter")].map((el) => ({
        el,
        face: el.querySelector<SVGElement>(".face")!,
        ghosts: [...el.querySelectorAll<SVGElement>(".ghost")],
        slices: [...el.querySelectorAll<SVGElement>(".slice")],
        shine: el.querySelector<HTMLElement>(".shine")!,
    }));
    const wings = [...(sign.parentElement?.querySelectorAll<HTMLElement>(".circuit-left, .circuit-right") ?? [])];
    const eye = sign.parentElement?.querySelector<HTMLElement>(".eye");
    const faults = [...sign.querySelectorAll<SVGElement>(".fault")];
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const isDark = () => document.documentElement.dataset.lights === "off";
    let moving: Animation[] = [];
    let glints: Animation[] = [];
    let timer = 0;
    let glintTimer = 0;
    let dragonTimer = 0;
    let faultTimer = 0;
    let last = -1;
    let seen = false;

    const clear = () => {
        moving.forEach((a) => a.cancel());
        moving = [];
        for (const {face, ghosts, slices} of letters) {
            for (const el of [face, ...ghosts, ...slices]) el.style.clipPath = "";
        }
    };

    /** One tear, held for a few uneven frames. Returns how long it lasts. */
    const slip = (hit: typeof letters) => {
        const unit = Math.min(7, Math.max(4, sign.offsetWidth / 100));
        const holds = Array.from({length: whole(2, 5)}, () => between(28, 75));
        const total = holds.reduce((a, b) => a + b, 0);
        // Fewer cuts when every letter tears, to keep the layers down on slow phones.
        const bands = tear(whole(1, hit === letters ? 2 : 3));
        const rest: Range[] = [];
        let from = 0;
        for (const [a, b] of bands) {
            rest.push([from, a]);
            from = b;
        }
        rest.push([from, 100]);

        const track = (frame: (n: number) => Keyframe) => {
            let at = 0;
            const frames = holds.map((hold, n) => {
                const f = {...frame(n), offset: at / total, easing: "steps(1, end)"};
                at += hold;
                return f;
            });
            return [...frames, {...frames[frames.length - 1], offset: 1}];
        };
        const x = (px: number) => `translate3d(${px.toFixed(2)}px, 0, 0)`;
        // Mostly a nudge, now and then a real jump.
        const cuts = bands.map(() =>
            track(() => {
                const still = Math.random() < 0.2;
                const far = Math.random() < 0.2 ? between(1.4, 2.4) : between(0.4, 1.1);
                return {opacity: 1, transform: x(still ? 0 : side() * unit * far)};
            }),
        );
        const fringe = side() * unit;
        const drift = holds.map(() => ({
            opacity: Math.random() < 0.25 ? 0 : 0.75,
            by: fringe * between(0.2, 0.5),
        }));
        const edges = [1, -1].map((way) =>
            track((n) => ({opacity: drift[n].opacity, transform: x(way * drift[n].by)})),
        );
        const top = between(-20, 60);
        const area = show([[Math.max(0, top), Math.min(100, top + between(25, 70))]]);

        const move = (el: Element, frames: Keyframe[]) =>
            moving.push(el.animate(frames, {duration: total, fill: "forwards"}));
        for (const {face, ghosts, slices} of hit) {
            face.style.clipPath = show(rest);
            ghosts.forEach((el, i) => {
                el.style.clipPath = area;
                move(el, edges[i]);
            });
            bands.forEach((band, i) => {
                slices[i].style.clipPath = show([band]);
                move(slices[i], cuts[i]);
            });
        }
        return total;
    };

    const later = (next: () => void, ms: number) => {
        timer = window.setTimeout(next, ms);
    };
    const settle = () => {
        clear();
        // Skewed, so bursts bunch up and then leave the sign alone for a while.
        const luck = Math.random() ** 2;
        later(burst, isDark() ? 500 + luck * 5500 : 2500 + luck * 9000);
    };
    const burst = () => {
        const kind = Math.random();
        const first = whole(0, letters.length - 1);
        if (isDark() && kind < 0.15) {
            // A loose connection: one letter sags for a moment.
            const low = between(0.45, 0.7);
            const hold = between(50, 140);
            moving.push(letters[first].el.animate({opacity: [low, low]}, hold));
            return later(settle, hold);
        }
        const hit = kind < 0.55 ? letters.slice(first, first + whole(1, 2)) : letters;
        let slips = hit === letters ? whole(1, 3) : 1;
        const next = () => {
            clear();
            if (!slips--) return settle();
            later(next, slip(hit));
        };
        next();
    };

    /** The sun runs over the letters, left to right, one straight band across the word. */
    const glint = () => {
        const width = sign.offsetWidth;
        const lean = Math.tan((20 * Math.PI) / 180);
        const duration = between(1000, 1500);
        const speed = width / duration;
        glints = letters.map(({el, shine}) => {
            const start = -shine.offsetWidth;
            const end = el.offsetWidth + el.offsetHeight * lean;
            const time = {duration: (end - start) / speed, delay: el.offsetLeft / speed};
            // The letter inside moves the other way, so only the light travels.
            shine.firstElementChild!.animate(
                [
                    {transform: `skewX(20deg) translateX(${-start}px)`},
                    {transform: `skewX(20deg) translateX(${-end}px)`},
                ],
                time,
            );
            return shine.animate(
                [
                    {opacity: 1, transform: `translateX(${start}px) skewX(-20deg)`},
                    {opacity: 1, transform: `translateX(${end}px) skewX(-20deg)`},
                ],
                time,
            );
        });
        glintTimer = window.setTimeout(glint, between(4500, 11000));
    };

    /** The dragon shifts on its perch: a blink, or a flap in hard steps like an old animated sign. */
    const stir = () => {
        if (Math.random() < 0.55) {
            eye?.animate({transform: ["scaleY(0.1)", "scaleY(0.1)"]}, 130);
        } else {
            const beats = whole(1, 3);
            const up = between(5, 8);
            wings.forEach((wing, i) => {
                const way = i ? -1 : 1;
                const pose = (deg: number) => ({transform: `rotate(${(way * deg).toFixed(1)}deg)`, easing: "steps(1, end)"});
                wing.animate([pose(up), pose(-up * 0.6), pose(0)], {duration: 420, iterations: beats});
            });
        }
        dragonTimer = window.setTimeout(stir, between(2500, 8000));
    };

    /** A loose wire somewhere in the word: a rod stutters, or gives up for a second. Never the same one twice running. */
    const stutter = () => {
        let pick = whole(0, faults.length - 1);
        if (pick === last) pick = (pick + 1) % faults.length;
        last = pick;
        const frames: [number, number][] = [];
        for (let dips = whole(2, 3); dips; dips--) frames.push([between(0, 0.2), between(50, 130)], [between(0.7, 1), between(90, 260)]);
        if (Math.random() < 0.4) frames.push([0, between(500, 1600)], [0.6, 60], [0.1, 90]);
        const total = frames.reduce((sum, [, hold]) => sum + hold, 0);
        let at = 0;
        const track: Keyframe[] = frames.map(([opacity, hold]) => {
            const frame = {opacity, offset: at / total, easing: "steps(1, end)"};
            at += hold;
            return frame;
        });
        faults[pick]?.animate([...track, {opacity: 1, offset: 1}], total);
        // Now and then a second one goes before the first is back.
        faultTimer = window.setTimeout(stutter, Math.random() < 0.25 ? between(150, 500) : total + between(500, 2600));
    };

    const check = () => {
        window.clearTimeout(timer);
        window.clearTimeout(glintTimer);
        window.clearTimeout(dragonTimer);
        window.clearTimeout(faultTimer);
        clear();
        glints.forEach((a) => a.cancel());
        if (!seen || document.hidden || calm.matches) return;
        // Not before the power-on in globals.css is over.
        later(burst, isDark() ? 4800 : 4000);
        if (isDark()) {
            dragonTimer = window.setTimeout(stir, 5200);
            faultTimer = window.setTimeout(stutter, 4000);
        }
        else glintTimer = window.setTimeout(glint, 900);
    };

    const lights = new MutationObserver(check);
    lights.observe(document.documentElement, {attributes: true, attributeFilter: ["data-lights"]});
    const view = new IntersectionObserver(([entry]) => {
        seen = entry.isIntersecting;
        check();
    });
    view.observe(sign);
    calm.addEventListener("change", check);
    document.addEventListener("visibilitychange", check);
    return () => {
        seen = false;
        check();
        lights.disconnect();
        view.disconnect();
        calm.removeEventListener("change", check);
        document.removeEventListener("visibilitychange", check);
    };
}
