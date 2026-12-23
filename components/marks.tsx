import type {Project} from "@/data/projects";

/** One small drawing per project. Each does its one trick on hover. */
export function Mark({slug}: {slug: Project["slug"]}) {
    const ink = "var(--ink)";
    const paper = "var(--paper)";
    return (
        <svg viewBox="0 0 120 120" className="mark h-auto w-24 shrink-0 md:w-32" aria-hidden>
            {slug === "bizstock" && (
                <>
                    <clipPath id="slot">
                        <rect x="0" y="58" width="120" height="62" />
                    </clipPath>
                    <g clipPath="url(#slot)">
                        <g className="mark-paper">
                            <path d="M34 50h52v62l-6.5-6-6.5 6-6.5-6-6.5 6-6.5-6-6.5 6-6.5-6-6.5 6z" fill={paper} />
                            <path d="M42 70h22M42 82h16M42 94h22M72 70h6M72 82h6M72 94h6" stroke={ink} strokeWidth="4" />
                        </g>
                    </g>
                    <rect x="16" y="24" width="88" height="36" rx="8" fill="var(--title)" />
                    <circle cx="88" cy="42" r="5" fill="var(--ground)" />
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
                            <path key={a} d="M60 60C50 40 56 20 74 20c16 0 18 22-14 40z" fill={ink} transform={`rotate(${a} 60 60)`} />
                        ))}
                    </g>
                    <circle cx="60" cy="60" r="8" fill="var(--ground)" />
                    <circle cx="60" cy="60" r="50" fill="none" stroke={ink} strokeWidth="6" />
                </>
            )}
            {slug === "quickbeam" && (
                <>
                    <rect x="12" y="12" width="96" height="96" rx="8" fill={paper} />
                    <path d="M22 22h26v26H22zM72 22h26v26H72zM22 72h26v26H22z" fill="none" stroke={ink} strokeWidth="7" />
                    <path className="mark-f1" d="M58 22h8v16h-8zM58 56h16v8H58zM82 58h16v8H82zM60 74h8v24h-8zM78 76h10v10H78zM90 90h8v8h-8zM22 57h16v8H22z" fill={ink} />
                    <path className="mark-f2" d="M57 32h9v16h-9zM56 72h18v8H56zM88 56h10v18H88zM56 88h10v10H56zM74 88h18v8H74zM30 57h20v8H30z" fill={ink} />
                </>
            )}
        </svg>
    );
}
