import { isDimColorScheme, izInteraction } from "@izibuy/design-tokens";
import {
  Pressable,
  Text,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { useAppThemeSettings } from "@/shared/theme/AppThemeProvider";
import { createThemedStyles } from "@/shared/theme/createThemedStyles";

export type AppButtonVariant =
  | "primary"
  | "secondary"
  | "cancel"
  | "danger"
  | "success"
  | "ghost"
  | "contrast"
  | "outline";

type AppButtonProps = Omit<PressableProps, "style"> & {
  label: string;
  variant?: AppButtonVariant;
  style?: StyleProp<ViewStyle>;
};

const PRESS_SPRING = {
  damping: izInteraction.pressSpringDamping,
  stiffness: izInteraction.pressSpringStiffness,
} as const;

const useStyles = createThemedStyles((theme) => ({
  base: {
    borderRadius: theme.radius.button,
    paddingVertical: theme.spacing[3],
    paddingHorizontal: theme.spacing[5],
    alignItems: "center",
    justifyContent: "center",
  },
  primary: {
    backgroundColor: theme.colors.action,
  },
  secondary: {
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  danger: {
    backgroundColor: theme.colors.danger,
  },
  success: {
    backgroundColor: theme.colors.success,
  },
  ghost: {
    backgroundColor: "transparent",
  },
  contrast: {
    backgroundColor: theme.colors.ink,
    borderWidth: 1,
    borderColor: theme.colors.ink,
  },
  outline: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.text,
  },
  label: {
    fontSize: theme.typography.fontMd,
    fontWeight: theme.typography.fontWeightSemibold,
  },
  labelOnPrimary: {
    color: theme.colors.onContrast,
  },
  labelSecondary: {
    color: theme.colors.text,
  },
  labelDanger: {
    color: theme.colors.onContrast,
  },
  labelGhost: {
    color: theme.colors.link,
  },
  /** Light: onContrast (белый). Dark: text (светлый) — ink+onContrast в dark оба тёмные. */
  labelContrast: {
    color: theme.colors.onContrast,
  },
  labelContrastDark: {
    color: theme.colors.text,
  },
  labelOutline: {
    color: theme.colors.text,
  },
  disabled: {
    opacity: theme.interaction.disabledOpacity,
  },
}));

export const AppButton = ({
  label,
  variant = "primary",
  disabled,
  style,
  onPressIn,
  onPressOut,
  ...pressableProps
}: AppButtonProps) => {
  const styles = useStyles();
  const { colorScheme } = useAppThemeSettings();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const variantStyle =
    variant === "secondary"
      ? styles.secondary
      : variant === "cancel" || variant === "danger"
        ? styles.danger
        : variant === "success"
          ? styles.success
          : variant === "ghost"
            ? styles.ghost
            : variant === "contrast"
              ? styles.contrast
              : variant === "outline"
                ? styles.outline
                : styles.primary;

  const labelStyle =
    variant === "secondary"
      ? styles.labelSecondary
      : variant === "ghost"
        ? styles.labelGhost
        : variant === "contrast"
          ? isDimColorScheme(colorScheme)
            ? styles.labelContrastDark
            : styles.labelContrast
          : variant === "outline"
            ? styles.labelOutline
            : styles.labelOnPrimary;

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        style={[styles.base, variantStyle, disabled && styles.disabled, style]}
        disabled={disabled}
        onPressIn={(e) => {
          scale.value = withSpring(izInteraction.pressedScale, PRESS_SPRING);
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          scale.value = withSpring(1, PRESS_SPRING);
          onPressOut?.(e);
        }}
        {...pressableProps}
      >
        <Text style={[styles.label, labelStyle]}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
};
