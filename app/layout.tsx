import type {Metadata, Viewport} from "next";
import {Chakra_Petch, Gabarito} from "next/font/google";
import {ToTop} from "@/components/to-top";
import {SITE} from "@/data/site";
import "./globals.css";

const gabarito = Gabarito({variable: "--font-gabarito", subsets: ["latin"]});
const chakra = Chakra_Petch({variable: "--font-plate", weight: "600", subsets: ["latin"]});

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

/**
 * Runs before first paint so the page never flashes the wrong lights. On the home
 * page it also asks for the street under that sky, before the styles know about it.
 */
const LIGHTS = `(function(){var v;try{v=localStorage.getItem("lights")}catch(e){}if(v!=="on"&&v!=="off")v=matchMedia("(prefers-color-scheme: dark)").matches?"off":"on";document.documentElement.dataset.lights=v;if(location.pathname==="/"){var m=function(q){return matchMedia(q).matches},f=m("(min-aspect-ratio: 11/10)")?"desk":"phone",s=m(f==="desk"?"(max-width: 100rem) and (max-resolution: 1.1dppx)":"(max-width: 27rem) and (max-resolution: 2dppx)")?"-small":"";(v==="on"?["day"]:["city","dark"]).forEach(function(n){var l=document.createElement("link");l.rel="preload";l.as="image";l.fetchPriority="high";l.href="/city/"+f+"-"+n+s+".avif";document.head.appendChild(l)})}})()`;

export default function RootLayout({children}: LayoutProps<"/">) {
    return (
        <html lang="en" className={`${gabarito.variable} ${chakra.variable}`} suppressHydrationWarning>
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
