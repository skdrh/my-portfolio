import {ImageResponse} from "next/og";
import {GLYPHS} from "@/data/glyphs";
import {signImage} from "@/lib/share";

export const size = {width: 180, height: 180};
export const contentType = "image/png";

export default function Icon() {
    const s = signImage([{...GLYPHS[0], x: 0, y: 0}]);
    return new ImageResponse(
        (
            <div style={{width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#e3e9ed"}}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.src} width={120} height={120 * s.ratio} alt="" />
            </div>
        ),
        size,
    );
}
