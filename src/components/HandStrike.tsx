import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { strikeStrokes } from '../lib/handdrawn';
import { colors } from '../lib/theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);

interface Props {
  seed: string;
  width: number;
  height: number;
  /** draw the line now (pen animation) instead of showing it already there */
  animate?: boolean;
  color?: string;
}

/** A hand-made cross-out line over a piece of text. Every seed gives a different line. */
export function HandStrike({ seed, width, height, animate = false, color = colors.ink }: Props) {
  const strokes = useMemo(() => strikeStrokes(seed, width, height), [seed, width, height]);
  const progress = useRef(new Animated.Value(animate ? 0 : 1)).current;

  useEffect(() => {
    if (!animate) return;
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: 180 + strokes.length * 140,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start();
  }, [animate, progress, strokes.length]);

  if (width <= 0) return null;
  const pad = 20;
  return (
    <Svg
      pointerEvents="none"
      width={width + pad * 2}
      height={height + pad * 2}
      style={[StyleSheet.absoluteFill, { left: -pad, top: -pad }]}
      viewBox={`${-pad} ${-pad} ${width + pad * 2} ${height + pad * 2}`}
    >
      {strokes.map((s, i) => {
        // strokes are drawn one after another
        const start = i / strokes.length;
        const end = (i + 1) / strokes.length;
        const offset = progress.interpolate({
          inputRange: [0, start, end, 1],
          outputRange: [s.length, s.length, 0, 0],
        });
        return (
          <AnimatedPath
            key={i}
            d={s.d}
            stroke={color}
            strokeWidth={s.width}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity={0.92}
            strokeDasharray={[s.length, s.length]}
            strokeDashoffset={offset}
          />
        );
      })}
    </Svg>
  );
}
