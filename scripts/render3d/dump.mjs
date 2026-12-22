// node --experimental-strip-types dump.mjs → levels.json (the game's own level numbers, for the renders)
import { writeFileSync } from 'node:fs';
import { LEVELS } from '../../src/game/room/levels.ts';
import { SLING_LEVELS } from '../../src/game/sling/levels.ts';
writeFileSync('levels.json', JSON.stringify({ room: LEVELS, sling: SLING_LEVELS }));
