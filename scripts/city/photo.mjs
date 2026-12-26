/**
 * Prints my photo as a poster and pastes it up: black ink on cheap paper that
 * was rolled, folded, brushed flat with glue and rained on. Under it is what is
 * left of an older one, for whoever tears this one off (components/poster.tsx).
 * The drawing itself stays as it is.
 *
 *   node scripts/city/photo.mjs
 */
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import sharp from "sharp";

const at = (name) => fileURLToPath(new URL(name, import.meta.url));
const pub = (name) => at(`../../public/${name}`);
/** app/globals.css and components/poster.tsx have the same proportions. */
const [W, H, EDGE] = [1000, 1300, 28];
const [STRIP, FLOOR] = [118, 900];

/* ---------- The letters: one stroke of a wide, square pen, corners cut off. ---------- */

const PEN = {
    A: [60, "M0 100V16L16 0H44L60 16V100M0 60H60"], B: [60, "M0 0H42L56 13V36L44 48L60 62V85L45 100H0zM0 48H44"], C: [60, "M60 24V16L44 0H16L0 16V84L16 100H44L60 84V76"],
    D: [60, "M0 0H42L60 18V82L42 100H0z"], E: [56, "M56 0H0V100H56M0 50H44"], G: [60, "M60 22V16L44 0H16L0 16V84L16 100H44L60 84V54H34"], H: [60, "M0 0V100M60 0V100M0 50H60"],
    I: [0, "M0 0V100"], K: [58, "M0 0V100M58 0V20L28 50H0M28 50L58 80V100"], L: [54, "M0 0V100H54"], M: [74, "M0 100V0L37 42L74 0V100"], N: [60, "M0 100V0L60 100V0"],
    O: [60, "M16 0H44L60 16V84L44 100H16L0 84V16z"], R: [60, "M0 100V0H44L60 16V40L46 54H0M34 54L60 80V100"], S: [60, "M60 20V16L44 0H16L0 16V36L14 50H46L60 64V84L44 100H16L0 84V80"],
    T: [64, "M0 0H64M32 0V100"], U: [60, "M0 0V84L16 100H44L60 84V0"], V: [60, "M0 0V58L30 100L60 58V0"], Y: [60, "M0 0V32L30 58L60 32V0M30 58V100"], " ": [16, ""],
};
/** Words `wide` pixels wide and `high` pixels high, or as wide as they come. */
function words(text, x, y, high, {wide, pen = 21, gap = 36, colour = "#fff"} = {}) {
    let long = -gap;
    const marks = [...text].map((c) => {
        const mark = `<path transform="translate(${long + gap} 0)" d="${PEN[c][1]}"/>`;
        long += gap + PEN[c][0];
        return mark;
    });
    const tall = high / (100 + pen);
    const k = wide ? wide / (long + pen) : tall;
    return `<g transform="translate(${x} ${y}) scale(${k} ${tall}) translate(${pen / 2} ${pen / 2})" fill="none" stroke="${colour}" stroke-width="${pen}" stroke-linecap="square" stroke-miterlimit="8">${marks.join("")}</g>`;
}
/** Code 39, so a scanner reads it. */
const BARS = {"*": "nwnnwnwnn", S: "nnwnnnwwn", K: "wnnnnnnww", D: "nnnnwwnnw", R: "wnnnnnwwn", H: "wnnnnwwnn"};
function barcode(text, x, y, wide, high) {
    let [at_, out] = [0, ""];
    for (const c of `*${text}*`) {
        [...BARS[c]].forEach((b, i) => {
            const w = b === "w" ? 2.6 : 1;
            if (i % 2 === 0) out += `<path d="M${at_} 0h${w}v1h${-w}z"/>`;
            at_ += w;
        });
        at_ += 1;
    }
    return `<g fill="#fff" transform="translate(${x} ${y}) scale(${wide / (at_ - 1)} ${high})">${out}</g>`;
}
const cross = (x, y, c = "#fff") => `<path d="M${x - 11} ${y}h22M${x} ${y - 11}v22" stroke="${c}" stroke-width="3"/>`;

const claw = readFileSync(at("art/dragondevs.svg"), "utf8").replace(/<\?xml.*?\?>/, "");
const [L, T, R, B] = [EDGE, EDGE, W - EDGE, H - EDGE];
const left = L + STRIP;
const line = 128;
const headline = words("I BUILD", L + 34, FLOOR + 40, line, {wide: 604}) + words("THIS CITY", L + 34, FLOOR + 40 + line + 34, line, {wide: R - L - 68});
/** Two thirds down, the print slipped a little to the side. */
const slip = FLOOR + 40 + line * 1.62 + 34;
const design = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}">
    <clipPath id="up"><path d="M0 0H${W}V${slip}H0z"/></clipPath><clipPath id="down"><path d="M0 ${slip + 5}H${W}V${H}H0z"/></clipPath>
    <path fill="#000" d="M${L} ${T}H${left}V${FLOOR - 70}L${left + 70} ${FLOOR}H${R - 210}L${R - 170} ${FLOOR - 40}H${R}V${B}H${L}z"/>
    <g clip-path="url(#up)">${headline}</g><g clip-path="url(#down)" transform="translate(-13 0)">${headline}</g>
    ${barcode("SKDRH", L + 676, FLOOR + 40, 234, 72)}${words("SKDRH", L + 676, FLOOR + 40 + 88, 40, {wide: 234, pen: 16})}
    <g transform="translate(${L + 38} ${FLOOR - 40}) rotate(-90)">${words("DRAGONDEVS", 0, 0, 44, {pen: 17, gap: 38})}</g>
    <g transform="translate(${L + 38} ${FLOOR - 440}) rotate(-90)">${words("SALMAN KHAN", 0, 14, 20, {pen: 15, gap: 44})}</g>
    ${cross(L + STRIP / 2, T + 140)}
    <path fill="none" stroke="#fff" stroke-width="5" d="M${R - 26} ${T + 200}v60M${R - 26} ${T + 276}v14M${left + 26} ${T + 70}v-44h44"/>
</svg>`;

/** The face, and none of the lettering on the wall behind it. */
const zoom = (R - left) / 0.71;
const face = await sharp(pub("skdrh-body.webp")).resize(Math.round(zoom), Math.round(zoom), {kernel: "lanczos3"}).removeAlpha().greyscale().sharpen({sigma: 1.1})
    .extract({left: Math.round(zoom * 0.262), top: Math.round(zoom * 0.03), width: R - left, height: FLOOR - T}).toBuffer();
const logo = await sharp(Buffer.from(claw)).resize({width: 74}).ensureAlpha().toBuffer({resolveWithObject: true});
const badge = await sharp({create: {width: logo.info.width, height: logo.info.height, channels: 3, background: "#fff"}}).joinChannel(await sharp(logo.data).extractChannel(3).toBuffer()).png().toBuffer();
const ink = await sharp({create: {width: W, height: H, channels: 3, background: "#fff"}})
    .composite([{input: face, left, top: T}, {input: Buffer.from(design)}, {input: badge, left: L + 22, top: T + 34}])
    .greyscale().raw().toBuffer();

/* ---------- The paper. ---------- */

let seed = 19;
const luck = (a = 0, b = 1) => a + ((seed = (seed * 48271) % 2147483647) / 2147483647) * (b - a);
const smooth = (t) => t * t * (3 - 2 * t);
const clamp = (v) => Math.min(1, Math.max(0, v));
const step = (a, b, v) => smooth(clamp((v - a) / (b - a)));
/** Soft noise, about 0 to 1, with bumps `size` pixels wide and `tall` pixels high. */
function clouds(size, tall = size) {
    const [w, h] = [Math.ceil((W + 80) / size) + 2, Math.ceil((H + 80) / tall) + 2];
    const dots = Float32Array.from({length: w * h}, () => luck());
    return (x, y) => {
        const [i, j] = [Math.floor(x / size), Math.floor(y / tall)];
        const [u, v] = [smooth(x / size - i), smooth(y / tall - j)];
        const row = (k) => dots[k * w + i] * (1 - u) + dots[k * w + i + 1] * u;
        return row(j) * (1 - v) + row(j + 1) * v;
    };
}
const [wide, mid, small, fine, grain, rag, drip] = [clouds(260), clouds(60), clouds(17), clouds(5), clouds(1.6), clouds(37), clouds(24, 700)];

/** Folded in four before it went up, clear of the eyes. And where the brush pushed the paper together it kept a crease. */
const FOLDS = [[0, H * 0.533, W, H * 0.539, 1], [W * 0.712, 0, W * 0.704, H, 0.8]];
for (let i = 0; i < 17; i++) {
    const [x, y, a, l] = [luck(0, W), luck(0, H), luck(-0.5, 0.5) + (luck() < 0.6 ? 1.57 : 0.5), luck(70, 260)];
    FOLDS.push([x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, luck(0.35, 0.8)]);
}
/** What the folds do at a place: how much light, and how much ink they cost. */
function folds(x, y) {
    let [light, worn] = [0, 0];
    for (const [x0, y0, x1, y1, deep] of FOLDS) {
        const [dx, dy] = [x1 - x0, y1 - y0];
        const long = Math.hypot(dx, dy);
        const t = ((x - x0) * dx + (y - y0) * dy) / (long * long);
        if (t < 0 || t > 1) continue;
        const d = ((x - x0) * dy - (y - y0) * dx) / long + (mid(x, y) - 0.5) * 9 + (small(x, y) - 0.5) * 2;
        if (Math.abs(d) > 12) continue;
        const ends = Math.min(1, t * 6, (1 - t) * 6) * deep;
        light += Math.sign(d) * -0.085 * (1 - Math.abs(d) / 12) ** 1.6 * ends;
        worn = Math.max(worn, (1 - step(0.5, 2.6, Math.abs(d))) * ends * step(0.25, 0.7, small(x + 7, y)));
    }
    return [light, worn];
}

/** The corner that has come loose: everything beyond a line from edge to edge is folded back over the rest. */
const EAR = {x: W - 158, y: 0, nx: 0, ny: 0};
{ const [dx, dy] = [158, 196], l = Math.hypot(dx, dy); [EAR.nx, EAR.ny] = [dy / l, -dx / l]; }

const height = (x, y) => wide(x, y) * 7 + mid(x, y) * 2.2 + small(x, y) * 0.35;
const out = Buffer.alloc(W * H * 4);
for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        const bend = (height(Math.min(x + 3, W - 1), y) - height(x, Math.min(y + 3, H - 1))) * 0.24;
        const [light, worn] = folds(x, y);
        // Ink never gets quite black on this paper, and the paper is never quite white.
        const black = 1 - ink[y * W + x] / 255;
        const dry = clamp(worn + step(0.8, 0.93, fine(x, y)) * step(0.55, 0.8, mid(x + 40, y)) * 0.22);
        const wet = step(0.55, 0.8, drip(x, y)) * 0.07;
        let tone = 0.9 - 0.835 * black ** 0.97 * (1 - dry * 0.8) + (fine(x, y) - 0.5) * 0.04 + (grain(x, y) - 0.5) * 0.045;
        tone = tone * (1 + bend * 0.75 + light * 1.1 - wet) + (bend + light) * 0.16;
        const near = Math.min(x, y, W - 1 - x, H - 1 - y);
        let solid = clamp(near - rag(x, y) * 6 - fine(x, y) * 2.5 + 1);
        // Along the edge the top layer of the paper is gone.
        tone += (1 - step(1, 5, near - rag(x, y) * 6)) * 0.12;
        const beyond = (x - EAR.x) * EAR.nx + (y - EAR.y) * EAR.ny + (small(x, y) - 0.5) * 3;
        let warm = 0;
        if (beyond > 0) solid *= clamp(1 - beyond);
        else {
            const [mx, my] = [x - 2 * beyond * EAR.nx, y - 2 * beyond * EAR.ny];
            const over = Math.min(W - 1 - mx, my) - rag(clamp(mx / W) * W, clamp(my / H) * H) * 7;
            if (over > 0 && mx > 0 && my < H) {
                // The back: grey, round where it bends, and the ink shines through.
                const roll = clamp(-beyond / 62);
                tone = 0.60 + 0.30 * Math.sin(Math.min(1, roll * 1.25) * 2.1) - 0.05 * black + (fine(x, y) - 0.5) * 0.05 + bend * 0.4;
                warm = 0.03;
            } else if (over > -34) tone *= 1 - 0.55 * (1 + over / 34) ** 2 * step(0, -10, beyond - 6);
        }
        for (let c = 0; c < 3; c++) out[i + c] = Math.round(255 * clamp(tone - (c === 2 ? warm + 0.012 : 0)));
        out[i + 3] = Math.round(255 * solid);
    }
}
const save = async (pixels, name, {width = W, ...options}) => console.log(`${name} ${Math.round((await sharp(pixels, {raw: {width: W, height: H, channels: 4}}).resize({width}).webp({alphaQuality: 85, effort: 6, ...options}).toFile(pub(name))).size / 1024)} KB`);
await save(out, "poster-city.webp", {quality: 84});

/* ---------- What was there before: a dragon, years ago. Most of it went with the rain. ---------- */

const dragon = readFileSync(pub("skdrh-dragon.svg"), "utf8");
const old = await sharp({create: {width: W, height: H, channels: 3, background: "#fff"}}).composite([
    {input: await sharp(Buffer.from(dragon)).resize({width: 900}).toBuffer(), left: 50, top: 330},
    {input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><path fill="none" stroke="#000" stroke-width="12" d="M60 60H940V1240H60z"/>${words("DRAGONDEVS", 90, 800, 120, {wide: 820, colour: "#000"})}${barcode("SKDRH", 90, 980, 400, 110).replace("#fff", "#000")}</svg>`)},
]).greyscale().raw().toBuffer();
const [holes, ragged, shreds] = [clouds(190, 240), clouds(46), clouds(13, 20)];
for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        const near = Math.min(x, y, W - 1 - x, H - 1 - y);
        const left_ = holes(x, y) * 0.62 + ragged(x, y) * 0.28 + shreds(x, y) * 0.16 - 0.52 - step(46, 0, near) * 0.12;
        const [paper, core] = [step(0, 0.012, left_), step(0.03, 0.042, left_)];
        const black = (1 - old[y * W + x] / 255) * 0.62 * step(0.3, 0.6, fine(x, y) * 0.5 + small(x, y) * 0.5) * core;
        const bend = (height(Math.min(x + 3, W - 1), y) - height(x, Math.min(y + 3, H - 1))) * 0.2;
        const tone = 0.66 + (1 - core) * 0.1 - black * 0.52 + bend + (fine(x, y) - 0.5) * 0.08 - drip(x, y) * 0.08;
        // Where the paper is gone there is still the glue: a dark, shiny stain that stops short of the edge.
        const glue = 0.2 * step(0, 46, near - ragged(x, y) * 30) * (0.7 + 0.5 * drip(x, y));
        const rgb = [tone, tone * 0.975, tone * 0.93];
        for (let c = 0; c < 3; c++) out[i + c] = Math.round(255 * clamp(rgb[c] * paper + 0.13 * (1 - paper)));
        out[i + 3] = Math.round(255 * clamp((paper * 0.94 + glue * (1 - paper)) * step(0, 5, near)));
    }
}
await save(out, "poster-old.webp", {width: 480, quality: 42, alphaQuality: 60});
