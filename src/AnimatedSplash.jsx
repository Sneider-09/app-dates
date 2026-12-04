import React, { useEffect, useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import Svg, { Path } from "react-native-svg";
import master from "../assets/branding/elytra-blanco.svg";
import { colors, displayFont, motion, space, weight } from "./design";
import { useMotionReduced } from "./ui";

if (Platform.OS !== "web") {
  SplashScreen.preventAutoHideAsync().catch(() => {});
}

const path = master.match(/<path\b[^>]*\bd="([^"]+)"/)[1];
const contours = path.match(/M[^M]+/g);
const left = contours.slice(0, 2).join("");
const right = contours.slice(2).join("");
const startup = motion.startup;
const timing = { easing: Easing.bezier(...motion.easing.out), reduceMotion: motion.reduceMotion };

function SymbolHalf({ pathData, style }) {
  return <Animated.View style={[StyleSheet.absoluteFill, style]}>
    <Svg width={startup.markSize} height={startup.markSize} viewBox="0 0 256 256">
      <Path d={pathData} fill="#FFFFFF" fillRule="evenodd" />
    </Svg>
  </Animated.View>;
}

export default function AnimatedSplash({ onFinished }) {
  const [laidOut, setLaidOut] = useState(false);
  const reduced = useMotionReduced();
  const separation = useSharedValue(0);
  const name = useSharedValue(0);
  const opacity = useSharedValue(1);

  const curtain = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  const symbol = useAnimatedStyle(() => {
    const offset = separation.get();
    return { opacity: 1 - (1 - startup.opacity) * offset,
      transform: [{ scale: 1 - (1 - startup.scale) * offset }] };
  });
  const leftWing = useAnimatedStyle(() => ({ transform: [{ translateX: -startup.separation * separation.get() }] }));
  const rightWing = useAnimatedStyle(() => ({ transform: [{ translateX: startup.separation * separation.get() }] }));
  const wordmark = useAnimatedStyle(() => ({
    opacity: name.get(),
    transform: [{ translateY: startup.nameOffset * (1 - name.get()) }],
  }));

  useEffect(() => {
    if (!laidOut) return;
    // Give the centered React frame a paint opportunity while the native surface is still visible.
    let start = 0;
    const paint = requestAnimationFrame(() => {
      start = requestAnimationFrame(() => {
        if (Platform.OS !== "web") SplashScreen.hideAsync().catch(() => {});
        if (reduced) {
          onFinished();
          return;
        }
        separation.set(withSequence(
          withTiming(1, { ...timing, duration: startup.separate }),
          withTiming(0, { ...timing, duration: startup.assemble }),
        ));
        name.set(withDelay(startup.nameDelay, withTiming(1, { ...timing, duration: startup.nameReveal }), motion.reduceMotion));
        opacity.set(withDelay(startup.exitAt, withTiming(0, { ...timing, duration: startup.exit }, (finished) => {
          if (finished) scheduleOnRN(onFinished);
        }), motion.reduceMotion));
      });
    });
    return () => {
      cancelAnimationFrame(paint);
      cancelAnimationFrame(start);
      cancelAnimation(separation);
      cancelAnimation(name);
      cancelAnimation(opacity);
    };
  }, [laidOut, name, onFinished, opacity, reduced, separation]);

  return <Animated.View style={[StyleSheet.absoluteFill, styles.overlay, curtain]} onLayout={() => setLaidOut(true)}
    accessible accessibilityRole="image" accessibilityLabel="Elytra">
    <View style={styles.mark} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      <Animated.View style={[StyleSheet.absoluteFill, symbol]}>
        <SymbolHalf pathData={left} style={leftWing} />
        <SymbolHalf pathData={right} style={rightWing} />
      </Animated.View>
      <Animated.View style={[styles.wordmark, wordmark]}>
        <Text style={styles.name}>Elytra</Text>
      </Animated.View>
    </View>
  </Animated.View>;
}

const styles = StyleSheet.create({
  overlay: { zIndex: 20, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
  mark: { width: startup.markSize, height: startup.markSize },
  wordmark: { position: "absolute", top: "100%", left: -space[32], right: -space[32] },
  name: { textAlign: "center", color: colors.surface, fontFamily: displayFont, fontWeight: weight.bold, fontSize: 32 },
});
