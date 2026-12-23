import type {Metadata, Viewport} from "next";
import {Caveat, Gabarito} from "next/font/google";
import {ToTop} from "@/components/to-top";
import {SITE} from "@/data/site";
import "./globals.css";

const gabarito = Gabarito({variable: "--font-gabarito", subsets: ["latin"]});
const caveat = Caveat({variable: "--font-caveat", weight: "700", subsets: ["latin"]});

export const metadata: Metadata = {
    metadataBase: new URL(SITE.url),
    title: {default: SITE.title, template: `%s | ${SITE.name} (${SITE.handle})`},
    description: SITE.description,
    authors: [{name: SITE.name, url: SITE.url}],
    openGraph: {type: "website", siteName: `${SITE.name} (${SITE.handle})`},
    // Lets Google show the picture at full size.
    robots: {index: true, follow: true, "max-image-preview": "large"},
    twitter: {card: "summary_large_image", creator: "@skdrh_"},
};

export const viewport: Viewport = {
    themeColor: [
        {media: "(prefers-color-scheme: light)", color: "#e3e9ed"},
        {media: "(prefers-color-scheme: dark)", color: "#161d38"},
    ],
};

/** Runs before first paint so the page never flashes the wrong lights. */
const LIGHTS = `(function(){var v;try{v=localStorage.getItem("lights")}catch(e){}if(v!=="on"&&v!=="off")v=matchMedia("(prefers-color-scheme: dark)").matches?"off":"on";document.documentElement.dataset.lights=v})()`;

export default function RootLayout({children}: LayoutProps<"/">) {
    return (
        <html lang="en" className={`${gabarito.variable} ${caveat.variable}`} suppressHydrationWarning>
            <head>
                <script dangerouslySetInnerHTML={{__html: LIGHTS}} />
            </head>
            <body>
                {children}
                <ToTop />
            </body>
        </html>
    );
}
