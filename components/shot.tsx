import Image from "next/image";
import type {Shot as ShotData} from "@/data/projects";

/** A screenshot in both themes. The hidden one is lazy, so it never loads. */
export function Shot({shot, sizes}: {shot: ShotData; sizes: string}) {
    const common = {width: shot.w, height: shot.h, sizes, loading: "lazy" as const};
    const look = "h-auto w-full rounded-lg shadow-[0_0_0_2px_color-mix(in_srgb,var(--ink)_20%,transparent)]";
    return (
        <>
            <Image {...common} src={`${shot.src}-light.${shot.ext}`} alt={shot.alt} className={`shot-day ${look}`} />
            <Image {...common} src={`${shot.src}-dark.${shot.ext}`} alt={shot.alt} className={`shot-night ${look}`} />
        </>
    );
}
