import { useEffect, useState } from "react";
import { Platform } from "react-native";

const isTextFieldFocused = (): boolean => {
  if (typeof document === "undefined") {
    return false;
  }
  const el = document.activeElement;
  if (el == null) {
    return false;
  }
  const tag = el.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    (el as HTMLElement).isContentEditable === true
  );
};

/**
 * Bottom inset covered by soft keyboard on RN-web (visualViewport).
 *
 * Android Chrome ужимает И `window.innerHeight`, И `visualViewport.height` —
 * inset против «живой» высоты ≈ 0. Меряем против baseline, обновляемого
 * только пока фокус вне текстового поля (как web `enableSoftKeyboardOpenClass`).
 */
export const useVisualViewportKeyboardBottomInset = (): number => {
  const [bottomInset, setBottomInset] = useState(0);

  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") {
      return undefined;
    }

    const visualViewport = window.visualViewport;
    if (!visualViewport) {
      return undefined;
    }

    let baselineHeight = window.innerHeight;

    const updateInset = () => {
      const covered = Math.max(
        0,
        Math.round(baselineHeight - visualViewport.height - visualViewport.offsetTop),
      );
      setBottomInset((prev) => (prev === covered ? prev : covered));
    };

    const onWindowResize = () => {
      if (!isTextFieldFocused()) {
        baselineHeight = window.innerHeight;
      }
      updateInset();
    };

    const onFocusOut = () => {
      queueMicrotask(() => {
        if (!isTextFieldFocused()) {
          baselineHeight = window.innerHeight;
        }
        updateInset();
      });
    };

    updateInset();
    visualViewport.addEventListener("resize", updateInset);
    visualViewport.addEventListener("scroll", updateInset);
    window.addEventListener("resize", onWindowResize);
    document.addEventListener("focusin", updateInset);
    document.addEventListener("focusout", onFocusOut);

    return () => {
      visualViewport.removeEventListener("resize", updateInset);
      visualViewport.removeEventListener("scroll", updateInset);
      window.removeEventListener("resize", onWindowResize);
      document.removeEventListener("focusin", updateInset);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  return bottomInset;
};
