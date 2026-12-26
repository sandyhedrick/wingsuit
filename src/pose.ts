// Joints of the flyer and the relaxed pose at the edge; shared by the game and by the sculpting script.
export type P3 = [number, number, number];
export const J: Record<string, P3> = { sh: [.19, .015, -.5], el: [.45, .02, -.4], wr: [.69, .01, -.24], ha: [.8, 0, -.14], hi: [.1, 0, .02], kn: [.22, 0, .46], an: [.35, .01, .88], to: [.385, -.03, 1.1] };
export const LIMB = [['sh', 'el'], ['el', 'wr'], ['wr', 'ha'], ['hi', 'kn'], ['kn', 'an'], ['an', 'to']];
/** Directions of the limbs when standing, first the right side, then the left: weight on one leg, elbows loose. */
export const STAND: P3[][] = [[[.31, .05, .95], [.17, -.30, .94], [.02, -.24, .97], [.075, -.13, .99], [.03, .13, .99], [.24, -.96, .1]], [[.27, .11, .95], [.21, -.2, .95], [.05, -.16, .98], [.07, .015, 1], [.05, .035, 1], [.3, -.95, .08]]];
