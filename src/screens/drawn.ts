import { preloadImage } from '../game/shared/assets';
import { BALL_SHEET } from '../game/shared/PaperBall';
import { SHEETS } from '../game/shared/sheets';

/** Every screen that needs the drawing engine, loaded together and only when needed (see lib/lazyScreen). */
export { default as TossScreen } from './TossScreen';
export { default as TrashScreen } from './TrashScreen';
export { default as TrashedListScreen } from './TrashedListScreen';

// the ball and the creases are in every throw: have them ready before the first one
preloadImage(BALL_SHEET);
SHEETS.forEach((s) => preloadImage(s.sheet));
