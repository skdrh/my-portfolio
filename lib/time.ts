/** Awake, and roughly at a desk. The sign on the wall goes by this. */
export const isOpen = (hour: number) => hour >= 7 && hour < 23;

/** 24h hour and a "10:42 pm" label at UTC+5, wherever the visitor is. */
export function myTime(now: number) {
    const d = new Date(now + 5 * 3_600_000);
    const h = d.getUTCHours();
    const m = String(d.getUTCMinutes()).padStart(2, "0");
    return {hour: h, label: `${h % 12 || 12}:${m} ${h < 12 ? "am" : "pm"}`};
}
