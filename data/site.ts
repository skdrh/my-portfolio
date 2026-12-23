/** Who this site is about and where it lives. Everything else reads from here. */
export const SITE = {
    url: "https://skdrh.com",
    name: "Salman Khan",
    handle: "skdrh",
    role: "Software architect and product builder",
    title: "Salman Khan (skdrh), software architect and product builder",
    description:
        "Salman Khan (skdrh) is a software architect and product builder. Founder of dragondevs and maker of Bizstock. Bring a real problem, get a real product.",
    /** The picture search engines should show. */
    portrait: "/salman-khan-skdrh.jpg",
    email: "starsalman01@gmail.com",
} as const;

export const LINKS = {
    whatsapp: "https://wa.me/923466955928",
    github: "https://github.com/skdrh",
    linkedin: "https://www.linkedin.com/in/skdrh/",
    x: "https://x.com/skdrh_",
    company: "https://dragondevs.co",
} as const;

/** Earlier projects. One line each, and the source where it is public. */
export const EARLIER: {name: string; line: string; source?: {label: string; href: string}[]}[] = [
    {
        name: "Project Manager",
        line: "Projects, tasks and people for software houses. Open source.",
        source: [{label: "Source", href: "https://github.com/skdrh/project-manager"}],
    },
    {
        name: "Issue Tracker",
        line: "Bugs go in, fixes come out.",
        source: [{label: "Source", href: "https://github.com/skdrh/issue-tracker"}],
    },
    {
        name: "ChatApp",
        line: "Random rooms, who’s online, private messages. Django, from scratch.",
        source: [{label: "Source", href: "https://github.com/skdrh/chatapp"}],
    },
    {name: "MedLab Manager", line: "Stock, sales and invoices for lab and medicine suppliers."},
    {name: "Gallery Next", line: "Image uploads with permissions and Google or GitHub sign-in."},
    {
        name: "FTMS",
        line: "Football tournaments, from the group draw to the final. React and Django.",
        source: [
            {label: "Frontend source", href: "https://github.com/skdrh/ftms-frontend"},
            {label: "Backend source", href: "https://github.com/skdrh/ftms-backend"},
        ],
    },
    {name: "School LMS", line: "A learning platform built with OBS. I did the UI and core features."},
];
