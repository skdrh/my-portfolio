/**
 * Puts my photo under the lights of the city: pink from the left, where the
 * sign hangs, and cold from the right. Only light and colour; the drawing stays.
 *
 *   node scripts/city/photo.mjs
 */
import {fileURLToPath} from "node:url";
import sharp from "sharp";

const at = (name) => fileURLToPath(new URL(`../../public/${name}`, import.meta.url));
const {data, info} = await sharp(at("skdrh-body.webp")).removeAlpha().raw().toBuffer({resolveWithObject: true});
const hex = (code) => [1, 3, 5].map((i) => parseInt(code.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const [DARK, PINK, DEEP, COLD, WARM_TOP, COLD_TOP] = ["#070915", "#e0246f", "#4b3bb8", "#1899bd", "#ffd3e2", "#d8f4ff"].map(hex);

const out = Buffer.alloc(data.length);
for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
        const i = (y * info.width + x) * 3;
        const was = [data[i], data[i + 1], data[i + 2]];
        // The middle, where the face is, keeps more of its own light. The room behind it is dark.
        const near = Math.exp(-(((x / info.width - 0.46) / 0.2) ** 2) - ((y / info.height - 0.45) / 0.34) ** 2);
        const seen = (0.2126 * was[0] + 0.7152 * was[1] + 0.0722 * was[2]) / 255;
        const l = seen ** (2.1 - 0.95 * near) * (0.7 + 0.3 * near);
        const u = x / info.width + (y / info.height - 0.5) * 0.18;
        const mid = u < 0.45 ? mix(PINK, DEEP, smooth(0.0, 0.45, u)) : mix(DEEP, COLD, smooth(0.45, 0.9, u));
        const top = mix(WARM_TOP, COLD_TOP, smooth(0.25, 0.7, u));
        const lit = l < 0.52 ? mix(DARK, mid, smooth(0.02, 0.56, l)) : mix(mid, top, smooth(0.5, 0.97, l));
        const now = mix(lit, mix(DARK, was, 0.96), 0.04 + 0.42 * near);
        for (let c = 0; c < 3; c++) out[i + c] = Math.round(Math.min(255, now[c]));
    }
}
const {size} = await sharp(out, {raw: {width: info.width, height: info.height, channels: 3}}).webp({quality: 90, effort: 6}).toFile(at("skdrh-neon.webp"));
console.log(`skdrh-neon.webp ${Math.round(size / 1024)} KB`);
