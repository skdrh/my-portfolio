/**
 * Letters for the small tag, bent by hand by someone in a hurry: one stroke of
 * neon each, about 70 wide and 100 tall.
 */
const LETTERS: Record<string, string> = {
    A: "M0 100L31 -4L64 98M11 66L55 58",
    E: "M64 0L5 7L0 97L67 90M3 51L49 44",
    L: "M7 -3L0 95L60 101",
    N: "M0 101L7 2L58 97L69 -6",
    O: "M20 5L59 -2L76 21L69 83L52 101L13 95L-1 72L5 22Z",
    P: "M8 106L2 3L52 -3L69 19L61 47L6 57",
    S: "M63 9L15 0L1 23L11 45L54 55L65 77L48 101L0 92",
};
const STEP = 94;

export const scrawl = (word: string) => ({
    width: word.length * STEP - 24,
    letters: [...word].map((char, i) => ({d: LETTERS[char], x: i * STEP, y: [0, 5, -4, 3, -3, 4][i % 6]})),
});
