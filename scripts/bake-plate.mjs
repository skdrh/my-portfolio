/**
 * The metal plate the letters are bolted to: old paint, rust from the edges in,
 * rivets that have wept for years, and clean paint where a letter kept the
 * weather off. And the scrap the Open tag is made of. Two pictures of each,
 * one for each state of the lights.
 *
 *   node scripts/bake-plate.mjs
 */
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import sharp from "sharp";
import {ease, hash, mix, noise} from "./noise.mjs";

const path = (name) => fileURLToPath(new URL(`../${name}`, import.meta.url));
const SCALE = 1.25;
const [LOGO_W, LOGO_H] = [1958, 748];

/* The outline of the plate, from the logo. */
const [, tx, ty, d] = readFileSync(path("public/skdrh-dragon.svg"), "utf8").match(/translate\(([-\d.]+),([-\d.]+)\)" d="([^"]+)"/);
const outline = [...d.split("M").filter((s) => s.trim())[0].matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m) => [+m[1] + +tx, +m[2] + +ty]).filter(([, y]) => y >= 438);

/* The letters, where the sign hangs over the logo (.logo in globals.css). */
const K = LOGO_W / 1.85268 / 4181;
const letters = [...readFileSync(path("data/glyphs.ts"), "utf8").matchAll(/x: (\d+),\s+y: (\d+),[\s\S]*?d: "([^"]+)"/g)];
const shape = (style) =>
    `<g transform="translate(454.8 492.3) scale(${K})">${letters.map(([, x, y, g]) => `<path transform="translate(${x} ${y})" d="${g}" ${style}/>`).join("")}</g>`;
const RIVETS = [];
for (let x = 470; x <= 1500; x += 103) RIVETS.push([x, 457]);
for (let x = 418; x <= 1560; x += 103.8) RIVETS.push([x, 731]);
for (const y of [540, 600, 660]) RIVETS.push([404 + (y - 540) * -0.05, y], [1562, y]);
/** Bolt holes behind each letter, in the units of data/glyphs.ts. */
const HOLES = [[140, 200], [560, 600], [200, 110], [190, 660], [640, 660], [205, 130], [190, 640], [740, 370], [205, 130], [180, 660], [670, 660], [200, 120], [185, 660], [655, 120], [650, 660]]
    .map(([x, y], i) => [x, y, [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 4][i]])
    .map(([x, y, i]) => [454.8 + (+letters[i][1] + x) * K, 492.3 + (+letters[i][2] + y) * K]);

/**
 * `box` is the patch a picture covers. The big one is in the units of the logo.
 * Hazard stripes run along its bottom right, vents along its bottom left.
 */
const PLATES = {
    plate: {
        box: {x: 320, y: 436, w: 1326, h: 312},
        outline,
        kept: shape('fill="#fff" stroke="#fff" stroke-width="6"'),
        rivets: RIVETS,
        holes: HOLES,
        seams: [724, 1236],
        hazard: {x: 1266, y: 703, w: 238, h: 17},
        vent: {x: 446, y: 704, w: 150, gap: 15},
    },
    // Torn off something bigger, by hand.
    scrap: {
        box: {x: 0, y: 0, w: 220, h: 100},
        outline: [[5, 13], [38, 7], [44, 12], [128, 3], [212, 8], [217, 46], [209, 52], [214, 74], [193, 95], [146, 90], [139, 96], [52, 92], [17, 97], [3, 78], [8, 50]],
        kept: "",
        rivets: [[22, 24], [198, 24], [196, 78], [22, 80]],
        holes: [],
        seams: [],
        hazard: {x: 0, y: 0, w: 0, h: 0},
        vent: {x: 0, y: 0, w: 0, gap: 1},
        // A small thing, so finer rust.
        fine: 1.9,
    },
};

const fbm = (x, y, z) => noise(x, y, z) * 0.5 + noise(x * 2.1, y * 2.1, z + 7) * 0.27 + noise(x * 4.3, y * 4.3, z + 13) * 0.15 + noise(x * 8.9, y * 8.9, z + 19) * 0.08;
const step = (a, b, v) => ease(Math.max(0, Math.min(1, (v - a) / (b - a))));
const blend = (a, b, t) => a.map((c, i) => mix(c, b[i], t));

const LOOKS = {
    day: {paint: [158, 172, 192], fresh: [205, 214, 226], bare: [116, 124, 136], rust: [[84, 40, 24], [156, 78, 38], [205, 122, 62]], hazard: [[238, 178, 52], [38, 42, 52]], gain: 1},
    night: {paint: [36, 47, 88], fresh: [48, 62, 112], bare: [66, 76, 112], rust: [[34, 15, 20], [98, 42, 32], [168, 82, 44]], hazard: [[186, 128, 40], [12, 15, 30]], gain: 1},
};

async function bake(plateName, {box, outline, kept, rivets, holes, seams, hazard, vent, fine = 1}) {
    const W = Math.round(box.w * SCALE);
    const H = Math.round(box.h * SCALE);
    const mask = async (content, blur = 0) => {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${box.x} ${box.y} ${box.w} ${box.h}"><rect x="0" y="0" width="${LOGO_W}" height="${LOGO_H}" fill="#000"/>${content}</svg>`;
        let image = sharp(Buffer.from(svg)).removeAlpha().greyscale();
        if (blur) image = image.blur(blur);
        return image.raw().toBuffer();
    };
    const poly = `<polygon points="${outline.map((p) => p.join(",")).join(" ")}" fill="#fff"/>`;
    const [plate, clean] = await Promise.all([mask(poly), mask(kept, 0.9)]);
    const channels = (data) => data.length / (W * H);
    const plateAt = (p) => plate[p * channels(plate)] / 255;
    const cleanAt = (p) => clean[p * channels(clean)] / 255;

    /** How far a point is from the edge of the plate. */
    const edges = outline.map((a, i) => [a, outline[(i + 1) % outline.length]]);
    const toEdge = (x, y) => {
        let best = 1e9;
        for (const [[ax, ay], [bx, by]] of edges) {
            const [vx, vy] = [bx - ax, by - ay];
            const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1)));
            best = Math.min(best, Math.hypot(x - ax - vx * t, y - ay - vy * t));
        }
        return best;
    };

    /** Everything about a point that does not depend on the light. */
    const field = Array.from({length: W * H}, (_, p) => {
        if (!plateAt(p)) return null;
        const x = box.x + ((p % W) + 0.5) / SCALE;
        const y = box.y + (Math.floor(p / W) + 0.5) / SCALE;
        const edge = toEdge(x, y);
        const saved = cleanAt(p);
        const wear = fbm((x * fine) / 46, (y * fine) / 38, 3);
        // Water runs down: long thin noise, stronger the lower it gets.
        const streak = fbm(x / 7, y / 120, 31) * 0.5 + 0.5;
        let rust = wear * 1.05 + 0.62 * Math.exp(-edge / 15) + (streak - 0.5) * 0.62 + ((y - box.y - box.h / 2) / box.h) * 0.24 - saved * 0.62;
        let light = 0;
        let hole = 0;
        for (const [rx, ry] of rivets) {
            const [dx, dy] = [x - rx, y - ry];
            const far = Math.hypot(dx, dy);
            if (far > 70) continue;
            rust += 0.5 * Math.exp(-far / 7);
            // The weeping under it.
            if (dy > 0) rust += 0.42 * Math.exp(-Math.abs(dx + noise(y / 9, rx, 2) * 1.4) / 2.6) * Math.exp(-dy / 34) * (1 - saved);
            if (far < 5.4) light += ((-dx - dy) / 5.4) * 0.34 + 0.1;
            else if (far < 7.4) light -= 0.34 * (dx + dy > 0 ? 1 : 0.35);
        }
        for (const [hx, hy] of holes) {
            const far = Math.hypot(x - hx, y - hy);
            if (far > 40) continue;
            rust += 0.55 * Math.exp(-far / 4.5) + (y > hy ? 0.4 * Math.exp(-Math.abs(x - hx) / 2) * Math.exp(-(y - hy) / 14) : 0);
            if (far < 3.6) hole = 0.9;
            else if (far < 5 && x - hx + y - hy > 0) light += 0.25;
        }
        for (const sx of seams) {
            const off = x - sx - noise(y / 60, sx, 5) * 0.6;
            rust += 0.34 * Math.exp(-Math.abs(off) / 5) * (1 - saved * 0.6);
            if (Math.abs(off) < 1.5) hole = Math.max(hole, 0.72);
            else if (off > 0 && off < 3) light += 0.2;
        }
        const inVent = x > vent.x && x < vent.x + vent.w && y > vent.y && y < vent.y + 17;
        if (inVent) {
            // Slanted slots.
            const u = (((x + (y - vent.y) * 0.5) % vent.gap) + vent.gap) % vent.gap;
            if (u < 7) hole = Math.max(hole, 0.86);
            else if (u < 8.6) light += 0.24;
        }
        const inHazard = x > hazard.x && x < hazard.x + hazard.w && y > hazard.y && y < hazard.y + hazard.h;
        // Bevel: the top edge catches light, the bottom one doesn't.
        if (edge < 4) light += y < box.y + box.h * 0.4 ? 0.2 : -0.22;
        // Scratches, down to the metal.
        const scratch = step(0.63, 0.7, noise(x / 90 + y / 11, y / 60 - x / 300, 51)) * step(0.1, 0.5, noise(x / 50, y / 50, 57));
        const grain = hash(p % W, Math.floor(p / W), 9) - 0.5;
        // Rust is lumpy: light it from the top left by its own slope.
        const lump = (fbm(x / 9, y / 9, 71) - fbm((x + 1.2) / 9, (y + 1.2) / 9, 71)) * 1.35;
        return {rust, light, hole, kept: saved, scratch, grain, lump, wear, stripe: inHazard ? ((x + y) % 26 < 13 ? 1 : 2) : 0, tone: fbm(x / 17, y / 15, 90)};
    });

    for (const [name, look] of Object.entries(LOOKS)) {
        const out = Buffer.alloc(W * H * 4);
        field.forEach((f, p) => {
            if (!f) return;
            let c = blend(look.paint, look.fresh, f.kept * 0.9);
            c = c.map((v) => v * (1 + f.wear * 0.16 + f.tone * 0.08));
            if (f.stripe) c = blend(c, look.hazard[f.stripe - 1], 0.88 - step(0.0, 0.5, f.tone) * 0.75);
            c = blend(c, look.bare, f.scratch * 0.75);
            const chipped = step(0.34, 0.41, f.rust);
            // A pale lip where the paint is lifting, then the rust itself.
            c = blend(c, look.bare, step(0.27, 0.34, f.rust) * 0.5);
            const depth = Math.max(0, Math.min(1, 0.48 + f.tone * 0.95 + (f.rust - 0.5) * -0.35));
            const [low, mid, high] = look.rust;
            const rust = depth < 0.5 ? blend(low, mid, depth * 2) : blend(mid, high, depth * 2 - 1);
            c = blend(c, rust.map((v) => v * (1 + f.lump)), chipped * 0.94);
            // Stains around it.
            c = blend(c, look.rust[1], step(0.02, 0.3, f.rust) * (1 - chipped) * 0.34);
            const shade = (1 + f.light + f.grain * 0.07) * (1 - f.hole) * look.gain;
            for (let i = 0; i < 3; i++) out[p * 4 + i] = Math.max(0, Math.min(255, c[i] * shade));
            out[p * 4 + 3] = 255 * plateAt(p);
        });
        const {size} = await sharp(out, {raw: {width: W, height: H, channels: 4}}).webp({quality: 68, alphaQuality: 80, effort: 6}).toFile(path(`public/${plateName}-${name}.webp`));
        console.log(`${plateName}-${name}: ${W}x${H} (${Math.round(size / 1024)} KB)`);
    }
}
await Promise.all(Object.entries(PLATES).map(([name, spec]) => bake(name, spec)));
const pc = (n) => `${(n * 100).toFixed(3)}%`;
const {box} = PLATES.plate;
console.log(`left ${pc(box.x / LOGO_W)}; top ${pc(box.y / LOGO_H)}; width ${pc(box.w / LOGO_W)}; height ${pc(box.h / LOGO_H)}`);
