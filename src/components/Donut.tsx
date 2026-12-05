import React from 'react';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { colors } from '../lib/theme';

type Pose = 'wave' | 'basket' | 'idle';

/** Wavy frosting outline: r = base + wobble * sin(n·θ). */
function frostingPath(cx: number, cy: number, base: number, wobble: number, waves: number) {
  const pts: string[] = [];
  for (let k = 0; k <= 120; k++) {
    const t = (k / 120) * Math.PI * 2;
    const r = base + wobble * Math.sin(waves * t);
    pts.push(`${(cx + r * Math.cos(t)).toFixed(2)},${(cy + r * Math.sin(t)).toFixed(2)}`);
  }
  return `M${pts.join('L')}Z`;
}

const FROSTING = frostingPath(70, 66, 31, 2.6, 9);
const SPRINKLES = [
  { x: 48, y: 76, r: 30, c: '#7FD1FF' },
  { x: 92, y: 78, r: -25, c: '#FFE066' },
  { x: 86, y: 40, r: 60, c: '#9BE3B5' },
  { x: 52, y: 40, r: -50, c: '#FFFFFF' },
  { x: 70, y: 88, r: 80, c: '#B79BFF' },
  { x: 96, y: 60, r: 10, c: '#FFFFFF' },
  { x: 43, y: 60, r: -70, c: '#FFE066' },
];

export function Donut({
  size = 96,
  pose = 'wave',
  mood = 'happy',
  holeColor = colors.paper,
}: {
  size?: number;
  pose?: Pose;
  mood?: 'happy' | 'sad' | 'wow';
  holeColor?: string;
}) {
  const stroke = colors.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 140 140">
      {/* legs */}
      <Line x1={58} y1={100} x2={54} y2={124} stroke={stroke} strokeWidth={3} strokeLinecap="round" />
      <Line x1={82} y1={100} x2={86} y2={124} stroke={stroke} strokeWidth={3} strokeLinecap="round" />
      <Ellipse cx={49} cy={126} rx={9} ry={5} fill={stroke} />
      <Ellipse cx={91} cy={126} rx={9} ry={5} fill={stroke} />

      {/* arms */}
      {pose === 'wave' && (
        <G>
          <Path d="M36 70 Q22 60 16 44" stroke={stroke} strokeWidth={3} fill="none" strokeLinecap="round" />
          <Circle cx={15} cy={40} r={6} fill="#fff" stroke={stroke} strokeWidth={3} />
          <Path d="M104 70 Q118 58 124 42" stroke={stroke} strokeWidth={3} fill="none" strokeLinecap="round" />
          <Circle cx={125} cy={38} r={6} fill="#fff" stroke={stroke} strokeWidth={3} />
        </G>
      )}
      {pose === 'basket' && (
        <G>
          <Path d="M36 72 Q24 80 22 92" stroke={stroke} strokeWidth={3} fill="none" strokeLinecap="round" />
          <Circle cx={22} cy={95} r={6} fill="#fff" stroke={stroke} strokeWidth={3} />
          <Path d="M104 72 Q114 80 116 88" stroke={stroke} strokeWidth={3} fill="none" strokeLinecap="round" />
          {/* little basket */}
          <Path d="M108 86 Q118 72 128 86" stroke={stroke} strokeWidth={3} fill="none" />
          <Path d="M104 88 L132 88 L127 106 L109 106 Z" fill={colors.dough} stroke={stroke} strokeWidth={3} strokeLinejoin="round" />
          <Line x1={113} y1={92} x2={114} y2={103} stroke={stroke} strokeWidth={2} />
          <Line x1={118} y1={92} x2={118} y2={103} stroke={stroke} strokeWidth={2} />
          <Line x1={123} y1={92} x2={122} y2={103} stroke={stroke} strokeWidth={2} />
        </G>
      )}
      {pose === 'idle' && (
        <G>
          <Path d="M36 72 Q26 82 26 94" stroke={stroke} strokeWidth={3} fill="none" strokeLinecap="round" />
          <Path d="M104 72 Q114 82 114 94" stroke={stroke} strokeWidth={3} fill="none" strokeLinecap="round" />
        </G>
      )}

      {/* dough + frosting */}
      <Circle cx={70} cy={70} r={38} fill={colors.dough} stroke={stroke} strokeWidth={3} />
      <Path d={FROSTING} fill={colors.frosting} />
      {SPRINKLES.map((s, i) => (
        <Rect
          key={i}
          x={s.x - 4}
          y={s.y - 1.5}
          width={8}
          height={3}
          rx={1.5}
          fill={s.c}
          transform={`rotate(${s.r} ${s.x} ${s.y})`}
        />
      ))}

      {/* eyes with lashes */}
      {[58, 82].map((x) => (
        <G key={x}>
          <Ellipse cx={x} cy={52} rx={7} ry={8} fill="#fff" stroke={stroke} strokeWidth={2.5} />
          <Circle cx={x + 1} cy={54} r={3.5} fill={stroke} />
          <Path d={`M${x - 6} 44 L${x - 9} 39 M${x} 43 L${x} 37 M${x + 6} 44 L${x + 9} 39`} stroke={stroke} strokeWidth={2} strokeLinecap="round" />
        </G>
      ))}

      {/* the hole (mouth "O") and a smile */}
      <Ellipse cx={70} cy={71} rx={8} ry={7} fill={holeColor} stroke={stroke} strokeWidth={2.5} />
      {mood === 'happy' && <Path d="M61 84 Q70 92 79 83" stroke={stroke} strokeWidth={3} fill="none" strokeLinecap="round" />}
      {mood === 'sad' && <Path d="M62 90 Q70 83 78 90" stroke={stroke} strokeWidth={3} fill="none" strokeLinecap="round" />}
      {mood === 'wow' && <Ellipse cx={70} cy={88} rx={4} ry={4.5} fill={stroke} />}
    </Svg>
  );
}
