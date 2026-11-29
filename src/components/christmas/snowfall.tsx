import { useIsFocused } from "expo-router";
import { useEffect, useState } from "react";
import { Animated, AppState, Easing, Image, Platform, StyleSheet, View, useWindowDimensions } from "react-native";
import { useReducedMotion } from "./motion";

const flakeSprite = require("../../../assets/images/chrismas/snow-sprite.png");
const layers = [
  { duration: 24000, size: 2, opacity: 0.46, drift: 10 },
  { duration: 18800, size: 3.5, opacity: 0.58, drift: 15 },
  { duration: 14400, size: 9, opacity: 0.65, drift: 21 },
];

export function ChristmasSnowfall({ height, night }: { height?: number; night: boolean }) {
  const window = useWindowDimensions();
  const travel = height ?? window.height;
  const count = window.width < 768 ? 18 : 30;
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const [foreground, setForeground] = useState(true);
  const [levels] = useState(() => layers.map(() => new Animated.Value(0)));
  useEffect(() => {
    if (Platform.OS === "web" && typeof document !== "undefined") {
      const update = () => setForeground(document.visibilityState !== "hidden");
      update();
      document.addEventListener("visibilitychange", update);
      return () => document.removeEventListener("visibilitychange", update);
    }
    const update = (state?: string | null) => setForeground(state !== "background" && state !== "inactive");
    update(AppState.currentState);
    const subscription = AppState.addEventListener("change", update);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!focused || !foreground || reduced) return;
    const animations = levels.map((level, index) => Animated.loop(Animated.timing(level, {
      toValue: 1,
      duration: layers[index].duration,
      easing: Easing.linear,
      useNativeDriver: Platform.OS !== "web",
      isInteraction: false,
    })));
    animations.forEach(animation => animation.start());
    return () => {
      animations.forEach(animation => animation.stop());
      levels.forEach(level => level.setValue(0));
    };
  }, [focused, foreground, levels, reduced]);

  return (
    <View pointerEvents="none" aria-hidden style={[styles.field, { height: travel }]}>
      {Array.from({ length: reduced ? count / 2 : count }, (_, index) => {
        const depth = index % layers.length;
        const { size, opacity, drift } = layers[depth];
        const phase = ((19 * index + 9) % 97 + 1) / 99;
        const x = ((37 * index + 4) % 97) + 1;
        const alpha = night ? opacity : opacity * 0.8;
        const dot = { width: size, height: size, borderRadius: size / 2, backgroundColor: night ? "#E9F4F5" : "#FFFFFF" };
        const shape = depth === 2 ? <Image source={flakeSprite} style={{ width: size, height: size }} /> : <View style={dot} />;
        const left = `${x}%` as const;
        if (reduced) return <View key={index} style={[styles.flake, { left, top: phase * travel, opacity: alpha }]}>{shape}</View>;
        const wrap = 1 - phase;
        const distance = travel + size * 2;
        return (
          <Animated.View key={index} style={[styles.flake, { left, opacity: alpha, transform: [
            { translateY: levels[depth].interpolate({
              inputRange: [0, wrap, wrap + 0.001, 1],
              outputRange: [phase * distance - size, travel + size, -size, phase * distance - size],
            }) },
            { translateX: levels[depth].interpolate({ inputRange: [0, 0.25, 0.75, 1], outputRange: [0, drift, -drift, 0] }) },
          ] }]}>
            {shape}
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { position: "absolute", top: 0, left: 0, right: 0, overflow: "hidden" },
  flake: { position: "absolute", top: 0 },
});
