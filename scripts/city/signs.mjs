/**
 * Draws the one sign in the city that is not ours to touch: my company's name,
 * over the street. Chrome sets the type. See README.md in this folder.
 *
 *   node scripts/city/signs.mjs <work folder>
 */
import {execFileSync} from "node:child_process";
import {mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {join, resolve} from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";

const here = (name) => fileURLToPath(new URL(name, import.meta.url));
const out = resolve(process.argv[2] ?? "city-work");
mkdirSync(join(out, "signs"), {recursive: true});
const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";

/** The dragondevs mark: an open ring and four claws. */
const mark = readFileSync(here("art/dragondevs.svg"), "utf8").replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").replace(/<defs>[\s\S]*?<\/defs>/, "").replace(/class="[^"]*"/g, "");
const page = join(out, "signs", "dev.html");
writeFileSync(page, `<!doctype html><meta charset="utf8"><style>
@font-face{font-family:G;font-weight:800;src:url("${pathToFileURL(here("../../assets/gabarito-800.ttf"))}")}
body{margin:0;height:300px;display:flex;align-items:center;justify-content:center;gap:44px;background:#000;color:#fff;font:800 196px G;letter-spacing:-.03em}
span{margin-top:-34px}
</style><svg width="190" height="190" viewBox="0 0 392 392" fill="currentColor">${mark}</svg><span>dragondevs</span>`);
execFileSync(CHROME, ["--headless", "--allow-file-access-from-files", `--user-data-dir=${join(out, "chrome")}`, "--hide-scrollbars", "--virtual-time-budget=3000", `--screenshot=${join(out, "signs", "dev.png")}`, "--window-size=1400,300", String(pathToFileURL(page))], {stdio: "ignore"});
console.log(join(out, "signs", "dev.png"));
