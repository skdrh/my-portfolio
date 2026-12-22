import type {ReactNode} from "react";

export function Panel({children, className = ""}: {children: ReactNode; className?: string}) {
    return <div className={`rounded-[1.75rem] bg-paper p-5 md:p-10 ${className}`}>{children}</div>;
}

/** A physical-looking switch. `on` is announced; the label says what it is. */
export function Switch({on, onChange, label}: {on: boolean; onChange: (on: boolean) => void; label: string}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={on}
            onClick={() => onChange(!on)}
            className="inline-flex min-h-11 cursor-pointer items-center gap-3 font-semibold"
        >
            <span className={`flex h-8 w-14 items-center rounded-full p-1 transition-colors ${on ? "bg-ink" : "bg-ink/25"}`}>
                <span className={`size-6 rounded-full bg-ground transition-transform ${on ? "translate-x-6" : ""}`} />
            </span>
            {label}
        </button>
    );
}
