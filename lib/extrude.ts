type Point = [number, number];

/** How far a letter stands out from the wall, left and up, in the units of data/glyphs.ts. */
export const DEPTH = {x: 33, y: 56};

/**
 * The sides of a letter pushed out from the wall: its back stays on the outline
 * and its face stands DEPTH up and left of it. One wall per edge you can see,
 * farthest first, with how much it faces the floor (0 to 1) to shade it by.
 */
export function sides(d: string) {
    return d
        .split("M")
        .filter(Boolean)
        .flatMap((loop, hole) => {
            const points = [...loop.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m): Point => [+m[1], +m[2]]);
            const next = (i: number) => points[(i + 1) % points.length];
            const area = points.reduce((sum, [x, y], i) => sum + x * next(i)[1] - next(i)[0] * y, 0);
            // Which side of an edge is air: outside the letter, or inside a hole in it.
            const air = Math.sign(area) * (hole ? -1 : 1);
            return points.map(([x, y], i) => {
                const [u, v] = next(i);
                const length = Math.hypot(u - x, v - y) || 1;
                const [nx, ny] = [(air * (v - y)) / length, (-air * (u - x)) / length];
                return {
                    seen: nx * DEPTH.x + ny * DEPTH.y > 0.5,
                    far: (x + u) * DEPTH.x + (y + v) * DEPTH.y,
                    floor: Math.round(Math.max(0, ny) * 100) / 100,
                    d: `M${x} ${y}L${u} ${v}l${-DEPTH.x} ${-DEPTH.y}L${x - DEPTH.x} ${y - DEPTH.y}Z`,
                };
            });
        })
        .filter((wall) => wall.seen)
        .sort((a, b) => a.far - b.far);
}
