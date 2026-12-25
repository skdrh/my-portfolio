"use client";

/**
 * Day or night. The inline script in the layout sets the first value. `data-lights`
 * is about the sun: "on" is day, "off" is night, when the neon takes over.
 */
export function Lights() {
    const toggle = () => {
        const root = document.documentElement;
        const next = root.dataset.lights === "off" ? "on" : "off";
        root.dataset.lights = next;
        // Someone is watching, so the sky takes its time. See `--wait` in globals.css.
        root.dataset.turned = next;
        try {
            localStorage.setItem("lights", next);
        } catch {
            // Private mode: the switch still works, it just isn't remembered.
        }
    };

    return (
        <button type="button" onClick={toggle} className="sky">
            <span className="sky-night" aria-hidden />
            <span className="sky-orb" aria-hidden />
            <svg viewBox="0 0 80 18" aria-hidden>
                <path className="town" d="M0 18V9h6V5h7v6h4V2h2V0h1v2h5v9h4V7h8v5h5V4h6v7h4V8h9v4h4V5h6v6h5V8h4v10z" />
                <path className="lamps" d="M8 7h1.4v1.6H8zM10.4 10h1.4v1.6h-1.4zM19 5h1.4v1.6H19zM22 9h1.4v1.6H22zM31 10h1.4v1.6H31zM34 13h1.4v1.6H34zM44 6.5h1.4v1.6H44zM46.4 11h1.4v1.6h-1.4zM56 11h1.4v1.6H56zM66.6 7.6H68v1.6h-1.4zM69 12h1.4v1.6H69zM76 11h1.4v1.6H76z" />
            </svg>
            <span className="sr-only">
                <span className="to-night">Make it night</span>
                <span className="to-day">Make it day</span>
            </span>
        </button>
    );
}
