/**
 * Sets the dragon's eye on fire: a small fluid-ish simulation burning from the
 * eye's own outline, baked into a strip of frames that CSS flips through.
 *
 *   node scripts/bake-fire.mjs
 */
import {fileURLToPath} from "node:url";
import sharp from "sharp";
import {ease, mix, noise} from "./noise.mjs";

/** The eye, in the units of public/skdrh-dragon.svg: a narrow glare along the slant of the brow. */
const FRONT = [907, 184];
const BACK = [955, 155];
/** How far it bulges above and below the line between its corners. */
const LID = 4.5;
const BAG = 8;
/** A slit pupil: how far along the eye it sits, and its half width. */
const PUPIL = {along: 0.46, half: 1.9};
/** The patch of the logo each frame covers. */
const BOX = {x: 876, y: 70, w: 144, h: 136};
const SCALE = 1.5;
const FRAMES = 32;
const FADE = 10; // The last frames melt into the ones before the first, so the loop has no seam.
const SUBSTEPS = 3;
const W = BOX.w * SCALE;
const H = BOX.h * SCALE;

const LONG = Math.hypot(BACK[0] - FRONT[0], BACK[1] - FRONT[1]);
const DIR = [(BACK[0] - FRONT[0]) / LONG, (BACK[1] - FRONT[1]) / LONG];
/** Where a point is in the eye: 0 to 1 along it, and off its axis from -1 (lower lid) to 1 (upper). */
const inEye = (px, py) => {
    const [dx, dy] = [px - FRONT[0], py - FRONT[1]];
    const along = (dx * DIR[0] + dy * DIR[1]) / LONG;
    const up = dx * DIR[1] - dy * DIR[0];
    if (along <= 0 || along >= 1) return null;
    const open = Math.sin(Math.PI * along) ** 0.8;
    const off = up / ((up > 0 ? LID : BAG) * open);
    return Math.abs(off) < 1 ? {along, off} : null;
};
const fuel = new Float32Array(W * H);
const slit = new Float32Array(W * H);
for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
        let n = 0;
        for (let s = 0; s < 16; s++) {
            const eye = inEye(BOX.x + (x + ((s % 4) + 0.5) / 4) / SCALE, BOX.y + (y + (Math.floor(s / 4) + 0.5) / 4) / SCALE);
            if (!eye) continue;
            n++;
            if (Math.abs(eye.along - PUPIL.along) * LONG < PUPIL.half * Math.sqrt(1 - Math.abs(eye.off))) slit[y * W + x] += 1 / 16;
        }
        fuel[y * W + x] = n / 16;
    }

let heat = new Float32Array(W * H);
const at = (f, x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : f[y * W + x]);
const sample = (f, x, y) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    return mix(mix(at(f, i, j), at(f, i + 1, j), x - i), mix(at(f, i, j + 1), at(f, i + 1, j + 1), x - i), y - j);
};
function step(t) {
    const next = new Float32Array(W * H);
    for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
            // Heat climbs, leans back over the head, and curls more the higher it gets.
            const curl = noise(x / 15, y / 17 + t * 0.09, t * 0.05) * 1.15 + noise(x / 6, y / 7 + t * 0.2, 40 + t * 0.09) * 0.8;
            const rise = 1.75 + noise(x / 10, y / 12 + t * 0.1, 80 + t * 0.06) * 0.7;
            const from = sample(heat, x - 1.15 - curl, y + rise);
            const cool = 0.008 + Math.max(0, noise(x / 7, y / 9 + t * 0.17, 120 + t * 0.07)) * 0.042;
            const lit = fuel[y * W + x] * (0.66 + 0.3 * noise(x / 9, y / 9 + t * 0.1, 200 + t * 0.1));
            next[y * W + x] = Math.max(lit, from * 0.992 - cool);
        }
    heat = next;
}

/** Ember to white hot. Yellow is only a sliver on the way to white. */
const RAMP = [[0, 170, 6, 14], [0.3, 236, 28, 10], [0.55, 255, 78, 12], [0.78, 255, 112, 24], [0.92, 255, 164, 92], [1, 255, 238, 220]];
const GLOW = [255, 60, 14];
const DARK = [44, 2, 6];

/** Three box blurs make a soft one. */
function blur(f, r) {
    for (let pass = 0; pass < 3; pass++)
        for (const [dx, dy] of [[1, 0], [0, 1]]) {
            const out = new Float32Array(W * H);
            for (let y = 0; y < H; y++)
                for (let x = 0; x < W; x++) {
                    let sum = 0;
                    for (let k = -r; k <= r; k++) sum += at(f, x + dx * k, y + dy * k);
                    out[y * W + x] = sum / (2 * r + 1);
                }
            f = out;
        }
    return f;
}
const colour = (h) => {
    const i = Math.max(1, RAMP.findIndex(([stop]) => stop >= h));
    const [a, b] = [RAMP[i - 1], RAMP[i]];
    const t = (h - a[0]) / (b[0] - a[0]);
    return [1, 2, 3].map((c) => mix(a[c], b[c], t));
};
const shots = [];
for (let i = -80 * SUBSTEPS; i < (FRAMES + FADE) * SUBSTEPS; i++) {
    step(i + 1000);
    if (i >= 0 && i % SUBSTEPS === 0) shots.push(heat);
}
const strip = Buffer.alloc(W * FRAMES * H * 4);
for (let n = 0; n < FRAMES; n++) {
    // Frames FRAMES.. carry on from the last one, so they lead into the start.
    const fresh = n < FADE ? ease((n + 0.5) / FADE) : 1;
    const fire = shots[n].map((v, p) => Math.min(1, fresh < 1 ? mix(shots[n + FRAMES][p], v, fresh) : v));
    const halo = blur(fire, 5);
    for (let p = 0; p < W * H; p++) {
        const x = p % W;
        const y = (p - x) / W;
        const eye = inEye(BOX.x + (x + 0.5) / SCALE, BOX.y + (y + 0.5) / SCALE);
        // White hot along the middle of the eye, burning down to orange at the lids.
        const h = Math.max(fire[p], eye ? 1 - 0.42 * Math.abs(eye.off) ** 1.2 - 0.12 * (1 - fire[p]) : 0);
        const flame = Math.max(fuel[p], Math.min(1, fire[p] * 2.6));
        const glow = Math.min(0.6, halo[p] * 1.5) * (1 - flame);
        const alpha = flame + glow;
        const o = (y * W * FRAMES + n * W + x) * 4;
        const hot = colour(h).map((c, i) => mix(c, DARK[i], slit[p] * 0.92));
        for (let i = 0; i < 3; i++) strip[o + i] = alpha ? (hot[i] * flame + GLOW[i] * glow) / alpha : GLOW[i];
        strip[o + 3] = 255 * alpha;
    }
}
const {size} = await sharp(strip, {raw: {width: W * FRAMES, height: H, channels: 4}})
    .webp({quality: 70, alphaQuality: 75, effort: 6})
    .toFile(fileURLToPath(new URL("../public/neon-fire.webp", import.meta.url)));
const pc = (n) => `${(n * 100).toFixed(3)}%`;
console.log(`fire: left ${pc(BOX.x / 1958)}; top ${pc(BOX.y / 748)}; width ${pc(BOX.w / 1958)}; height ${pc(BOX.h / 748)}; ${FRAMES} frames, ${W}x${H} (${Math.round(size / 1024)} KB)`);
