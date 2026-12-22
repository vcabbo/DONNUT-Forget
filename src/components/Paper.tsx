import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { wobblyCircle, wobblyLine, wobblyRect } from '../lib/handdrawn';
import { range, seeded } from '../lib/random';
import { colors, fonts, LINE } from '../lib/theme';

/** Ruled notepad lines + red double margin, drawn behind content. */
export function RuledLines({
  top = LINE * 2,
  marginX = 46,
  lineGap = LINE,
  showMargin = true,
}: {
  top?: number;
  marginX?: number;
  lineGap?: number;
  showMargin?: boolean;
}) {
  const [h, setH] = useState(0);
  const count = Math.max(0, Math.ceil((h - top) / lineGap));
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.rule, { top: top + i * lineGap }]} />
      ))}
      {showMargin && (
        <>
          <View style={[styles.margin, { left: marginX }]} />
          <View style={[styles.margin, { left: marginX + 4 }]} />
        </>
      )}
    </View>
  );
}

/** The torn-off top edge of a pad page. */
export function TornEdge({ seed, color = colors.paper, height = 10 }: { seed: string; color?: string; height?: number }) {
  const [w, setW] = useState(0);
  const d = useMemo(() => {
    if (!w) return '';
    const rnd = seeded(seed);
    let p = `M0 ${height}`;
    for (let x = 0; x <= w; x += range(rnd, 4, 9)) p += ` L${x.toFixed(1)} ${range(rnd, 0, height * 0.8).toFixed(1)}`;
    return p + ` L${w} ${height} Z`;
  }, [w, seed, height]);
  return (
    <View style={{ height, marginBottom: -1 }} onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && (
        <Svg width={w} height={height}>
          <Path d={d} fill={color} />
        </Svg>
      )}
    </View>
  );
}

/** Wooden desk background with soft grain. */
export function Desk({ children, style }: { children?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const grain = useMemo(() => {
    const rnd = seeded('desk');
    const out: string[] = [];
    for (let y = 10; y < size.h; y += range(rnd, 18, 46)) {
      out.push(wobblyLine(`g${y}`, -20, y, size.w + 20, y + range(rnd, -14, 14), range(rnd, 2, 7)));
    }
    return out;
  }, [size]);
  return (
    <View style={[{ flex: 1, backgroundColor: colors.bg }, style]} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {size.w > 0 && (
        <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width={size.w} height={size.h}>
          {grain.map((d, i) => (
            <Path key={i} d={d} stroke={colors.deskGrain} strokeWidth={i % 3 === 0 ? 3 : 1.4} fill="none" />
          ))}
        </Svg>
      )}
      {children}
    </View>
  );
}

/** A box drawn in pen around its content. */
export function HandBox({
  seed,
  children,
  style,
  color = colors.ink,
  fill,
  strokeWidth = 2,
}: {
  seed: string;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  color?: string;
  fill?: string;
  strokeWidth?: number;
}) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  return (
    <View style={style} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {size.w > 0 && (
        <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width={size.w} height={size.h}>
          {fill && <Rect x={3} y={3} width={size.w - 6} height={size.h - 6} fill={fill} />}
          <Path d={wobblyRect(seed, size.w, size.h, 3)} stroke={color} strokeWidth={strokeWidth} fill="none" strokeLinecap="round" />
        </Svg>
      )}
      {children}
    </View>
  );
}

/** Button with a pen-drawn border and handwritten label. */
export function HandButton({
  label,
  onPress,
  color = colors.ink,
  fill,
  big,
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  color?: string;
  fill?: string;
  big?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [{ opacity: disabled ? 0.4 : 1, transform: [{ scale: pressed ? 0.96 : 1 }, { rotate: '-0.6deg' }] }, style]}>
      <HandBox seed={label} color={color} fill={fill} strokeWidth={big ? 2.6 : 2} style={{ paddingHorizontal: big ? 22 : 14, paddingVertical: big ? 10 : 7, alignItems: 'center' }}>
        <Text style={{ fontFamily: fonts.handBold, fontSize: big ? 30 : 24, color }}>{label}</Text>
      </HandBox>
    </Pressable>
  );
}

/** Checkbox drawn in pen, with a hand-made tick. */
export function HandCheck({
  seed,
  checked,
  onPress,
  label,
  role = 'checkbox',
  size = 30,
}: {
  seed: string;
  checked: boolean;
  onPress: () => void;
  /** For screen readers. */
  label: string;
  /** 'radio' when only one of a group can be picked. */
  role?: 'checkbox' | 'radio';
  size?: number;
}) {
  const rnd = seeded(seed + 'tick');
  const s = size;
  const tick = wobblyLine(seed + 't1', s * 0.18, s * 0.5, s * 0.42, s * 0.78, 0.6) + ' ' + wobblyLine(seed + 't2', s * 0.42, s * 0.78, s * (0.88 + range(rnd, 0, 0.12)), s * range(rnd, 0.02, 0.14), 0.8);
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole={role} accessibilityLabel={label} accessibilityState={{ checked }}>
      <Svg width={s} height={s} style={{ overflow: 'visible' }}>
        <Path d={wobblyRect(seed, s, s, 3)} stroke={colors.ink} strokeWidth={2} fill="none" strokeLinecap="round" />
        {checked && <Path d={tick} stroke={colors.ink} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
      </Svg>
    </Pressable>
  );
}

/** A circle drawn around something (e.g. the active tab). */
export function HandCircle({ seed, size, color = colors.frosting }: { seed: string; size: number; color?: string }) {
  return (
    <Svg pointerEvents="none" width={size} height={size} style={{ position: 'absolute' }}>
      <Path d={wobblyCircle(seed, size / 2, size / 2, size / 2 - 4)} stroke={color} strokeWidth={2.4} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  rule: { position: 'absolute', left: 0, right: 0, height: 1.2, backgroundColor: colors.rule },
  margin: { position: 'absolute', top: 0, bottom: 0, width: 1.2, backgroundColor: colors.margin },
});
