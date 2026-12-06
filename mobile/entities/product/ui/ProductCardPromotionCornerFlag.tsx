import { useEffect, useId } from "react";
import { Platform, StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import {
  PRODUCT_CARD_PROMOTION_TIER,
  type ProductCardPromotionTier,
} from "@/entities/product/lib/productCardPromotionFramePalette";
import {
  PRODUCT_CARD_PROMOTION_RIBBON_LAYOUT,
  resolveProductCardPromotionRibbonGradient,
} from "@/entities/product/lib/productCardPromotionRibbonLayout";
import { PRODUCT_CARD_UI } from "@/shared/config";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import { AppText } from "@/shared/ui/AppText";

const L = PRODUCT_CARD_PROMOTION_RIBBON_LAYOUT;

/** Паритет web `product-card-promotion-ribbon-shine` 4.5s. */
const SHINE_DURATION_MS = 4500;

const TIER_LABEL: Record<ProductCardPromotionTier, string> = {
  [PRODUCT_CARD_PROMOTION_TIER.GOLD]: PRODUCT_CARD_UI.PROMOTED_BADGE,
  [PRODUCT_CARD_PROMOTION_TIER.TOP]: PRODUCT_CARD_UI.PROMOTION_TOP_BADGE,
  [PRODUCT_CARD_PROMOTION_TIER.BANNER]: PRODUCT_CARD_UI.PROMOTION_BANNER_BADGE,
};

type ProductCardPromotionCornerFlagProps = {
  tier: ProductCardPromotionTier;
  /** Смещение от левого края imageWrap; компенсирует negative margin bleed. */
  insetLeft?: number;
};

/**
 * Угловая плашка «БУСТ» / «ТОП» / «БАННЕР» — паритет web `.product-card__promotion-ribbon`.
 */
export const ProductCardPromotionCornerFlag = ({
  tier,
  insetLeft = L.insetLeft,
}: ProductCardPromotionCornerFlagProps) => {
  const theme = useAppTheme();
  const uid = useId().replace(/:/g, "");
  const fillGradientId = `promo-fill-${uid}`;
  const shineGradientId = `promo-shine-${uid}`;
  const label = TIER_LABEL[tier];
  const gradient = resolveProductCardPromotionRibbonGradient(tier, theme.colors);
  const letterSpacing = L.fontSize * L.letterSpacingEm;
  const lineHeight = L.fontSize * L.lineHeightRatio;
  const shineProgress = useSharedValue(0);

  useEffect(() => {
    shineProgress.value = withRepeat(
      withTiming(1, {
        duration: SHINE_DURATION_MS,
        easing: Easing.inOut(Easing.ease),
      }),
      -1,
      false,
    );
    return () => cancelAnimation(shineProgress);
  }, [shineProgress]);

  const shineStyle = useAnimatedStyle(() => ({
    transform: [
      {
        /* 0→45% цикл: −130%→130%; дальше держим справа (как CSS keyframes). */
        translateX: `${interpolate(shineProgress.value, [0, 0.45, 1], [-130, 130, 130])}%`,
      },
    ],
  }));

  return (
    <View
      style={[
        styles.shell,
        {
          left: insetLeft,
          borderBottomRightRadius: L.borderBottomRightRadius,
          shadowColor: theme.colors.text,
          ...(Platform.OS === "android"
            ? { elevation: 2 }
            : {
                shadowOffset: { width: 0, height: L.shadowOffsetY },
                shadowOpacity: 0.08,
                shadowRadius: L.shadowRadius,
              }),
        },
      ]}
      pointerEvents="none"
      accessibilityRole="text"
      accessibilityLabel={label}
    >
      <View
        style={[
          styles.gradientClip,
          { borderBottomRightRadius: L.borderBottomRightRadius },
        ]}
      >
        <Svg width="100%" height="100%" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id={fillGradientId} x1="0" y1="1" x2="1" y2="0">
              <Stop offset="0" stopColor={gradient.start} />
              <Stop offset="1" stopColor={gradient.end} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${fillGradientId})`} />
        </Svg>
      </View>
      <Animated.View pointerEvents="none" style={[styles.shine, shineStyle]}>
        <Svg width="100%" height="100%" preserveAspectRatio="none">
          <Defs>
            {/* ~105deg: transparent → white 42% → transparent */}
            <LinearGradient id={shineGradientId} x1="0" y1="0.35" x2="1" y2="0.65">
              <Stop offset="0.38" stopColor="#ffffff" stopOpacity="0" />
              <Stop offset="0.5" stopColor="#ffffff" stopOpacity="0.42" />
              <Stop offset="0.62" stopColor="#ffffff" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${shineGradientId})`} />
        </Svg>
      </Animated.View>
      <AppText
        style={[
          styles.text,
          {
            /* onContrast в dark тёмный; лента всегда белый текст (web parity). */
            color: "#ffffff",
            fontSize: L.fontSize,
            lineHeight,
            letterSpacing,
          },
        ]}
      >
        {label.toUpperCase()}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  shell: {
    position: "absolute",
    top: L.insetTop,
    zIndex: L.zIndex,
    overflow: "hidden",
    paddingTop: L.paddingTop,
    paddingRight: L.paddingRight,
    paddingBottom: L.paddingBottom,
    paddingLeft: L.paddingLeft,
  },
  gradientClip: {
    ...StyleSheet.absoluteFillObject,
    overflow: "hidden",
  },
  shine: {
    ...StyleSheet.absoluteFillObject,
  },
  text: {
    fontWeight: L.fontWeight,
  },
});
