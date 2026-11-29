import type { TextStyle, ViewStyle } from "react-native";

import {
  PRODUCT_PROMOTION_TIER_BANNER,
  PRODUCT_PROMOTION_TIER_GOLD,
  PRODUCT_PROMOTION_TIER_TOP,
} from "@/entities/product/lib/calculateProductPromotionPointsCost";

type PromotionChromeColors = {
  accent: string;
  accentSoft: string;
  action: string;
  actionSoft: string;
  border: string;
  danger: string;
  dangerSurface: string;
  dangerText: string;
  link: string;
  onContrast: string;
  surface: string;
  surfaceElevated: string;
  success: string;
  successSurface: string;
  text: string;
  warning: string;
  warningSurface: string;
  warningText: string;
};

type TierChrome = {
  accent: string;
  soft: string;
  badgeText: string;
};

const resolveTierChromeMap = (
  colors: PromotionChromeColors,
): Record<number, TierChrome> => ({
  [PRODUCT_PROMOTION_TIER_GOLD]: {
    accent: colors.warning,
    soft: colors.warningSurface,
    badgeText: colors.warningText,
  },
  [PRODUCT_PROMOTION_TIER_TOP]: {
    accent: colors.accent,
    soft: colors.accentSoft,
    badgeText: colors.accent,
  },
  [PRODUCT_PROMOTION_TIER_BANNER]: {
    accent: colors.danger,
    soft: colors.dangerSurface,
    badgeText: colors.dangerText,
  },
});

export const getProductPromotionTierChrome = (
  tier: number,
  colors: PromotionChromeColors,
): TierChrome => {
  const map = resolveTierChromeMap(colors);
  return map[tier] ?? map[PRODUCT_PROMOTION_TIER_GOLD];
};

export const resolveProductPromotionTierCardStyle = (
  tier: number,
  isSelected: boolean,
  colors: PromotionChromeColors,
): { card: ViewStyle; badge: ViewStyle; badgeText: TextStyle; title: TextStyle } => {
  const chrome = getProductPromotionTierChrome(tier, colors);

  if (!isSelected) {
    return {
      card: {
        borderColor: colors.border,
        backgroundColor: colors.surface,
      },
      badge: {
        backgroundColor: chrome.soft,
      },
      badgeText: {
        color: chrome.badgeText,
      },
      title: {
        color: colors.text,
      },
    };
  }

  return {
    card: {
      borderColor: chrome.accent,
      backgroundColor: chrome.soft,
      borderWidth: 2,
    },
    badge: {
      backgroundColor: chrome.accent,
    },
    badgeText: {
      color: colors.onContrast,
    },
    title: {
      color: chrome.accent,
    },
  };
};

export const resolveProductPromotionDurationChipStyle = (
  isSelected: boolean,
  selectedTier: number,
  colors: PromotionChromeColors,
): { chip: ViewStyle; price: TextStyle } => {
  if (!isSelected) {
    return {
      chip: {
        borderColor: colors.border,
        backgroundColor: colors.surface,
      },
      price: {
        color: colors.link,
      },
    };
  }

  if (selectedTier === PRODUCT_PROMOTION_TIER_BANNER) {
    return {
      chip: {
        borderColor: colors.danger,
        backgroundColor: colors.dangerSurface,
        borderWidth: 2,
      },
      price: {
        color: colors.danger,
      },
    };
  }

  return {
    chip: {
      borderColor: colors.action,
      backgroundColor: colors.actionSoft,
      borderWidth: 2,
    },
    price: {
      color: colors.link,
    },
  };
};

export const resolveProductPromotionModalPalette = (colors: PromotionChromeColors) =>
  ({
    productBoxBg: colors.surfaceElevated,
    productBoxBorder: colors.border,
    balanceOkBg: colors.successSurface,
    balanceOkBorder: `${colors.success}47`,
    balanceLowBg: colors.dangerSurface,
    balanceLowBorder: `${colors.danger}47`,
    summaryBg: colors.surfaceElevated,
    summaryBorder: colors.border,
    summaryTotal: colors.action,
    errorBg: colors.dangerSurface,
    errorBorder: `${colors.danger}40`,
    errorText: colors.danger,
  }) as const;
