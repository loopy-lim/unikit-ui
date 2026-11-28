import { useEffect, useRef, type ReactNode } from "react";
import { Animated, Easing } from "react-native";

import type { LoopPulseProps, LoopRotateProps } from "./types";
import { useMotionDriver, useReducedMotionNative } from "./native-motion";

const LoopRotate = ({ children, durationMs = 1000 }: LoopRotateProps) => {
  const driver = useMotionDriver();
  const reducedMotion = useReducedMotionNative();
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (driver || reducedMotion) {
      spin.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: durationMs,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [driver, reducedMotion, spin, durationMs]);

  if (driver) {
    const DriverLoopRotate = driver.LoopRotate;
    return (
      <DriverLoopRotate durationMs={durationMs} reducedMotion={reducedMotion}>
        {children}
      </DriverLoopRotate>
    );
  }
  if (reducedMotion) return <>{children}</>;

  return (
    <Animated.View
      style={{
        transform: [
          {
            rotate: spin.interpolate({
              inputRange: [0, 1],
              outputRange: ["0deg", "360deg"],
            }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
};

const LoopPulse = ({ children, durationMs = 2000 }: LoopPulseProps) => {
  const driver = useMotionDriver();
  const reducedMotion = useReducedMotionNative();
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (driver || reducedMotion) {
      opacity.setValue(1);
      return;
    }
    const half = durationMs / 2;
    const pulse = Easing.bezier(0.4, 0, 0.6, 1);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.5,
          duration: half,
          easing: pulse,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: half,
          easing: pulse,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [driver, reducedMotion, opacity, durationMs]);

  if (driver) {
    const DriverLoopPulse = driver.LoopPulse;
    return (
      <DriverLoopPulse durationMs={durationMs} reducedMotion={reducedMotion}>
        {children}
      </DriverLoopPulse>
    );
  }
  if (reducedMotion) return <>{children}</>;

  return <Animated.View style={{ opacity }}>{children}</Animated.View>;
};

export { LoopRotate, LoopPulse };
