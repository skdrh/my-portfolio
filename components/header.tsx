import Link from "next/link";
import {Lights} from "@/components/lights";
import {GLYPHS, SIGN_H, SIGN_W} from "@/data/glyphs";

/** Two things: the way home, and the switch between day and night. */
export function Header({home = false, closing}: {home?: boolean; closing?: string}) {
    return (
        <header className={`gutter relative z-20 flex items-center justify-between py-5 ${home ? "on-street" : ""}`}>
            {home ? (
                <Link href="/about" className="btn btn-quiet btn-tab">
                    About me
                </Link>
            ) : (
                <Link href="/" transitionTypes={closing ? [closing] : undefined} aria-label="skdrh, home">
                    <svg viewBox={`0 0 ${SIGN_W} ${SIGN_H}`} className="h-auto w-[min(6.6rem,36vw)]" fill="currentColor" aria-hidden>
                        {GLYPHS.map((g) => (
                            <path key={g.char} transform={`translate(${g.x} ${g.y})`} d={g.d} />
                        ))}
                    </svg>
                </Link>
            )}
            <Lights />
        </header>
    );
}
