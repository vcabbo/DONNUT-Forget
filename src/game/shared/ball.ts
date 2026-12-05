/** Radius of the crumpled paper-ball mesh, in screen px before any scaling. */
export const BALL_R = 22;
/** Scale that makes the paper ball `radiusPx` big on screen. */
export const ballScale = (radiusPx: number) => radiusPx / (BALL_R * 1.05);
