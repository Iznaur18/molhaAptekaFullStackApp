import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useCallback } from "react";
import { Alert, Pressable, Text, View } from "react-native";

import {
  formatLoyaltyPointsAmount,
  isProductPointsSaleActive,
} from "@molha/api-contract";

import { useCartActions } from "@/entities/cart/model/useCartActions";
import { useMyCartQuery } from "@/entities/cart/model/useMyCartQuery";
import { isCurrentUserProductSeller } from "@/entities/product/lib/isCurrentUserProductSeller";
import { resolveProductCatalogPriceRub } from "@/entities/product/lib/resolveProductCatalogPriceRub";
import { resolveProductImageUrls } from "@/entities/product/lib/resolveProductImageUrls";
import { resolveProductPurchaseButtonState } from "@/entities/product/lib/resolveProductPurchaseButtonState";
import { useAuthSessionQuery } from "@/entities/session/model/useAuthSessionQuery";
import { useIsAuthorized } from "@/entities/session/model/useIsAuthorized";
import { ADD_TO_CART_UI, CURATED_PRODUCT_COMPACT_CARD_UI } from "@/shared/config";
import { formatPriceRub } from "@/shared/lib";
import { useCuratedSheetProductCardStyles } from "@/shared/theme/curatedSheetProductCardStyles";

type CuratedSheetProductCardProps = {
  product: Record<string, unknown> & {
    _id: string;
    productName?: string;
    productPrice?: unknown;
  };
  width: number;
  onOpen?: () => void;
};

export const CuratedSheetProductCard = ({
  product,
  width,
  onOpen,
}: CuratedSheetProductCardProps) => {
  const styles = useCuratedSheetProductCardStyles();
  const router = useRouter();
  const isAuthorized = useIsAuthorized();
  const sessionQuery = useAuthSessionQuery();
  const cartQuery = useMyCartQuery();
  const { addItem } = useCartActions();
  const imageUrl = resolveProductImageUrls(product)[0] ?? "";
  const priceLabel = isProductPointsSaleActive(product)
    ? formatLoyaltyPointsAmount(product.productPointsPrice)
    : formatPriceRub(resolveProductCatalogPriceRub(product));
  const name = String(product.productName ?? "").trim();
  const quantity = cartQuery.data?.[product._id] ?? 0;
  const currentUserId = sessionQuery.data?.user?._id ?? null;
  const purchase = resolveProductPurchaseButtonState({
    product,
    isOwnProduct: isCurrentUserProductSeller(product, currentUserId),
  });
  const canAdd = purchase.canShowAddToCart === true;

  const handleOpen = useCallback(() => {
    if (onOpen) {
      onOpen();
      return;
    }
    router.push(`/product/${product._id}` as never);
  }, [onOpen, product._id, router]);

  const handleAdd = useCallback(() => {
    if (!canAdd) {
      return;
    }
    if (!isAuthorized) {
      router.push("/(auth)/login");
      return;
    }
    void addItem(product._id, 1).catch((error: unknown) => {
      const message =
        error instanceof Error && error.message
          ? error.message
          : ADD_TO_CART_UI.ADD_FAILED;
      Alert.alert(ADD_TO_CART_UI.ADD_FAILED, message);
    });
  }, [addItem, canAdd, isAuthorized, product._id, router]);

  return (
    <View style={[styles.card, { width }]}>
      <View style={styles.media}>
        <Pressable
          style={styles.imagePress}
          onPress={handleOpen}
          accessibilityRole="button"
          accessibilityLabel={CURATED_PRODUCT_COMPACT_CARD_UI.OPEN_ARIA(name)}
        >
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.image} contentFit="cover" />
          ) : (
            <Text style={styles.imageFallback}>
              {CURATED_PRODUCT_COMPACT_CARD_UI.NO_IMAGE}
            </Text>
          )}
        </Pressable>
        {canAdd ? (
          <Pressable
            style={[styles.addBtn, quantity > 0 ? styles.addBtnInCart : null]}
            onPress={handleAdd}
            accessibilityRole="button"
            accessibilityLabel={
              quantity > 0 ? ADD_TO_CART_UI.QUANTITY_ARIA : ADD_TO_CART_UI.ADD
            }
          >
            {quantity > 0 ? (
              <Text style={[styles.addLabel, styles.addLabelInCart]}>{quantity}</Text>
            ) : (
              <View style={styles.plus} pointerEvents="none">
                <View style={[styles.plusBar, styles.plusBarH]} />
                <View style={[styles.plusBar, styles.plusBarV]} />
              </View>
            )}
          </Pressable>
        ) : null}
      </View>
      <Pressable
        style={styles.meta}
        onPress={handleOpen}
        accessibilityRole="button"
        accessibilityLabel={CURATED_PRODUCT_COMPACT_CARD_UI.OPEN_ARIA(name)}
      >
        <Text style={styles.price} numberOfLines={1}>
          {priceLabel}
        </Text>
        {name ? (
          <Text style={styles.name} numberOfLines={3}>
            {name}
          </Text>
        ) : null}
      </Pressable>
    </View>
  );
};
