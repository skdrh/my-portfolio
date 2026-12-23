import type {Project} from "@/data/projects";

/** One small drawing per project. Each does its one trick on hover. */
export function Mark({slug}: {slug: Project["slug"]}) {
    const ink = "var(--ink)";
    const paper = "var(--paper)";
    return (
        <svg viewBox="0 0 120 120" className="mark col-start-2 row-start-1 h-auto w-14 shrink-0 md:w-20 lg:col-start-3 lg:w-32" aria-hidden>
            {slug === "bizstock" && (
                <>
                    {/* Four parts of a business: sales, stock, money, answers. On hover they join into one. */}
                    <g className="mark-tl">
                        <rect x="8" y="8" width="48" height="48" rx="8" fill="var(--title)" />
                        <path d="M20 44V34M32 44V20M44 44V28" stroke="var(--ground)" strokeWidth="7" />
                    </g>
                    <g className="mark-tr">
                        <rect x="64" y="8" width="48" height="48" rx="8" fill={paper} />
                        <path d="M76 21h24v23H76zM76 30h24M88 21v9" fill="none" stroke={ink} strokeWidth="4.5" />
                    </g>
                    <g className="mark-bl">
                        <rect x="8" y="64" width="48" height="48" rx="8" fill={paper} />
                        <circle cx="32" cy="88" r="13" fill="none" stroke={ink} strokeWidth="4.5" />
                        <path d="M32 81v14" stroke={ink} strokeWidth="4.5" />
                    </g>
                    <g className="mark-br">
                        <rect x="64" y="64" width="48" height="48" rx="8" fill="var(--title)" />
                        <path d="M74 75h28v20H87l-8 8v-8h-5z" fill="var(--ground)" />
                    </g>
                </>
            )}
            {slug === "craftflow" && (
                <>
                    <g className="mark-a">
                        <rect x="8" y="34" width="50" height="52" rx="8" fill="var(--title)" />
                        <text x="33" y="71" textAnchor="middle" fontSize="32" fontWeight="700" fill="var(--ground)">
                            A
                        </text>
                    </g>
                    <g className="mark-b">
                        <rect x="62" y="34" width="50" height="52" rx="8" fill={paper} />
                        <text x="87" y="68" textAnchor="middle" fontSize="32" fontWeight="700" fill={ink}>
                            ع
                        </text>
                    </g>
                </>
            )}
            {slug === "al-nada" && (
                <>
                    <circle cx="60" cy="60" r="50" fill={paper} />
                    <g className="spin">
                        {/* Keeps the box centred on the hub while it turns. */}
                        <circle cx="60" cy="60" r="44" fill="none" />
                        {[0, 120, 240].map((a) => (
                            <path key={a} d="M60 60C50 40 56 20 74 20c16 0 18 22-14 40z" fill="var(--title)" transform={`rotate(${a} 60 60)`} />
                        ))}
                    </g>
                    <circle cx="60" cy="60" r="8" fill="var(--ground)" />
                    <circle cx="60" cy="60" r="50" fill="none" stroke="var(--title)" strokeWidth="6" />
                </>
            )}
            {slug === "quickbeam" && (
                <>
                    <rect x="12" y="12" width="96" height="96" rx="8" fill={paper} />
                    <path d="M22 22h26v26H22zM72 22h26v26H72zM22 72h26v26H22z" fill="none" stroke="var(--title)" strokeWidth="7" />
                    <path className="mark-f1" d="M58 22h8v16h-8zM58 56h16v8H58zM82 58h16v8H82zM60 74h8v24h-8zM78 76h10v10H78zM90 90h8v8h-8zM22 57h16v8H22z" fill="var(--title)" />
                    <path className="mark-f2" d="M57 32h9v16h-9zM56 72h18v8H56zM88 56h10v18H88zM56 88h10v10H56zM74 88h18v8H74zM30 57h20v8H30z" fill="var(--title)" />
                </>
            )}
        </svg>
    );
}
