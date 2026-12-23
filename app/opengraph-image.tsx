import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {ImageResponse} from "next/og";
import {SHARE_SIZE, shareFonts, signImage} from "@/lib/share";

export const alt = "Salman Khan (skdrh), software architect and product builder";
export const size = SHARE_SIZE;
export const contentType = "image/png";

const NAVY = "#1b3560";
const SIDE = (SHARE_SIZE.width - SHARE_SIZE.height) / 2;
const file = (path: string) => readFile(join(process.cwd(), "public", path));

/**
 * Google crops this to the square in the middle for its thumbnail, so the
 * portrait fills exactly that square and everything else stays outside it.
 */
export default async function Image() {
    const [portrait, dragon, fonts] = await Promise.all([file("salman-khan-skdrh.jpg"), file("skdrh-dragon.svg"), shareFonts()]);
    const sign = signImage();
    // Only the wings: the rest of the logo would sit behind the portrait.
    const wings = dragon
        .toString()
        .replace(/viewBox="[^"]*"/, 'viewBox="0 0 1958 400"')
        .replace("<svg ", `<svg fill="${NAVY}" `);
    const column = {
        position: "absolute" as const,
        bottom: 48,
        width: SIDE,
        padding: "0 32px",
        display: "flex",
        flexDirection: "column" as const,
        gap: 18,
        lineHeight: 1.15,
    };
    /* eslint-disable @next/next/no-img-element, jsx-a11y/alt-text */
    return new ImageResponse(
        (
            <div style={{width: "100%", height: "100%", display: "flex", position: "relative", background: "#e3e9ed", color: "#101c26", fontFamily: "Gabarito"}}>
                <img
                    src={`data:image/svg+xml;base64,${Buffer.from(wings).toString("base64")}`}
                    width={1400}
                    height={286}
                    style={{position: "absolute", left: -100, top: 60, opacity: 0.22}}
                />
                <img
                    src={`data:image/jpeg;base64,${portrait.toString("base64")}`}
                    width={SHARE_SIZE.height}
                    height={SHARE_SIZE.height}
                    style={{position: "absolute", left: SIDE, top: 0}}
                />
                <div style={{...column, left: 0}}>
                    <img src={sign.src} width={SIDE - 64} height={(SIDE - 64) * sign.ratio} />
                    <div style={{fontSize: 38, fontWeight: 800}}>Salman Khan</div>
                </div>
                <div style={{...column, right: 0}}>
                    <div style={{fontSize: 34}}>Software architect and product builder</div>
                    <div style={{fontSize: 34, fontWeight: 800}}>skdrh.com</div>
                </div>
            </div>
        ),
        {...size, fonts},
    );
}
