import type { ViewStyle } from "react-native";

/**
 * CSS-поля Expo web, которых нет в RN `ViewStyle`.
 * Нативные экраны по-прежнему используют `ViewStyle`.
 */
export type WebViewStyle = ViewStyle & {
  transitionProperty?: string;
  transitionDuration?: string;
  transitionTimingFunction?: string;
  willChange?: string;
  overscrollBehavior?: string;
};
