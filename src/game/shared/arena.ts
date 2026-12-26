/**
 * Every throw style ("arena") plugs into the toss screen the same way.
 * The toss screen does the page, the crumple, the retry breaks and the result cards;
 * an arena draws its world, lets you aim and runs the flight.
 */
import type { SkFont } from '@shopify/react-native-skia';
import type React from 'react';
import type { SharedValue } from 'react-native-reanimated';
import { buzz, play } from '../../lib/sfx';
import type { BallView } from './PaperBall';

export type ShotResult = 'swish' | 'trick' | 'in' | 'miss';

export interface ArenaInfo {
  n: number; // level number shown to the player
  name: string;
  /** Where (and how big) the ball waits before a throw, in screen px. */
  start: { x: number; y: number; scale: number };
}

export interface ArenaProps {
  streak: number;
  W: number;
  H: number;
  topInset: number;
  /** The ball belongs to the arena (after the crumple). */
  active: boolean;
  /** Aiming is allowed right now. */
  canAim: boolean;
  /** Changes whenever the ball should go back to the start (after a retry). */
  resetKey: number;
  /** The paper ball, centred on 0,0 and not scaled (see useBallView). */
  ball: (view: BallView) => React.ReactNode;
  font: SkFont | null;
  /** The arena keeps this on the bin's opening (confetti comes out of it). */
  binTop: SharedValue<{ x: number; y: number }>;
  onLaunch: () => void;
  onResult: (r: ShotResult) => void;
}

export interface Arena {
  id: 'room' | 'sling';
  label: string;
  describe: (streak: number, W: number, H: number) => ArenaInfo;
  View: (props: ArenaProps) => React.ReactElement;
}

/** Sounds + vibration for things the ball hits. */
export type HitSound = 'rim' | 'bin' | 'wall' | 'floor' | 'box' | 'boing' | 'bumper' | 'portal' | 'in';
export function hitFeedback(e: HitSound, clean = false) {
  switch (e) {
    case 'rim':
      play('rim', 0.9);
      buzz.medium();
      break;
    case 'boing':
    case 'bumper':
      play('pop', 0.7);
      buzz.medium();
      break;
    case 'portal':
      play('whoosh', 0.6);
      break;
    case 'floor':
      play('thud', 0.8);
      buzz.light();
      break;
    case 'in':
      play('swish', clean ? 1 : 0.35);
      break;
    default:
      play('thud', e === 'bin' ? 0.45 : 0.6);
      buzz.light();
  }
}
