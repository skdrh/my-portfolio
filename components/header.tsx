import Link from "next/link";
import {Lights} from "@/components/lights";

/** Two things: the way home, and the light switch. */
export function Header({home = false, closing}: {home?: boolean; closing?: string}) {
    return (
        <header className="gutter relative z-20 flex items-center justify-between py-5">
            {home ? (
                <Link href="/about" className="link font-semibold">
                    About me
                </Link>
            ) : (
                <Link href="/" transitionTypes={closing ? [closing] : undefined} className="text-2xl font-extrabold tracking-tight" aria-label="skdrh, home">
                    skdrh_
                </Link>
            )}
            <Lights />
        </header>
    );
}
