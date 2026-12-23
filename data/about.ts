export const STORY = [
    "I started in 2017 as a graphic designer in the UAE, making logos, 3D signage and brand identities. That is where my eye for type and spacing comes from, and why the sign on the front page comes apart.",
    "By 2018 the thing I handed over was code: Python scripts, Django APIs, websites. Since then I’ve built products end to end, on my own and with teams, and in 2025 I founded dragondevs.",
];

export const JOBS: {when: string; what: string; where: string; note: string}[] = [
    {
        when: "2025 to now",
        what: "Founder and principal engineer",
        where: "dragondevs",
        note: "Client platforms for businesses in Saudi Arabia, plus products of our own.",
    },
    {
        when: "2024 to 2025",
        what: "Product builder",
        where: "Bizstock",
        note: "An operating system for small and mid-sized businesses. I built all of it alone, from the database to the landing page.",
    },
    {
        when: "2023 to 2024",
        what: "Developer",
        where: "OBS",
        note: "A school and college LMS. I owned the interface and the core features.",
    },
    {
        when: "2020 to 2023",
        what: "Programmer",
        where: "self-employed",
        note: "Three years of projects picked for what they would teach, not what they would pay.",
    },
    {
        when: "2018 to 2020",
        what: "Freelance developer and designer",
        where: "Jacolink, UAE",
        note: "Python scripts, Django REST APIs and websites. The first work where code was the job.",
    },
    {
        when: "2017 to 2018",
        what: "Graphic designer",
        where: "Leader Sign, UAE",
        note: "Logos, 3D signage and brand identities.",
    },
];

export const RULES: {rule: string; why: string}[] = [
    {rule: "Solve real problems.", why: "If nobody needs it, it doesn’t get built."},
    {rule: "Validate fast.", why: "Ship the MVP, learn, iterate, repeat."},
    {rule: "Build to scale.", why: "Today’s MVP is tomorrow’s production system, so I build it like one."},
];

export const TOOLS: {job: string; items: string}[] = [
    {job: "Frontend", items: "TypeScript, Next.js, React, Zustand, Tailwind CSS, shadcn/ui, Framer Motion"},
    {job: "Backend", items: "Node.js, Express, tRPC, GraphQL, Better Auth, Python, Django"},
    {job: "Data", items: "PostgreSQL, SQLite, MongoDB, MySQL, Drizzle, Prisma, Mongoose"},
    {job: "Desktop and mobile", items: "Tauri, Rust, Flutter, Dart"},
    {job: "Shipping and design", items: "Docker, Nginx, Linux, GitHub Actions, Vercel, Figma"},
    {job: "AI", items: "OpenAI, Claude, Gemini, Ollama, Vercel AI SDK, MCP, Hugging Face"},
];

/** Shown on the about page and emitted as FAQPage data from the same array. */
export const FAQS: {q: string; a: string}[] = [
    {
        q: "Who is Salman Khan (skdrh)?",
        a: "A software architect and product builder, and the founder of dragondevs. Not the actor. I go by skdrh online, I’ve been building software for 8+ years, I’ve shipped 30+ projects end to end, and I built Bizstock, an operating system for small and mid-sized businesses, on my own.",
    },
    {
        q: "What kind of work do you take on?",
        a: "Products and the systems a business runs on: SaaS, business management, inventory and accounting, operations platforms, e-commerce, APIs and AI features. I’m most useful when the idea is still fuzzy and someone has to take it all the way to a deployed product.",
    },
    {
        q: "Are you available for freelance or full-time work?",
        a: "Yes, selectively. I run dragondevs, so I take on a few projects a year, and I’ll talk about a full-time role if the work is genuinely hard. Tell me the problem and I’ll tell you honestly whether I’m the right fit.",
    },
    {
        q: "Do you work with clients abroad?",
        a: "Yes, and always remotely. I work on UTC+5, which overlaps a normal day in the Gulf, Europe and most of Asia. Work so far has shipped for clients in Pakistan, Saudi Arabia and the UAE.",
    },
];
