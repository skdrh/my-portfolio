/**
 * Prints my photo as a poster: black ink on paper that has been folded, pasted
 * on a wall and rained on. The drawing itself stays as it is.
 *
 *   node scripts/city/photo.mjs
 */
import {fileURLToPath} from "node:url";
import sharp from "sharp";

const at = (name) => fileURLToPath(new URL(`../../public/${name}`, import.meta.url));
/** The paper, the photo on it, and room for a line underneath. app/globals.css has the same proportions. */
const [W, H, EDGE] = [1000, 1300, 56];
const SIDE = W - 2 * EDGE;
const photo = await sharp(at("skdrh-body.webp")).resize(SIDE, SIDE).removeAlpha().greyscale().raw().toBuffer();

let seed = 19;
const luck = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const smooth = (t) => t * t * (3 - 2 * t);
/** Soft noise, about 0 to 1, with bumps `size` pixels wide. */
function clouds(size) {
    const [w, h] = [Math.ceil(W / size) + 2, Math.ceil(H / size) + 2];
    const dots = Float32Array.from({length: w * h}, luck);
    return (x, y) => {
        const [i, j] = [Math.floor(x / size), Math.floor(y / size)];
        const [u, v] = [smooth(x / size - i), smooth(y / size - j)];
        const row = (k) => dots[k * w + i] * (1 - u) + dots[k * w + i + 1] * u;
        return row(j) * (1 - v) + row(j + 1) * v;
    };
}
const [wide, mid, fine, rag] = [clouds(260), clouds(60), clouds(5), clouds(37)];
const height = (x, y) => wide(x, y) * 5 + mid(x, y) * 1.1;
/** Folded once before it went up, clear of the face: a dark line with a light one beside it, worn white in places. */
const fold = (d, along) => (Math.abs(d) < 9 ? (d < 0 ? -1 : 1) * 0.05 * (1 - Math.abs(d) / 9) + (Math.abs(d) < 1.3 ? 0.16 * along : 0) : 0);

const out = Buffer.alloc(W * H * 4);
for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
        const [px, py] = [x - EDGE, y - EDGE];
        const printed = px >= 0 && py >= 0 && px < SIDE && py < SIDE;
        // Ink never gets quite black on this paper, and the paper is never quite white.
        const ink = printed ? photo[py * SIDE + px] / 255 : 1;
        const bend = (height(Math.min(x + 3, W - 1), y) - height(x, Math.min(y + 3, H - 1))) * 0.32;
        const crease = fold(y - H * 0.6 - (mid(x, y) - 0.5) * 5, mid(x, y));
        const tone = 0.055 + ink ** 1.06 * 0.865 + bend + crease + (fine(x, y) - 0.5) * 0.045;
        const i = (y * W + x) * 4;
        for (let c = 0; c < 3; c++) out[i + c] = Math.round(255 * Math.min(1, Math.max(0, tone)));
        // The edge is torn a little, never cut.
        const near = Math.min(x, y, W - 1 - x, H - 1 - y);
        out[i + 3] = Math.round(255 * Math.min(1, Math.max(0, near - rag(x, y) * 5 - fine(x, y) * 1.5 + 1)));
    }
}
const {size} = await sharp(out, {raw: {width: W, height: H, channels: 4}}).webp({quality: 84, alphaQuality: 90, effort: 6}).toFile(at("skdrh-poster.webp"));
console.log(`skdrh-poster.webp ${Math.round(size / 1024)} KB`);
