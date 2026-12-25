"use client";

/** The switch. The inline script in the layout sets the first value. */
export function Lights() {
    const toggle = () => {
        const root = document.documentElement;
        const next = root.dataset.lights === "off" ? "on" : "off";
        root.dataset.lights = next;
        try {
            localStorage.setItem("lights", next);
        } catch {
            // Private mode: the switch still works, it just isn't remembered.
        }
    };

    return (
        <button type="button" onClick={toggle} className="btn btn-quiet">
            <span className="breaker" aria-hidden />
            <span className="lights-off-label">Lights off</span>
            <span className="lights-on-label">Lights on</span>
        </button>
    );
}
