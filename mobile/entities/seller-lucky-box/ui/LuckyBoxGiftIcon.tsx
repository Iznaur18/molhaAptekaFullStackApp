import Svg, { Circle, Path, Rect } from "react-native-svg";
import type { StyleProp, ViewStyle } from "react-native";

import { useAppTheme } from "@/shared/theme/AppThemeProvider";

type LuckyBoxGiftIconProps = {
  /** Паритет web `.lucky-box__gift` 2.5rem / `.lucky-box__attempt` 1.6rem. */
  size?: number;
  /** Использованная попытка — opacity + scale как web `_used`. */
  used?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Подарочная коробка на закрытых ячейках — паритет web `LuckyBoxGiftIcon`
 * (`SellerLuckyBoxSheet.jsx`): fill = action, лента = actionSoft.
 */
export const LuckyBoxGiftIcon = ({
  size = 40,
  used = false,
  style,
}: LuckyBoxGiftIconProps) => {
  const theme = useAppTheme();
  const color = theme.colors.action;
  const ribbon = theme.colors.actionSoft;

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      style={[
        used ? { opacity: 0.25, transform: [{ scale: 0.85 }] } : null,
        style,
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Rect x="5" y="13" width="38" height="9" rx="3" fill={color} />
      <Rect
        x="8.5"
        y="22"
        width="31"
        height="17"
        rx="3"
        fill={color}
        opacity={0.85}
      />
      <Rect x="21" y="13" width="6" height="26" fill={ribbon} />
      <Path d="M24 12c-1.8-4.4-9-4.8-9-1 0 2.6 5 3.4 9 1Z" fill={color} />
      <Path d="M24 12c1.8-4.4 9-4.8 9-1 0 2.6-5 3.4-9 1Z" fill={color} />
      <Circle cx="24" cy="11" r="2" fill={color} />
    </Svg>
  );
};
