/** Repeatable randomness for the bake scripts, so baking twice gives the same picture. */
export const hash = (x, y, z) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
};
export const ease = (t) => t * t * (3 - 2 * t);
export const mix = (a, b, t) => a + (b - a) * t;
/** Smooth noise from -1 to 1. */
export function noise(x, y, z) {
    const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
    const [u, v, w] = [ease(x - i), ease(y - j), ease(z - k)];
    const face = (n) => mix(mix(hash(i, j, n), hash(i + 1, j, n), u), mix(hash(i, j + 1, n), hash(i + 1, j + 1, n), u), v);
    return mix(face(k), face(k + 1), w) * 2 - 1;
}
