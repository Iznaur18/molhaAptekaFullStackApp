import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import {
  formatLoyaltyPointsAmount,
  isProductPointsSaleActive,
} from "@molha/api-contract";

import { useIsAuthorized } from "@/entities/session/model/useIsAuthorized";
import { PRODUCT_CARD_UI } from "@/shared/config";
import { formatPriceRub } from "@/shared/lib";
import { useProductPriceStyles } from "@/shared/theme/catalogProductStyles";
import { AppText } from "@/shared/ui/AppText";

import {
  hasProductCatalogDiscount,
  resolveProductDiscountPercent,
} from "../lib/computeProductDiscountPercent";
import { getProductFieldLabel } from "../lib/productFieldRegistry";
import { ProductLoyaltyPointsBadge } from "./ProductLoyaltyPointsBadge";

type BadgePressPayload =
  | { kind: "discount"; label: string }
  | { kind: "loyalty"; label: string };

type ProductPriceDisplayProps = {
  product: {
    productPrice?: number | null;
    productOldPrice?: number | null;
    discountPercent?: number | null;
    [key: string]: unknown;
  };
  showLabel?: boolean;
  variant?: "card" | "catalog-grid" | "inline" | "detail" | "banner" | "cart";
  /** После скидки, иначе сразу после текущей цены (detail). */
  afterPriceSlot?: ReactNode;
  onDiscountBadgePress?: (payload: BadgePressPayload) => void;
  onLoyaltyBadgePress?: (payload: BadgePressPayload) => void;
};

export const ProductPriceDisplay = ({
  product,
  showLabel = false,
  variant = "card",
  afterPriceSlot = null,
  onDiscountBadgePress,
  onLoyaltyBadgePress,
}: ProductPriceDisplayProps) => {
  const styles = useProductPriceStyles();
  const isAuthorized = useIsAuthorized();
  const hasDiscount = hasProductCatalogDiscount(product);
  // Товар за баллы: цена одна — в баллах, без скидок и кешбэка.
  const isPointsSale = isProductPointsSaleActive(product);
  const currentPriceText = isPointsSale
    ? formatLoyaltyPointsAmount(product.productPointsPrice)
    : formatPriceRub(Math.floor(Number(product.productPrice)));
  const isDetail = variant === "detail";
  const isBanner = variant === "banner";
  const isCart = variant === "cart";
  const isCatalogGrid = variant === "catalog-grid";
  const rootStyle = isDetail
    ? styles.detailRoot
    : isBanner
      ? styles.bannerRoot
      : isCart
        ? styles.cartRoot
        : isCatalogGrid
          ? [styles.cardRoot, styles.cardRootCatalogGrid]
          : variant === "inline"
            ? styles.inlineRoot
            : styles.cardRoot;
  const currentStyle = [
    styles.current,
    (variant === "card" || isCatalogGrid) && styles.cardCurrent,
    isCatalogGrid && styles.cardCurrentCatalogGrid,
    isDetail && styles.detailCurrent,
    isBanner && styles.bannerCurrent,
    isCart && styles.cartCurrent,
    styles.darkPrice,
  ];
  const oldStyle = [
    styles.old,
    (variant === "card" || isCatalogGrid) && styles.cardOld,
    isCatalogGrid && styles.cardOldCatalogGrid,
    isDetail && styles.detailOld,
    isBanner && styles.bannerOld,
    isCart && styles.cartOld,
  ];

  return (
    <View style={rootStyle}>
      {showLabel ? (
        <AppText style={styles.label}>{getProductFieldLabel("productPrice")}</AppText>
      ) : null}
      <AppText style={currentStyle} numberOfLines={1}>
        {currentPriceText}
      </AppText>
      {hasDiscount ? (
        <AppText style={oldStyle} numberOfLines={1}>
          {formatPriceRub(Math.floor(Number(product.productOldPrice)))}
        </AppText>
      ) : null}
      {isDetail ? (
        <ProductDiscountBadge
          product={product}
          variant="detail"
          onPress={onDiscountBadgePress}
        />
      ) : null}
      {isDetail && !isPointsSale ? (
        <ProductLoyaltyPointsBadge
          product={product}
          variant="detail"
          isAuthorized={isAuthorized}
          onPress={onLoyaltyBadgePress}
        />
      ) : null}
      {isDetail ? afterPriceSlot : null}
    </View>
  );
};

type ProductDiscountBadgeProps = {
  product: {
    productPrice?: number | null;
    productOldPrice?: number | null;
    discountPercent?: number | null;
    [key: string]: unknown;
  };
  variant?: "inline" | "overlay" | "detail" | "banner";
  onPress?: (payload: { kind: "discount"; label: string }) => void;
};

export const ProductDiscountBadge = ({
  product,
  variant = "inline",
  onPress,
}: ProductDiscountBadgeProps) => {
  const styles = useProductPriceStyles();
  const discountPercent = resolveProductDiscountPercent(product);
  if (discountPercent == null || discountPercent < 1) {
    return null;
  }

  const label = PRODUCT_CARD_UI.DISCOUNT_BADGE(discountPercent);
  const badgeStyle =
    variant === "overlay"
      ? [styles.badgeOverlay]
      : variant === "detail"
        ? [styles.detailDiscountBadge]
        : [styles.badge, variant === "banner" && styles.bannerDiscountBadge];
  const textStyle = [
    variant === "overlay"
      ? styles.badgeOverlayText
      : variant === "detail"
        ? styles.detailDiscountText
        : styles.badgeText,
    variant === "banner" && styles.bannerDiscountText,
  ];

  if (typeof onPress === "function") {
    return (
      <Pressable
        style={badgeStyle}
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => onPress({ kind: "discount", label })}
      >
        <AppText style={textStyle} numberOfLines={1}>
          {label}
        </AppText>
      </Pressable>
    );
  }

  return (
    <View style={badgeStyle}>
      <AppText style={textStyle} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
};
