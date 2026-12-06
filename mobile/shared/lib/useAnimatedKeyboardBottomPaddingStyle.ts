import { useEffect } from "react";
import { Keyboard, Platform } from "react-native";
import {
  Easing,
  useAnimatedKeyboard,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { useVisualViewportKeyboardBottomInset } from "@/shared/lib/useVisualViewportKeyboardBottomInset";

const IS_WEB = Platform.OS === "web";
const SHOW_MS = 280;
const HIDE_MS = 220;
const SHOW_EASING = Easing.bezier(0.215, 0.61, 0.355, 1);
const HIDE_EASING = Easing.bezier(0.55, 0.055, 0.675, 1);

type KeyboardDurationEvent = { duration?: number };

/** iOS `duration` в секундах; Android — часто мс (иногда тоже сек). */
const resolveDurationMs = (event: KeyboardDurationEvent, hiding: boolean): number => {
  const raw = event.duration;
  if (raw == null || !Number.isFinite(raw) || raw <= 0) {
    return hiding ? HIDE_MS : SHOW_MS;
  }
  if (Platform.OS === "ios" || raw < 10) {
    return Math.max(1, Math.round(raw * 1000));
  }
  return Math.max(1, Math.round(raw));
};

/**
 * Плавный подъём bottom-sheet над soft keyboard.
 * - web: baseline visualViewport + withTiming
 * - native: Reanimated `useAnimatedKeyboard` (UI-thread) + Keyboard duration fallback
 */
export const useAnimatedKeyboardBottomPaddingStyle = () => {
  const webInset = useVisualViewportKeyboardBottomInset();
  const keyboard = useAnimatedKeyboard();
  const webPad = useSharedValue(0);
  const nativePad = useSharedValue(0);

  useEffect(() => {
    if (!IS_WEB) {
      return undefined;
    }
    webPad.value = withTiming(webInset, {
      duration: webInset > 0 ? SHOW_MS : HIDE_MS,
      easing: webInset > 0 ? SHOW_EASING : HIDE_EASING,
    });
    return undefined;
  }, [webInset, webPad]);

  useEffect(() => {
    if (IS_WEB) {
      return undefined;
    }

    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (event) => {
      const height = Math.max(0, Math.round(event.endCoordinates.height));
      nativePad.value = withTiming(height, {
        duration: resolveDurationMs(event, false),
        easing: SHOW_EASING,
      });
    });
    const hideSub = Keyboard.addListener(hideEvent, (event) => {
      nativePad.value = withTiming(0, {
        duration: resolveDurationMs(event, true),
        easing: HIDE_EASING,
      });
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [nativePad]);

  return useAnimatedStyle(() => {
    if (IS_WEB) {
      return { paddingBottom: webPad.value };
    }
    // useAnimatedKeyboard точнее на UI-thread; fallback — Keyboard events.
    const height = Math.max(keyboard.height.value, nativePad.value);
    return { paddingBottom: height };
  });
};
