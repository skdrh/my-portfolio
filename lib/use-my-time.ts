import {useSyncExternalStore} from "react";
import {myTime} from "@/lib/time";

const everyTenSeconds = (tick: () => void) => {
    const id = window.setInterval(tick, 10_000);
    return () => window.clearInterval(id);
};
const thisMinute = () => Math.floor(Date.now() / 60_000);

/** My time, kept current. Null on the server, because every page is static. */
export function useMyTime() {
    const minute = useSyncExternalStore(everyTenSeconds, thisMinute, () => null);
    return minute === null ? null : myTime(minute * 60_000);
}
