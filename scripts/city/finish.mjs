/**
 * Packs the graded pictures for the page.
 *
 *   node scripts/city/finish.mjs <work folder>
 */
import {existsSync, mkdirSync, readdirSync} from "node:fs";
import {join, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import sharp from "sharp";

const work = resolve(process.argv[2] ?? "city-work");
const out = fileURLToPath(new URL("../../public/city/", import.meta.url));
mkdirSync(out, {recursive: true});

/** Name, widest it is ever needed, and quality. The light of the sign is soft, so it ships small. */
const PICTURES = [
    ["desk-day", 2560, 62],
    ["desk-dark", 1920, 58],
    ["desk-city", 2560, 66],
    ["desk-rose", 2560, 60],
    ["desk-blue", 2560, 60],
    ["phone-day", 1080, 62],
    ["phone-dark", 1080, 56],
    ["phone-city", 1080, 66],
    ["phone-rose", 1080, 58],
    ["phone-blue", 1080, 58],
    ["desk-live-day", 640, 62],
    ["desk-live-night", 640, 62],
    ["phone-live-day", 513, 62],
    ["phone-live-night", 513, 62],
];
const kb = (name, size) => `${name.padEnd(20)} ${Math.round(size / 1024)} KB`;
const report = await Promise.all(
    PICTURES.filter(([name]) => existsSync(join(work, `${name}.png`))).map(async ([name, width, quality]) => {
        const pack = async (wide, to) => (await sharp(join(work, `${name}.png`)).resize({width: wide, withoutEnlargement: true}).avif({quality, effort: 6, chromaSubsampling: "4:4:4"}).toFile(join(out, `${to}.avif`))).size;
        const size = await pack(width, name);
        // Small laptops and cheap phones get a small one: less than half of the pixels to fetch and unpack.
        if (!name.includes("live")) await pack(Math.round(width * (name.startsWith("desk") ? 0.625 : 0.667)), `${name}-small`);
        return kb(name, size);
    }),
);

/*
 * The letters: five cells in a row, each as big as the biggest letter and its
 * glow, in units of data/glyphs.ts. `.face` in globals.css has the same sizes.
 */
const WORD = [["s", 687, 785], ["k", 865, 774], ["d", 877, 773], ["r", 825, 777], ["h", 839, 776]];
const [PAD, CELL_W, CELL_H] = [350, 1577, 1485];
report.push(...(await Promise.all(
    ["desk", "phone"].flatMap((format) => ["day", "off", "lit"].map(async (mode) => {
        const k = 0.26;
        const file = (char) => join(work, `${format}-letter-${char}-${mode}.png`);
        if (!existsSync(file("s"))) return `${format}-letters-${mode} missing`;
        const cells = await Promise.all(WORD.map(async ([char, w, h], i) => ({
            input: await sharp(file(char)).resize(Math.round((w + 2 * PAD) * k), Math.round((h + 2 * PAD) * k), {fit: "fill"}).png().toBuffer(),
            left: Math.round(i * CELL_W * k),
            top: 0,
        })));
        const {size} = await sharp({create: {width: Math.round(5 * CELL_W * k), height: Math.round(CELL_H * k), channels: 4, background: "#0000"}})
            .composite(cells).avif({quality: 66, effort: 6, chromaSubsampling: "4:4:4"}).toFile(join(out, `${format}-letters-${mode}.avif`));
        return kb(`${format}-letters-${mode}`, size);
    })),
)));

/* Cats and robots: every step side by side, for `.gait` in globals.css to run through. */
for (const who of ["cat", "robot", "rover", "drone", "bench"]) {
    for (const mode of ["day", "night"]) {
        const steps = readdirSync(work).filter((file) => file.startsWith(`desk-alive-${who}-${mode}`)).sort();
        if (!steps.length) continue;
        const {width, height} = await sharp(join(work, steps[0])).metadata();
        const {size} = await sharp({create: {width: width * steps.length, height, channels: 4, background: "#0000"}})
            .composite(steps.map((file, i) => ({input: join(work, file), left: i * width, top: 0})))
            .webp({quality: 82, alphaQuality: 90, effort: 6}).toFile(join(out, `${who}-${mode}.webp`));
        report.push(kb(`${who}-${mode} x${steps.length}`, size));
    }
}

/* Film grain. It hides the steps in dark gradients, and a picture without any looks made. */
let dust = 11;
const speck = () => (dust = (dust * 48271) % 2147483647) / 2147483647;
const grain = Buffer.from(Array.from({length: 128 * 128 * 2}, (_, i) => (i % 2 ? Math.round(255 * Math.abs(speck() + speck() + speck() - 1.5) / 1.5) : speck() < 0.5 ? 0 : 255)));
const {size: grains} = await sharp(await sharp(grain, {raw: {width: 128, height: 128, channels: 2}}).png().toBuffer()).webp({quality: 45, alphaQuality: 45, effort: 6}).toFile(join(out, "grain.webp"));
report.push(kb("grain", grains));

/* Rain: one tile that repeats both ways, so it can fall for ever by moving one tile. */
const TILE = 512;
let seed = 7;
const luck = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const drops = Array.from({length: 46}, () => {
    const [x, y, long, bold] = [luck() * TILE, luck() * TILE, 46 + luck() * 90, 0.25 + luck() * 0.55];
    const lean = long * 0.09;
    // Drawn again one tile over, so nothing is cut at the seams.
    return [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => `<path d="M${x + i * TILE} ${y + j * TILE}l${-lean} ${long}" stroke-width="${0.7 + luck() * 0.3}" opacity="${bold.toFixed(2)}"/>`)).join("");
});
const rain = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${TILE}" height="${TILE}" fill="none" stroke="#cdefff">${drops.join("")}</svg>`)).webp({quality: 60, alphaQuality: 70, effort: 6}).toFile(join(out, "rain.webp"));
console.log([...report, kb("rain", rain.size)].join("\n"));
