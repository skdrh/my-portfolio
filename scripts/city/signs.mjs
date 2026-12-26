/**
 * Draws what the screens in the office show, and the one neon sign down the
 * street. Chrome sets the type. See README.md in this folder.
 *
 *   node scripts/city/signs.mjs <work folder>
 */
import {execFile} from "node:child_process";
import {mkdirSync, writeFileSync} from "node:fs";
import {join, resolve} from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";
import {promisify} from "node:util";

const here = (name) => fileURLToPath(new URL(name, import.meta.url));
const out = resolve(process.argv[2] ?? "city-work");
mkdirSync(join(out, "signs"), {recursive: true});
const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";

let seed = 21;
const luck = (a = 0, b = 1) => a + ((seed = (seed * 48271) % 2147483647) / 2147483647) * (b - a);
const pick = (list) => list[Math.floor(luck(0, list.length))];
const many = (n, draw) => Array.from({length: n}, (_, i) => draw(i)).join("");
const [CYAN, PINK, VIOLET, AMBER, ICE] = ["#27e6ff", "#ff2d8e", "#8a5cff", "#ffb347", "#d8f6ff"];

const svg = (w, h, body) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none">${body}</svg>`;

/** Code nobody can read from the street, indented like the real thing. */
function code(w, h, row, tint) {
    let deep = 0;
    return many(Math.floor((h - 60) / row), (i) => {
        const y = 40 + i * row;
        deep = Math.max(0, Math.min(5, deep + pick([-1, 0, 0, 1])));
        let x = 70 + deep * 26;
        const words = luck() < 0.14 ? 0 : Math.ceil(luck(1, 6));
        return `<rect x="26" y="${y}" width="18" height="${row * 0.4}" fill="${tint}" opacity=".35"/>` + many(words, () => {
            const long = luck(24, w * 0.17);
            const word = x + long < w - 30 ? `<rect x="${x}" y="${y}" width="${long}" height="${row * 0.45}" rx="3" fill="${pick([tint, tint, ICE, PINK, AMBER, VIOLET])}"/>` : "";
            x += long + 12;
            return word;
        });
    });
}

/** A line that wanders, with light under it. */
function graph(x, y, w, h, colour, id) {
    let at = 0.5;
    const line = Array.from({length: 25}, (_, i) => { at = Math.max(0.05, Math.min(0.95, at + luck(-0.2, 0.17))); return `${x + (w * i) / 24} ${y + h * at}`; });
    return `<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${colour}" stop-opacity=".55"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></linearGradient>
        ${many(5, (i) => `<path d="M${x} ${y + (h * i) / 4}h${w}" stroke="${colour}" opacity=".2" stroke-width="2"/>`)}
        <path d="M${line.join("L")}V${y + h}H${x}z" fill="url(#${id})"/><path d="M${line.join("L")}" stroke="${colour}" stroke-width="6"/>`;
}
const bars = (x, y, w, h, n, colour) => many(n, (i) => { const tall = h * luck(0.15, 1); return `<rect x="${x + (w * i) / n}" y="${y + h - tall}" width="${(w / n) * 0.62}" height="${tall}" fill="${luck() < 0.2 ? PINK : colour}"/>`; });
const dial = (x, y, r, colour, part) => `<circle cx="${x}" cy="${y}" r="${r}" stroke="${colour}" opacity=".22" stroke-width="${r * 0.24}"/><circle cx="${x}" cy="${y}" r="${r}" stroke="${colour}" stroke-width="${r * 0.24}" pathLength="100" stroke-dasharray="${part} 100" transform="rotate(-90 ${x} ${y})"/>`;
const frame = (x, y, w, h, colour) => `<path d="M${x + 22} ${y}h${w - 22}v${h - 22}l-22 22h${-(w - 22)}v${-(h - 22)}z" stroke="${colour}" stroke-width="4" fill="${colour}" fill-opacity=".06"/>`;

/** The wall at the end of the office: a map of everything that is running. */
function wall() {
    const dots = Array.from({length: 46}, () => [luck(700, 1700), luck(120, 860)]);
    const near = (a) => dots.filter((b) => b !== a && Math.hypot(a[0] - b[0], a[1] - b[1]) < 190);
    return svg(2400, 1000, `
        ${frame(40, 40, 560, 420, CYAN)}${graph(80, 110, 480, 300, CYAN, "a")}
        ${frame(40, 500, 560, 460, PINK)}${bars(80, 560, 490, 350, 14, VIOLET)}
        ${frame(640, 40, 1120, 920, CYAN)}
        ${dots.map((a) => near(a).map((b) => `<path d="M${a}L${b}" stroke="${CYAN}" stroke-width="3" opacity=".4"/>`).join("")).join("")}
        ${dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${luck(7, 20)}" fill="${pick([CYAN, CYAN, ICE, PINK, VIOLET])}"/>`).join("")}
        ${frame(1800, 40, 560, 420, VIOLET)}${dial(1950, 250, 100, PINK, 72)}${dial(2210, 250, 100, CYAN, 46)}
        ${frame(1800, 500, 560, 460, CYAN)}<g transform="translate(1810 510) scale(.96)">${code(560, 450, 34, CYAN)}</g>`);
}
const desk = (tint, id) => svg(960, 600, `${graph(40, 50, 560, 260, tint, id)}${dial(780, 180, 90, PINK, 64)}${bars(40, 370, 560, 190, 16, tint)}${many(6, (i) => `<rect x="660" y="${372 + i * 34}" width="${luck(80, 250)}" height="16" fill="${pick([tint, ICE, AMBER])}"/>`)}`);

/** A tube of neon bent into letters, standing on end. */
const upright = (word, colour, small) => `<div style="display:flex;flex-direction:column;align-items:center;justify-content:space-between;height:100%;box-sizing:border-box;padding:60px 0;border:14px solid ${colour};border-radius:26px;color:#fff;text-shadow:0 0 26px ${colour};-webkit-text-stroke:14px ${colour};paint-order:stroke fill;font-size:${small}px;line-height:.86">${[...word].map((c) => `<b>${c}</b>`).join("")}</div>`;

/** Name, width, height, and what is on it. */
const PICTURES = [
    ["wall", 2400, 1000, wall()],
    ["wall-b", 2400, 1000, wall()],
    ["code-a", 960, 600, svg(960, 600, code(960, 600, 30, CYAN))],
    ["code-b", 960, 600, svg(960, 600, code(960, 600, 38, VIOLET))],
    ["desk-a", 960, 600, desk(CYAN, "a")],
    ["desk-b", 960, 600, desk(PINK, "b")],
    ["ship", 260, 860, upright("SHIP", PINK, 206)],
];

const run = promisify(execFile);
for (const [name, w, h, body] of PICTURES) {
    const page = join(out, "signs", `${name}.html`);
    writeFileSync(page, `<!doctype html><meta charset="utf8"><style>
@font-face{font-family:G;font-weight:800;src:url("${pathToFileURL(here("../../assets/gabarito-800.ttf"))}")}
html,body{margin:0;height:${h}px;background:#000;color:#fff;font:800 100px G}svg{display:block}
</style>${body}`);
    await run(CHROME, ["--headless", "--no-sandbox", "--allow-file-access-from-files", `--user-data-dir=${join(out, "chrome")}`, "--hide-scrollbars", "--virtual-time-budget=3000", `--screenshot=${join(out, "signs", `${name}.png`)}`, `--window-size=${w},${h}`, String(pathToFileURL(page))]);
}
console.log(`${PICTURES.length} signs in ${join(out, "signs")}`);
