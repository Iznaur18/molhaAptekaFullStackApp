import {
  RAFFLE_BRAND_INTRO_MOTION,
  clearRaffleBrandIntro,
  flushRaffleBrandIntroNavigate,
  getRaffleBrandIntroGeneration,
  isRaffleBrandIntroPending,
  subscribeRaffleBrandIntro,
} from "@/entities/raffle/lib/raffleBrandIntroMotion";
import { getMobilePlatformFeatureAccess } from "@/shared/config/getMobilePlatformFeatureAccess";
import { DISPLAY_FONT_FAMILY } from "@/shared/theme/displayTypography";
import { memo, useEffect, useState } from "react";
import { AccessibilityInfo, Modal, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

type Phase = "entering" | "hold" | "fading" | "done";

const enterEasing = Easing.bezier(0.215, 0.61, 0.355, 1);

/**
 * Fade-in поверх текущего экрана → navigate под cover → hold → fade-out.
 */
const RaffleBrandIntroOverlayRun = memo(() => {
  const [phase, setPhase] = useState<Phase>("entering");
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (phase === "done") {
      clearRaffleBrandIntro();
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== "entering") {
      return undefined;
    }

    let coverTimer: ReturnType<typeof setTimeout> | null = null;
    let holdArmTimer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) {
        return;
      }
      if (reduce) {
        flushRaffleBrandIntroNavigate();
        setPhase("done");
        return;
      }

      opacity.value = withTiming(1, {
        duration: RAFFLE_BRAND_INTRO_MOTION.enterMs,
        easing: enterEasing,
      });

      coverTimer = setTimeout(() => {
        flushRaffleBrandIntroNavigate();
      }, RAFFLE_BRAND_INTRO_MOTION.enterMs);

      holdArmTimer = setTimeout(() => {
        setPhase("hold");
      }, RAFFLE_BRAND_INTRO_MOTION.enterMs);
    });

    return () => {
      cancelled = true;
      if (coverTimer != null) {
        clearTimeout(coverTimer);
      }
      if (holdArmTimer != null) {
        clearTimeout(holdArmTimer);
      }
    };
  }, [opacity, phase]);

  useEffect(() => {
    if (phase !== "hold") {
      return undefined;
    }

    const holdTimer = setTimeout(() => {
      setPhase("fading");
    }, RAFFLE_BRAND_INTRO_MOTION.holdMs);

    return () => {
      clearTimeout(holdTimer);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "fading") {
      return undefined;
    }

    opacity.value = withTiming(
      0,
      {
        duration: RAFFLE_BRAND_INTRO_MOTION.fadeMs,
        easing: enterEasing,
      },
      (finished) => {
        if (finished) {
          runOnJS(setPhase)("done");
        }
      },
    );

    return undefined;
  }, [opacity, phase]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  if (phase === "done") {
    return null;
  }

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      presentationStyle="overFullScreen"
    >
      <Animated.View
        pointerEvents="none"
        style={[styles.root, animatedStyle]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View style={styles.center}>
          <Text style={styles.wordmark}>{RAFFLE_BRAND_INTRO_MOTION.wordmark}</Text>
        </View>
      </Animated.View>
    </Modal>
  );
});

RaffleBrandIntroOverlayRun.displayName = "RaffleBrandIntroOverlayRun";

/** App-level host: arm с home, вне route розыгрыша. */
export const RaffleBrandIntroOverlay = memo(() => {
  const rafflesEnabled = getMobilePlatformFeatureAccess().rafflesEnabled;
  const [runKey, setRunKey] = useState<number | null>(() =>
    isRaffleBrandIntroPending() ? getRaffleBrandIntroGeneration() : null,
  );

  useEffect(() => {
    return subscribeRaffleBrandIntro((generation) => {
      setRunKey(generation);
    });
  }, []);

  if (!rafflesEnabled || runKey == null) {
    return null;
  }

  return <RaffleBrandIntroOverlayRun key={runKey} />;
});

RaffleBrandIntroOverlay.displayName = "RaffleBrandIntroOverlay";

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: RAFFLE_BRAND_INTRO_MOTION.backgroundColor,
    justifyContent: "center",
    alignItems: "center",
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
  },
  wordmark: {
    fontFamily: DISPLAY_FONT_FAMILY,
    fontSize: 64,
    fontWeight: "900",
    letterSpacing: -1.5,
    lineHeight: 68,
    color: RAFFLE_BRAND_INTRO_MOTION.wordmarkColor,
    textTransform: "lowercase",
  },
});
