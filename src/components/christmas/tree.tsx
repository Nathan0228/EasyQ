import { useEffect, useRef, useState } from "react";
import { Animated, Image, Platform, Pressable, StyleSheet } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { useApp } from "@/context/app-context";
import { decorativeSvgProps } from "@/lib/decorative-svg";
import { useReducedMotion } from "./motion";

const treeSprite = require("../../../assets/images/chrismas/tree-sprite.png");
const tiers = [
  { path: "M105 112C125 138 157 158 179 136", bulbs: [[112, 120], [132, 137], [153, 145], [174, 140]] },
  { path: "M71 192C111 240 165 245 200 203", bulbs: [[84, 205], [111, 222], [143, 231], [174, 224], [195, 208]] },
  { path: "M46 267C80 304 123 311 161 273C185 303 216 316 239 294", bulbs: [[54, 275], [82, 292], [111, 298], [141, 290], [166, 280], [193, 299], [223, 304]] },
];

export function ChristmasTree({ width, night }: { width: number; night: boolean }) {
  const { language } = useApp();
  const reduced = useReducedMotion();
  const [lights] = useState(() => tiers.map(() => new Animated.Value(0)));
  const animation = useRef<Animated.CompositeAnimation | null>(null);
  const height = width * 432 / 261;
  useEffect(() => () => animation.current?.stop(), []);
  useEffect(() => {
    if (reduced && animation.current) {
      animation.current.stop();
      lights.forEach(light => light.setValue(1));
      animation.current = null;
    }
  }, [lights, reduced]);

  function lightTree() {
    animation.current?.stop();
    lights.forEach(light => light.setValue(reduced ? 1 : 0));
    if (reduced) return;
    const sequence = Animated.stagger(185, lights.map(light => Animated.timing(light, {
      toValue: 1,
      duration: 250,
      useNativeDriver: Platform.OS !== "web",
      isInteraction: false,
    })));
    animation.current = sequence;
    sequence.start(() => {
      if (animation.current === sequence) animation.current = null;
    });
  }

  const zh = language === "zh";
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={zh ? "点亮圣诞树" : "Light the Christmas tree"}
      accessibilityHint={zh ? "依次点亮三层灯环" : "Lights three tiers in order"}
      className="christmas-tree" onPress={lightTree} hitSlop={4}
      style={{ width, height, borderRadius: 12 }}>
      <Image aria-hidden source={treeSprite} resizeMode="stretch" style={{ width, height }} />
      {tiers.map(({ path, bulbs }, index) => (
        <Animated.View key={path} pointerEvents="none" aria-hidden style={[StyleSheet.absoluteFill, { opacity: lights[index] }]}>
          <Svg width={width} height={height} viewBox="0 0 261 432" {...decorativeSvgProps}>
            <Path d={path} stroke="#EDAD42" strokeOpacity={night ? 0.58 : 0.35} strokeWidth={14} fill="none" />
            <Path d={path} stroke="#FFDA80" strokeWidth={5} fill="none" />
            {bulbs.map(([x, y]) => (
              <Circle key={x} cx={x} cy={y} r={12} fill="#FFDE72" opacity={night ? 0.38 : 0.29} />
            ))}
            {bulbs.map(([x, y]) => (
              <Circle key={x} cx={x} cy={y} r={4.7} fill="#FFF8D9" />
            ))}
          </Svg>
        </Animated.View>
      ))}
    </Pressable>
  );
}
