/**
 * The four projects with a page of their own.
 *
 * `line` is all the home page says. Everything else lives on /work/[slug].
 * Facts come from the case studies on dragondevs.co and from bizstock.net.
 */
export type Shot = {
    /** Path without the "-light" / "-dark" suffix; both files must exist. */
    src: string;
    ext: "png" | "jpg";
    w: number;
    h: number;
    alt: string;
    /**
     * Kept in the list but not shown, because people were copying the app from
     * its pictures. Its files live in /hidden-pictures, where they have no
     * address. To show it again, move them back to /public/work and unwrap it.
     */
    hidden?: boolean;
};

export type Block =
    | {kind: "text"; title: string; body: string[]}
    | {kind: "shot"; shot: Shot}
    | {kind: "phones"; shots: Shot[]};

export type Project = {
    slug: "bizstock" | "craftflow" | "al-nada" | "quickbeam";
    name: string;
    /** Daytime ground, for the share image. Same value as `.p-<slug>` in globals.css. */
    colour: string;
    /** Colour of the name, when it is not plain ink. Same value as `--title` there. */
    titleColour?: string;
    line: string;
    intro: string;
    what: string;
    when: string;
    status: string;
    stack: string;
    link?: {href: string; label: string};
    caseStudy: string;
    toyTitle: string;
    toyHint: string;
    blocks: Block[];
};

const desk = (src: string, alt: string, w = 1920, h = 1020): Block => ({
    kind: "shot",
    shot: {src, ext: "png", w, h, alt},
});
const phone = (src: string, alt: string): Shot => ({src, ext: "jpg", w: 1080, h: 2400, alt});

const hide = (shot: Shot): Shot => ({...shot, hidden: true});
const hideDesk = (...args: Parameters<typeof desk>): Block => {
    const block = desk(...args);
    return block.kind === "shot" ? {...block, shot: hide(block.shot)} : block;
};

const ALL_PROJECTS: Project[] = [
    {
        slug: "bizstock",
        colour: "#f5b52e",
        titleColour: "#07565c",
        name: "Bizstock",
        line: "The AI-native operating system for a whole business.",
        intro: "Bizstock is an AI-native operating system that runs a business end to end. Selling, purchasing, stock, accounts, staff, tax and reports are modules inside it, and the AI assistant knows all of them. It works offline too. I designed, built and shipped it on my own.",
        what: "My own product",
        when: "2025, ongoing",
        status: "Live and shipping regularly",
        stack: "Rust, React, TypeScript, SQLite, Drizzle",
        link: {href: "https://bizstock.net", label: "bizstock.net"},
        caseStudy: "https://dragondevs.co/case-studies/bizstock",
        toyTitle: "Run a business for a minute",
        toyHint: "Pick one, then sell, restock and collect what you’re owed. Pull the Wi-Fi whenever you like.",
        blocks: [
            {
                kind: "text",
                title: "Everything a business runs on, in one place",
                body: [
                    "A growing business ends up with a till here, a stock register there, a ledger for who owes what and a spreadsheet to add it all up. Each one knows something the others don’t.",
                    "In Bizstock they’re one system. Make a sale and the stock, the customer’s balance, the tax and the profit all move with it. Nobody types anything twice.",
                ],
            },
            desk("/work/bizstock/dashboard", "The Bizstock dashboard, with revenue, orders, money owed, money collected and best sellers", 2560, 1228),
            {
                kind: "text",
                title: "Nine kinds of business, one app",
                body: [
                    "A pharmacy tracks batches and expiry dates. A phone shop follows an IMEI from purchase to sale. A restaurant sells a dish and the ingredients come out of stock. A distributor runs areas, routes and salesmen, and a small factory turns raw material into finished goods.",
                    "Retail, grocery, clothing and repair services run on it too. It’s the same app for all of them, and each business only sees the parts it uses.",
                ],
            },
            desk("/work/bizstock/pos", "Selling in Bizstock, with products by piece, weight and length on the left and a live cart on the right", 2560, 1360),
            {
                kind: "text",
                title: "Ask it how business is going",
                body: [
                    "Type or say a question in English, Urdu or Roman Urdu, like “how much did we sell today?” The assistant answers from the business’s own records and shows the figures it used.",
                    "It reads too. Photograph a supplier’s bill and the purchase fills itself in, with anything doubtful marked for you to check. The full set of reports is there when you want the detail.",
                ],
            },
            desk("/work/bizstock/assistant", "The Bizstock assistant answering “What were the best sellers in June 2026?” with a short summary and a ranked table", 2560, 1360),
            {
                kind: "text",
                title: "The internet is optional",
                body: [
                    "Most business software assumes a good connection. Plenty of businesses don’t have one. So the data lives on the device, in an encrypted local database, and nothing waits on a server. When there’s a connection, the devices catch each other up.",
                ],
            },
            {
                kind: "phones",
                shots: [
                    phone("/work/bizstock/phone-dashboard", "The Bizstock dashboard on a phone, with revenue, sales and money owed"),
                    phone("/work/bizstock/phone-assistant", "The Bizstock assistant on a phone, answering a question about best sellers"),
                    phone("/work/bizstock/phone-till", "Billing on the Bizstock Android app, a six-line cart ready for cash, card or e-wallet"),
                    hide(phone("/work/bizstock/phone-stock", "Stock levels in the Bizstock Android app, with low stock flagged")),
                    hide(phone("/work/bizstock/phone-ledger", "One customer’s ledger in the Bizstock Android app, with the outstanding balance")),
                    hide(phone("/work/bizstock/phone-invoice", "A sale invoice in the Bizstock Android app, ready to print or share")),
                ],
            },
            {
                kind: "text",
                title: "From one counter to many branches",
                body: [
                    "Start with one computer. Add a phone for the delivery route, a second counter, then more branches under one head office, each with its own books. Everyone gets their own login and sees only what their job needs.",
                    "It runs on Windows and Android from the same code, in English, Urdu, Roman Urdu and Arabic.",
                ],
            },
            hideDesk("/work/bizstock/ledger", "A customer ledger in Bizstock, every invoice and payment with a running balance", 2560, 1360),
            hideDesk("/work/bizstock/stock", "Stock levels in Bizstock, with batches, minimum levels and an item close to expiry", 2560, 1360),
            hideDesk("/work/bizstock/invoices", "Sales invoices in Bizstock, each marked paid, part paid or unpaid", 2560, 1360),
        ],
    },
    {
        slug: "craftflow",
        colour: "#d3d0cc",
        titleColour: "#bd1a12",
        name: "CraftFlow",
        line: "One workspace for a studio that ran on spreadsheets and chat.",
        intro: "CraftKSA is a design and craft studio in Saudi Arabia that outgrew the tools it started with. CraftFlow puts its projects, clients, contracts and quotations in one place, in Arabic and English.",
        what: "Client work, with dragondevs",
        when: "2025",
        status: "Live",
        stack: "Next.js, TypeScript, PostgreSQL, Drizzle, NextAuth, next-intl",
        link: {href: "https://craftksa.com", label: "craftksa.com"},
        caseStudy: "https://dragondevs.co/case-studies/craftflow-operations-platform",
        toyTitle: "Tidy up the studio",
        toyHint: "This is roughly how it looked before. Tidy it up, then switch the language.",
        blocks: [
            {
                kind: "text",
                title: "The status was in someone’s head",
                body: [
                    "Contracts sat in one folder and quotations in another. Nothing was searchable, and a report meant putting the picture together by hand.",
                    "We mapped how a job really moves, from first conversation to signed contract to delivery. That map became the data model and the interface.",
                ],
            },
            desk("/work/craftflow/workspace", "A CraftFlow project page with progress, designer, client, location and latest activity", 1905, 1012),
            {
                kind: "text",
                title: "Arabic and English, both first",
                body: [
                    "The team works in both languages every day, so right to left was part of the design from the start. Switch the language and the whole workspace turns around with it.",
                ],
            },
            desk("/work/craftflow/dashboard", "The CraftFlow dashboard in Arabic, laid out right to left", 1905, 1012),
            {
                kind: "text",
                title: "Everyone sees their part",
                body: [
                    "Admins, designers and staff each get what’s relevant to them. Quotations follow one template, contracts track their payments, and handover photos live on the task they belong to. Setting up a new project takes minutes.",
                ],
            },
            desk("/work/craftflow/contract-detail", "A CraftFlow contract with its installments and payment status", 1905, 1012),
        ],
    },
    {
        slug: "al-nada",
        colour: "#86cdf7",
        name: "Al Nada",
        line: "A cooling company with 25 years of customers, finally online.",
        intro: "Al Nada spent over two decades earning trust in cooling, almost all of it offline. Now people can find the right cooler, buy it and get it serviced from one store, in Arabic or English.",
        what: "Client work, with dragondevs",
        when: "2025",
        status: "Live",
        stack: "Next.js, Payload CMS, PostgreSQL, PayTabs, next-intl",
        link: {href: "https://store.alnada.sa", label: "store.alnada.sa"},
        caseStudy: "https://dragondevs.co/case-studies/alnada-cooling-ecommerce",
        toyTitle: "It’s 46° in here",
        toyHint: "Pick the place that needs cooling.",
        blocks: [
            {
                kind: "text",
                title: "A big catalogue is hard to shop alone",
                body: [
                    "In a showroom, someone walks you from portable units to central systems. Online, you’re on your own with a long list. So the store asks where the cooler is going and helps you narrow it down from there.",
                ],
            },
            desk("/work/alnada/recommendations", "The Al Nada product finder asking where the cooler will be installed: house, farm, warehouse, shop or guest house", 1896, 866),
            {
                kind: "text",
                title: "Buying it should feel familiar",
                body: [
                    "Product pages carry the specs that matter for cooling. Checkout is built around how Saudi customers already pay, with account verification and discount codes.",
                ],
            },
            desk("/work/alnada/product", "An Al Nada product page for a desert cooler, with airflow, coverage and technical specifications", 1894, 870),
            {
                kind: "text",
                title: "Their team runs it",
                body: [
                    "Products, articles, troubleshooting guides, and maintenance and quote requests all sit in one admin. The Al Nada team publishes without waiting on a developer.",
                ],
            },
            desk("/work/alnada/storefront", "The Al Nada storefront, with options to get recommendations, request a quote or request maintenance", 1890, 871),
        ],
    },
    {
        slug: "quickbeam",
        colour: "#fff04a",
        name: "Quickbeam",
        line: "Sends files with no network at all, if it has to.",
        intro: "Moving a file between two devices on the same desk is still harder than it should be. Quickbeam has three ways across, and when one isn’t there it drops to the next. The last one only needs a screen and a camera.",
        what: "My own product, with dragondevs",
        when: "2026",
        status: "In development, sending and receiving both work",
        stack: "Flutter, Dart, Kotlin",
        caseStudy: "https://dragondevs.co/case-studies/quickbeam-offline-file-transfer",
        toyTitle: "Try to stop it",
        toyHint: "Send the picture, then cut the connections while it’s going.",
        blocks: [
            {
                kind: "text",
                title: "First, the network you’re on",
                body: [
                    "The sender runs a small web server and streams files straight off the disk. The other side opens a link in whatever browser it has. There’s no install, no account and no cloud. A 5 MB file arrived byte-identical at 38.5 MB/s.",
                ],
            },
            desk("/work/quickbeam/main", "The Quickbeam window, ready for files, a paste or text"),
            {
                kind: "text",
                title: "Then, a network it makes itself",
                body: [
                    "If the devices have nothing to meet on, the sender opens its own local hotspot. The other device joins by pointing its camera at a code. When a camera can’t help, six digits will do. They name the session and nothing else, and wrong guesses are rate-limited.",
                ],
            },
            {
                kind: "text",
                title: "Then, light",
                body: [
                    "With no network of any kind, the file becomes a stream of QR codes on one screen, filmed by the other device. A camera can’t ask for a frame it missed. So every frame is a different mix of the whole file, and the receiver collects frames until it has enough. Which ones arrive doesn’t matter.",
                ],
            },
            desk("/work/quickbeam/beambylight", "Quickbeam sending a file as an animated QR code, with speed and density controls"),
            {
                kind: "text",
                title: "What’s next",
                body: [
                    "It works today across Android, Windows and the browser. Encrypted transfers come next, along with pairings that last, so two devices you use often recognise each other without a code.",
                ],
            },
        ],
    },
];

/** What the site uses: every project, without its hidden pictures. */
export const PROJECTS: Project[] = ALL_PROJECTS.map((project) => ({
    ...project,
    blocks: project.blocks
        .filter((block) => block.kind !== "shot" || !block.shot.hidden)
        .map((block) => (block.kind === "phones" ? {...block, shots: block.shots.filter((shot) => !shot.hidden)} : block)),
}));

/**
 * Names the page change that opens (or closes) this project. Only the band
 * with the same name takes part, so its neighbours stay out of the way.
 */
export const openType = (slug: string) => `open-${slug}`;

export const getProject = (slug: string) => PROJECTS.find((p) => p.slug === slug);
