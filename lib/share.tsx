import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {ImageResponse} from "next/og";
import type {ReactNode} from "react";
import {type Glyph, GLYPHS} from "@/data/glyphs";

export const SHARE_SIZE = {width: 1200, height: 630};

/** The letters as an <img> source. */
export function signImage(glyphs: Glyph[] = GLYPHS) {
    const w = Math.max(...glyphs.map((g) => g.x + g.w));
    const h = Math.max(...glyphs.map((g) => g.y + g.h));
    const letters = glyphs.map((g) => `<path transform="translate(${g.x} ${g.y})" d="${g.d}" fill="#1b3560"/>`).join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${letters}</svg>`;
    return {src: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`, ratio: h / w};
}

export async function shareFonts() {
    const [medium, heavy] = await Promise.all(
        [500, 800].map((w) => readFile(join(process.cwd(), `assets/gabarito-${w}.ttf`))),
    );
    return [
        {name: "Gabarito", data: medium, weight: 500 as const},
        {name: "Gabarito", data: heavy, weight: 800 as const},
    ];
}

/** `top` and `bottom` stay separate: the renderer overlaps fragment children. */
export async function shareImage(ground: string, top: ReactNode, bottom: ReactNode) {
    const fonts = await shareFonts();
    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    padding: 72,
                    background: ground,
                    color: "#101c26",
                    fontFamily: "Gabarito",
                }}
            >
                {top}
                {bottom}
            </div>
        ),
        {
            ...SHARE_SIZE,
            fonts,
        },
    );
}
