/**
 * The five letters of the sign, as outlines traced from the dragon logo,
 * minus the small spikes in the inner corners, which look like dirt at this size.
 * They keep the logo’s spacing, so the sign hangs exactly over the painted one
 * (`public/skdrh-dragon.svg`, placed by `.dragon` in globals.css). `hit` is the collision shape: rectangles
 * [x, y, w, h] inside the letter, so a stem behaves like a stem.
 */
export type Glyph = {
    char: string;
    x: number;
    y: number;
    w: number;
    h: number;
    d: string;
    hit: [number, number, number, number][];
};

export const GLYPHS: Glyph[] = [
    {
        char: "s",
        x: 0,
        y: 5,
        w: 687,
        h: 785,
        d: "M199.7 0L587.7 0L671.4 44.6L657 252.5L499 176.7L285.5 176.7L251.3 203.7L251.3 255.6L274.9 271.9L576.3 333.5L687.5 432.3L675 654.8L505.2 785.4L94.8 785.4L0 741.8L13.5 522.5L173 609.3L424.3 609.3L459.6 580.6L459.6 532.4L443.6 517.7L133.9 451.6L21 346.6L35.3 129.4Z",
        hit: [[0, 0, 687, 785]],
    },
    {
        char: "k",
        x: 716,
        y: 9,
        w: 865,
        h: 774,
        d: "M865.2 0L864.3 3.6L526.5 344.6L841.7 773.5L489.5 773.5L517.2 705.7L371.3 496.6L293.5 574.7L286.4 695.2L335.7 774.4L0 774.4L60.5 693L87.7 200.8L92.5 83.7L38.2 0.4L377.8 0.4L319.7 86.5L307 314.5L538.7 69.4L521.2 0Z",
        hit: [[0, 0, 865, 774]],
    },
    {
        char: "d",
        x: 1589,
        y: 8,
        w: 877,
        h: 773,
        d: "M619.6 0L827.3 163.3L877.3 384.6L818.1 605.2L597.3 773.1L0 773.1L78.4 666.7L92.1 158.9L93 94.6L36.2 11.5L32.8 0ZM319.5 189.2L305.7 478.3L296.4 584.8L499.3 584.8L573 539.3L624.2 472.2L630.5 444.7L636.2 348.8L620.5 271.3L516.4 189.2Z",
        hit: [[0, 0, 877, 773]],
    },
    {
        char: "r",
        x: 2473,
        y: 3,
        w: 825,
        h: 777,
        d: "M645.7 0L809.2 142.2L795.7 386.2L634.9 511.7L632.6 520.6L747.5 687.6L824.9 774.1L533.8 774.1L392.1 545.8L302.9 540.1L288.9 777.1L0 777.1L63.1 688.5L92.8 95.1L27.2 0ZM318 178.5L308.4 361.1L516.1 361.1L580.2 306.8L580.2 228.6L532.7 186.6L520.3 178.5Z",
        hit: [[0, 0, 825, 777]],
    },
    {
        char: "h",
        x: 3342,
        y: 0,
        w: 839,
        h: 776,
        d: "M510.1 0L839.2 0L781.4 83.9L762.2 449.8L757.9 701.9L805.1 774.7L471.2 774.7L530.2 687.2L530.2 470.5L288.1 470.5L288.1 704.3L330.9 776L0 776L67.5 672.2L81.7 95.7L30.9 1L358.8 1L358.8 8.9L305.5 90.1L305.5 280L546.3 280L546.3 71.6L507 8.3Z",
        hit: [[0, 0, 839, 776]],
    },
];

/** Width and height of the whole sign on one line. */
export const SIGN_W = 4181;
export const SIGN_H = 790;
