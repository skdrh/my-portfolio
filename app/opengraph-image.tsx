import {SHARE_SIZE, shareImage, signImage} from "@/lib/share";

export const alt = "A dark blue sign reading SKDRH";
export const size = SHARE_SIZE;
export const contentType = "image/png";

export default function Image() {
    const sign = signImage();
    return shareImage(
        "#e3e9ed",
        // eslint-disable-next-line @next/next/no-img-element
        <img key="sign" src={sign.src} width={1056} height={1056 * sign.ratio} alt="" />,
        <div style={{fontSize: 48, lineHeight: 1.15}}>Salman Khan. Real problems in, real products out.</div>,
    );
}
