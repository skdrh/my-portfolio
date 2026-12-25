/**
 * The glass inside the letters: rods along the middle of every stroke, in the
 * units of data/glyphs.ts. Everything else is measured along the rod, from 0 at
 * its start to 1000 at its end.
 */
export type Rod = {
    points: [number, number][];
    /** Where a metal clamp holds it. One at 0 or 1000 hides the joint with the next rod. */
    clamps: number[];
    /** Snapped here: no glass at all. */
    gap?: [number, number];
    /** Glass that no longer lights up. */
    dead?: [number, number];
    /** Lights up, but the wire is loose: lib/glitch.ts makes it stutter. */
    faulty?: boolean;
};

export const RODS: Record<string, Rod[]> = {
    s: [
        {points: [[584, 172], [574, 92], [238, 92], [142, 168], [134, 300], [208, 364], [400, 405]], clamps: [330, 700, 1000]},
        {points: [[400, 405], [508, 428], [574, 486], [562, 626], [468, 697], [136, 697], [90, 668], [94, 612]], clamps: [0, 650], faulty: true},
    ],
    k: [
        {points: [[208, 74], [190, 400], [174, 700]], clamps: [330, 800]},
        {points: [[688, 66], [322, 444]], clamps: [520]},
        {points: [[482, 462], [668, 712]], clamps: [610], faulty: true},
    ],
    d: [
        {points: [[198, 388], [206, 93], [568, 93], [724, 217], [742, 300]], clamps: [0, 500, 1000]},
        {points: [[742, 300], [757, 370], [720, 542], [548, 680], [190, 680], [198, 388]], clamps: [0, 385, 1000], faulty: true},
    ],
    r: [
        {
            points: [[176, 704], [206, 91], [584, 91], [694, 186], [687, 346], [574, 437], [300, 446]],
            clamps: [178, 505, 738],
        },
        {points: [[516, 540], [652, 714]], clamps: [420], faulty: true},
    ],
    h: [
        {points: [[196, 74], [178, 704]], clamps: [270, 780]},
        {points: [[302, 375], [548, 375]], clamps: [560], faulty: true},
        {points: [[664, 74], [645, 704]], clamps: [210], gap: [590, 755], dead: [755, 1000]},
    ],
};

/** Glass bends, it doesn't fold. */
const BEND = 54;

/** The rod as a path, every corner rounded off. */
export function bend({points}: Rod) {
    const n = points.length;
    const corner = (i: number) => {
        const [p, a, b] = [points[i], points[i - 1], points[i + 1]];
        const towards = (q: [number, number]) => {
            const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
            const k = Math.min(BEND, length / 2) / length;
            return `${(p[0] + (q[0] - p[0]) * k).toFixed(1)} ${(p[1] + (q[1] - p[1]) * k).toFixed(1)}`;
        };
        return {into: towards(a), out: `Q${p[0]} ${p[1]} ${towards(b)}`};
    };
    const inner = points.slice(1, -1).map((_, i) => corner(i + 1));
    return `M${points[0].join(" ")}${inner.map((c) => `L${c.into}${c.out}`).join("")}L${points[n - 1].join(" ")}`;
}

/** The rod drawn back from its joints, so the light of two neighbours meets there instead of doubling. */
export function apart(rod: Rod, by: number): Rod {
    const points = [...rod.points];
    const pull = (end: number, next: number) => {
        const [[x, y], [u, v]] = [points[end], points[next]];
        const k = by / Math.hypot(u - x, v - y);
        points[end] = [x + (u - x) * k, y + (v - y) * k];
    };
    if (rod.clamps.includes(0)) pull(0, 1);
    if (rod.clamps.includes(1000)) pull(points.length - 1, points.length - 2);
    return {...rod, points};
}

/** A dash pattern for the rod with these stretches left out. */
export function without(...holes: ([number, number] | undefined)[]) {
    let at = 0;
    const dashes: number[] = [];
    for (const hole of holes) {
        if (!hole) continue;
        // Two in a row are one: a dash of no length would still leave a dot.
        if (hole[0] === at && dashes.length) dashes[dashes.length - 1] += hole[1] - hole[0];
        else dashes.push(hole[0] - at, hole[1] - hole[0]);
        at = hole[1];
    }
    if (!dashes.length) return undefined;
    return (at < 1000 ? [...dashes, 1000 - at, 1000] : dashes).join(" ");
}

/** A dash pattern that is only there around the clamps, `width` in letter units. */
export function clamped({points, clamps}: Rod, width: number) {
    const length = points.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - points[i][0], y - points[i][1]), 0);
    let at = 0;
    const dashes = clamps.flatMap((spot) => {
        // At a joint each rod draws its own half, a little wider, to cover both round ends.
        const half = ((spot % 1000 ? 0.5 : 0.72) * width * 1000) / length;
        const [from, to] = [Math.max(0, spot - half), Math.min(1000, spot + half)];
        const pair = [from - at, to - from];
        at = to;
        return pair;
    });
    return [0, ...dashes, 1000].map((n) => +n.toFixed(2)).join(" ");
}
