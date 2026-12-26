/**
 * The throw game. Two styles ("arenas"), 10 levels each:
 *   room/   🏠 a 3D room you throw into
 *   sling/  🎯 a 2D slingshot with walls, springs, bumpers, fans, portals…
 *   shared/ the paper ball, crumple, confetti, retry breaks, sounds
 */
import { RoomArena } from './room/RoomArena';
import type { Arena } from './shared/arena';
import { SlingArena } from './sling/SlingArena';
import type { ThrowStyle } from './styles';

export const ARENAS: Record<Arena['id'], Arena> = { room: RoomArena, sling: SlingArena };

/** Which arena a new throw uses. "Mix" takes turns, one list each. */
export function pickArena(style: ThrowStyle, rounds: number): Arena {
  if (style === 'room') return RoomArena;
  if (style === 'sling') return SlingArena;
  return rounds % 2 === 0 ? RoomArena : SlingArena;
}
