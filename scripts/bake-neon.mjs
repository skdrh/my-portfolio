/**
 * Bends the dragon logo into neon tubes and bakes them, glow included, into
 * pictures: a live blur is too slow for cheap phones. Run it again after
 * changing public/skdrh-dragon.svg or the colours below:
 *
 *   node scripts/bake-neon.mjs
 *
 * One picture per circuit, so each can strike, flap or fail on its own. Every
 * line it prints is where that circuit hangs, in percent of the logo.
 */
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import sharp from "sharp";

const file = (name) => fileURLToPath(new URL(`../public/${name}`, import.meta.url));
const W = 1958;
const H = 748;
/** The dragon stands on the plaque here. */
const LEDGE = 438;

const ROSE = {glow: "#ff2478", tube: "#ff5c9c", core: "#ffe0ec"};
const BLUE = {glow: "#3d63ff", tube: "#6f8fff", core: "#dbe5ff"};

const [, tx, ty, d] = readFileSync(file("skdrh-dragon.svg"), "utf8").match(/translate\(([-\d.]+),([-\d.]+)\)" d="([^"]+)"/);
const loops = d
    .split("M")
    .filter((s) => s.trim())
    .map((s) => [...s.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m) => [+m[1] + +tx, +m[2] + +ty]));

/** Glass can't follow every nick, so drop points that barely bend the line. */
function simplify(points, slack) {
    if (points.length < 3) return points;
    const [a, b] = [points[0], points[points.length - 1]];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let far = 0;
    let at = 0;
    points.forEach((p, i) => {
        const off = length
            ? Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / length
            : Math.hypot(p[0] - a[0], p[1] - a[1]);
        if (off > far) [far, at] = [off, i];
    });
    if (far <= slack) return [a, b];
    return [...simplify(points.slice(0, at + 1), slack).slice(0, -1), ...simplify(points.slice(at), slack)];
}

const circuitAt = (x, y) => (y > LEDGE ? "plaque" : x < 770 ? "left" : x > 1150 ? "right" : "body");
const circuits = {left: [], right: [], body: [], plaque: []};
for (const loop of loops) {
    const ring = [...loop, loop[0]];
    const xs = loop.map((p) => p[0]);
    const ys = loop.map((p) => p[1]);
    const [w, h] = [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
    if (w < W * 0.9) {
        // A gap inside the drawing. Specks make no tube; the lettering has its own.
        const mid = [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2];
        if (Math.hypot(w, h) > 34 && mid[1] < LEDGE) circuits[circuitAt(...mid)].push(simplify(ring, 2.5));
        continue;
    }
    // The outline runs through every circuit: cut it where one hands over to the next.
    let run = [ring[0]];
    let on = null;
    for (let i = 1; i < ring.length; i++) {
        const c = circuitAt((ring[i][0] + ring[i - 1][0]) / 2, (ring[i][1] + ring[i - 1][1]) / 2);
        if (on && c !== on) {
            circuits[on].push(simplify(run, 2.5));
            run = [ring[i - 1]];
        }
        on = c;
        run.push(ring[i]);
    }
    circuits[on].push(simplify(run, 2.5));
}

const path = (lines) => lines.map((l) => `M${l.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L")}`).join("");
const PAD = 60;
const pc = (n) => `${(n * 100).toFixed(3)}%`;

const baked = Object.entries(circuits).map(async ([name, lines]) => {
    const all = lines.flat();
    const x = Math.floor(Math.min(...all.map((p) => p[0])) - PAD);
    const y = Math.floor(Math.min(...all.map((p) => p[1])) - PAD);
    const w = Math.ceil(Math.max(...all.map((p) => p[0])) + PAD) - x;
    const h = Math.ceil(Math.max(...all.map((p) => p[1])) + PAD) - y;
    const c = name === "plaque" ? BLUE : ROSE;
    const art = path(lines);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}" fill="none" stroke-linejoin="round" stroke-linecap="round">
        <filter id="wide" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"><feGaussianBlur stdDeviation="17"/></filter>
        <filter id="near" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"><feGaussianBlur stdDeviation="5"/></filter>
        <path d="${art}" stroke="${c.glow}" stroke-width="13" opacity="0.55" filter="url(#wide)"/>
        <path d="${art}" stroke="${c.glow}" stroke-width="9" opacity="0.7" filter="url(#near)"/>
        <path d="${art}" stroke="${c.tube}" stroke-width="6.5"/>
        <path d="${art}" stroke="${c.core}" stroke-width="2.6"/>
    </svg>`;
    const {size} = await sharp(Buffer.from(svg)).webp({quality: 72, alphaQuality: 80, effort: 6}).toFile(file(`neon-${name}.webp`));
    return `${name}: left ${pc(x / W)}; top ${pc(y / H)}; width ${pc(w / W)}; height ${pc(h / H)}; (${Math.round(size / 1024)} KB)`;
});
console.log((await Promise.all(baked)).join("\n"));

/* Lights on: the same tubes, switched off. Clear glass with a shadow on the wall. */
const EDGE = 16;
const glass = path(Object.values(circuits).flat());
await sharp(
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W * 0.8}" height="${(H + 2 * EDGE) * 0.8}" viewBox="0 ${-EDGE} ${W} ${H + 2 * EDGE}" fill="none" stroke-linejoin="round" stroke-linecap="round">
        <path d="${glass}" transform="translate(3 7)" stroke="#1b3560" stroke-width="6" opacity="0.2"/>
        <path d="${glass}" stroke="#8b9cb8" stroke-width="7"/>
        <path d="${glass}" stroke="#f7fafc" stroke-width="4"/>
    </svg>`),
)
    .webp({quality: 55, alphaQuality: 60, effort: 6})
    .toFile(file("neon-glass.webp"));
console.log(`glass: top ${pc(-EDGE / H)}; height ${pc((H + 2 * EDGE) / H)};`);
