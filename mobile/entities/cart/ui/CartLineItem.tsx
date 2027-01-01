import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";

import {
  FORTUNE_WHEEL_ORDER_PROMO_CODE,
  LUCKY_BOX_ORDER_PROMO_CODE,
  formatLoyaltyPointsAmount,
} from "@molha/api-contract";

import { getCartLineStockHint } from "@/entities/cart/lib/getCartLineStockHint";
import { useCartActions } from "@/entities/cart/model/useCartActions";
import { resolveProductImageUrl } from "@/entities/product/lib/resolveProductImageUrl";
import { getProductCartQuantityLimit } from "@/entities/product/lib/getProductPurchaseLimit";
import {
  CART_PAGE_UI,
  FORTUNE_WHEEL_SECTION_UI,
  LUCKY_BOX_SECTION_UI,
  PRODUCT_BUY_N_FREE_UI,
  PRODUCT_PROMO_CODE_UI,
} from "@/shared/config";
import { formatPriceRub } from "@/shared/lib";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import { useCartLineItemStyles } from "@/shared/theme/commerceScreenStyles";
import { AppCheckbox } from "@/shared/ui/AppCheckbox";
import { CachedProductImage } from "@/shared/ui/CachedProductImage";

import type { CartLine } from "../lib/selectCartLines";

type CartLineItemProps = {
  line: CartLine;
  selected: boolean;
  fixedOrder?: boolean;
  onToggleSelected: (productId: string) => void;
  /** Служба доставки — когда у продавца товары разных служб (web `carrierLabel`). */
  carrierLabel?: string;
};

export const CartLineItem = ({
  line,
  fixedOrder = false,
  selected,
  onToggleSelected,
  carrierLabel = "",
}: CartLineItemProps) => {
  const router = useRouter();
  const theme = useAppTheme();
  const styles = useCartLineItemStyles();
  const { setItemQuantity, removeItem, isUpdating } = useCartActions();

  const product = line.product;
  const name = product?.productName?.trim() || "—";
  const imageUrl = resolveProductImageUrl(product);
  const purchaseLimit = getProductCartQuantityLimit(product);
  const stockHint = getCartLineStockHint(purchaseLimit, line.quantity);
  const retailPrice = Math.floor(Number(product?.productPrice)) || 0;
  const unitPrice = Math.floor(Number(line.unitPrice)) || 0;
  const isPointsSale = line.isPointsSale === true;
  const showRetailStrike =
    !isPointsSale &&
    retailPrice > unitPrice &&
    (line.isPromoApplied === true || line.isWholesaleApplied === true);
  // Товар за баллы: и цена, и сумма строки — в баллах.
  const unitPriceText = isPointsSale
    ? formatLoyaltyPointsAmount(line.pointsUnitPrice)
    : formatPriceRub(unitPrice);
  const lineTotalText = isPointsSale
    ? formatLoyaltyPointsAmount(line.pointsLineTotal)
    : formatPriceRub(line.lineTotal);
  const buyNFreeUnits = Math.floor(Number(line.buyNFreeUnits) || 0);
  const prizeFreeUnits = Math.floor(Number(line.prizeFreeUnits) || 0);
  const paidQty = Math.max(0, line.quantity - buyNFreeUnits);
  const buyNFreeHint =
    buyNFreeUnits > 0
      ? PRODUCT_BUY_N_FREE_UI.CART_LINE_HINT(paidQty, unitPriceText)
      : null;
  const prizeHint =
    prizeFreeUnits > 0 ? CART_PAGE_UI.PRIZE_LINE_HINT(prizeFreeUnits) : null;
  const promoLineLabel =
    line.promoCode === LUCKY_BOX_ORDER_PROMO_CODE
      ? LUCKY_BOX_SECTION_UI.CART_LINE_LABEL
      : line.promoCode === FORTUNE_WHEEL_ORDER_PROMO_CODE
        ? FORTUNE_WHEEL_SECTION_UI.CART_LINE_LABEL
        : PRODUCT_PROMO_CODE_UI.CART_PROMO_LABEL;

  const handleDecrease = () => {
    if (line.quantity <= 1) {
      void removeItem(line.productId);
      return;
    }
    void setItemQuantity(line.productId, line.quantity - 1);
  };

  const handleIncrease = () => {
    if (purchaseLimit > 0 && line.quantity >= purchaseLimit) {
      return;
    }
    void setItemQuantity(line.productId, line.quantity + 1);
  };

  const handleOpenProduct = () => {
    if (!product) {
      return;
    }
    router.push({ pathname: "/product/[id]", params: { id: line.productId } });
  };

  const increaseDisabled =
    isUpdating || (purchaseLimit > 0 && line.quantity >= purchaseLimit);

  return (
    <View style={[styles.rowOuter, isUpdating && styles.rowUpdating]}>
      <View style={styles.row}>
        <View style={styles.mainRow}>
          <Pressable
            style={styles.imageWrap}
            onPress={handleOpenProduct}
            disabled={!product}
            accessibilityRole="button"
          >
            <CachedProductImage uri={imageUrl} style={styles.image} />
          </Pressable>

          <View style={styles.info}>
            <View style={styles.unitPriceRow}>
              <Text
                style={styles.unitPrice}
                numberOfLines={1}
                accessibilityLabel={`Цена ${unitPriceText}`}
              >
                {unitPriceText}
              </Text>
              {showRetailStrike ? (
                <Text style={styles.unitPriceOld} numberOfLines={1}>
                  {formatPriceRub(retailPrice)}
                </Text>
              ) : null}
            </View>
            {line.isWholesaleApplied ? (
              <Text style={styles.wholesaleBadge}>
                {CART_PAGE_UI.WHOLESALE_LINE_BADGE}
              </Text>
            ) : null}
            {prizeFreeUnits > 0 ? (
              <Text style={styles.wholesaleBadge}>{CART_PAGE_UI.PRIZE_LINE_BADGE}</Text>
            ) : null}
            {line.isPromoApplied ? (
              <Text style={styles.wholesaleBadge}>
                {promoLineLabel}
                {line.promoDiscountPercent != null
                  ? ` ${PRODUCT_PROMO_CODE_UI.CART_PROMO_PERCENT(line.promoDiscountPercent)}`
                  : ""}
              </Text>
            ) : null}
            {buyNFreeHint ? (
              <Text style={styles.wholesaleBadge}>{buyNFreeHint}</Text>
            ) : null}
            {prizeHint ? <Text style={styles.wholesaleBadge}>{prizeHint}</Text> : null}
            {stockHint ? <Text style={styles.stockHint}>{stockHint}</Text> : null}
            {product ? (
              <Pressable onPress={handleOpenProduct}>
                <Text style={styles.nameLink} numberOfLines={3}>
                  {name}
                </Text>
              </Pressable>
            ) : (
              <Text style={styles.name} numberOfLines={3}>
                {name}
              </Text>
            )}
            {carrierLabel ? (
              <Text style={styles.carrierLabel}>{carrierLabel}</Text>
            ) : null}
          </View>
        </View>

        <View style={styles.actionRow}>
          <Pressable
            style={[styles.removeButton, fixedOrder && styles.stepDisabled]}
            onPress={() => removeItem(line.productId)}
            disabled={fixedOrder || isUpdating}
            accessibilityLabel={CART_PAGE_UI.REMOVE_LINE_ARIA}
          >
            <Feather name="trash-2" size={20} color={theme.colors.textMuted} />
          </Pressable>

          <View style={styles.stepperWrap}>
            <View style={styles.stepper}>
              <Pressable
                style={[styles.stepButton, fixedOrder && styles.stepDisabled]}
                onPress={handleDecrease}
                disabled={fixedOrder || isUpdating}
              >
                <Text style={styles.stepButtonText}>−</Text>
              </Pressable>
              <Text style={styles.quantity}>{line.quantity}</Text>
              <Pressable
                style={[
                  styles.stepButton,
                  (fixedOrder || increaseDisabled) && styles.stepDisabled,
                ]}
                onPress={handleIncrease}
                disabled={fixedOrder || increaseDisabled}
              >
                <Text style={styles.stepButtonText}>+</Text>
              </Pressable>
            </View>
          </View>

          <Text style={styles.lineTotal}>{lineTotalText}</Text>
        </View>
      </View>

      <AppCheckbox
        disabled={fixedOrder}
        checked={selected}
        onPress={() => onToggleSelected(line.productId)}
        accessibilityLabel={CART_PAGE_UI.SELECT_LINE_ARIA}
        style={styles.selectCheckbox}
      />
    </View>
  );
};
