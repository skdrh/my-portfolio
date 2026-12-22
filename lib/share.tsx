import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {ImageResponse} from "next/og";
import type {ReactNode} from "react";
import {type Glyph, GLYPHS} from "@/data/glyphs";

export const SHARE_SIZE = {width: 1200, height: 630};

/** Letters with their 3D sides, as an <img> source. */
export function signImage(glyphs: Glyph[] = GLYPHS) {
    const w = Math.max(...glyphs.map((g) => g.x + g.w)) + 60;
    const h = Math.max(...glyphs.map((g) => g.y + g.h)) + 60;
    const layer = (n: number, fill: string) =>
        glyphs.map((g) => `<path transform="translate(${g.x + n} ${g.y + n})" d="${g.d}" fill="${fill}"/>`).join("");
    const sides = [56, 48, 40, 32, 24, 16, 8].map((n) => layer(n, "#a11b10")).join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${sides}${layer(0, "#fa3e2c")}</svg>`;
    return {src: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`, ratio: h / w};
}

/** `top` and `bottom` stay separate: the renderer overlaps fragment children. */
export async function shareImage(ground: string, top: ReactNode, bottom: ReactNode) {
    const [medium, heavy] = await Promise.all(
        [500, 800].map((w) => readFile(join(process.cwd(), `assets/gabarito-${w}.ttf`))),
    );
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
            fonts: [
                {name: "Gabarito", data: medium, weight: 500},
                {name: "Gabarito", data: heavy, weight: 800},
            ],
        },
    );
}
