import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";

import {
  formatLoyaltyPointsAmount,
  isProductPointsSaleActive,
} from "@molha/api-contract";

import type { BoostHomeProduct } from "@/entities/product/api/fetchProductPromotionBoostProducts";
import { resolveProductCatalogPriceRub } from "@/entities/product/lib/resolveProductCatalogPriceRub";
import { resolveProductImageUrls } from "@/entities/product/lib/resolveProductImageUrls";
import { WishlistToggleButton } from "@/features/wishlist-toggle/ui/WishlistToggleButton";
import { CURATED_PRODUCT_COMPACT_CARD_UI } from "@/shared/config";
import { formatPriceRub } from "@/shared/lib";
import { useBoostProductMiniCardStyles } from "@/shared/theme/boostProductsHomeStyles";

type BoostProductMiniCardProps = {
  product: BoostHomeProduct;
  width: number;
  onOpen?: () => void;
  showWishlist?: boolean;
  showTitle?: boolean;
  /** Цена под названием, а не поверх фото (полки ЛК). */
  priceBelowTitle?: boolean;
  /** Общий фон + обводка вокруг фото/названия/цены (полки ЛК). */
  framed?: boolean;
  titleColor?: string;
  priceColor?: string;
};

/** Высота названия (3 строки) + цены под фото — для track height полок ЛК. */
export const BOOST_MINI_CARD_TITLE_BLOCK_HEIGHT = 52;
export const BOOST_MINI_CARD_PRICE_BELOW_HEIGHT = 20;
/** padding + border у framed-карточки (top 5 + bottom 8) */
export const BOOST_MINI_CARD_FRAME_EXTRA_HEIGHT = 15;

export const BoostProductMiniCard = ({
  product,
  width,
  onOpen,
  showWishlist = true,
  showTitle = false,
  priceBelowTitle = false,
  framed = false,
  titleColor,
  priceColor,
}: BoostProductMiniCardProps) => {
  const router = useRouter();
  const styles = useBoostProductMiniCardStyles();
  const imageUrls = resolveProductImageUrls(product);
  const imageUrl = imageUrls[0] ?? "";
  const priceLabel = isProductPointsSaleActive(product)
    ? formatLoyaltyPointsAmount(product.productPointsPrice)
    : formatPriceRub(resolveProductCatalogPriceRub(product));
  const productName = String(product.productName ?? "").trim();
  const openLabel = CURATED_PRODUCT_COMPACT_CARD_UI.OPEN_ARIA(productName);

  const handleOpen = () => {
    if (onOpen) {
      onOpen();
      return;
    }
    router.push(`/product/${product._id}` as never);
  };

  return (
    <View style={[styles.card, framed ? styles.cardFramed : null, { width }]}>
      <View style={[styles.media, framed ? styles.mediaFramed : null]}>
        <Pressable
          onPress={handleOpen}
          accessibilityRole="button"
          accessibilityLabel={openLabel}
          style={{ flex: 1 }}
        >
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.image} contentFit="cover" />
          ) : (
            <Text style={styles.imageFallback}>
              {CURATED_PRODUCT_COMPACT_CARD_UI.NO_IMAGE}
            </Text>
          )}
        </Pressable>
        {!priceBelowTitle ? (
          <Pressable
            style={styles.priceWrap}
            onPress={handleOpen}
            accessibilityRole="button"
            accessibilityLabel={openLabel}
          >
            <Text style={styles.price} numberOfLines={1}>
              {priceLabel}
            </Text>
          </Pressable>
        ) : null}
        {showWishlist ? (
          <View style={styles.wishlistSlot}>
            <WishlistToggleButton
              productId={String(product._id)}
              product={product}
              variant="card"
            />
          </View>
        ) : null}
      </View>
      {showTitle && productName ? (
        <Pressable
          onPress={handleOpen}
          accessibilityRole="button"
          accessibilityLabel={openLabel}
          style={framed ? styles.textPad : null}
        >
          <Text
            style={[styles.title, titleColor ? { color: titleColor } : null]}
            numberOfLines={3}
          >
            {productName}
          </Text>
        </Pressable>
      ) : null}
      {priceBelowTitle ? (
        <Pressable
          onPress={handleOpen}
          accessibilityRole="button"
          accessibilityLabel={openLabel}
          style={framed ? styles.textPad : null}
        >
          <Text
            style={[styles.priceBelow, priceColor ? { color: priceColor } : null]}
            numberOfLines={1}
          >
            {priceLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
};
