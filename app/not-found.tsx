import Link from "next/link";
import {Header} from "@/components/header";

export default function NotFound() {
    return (
        <>
            <Header />
            <main className="gutter pt-16">
                <h1 className="text-[clamp(3.25rem,10vw,9rem)] font-extrabold leading-[0.95] tracking-[-0.035em]">
                    This one fell off the wall
                </h1>
                <p className="mb-8 mt-6 text-xl">There&rsquo;s no page at this address.</p>
                <Link href="/" className="btn">
                    Go to the front page
                </Link>
            </main>
        </>
    );
}
