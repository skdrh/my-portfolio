"use client";

import {useEffect, useState} from "react";
import {Panel, Switch} from "./panel";

type Trade = {
    name: string;
    /** What is counted in stock, and how many there are to begin with. */
    stock: string;
    have: number;
    /** Cash in the drawer to begin with. */
    float: number;
    /** One sale: what goes out, how much stock it uses, what it earns and cost. */
    sale: string;
    detail: string;
    uses: number;
    price: number;
    cost: number;
    /** One delivery from a supplier. */
    restock: number;
    customer: string;
};

const TRADES: Trade[] = [
    {name: "Pharmacy", stock: "strips of Paracetamol", have: 60, float: 15000, sale: "Paracetamol, 10 strips", detail: "Batch B-2291, expires 08/28", uses: 10, price: 2600, cost: 2140, restock: 50, customer: "City Clinic"},
    {name: "Phone shop", stock: "handsets", have: 6, float: 250000, sale: "Handset, 1 piece", detail: "IMEI ending 4471", uses: 1, price: 48500, cost: 44000, restock: 5, customer: "Bilal"},
    {name: "Restaurant", stock: "kg of chicken", have: 12, float: 20000, sale: "Chicken karahi, 2 plates", detail: "Recipe took 2 kg of chicken", uses: 2, price: 3600, cost: 1900, restock: 10, customer: "Office lunch"},
    {name: "Distributor", stock: "cartons of oil", have: 80, float: 200000, sale: "Cooking oil, 20 cartons", detail: "North route, order taken by Imran", uses: 20, price: 58000, cost: 53000, restock: 60, customer: "Mega Mart"},
];

type Entry = {id: number; title: string; detail: string; stock: number; cash: number; owed: number; profit: number; synced: boolean};
const sum = (all: Entry[], key: "stock" | "cash" | "owed" | "profit") => all.reduce((n, e) => n + e[key], 0);
const money = (n: number) => `Rs ${n.toLocaleString("en-US")}`;

/** Bizstock in miniature: one entry moves every number, online or not. */
export function Business() {
    const [trade, setTrade] = useState(TRADES[0]);
    const [online, setOnline] = useState(true);
    const [entries, setEntries] = useState<Entry[]>([]);
    const waiting = entries.filter((e) => !e.synced).length;

    const stock = trade.have + sum(entries, "stock");
    const owed = sum(entries, "owed");
    const cash = trade.float + sum(entries, "cash");
    const bill = Math.round((trade.restock / trade.uses) * trade.cost);

    // One entry crosses at a time, so you can watch the head office catch up.
    useEffect(() => {
        if (!online || !waiting) return;
        const id = window.setTimeout(() => {
            setEntries((all) => {
                const next = all.findIndex((e) => !e.synced);
                return all.map((e, i) => (i === next ? {...e, synced: true} : e));
            });
        }, 450);
        return () => window.clearTimeout(id);
    }, [online, waiting, entries]);

    const add = (e: Partial<Entry> & {title: string; detail: string}) =>
        setEntries((all) => [...all, {stock: 0, cash: 0, owed: 0, profit: 0, ...e, id: all.length + 1, synced: false}]);

    const earned = {stock: -trade.uses, profit: trade.price - trade.cost};
    const actions = [
        {
            label: "Sell for cash",
            off: stock < trade.uses,
            go: () => add({title: trade.sale, detail: trade.detail, cash: trade.price, ...earned}),
        },
        {
            label: "Sell on credit",
            off: stock < trade.uses,
            go: () => add({title: `${trade.sale}, on credit`, detail: `${trade.customer} owes ${money(trade.price)} more`, owed: trade.price, ...earned}),
        },
        {
            label: "Restock",
            off: cash < bill,
            go: () =>
                add({
                    title: `${trade.restock} ${trade.stock} in`,
                    detail: `Supplier paid ${money(bill)}`,
                    stock: trade.restock,
                    cash: -bill,
                }),
        },
        {
            label: "Get paid",
            off: owed <= 0,
            go: () => add({title: `${trade.customer} paid`, detail: `${money(trade.price)} off their balance`, cash: trade.price, owed: -trade.price}),
        },
    ];

    const figures = [
        {label: "Cash", value: money(cash)},
        {label: "Owed to you", value: money(owed)},
        {label: "Profit", value: money(sum(entries, "profit"))},
        {label: "In stock", value: `${stock}`, note: trade.stock},
    ];

    return (
        <Panel>
            <div role="group" aria-label="Kind of business" className="flex flex-wrap gap-2">
                {TRADES.map((t) => (
                    <button
                        key={t.name}
                        type="button"
                        aria-pressed={t === trade}
                        onClick={() => {
                            setTrade(t);
                            setEntries([]);
                        }}
                        className={`min-h-11 cursor-pointer rounded-full px-4 font-semibold md:px-5 shadow-[inset_0_0_0_2px_var(--ink)] ${t === trade ? "bg-ink text-paper" : ""}`}
                    >
                        {t.name}
                    </button>
                ))}
            </div>

            <div className="mt-6 grid gap-6 md:mt-8 lg:grid-cols-[1.5fr_1fr] lg:gap-10">
                <div>
                    <dl className="grid grid-cols-2 gap-3">
                        {figures.map((f) => (
                            <div key={f.label} className="rounded-2xl bg-ground px-3 py-3 md:px-5 md:py-4">
                                <dt className="text-soft">{f.label}</dt>
                                <dd className="whitespace-nowrap text-xl font-extrabold min-[400px]:text-2xl tabular-nums tracking-tight md:text-4xl">
                                    {f.value}
                                    {f.note && <span className="block whitespace-normal text-base font-normal tracking-normal text-soft md:ml-2 md:inline">{f.note}</span>}
                                </dd>
                            </div>
                        ))}
                    </dl>
                    <div className="mt-3 grid grid-cols-2 gap-3">
                        {actions.map((a) => (
                            <button
                                key={a.label}
                                type="button"
                                disabled={a.off}
                                onClick={a.go}
                                className="min-h-12 cursor-pointer rounded-2xl bg-ink px-3 font-semibold leading-tight text-paper transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
                            >
                                {a.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex flex-col">
                    <p className="font-bold">What just happened</p>
                    <ul className="mt-2 min-h-56 space-y-3 leading-snug">
                        {entries.length === 0 && <li className="text-soft">Nothing yet. Make a sale and watch every number move.</li>}
                        {entries
                            .slice(-4)
                            .reverse()
                            .map((e) => (
                                <li key={e.id}>
                                    <span className="block font-semibold">{e.title}</span>
                                    <span className="text-soft">{e.detail}</span>
                                </li>
                            ))}
                    </ul>
                    <div className="mt-auto pt-4">
                        <Switch on={online} onChange={setOnline} label={online ? "Wi-Fi is on" : "Wi-Fi is off"} />
                        <p aria-live="polite" className="mt-1 min-h-12 leading-snug text-soft">
                            {waiting === 0
                                ? "Head office sees the same numbers."
                                : online
                                  ? `Head office is catching up, ${waiting} to go.`
                                  : `${waiting} ${waiting === 1 ? "entry" : "entries"} waiting for the Wi-Fi. Business carries on.`}
                        </p>
                    </div>
                </div>
            </div>
        </Panel>
    );
}
