import { useEffect, useState } from "react";
import { Keyboard, Platform } from "react-native";

import { useVisualViewportKeyboardBottomInset } from "@/shared/lib/useVisualViewportKeyboardBottomInset";

/**
 * Высота перекрытия soft keyboard: native — Keyboard events, web — visualViewport.
 */
export const useKeyboardBottomInset = (): number => {
  const webInset = useVisualViewportKeyboardBottomInset();
  const [nativeInset, setNativeInset] = useState(0);

  useEffect(() => {
    if (Platform.OS === "web") {
      return undefined;
    }

    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (event) => {
      setNativeInset(Math.max(0, Math.round(event.endCoordinates.height)));
    });
    const hideSub = Keyboard.addListener(hideEvent, () => setNativeInset(0));

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  return Platform.OS === "web" ? webInset : nativeInset;
};
