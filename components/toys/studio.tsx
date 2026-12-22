"use client";

import {useState} from "react";
import {Panel} from "./panel";

/** Messy and tidy positions, in % of the board: [left, top, degrees]. */
const CARDS = [
    {en: ["Client", "Noura"], ar: ["العميل", "نورة"], mess: [4, 40, -9], tidy: [0, 0]},
    {en: ["Designer", "Khalid"], ar: ["المصمم", "خالد"], mess: [58, 4, 7], tidy: [34, 0]},
    {en: ["Progress", "83%"], ar: ["التقدم", "83%"], mess: [36, 58, 13], tidy: [68, 0]},
    {en: ["Contract", "Signed"], ar: ["العقد", "موقّع"], mess: [66, 52, -14], tidy: [0, 52], money: true},
    {en: ["Quotation", "SAR 48,000"], ar: ["عرض السعر", "48,000 ر.س"], mess: [20, 8, -5], tidy: [34, 52], money: true},
    {en: ["Photos", "12"], ar: ["الصور", "12"], mess: [40, 30, 4], tidy: [68, 52]},
] as const;

const WIDTH = 32;

/** CraftFlow in miniature: scattered facts, one workspace, two directions. */
export function Studio() {
    const [tidy, setTidy] = useState(false);
    const [arabic, setArabic] = useState(false);
    const [designer, setDesigner] = useState(false);

    return (
        <Panel>
            <div className="relative h-72 md:h-80" lang={arabic ? "ar" : "en"}>
                {CARDS.map((c, i) => {
                    const [label, value] = arabic ? c.ar : c.en;
                    const [x, y] = tidy ? c.tidy : c.mess;
                    const left = arabic ? 100 - WIDTH - x : x;
                    const hidden = tidy && designer && "money" in c;
                    return (
                        <div
                            key={c.en[0]}
                            dir={arabic ? "rtl" : "ltr"}
                            aria-hidden={hidden}
                            className="absolute flex h-[46%] flex-col justify-between rounded-2xl bg-ground p-3 shadow-[0_0_0_2px_var(--ink)] transition-all duration-500 ease-[cubic-bezier(.3,1.3,.5,1)] md:p-5"
                            style={{
                                left: `${left}%`,
                                top: `${y}%`,
                                width: `${WIDTH}%`,
                                rotate: `${tidy ? 0 : (arabic ? -1 : 1) * (c.mess[2] ?? 0)}deg`,
                                scale: hidden ? "0.8" : "1",
                                opacity: hidden ? 0 : 1,
                                transitionDelay: `${i * 35}ms`,
                            }}
                        >
                            <span className="text-sm leading-tight text-soft md:text-base">{label}</span>
                            <span className="text-base font-bold leading-tight md:text-3xl">{value}</span>
                        </div>
                    );
                })}
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
                <button type="button" className="btn" onClick={() => setTidy(!tidy)}>
                    {tidy ? "Mess it up again" : "Tidy up"}
                </button>
                <button type="button" className="btn btn-quiet" onClick={() => setArabic(!arabic)}>
                    {arabic ? "Switch to English" : "Switch to Arabic"}
                </button>
                {tidy && (
                    <button type="button" className="btn btn-quiet" onClick={() => setDesigner(!designer)}>
                        {designer ? "Look as the admin" : "Look as a designer"}
                    </button>
                )}
            </div>
        </Panel>
    );
}
