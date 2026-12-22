"use client";

import {useEffect, useState} from "react";
import {Panel, Switch} from "./panel";

const GOODS = [
    {name: "Tea", price: 60},
    {name: "Bread", price: 120},
    {name: "Soap", price: 150},
    {name: "Rice, 1 kg", price: 340},
];

type Sale = {id: number; name: string; price: number; synced: boolean};
const total = (sales: Sale[]) => sales.reduce((sum, s) => sum + s.price, 0);

/** Bizstock in miniature: every sale lands here first and syncs when it can. */
export function Till() {
    const [online, setOnline] = useState(true);
    const [sales, setSales] = useState<Sale[]>([]);
    const waiting = sales.filter((s) => !s.synced).length;

    // One sale crosses at a time, so you can watch the other device catch up.
    useEffect(() => {
        if (!online || !waiting) return;
        const id = window.setTimeout(() => {
            setSales((all) => {
                const next = all.findIndex((s) => !s.synced);
                return all.map((s, i) => (i === next ? {...s, synced: true} : s));
            });
        }, 320);
        return () => window.clearTimeout(id);
    }, [online, waiting, sales]);

    const sell = (g: (typeof GOODS)[number]) =>
        setSales((all) => [...all, {...g, id: all.length + 1, synced: false}]);

    return (
        <Panel>
            <div className="grid gap-8 md:grid-cols-[1fr_17rem_1fr] md:items-start">
                <div>
                    <div className="grid grid-cols-2 gap-3">
                        {GOODS.map((g) => (
                            <button
                                key={g.name}
                                type="button"
                                onClick={() => sell(g)}
                                className="cursor-pointer rounded-2xl bg-ground px-4 py-5 text-left font-semibold leading-tight transition-transform active:scale-95"
                            >
                                {g.name}
                                <span className="block font-normal text-soft">Rs {g.price}</span>
                            </button>
                        ))}
                    </div>
                    <div className="mt-5">
                        <Switch on={online} onChange={setOnline} label={online ? "Wi-Fi is on" : "Wi-Fi is off"} />
                    </div>
                </div>

                <div className="min-h-72 bg-white p-5 text-[#101c26] shadow-[0_0_0_2px_var(--ink)]">
                    <p className="font-bold">Counter</p>
                    <ul className="mt-3 min-h-40 space-y-1 text-base">
                        {sales.length === 0 && <li className="text-[#465663]">Nothing sold yet. Tap a product.</li>}
                        {sales.slice(-6).map((s) => (
                            <li key={s.id} className="flex justify-between gap-3">
                                <span>{s.name}</span>
                                <span className="tabular-nums">{s.price}</span>
                            </li>
                        ))}
                        {sales.length > 6 && <li className="text-[#465663]">and {sales.length - 6} before that</li>}
                    </ul>
                    <p className="mt-3 flex justify-between border-t-2 border-dashed border-current pt-3 text-xl font-bold">
                        Total <span className="tabular-nums">{total(sales)}</span>
                    </p>
                </div>

                <div aria-live="polite">
                    <p className="font-bold">Phone in the stockroom</p>
                    <p className="text-6xl font-extrabold tabular-nums tracking-tight">
                        {total(sales.filter((s) => s.synced))}
                    </p>
                    <p className="mt-2 max-w-[24ch] text-soft">
                        {waiting === 0
                            ? "Both devices agree."
                            : online
                              ? `Catching up, ${waiting} to go.`
                              : `${waiting} ${waiting === 1 ? "sale" : "sales"} waiting for the Wi-Fi. The counter hasn’t noticed.`}
                    </p>
                </div>
            </div>
        </Panel>
    );
}
