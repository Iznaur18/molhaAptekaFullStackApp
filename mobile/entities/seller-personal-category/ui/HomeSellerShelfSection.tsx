import { Image } from "expo-image";
import { useRouter } from "expo-router";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";

import type { HomeSellerShelf } from "@/entities/seller-personal-category/api/fetchSellerPersonalCategoryHomeShelves";
import {
  BOOST_MINI_CARD_FRAME_EXTRA_HEIGHT,
  BOOST_MINI_CARD_PRICE_BELOW_HEIGHT,
  BOOST_MINI_CARD_TITLE_BLOCK_HEIGHT,
  BoostProductMiniCard,
} from "@/entities/product/ui/BoostProductMiniCard";
import {
  BOOST_HOME_ICON_SIZE,
  BOOST_HOME_SECTION_PADDING,
  BOOST_HOME_VIEW_ALL_ICON,
  resolveBoostHomeCardHeight,
  resolveBoostHomeCardWidth,
  resolveBoostHomeShowHeadings,
} from "@/entities/product/lib/boostProductsHomeLayout";
import { HOME_PAGE_UI } from "@/shared/config/homePageUi";
import { useScreenLayout } from "@/shared/model/useScreenLayout";
import { useBoostProductsHomeSectionStyles } from "@/shared/theme/boostProductsHomeStyles";
import { HorizontalOverflowRow } from "@/shared/ui/HorizontalOverflowRow";

type HomeSellerShelfSectionProps = {
  shelf: HomeSellerShelf;
};

export const HomeSellerShelfSection = ({ shelf }: HomeSellerShelfSectionProps) => {
  const styles = useBoostProductsHomeSectionStyles();
  const router = useRouter();
  const { layoutWidth, contentPaddingHorizontal } = useScreenLayout();
  const [avatarFailed, setAvatarFailed] = useState(false);

  const products = Array.isArray(shelf.products) ? shelf.products : [];
  const title = String(shelf.labelRu ?? "").trim() || "Продавец";
  const avatarUrl =
    !avatarFailed && typeof shelf.imageUrl === "string" && shelf.imageUrl.trim()
      ? shelf.imageUrl.trim()
      : null;

  const sectionWidth = useMemo(
    () => layoutWidth - contentPaddingHorizontal * 2,
    [contentPaddingHorizontal, layoutWidth],
  );
  const cardWidth = useMemo(
    () => Math.round((resolveBoostHomeCardWidth(sectionWidth) / 2) * 1.24 * 1.2 * 1.04),
    [sectionWidth],
  );
  const trackHeight = useMemo(
    () =>
      resolveBoostHomeCardHeight(cardWidth) +
      BOOST_MINI_CARD_TITLE_BLOCK_HEIGHT +
      BOOST_MINI_CARD_PRICE_BELOW_HEIGHT +
      BOOST_MINI_CARD_FRAME_EXTRA_HEIGHT,
    [cardWidth],
  );
  const showHeadings = useMemo(
    () =>
      resolveBoostHomeShowHeadings(
        Math.max(0, sectionWidth - BOOST_HOME_SECTION_PADDING * 2),
      ),
    [sectionWidth],
  );

  if (products.length === 0) {
    return null;
  }

  return (
    <View
      style={[
        styles.section,
        {
          backgroundColor: "#0a0a0a",
          borderColor: "rgba(255,255,255,0.12)",
          shadowOpacity: 0,
          elevation: 0,
          paddingBottom: 8,
        },
      ]}
      accessibilityLabel={title}
    >
      <View style={styles.header}>
        <View
          style={[
            styles.icon,
            {
              overflow: "hidden",
              padding: 0,
              backgroundColor: "rgba(255,255,255,0.12)",
            },
          ]}
          accessibilityElementsHidden
        >
          {avatarUrl ? (
            <Image
              source={{ uri: avatarUrl }}
              style={{ width: BOOST_HOME_ICON_SIZE, height: BOOST_HOME_ICON_SIZE }}
              contentFit="cover"
              onError={() => setAvatarFailed(true)}
            />
          ) : (
            <Text
              style={{
                fontSize: 15,
                fontWeight: "700",
                color: "#f5f5f5",
              }}
            >
              {title.slice(0, 1).toUpperCase()}
            </Text>
          )}
        </View>
        {showHeadings ? (
          <View style={styles.headings}>
            <Text style={[styles.title, { color: "#f5f5f5" }]} numberOfLines={1}>
              {title}
            </Text>
          </View>
        ) : null}
        <Pressable
          style={[styles.viewAll, { backgroundColor: "rgba(255,255,255,0.14)" }]}
          onPress={() =>
            router.push(
              `/seller/${encodeURIComponent(String(shelf.sellerId))}` as never,
            )
          }
          accessibilityRole="button"
          accessibilityLabel={HOME_PAGE_UI.CATALOG_HOME_SELLER_SHELF_GO}
        >
          <Text style={[styles.viewAllLabel, { color: "#f5f5f5" }]}>
            {HOME_PAGE_UI.CATALOG_HOME_SELLER_SHELF_GO}
          </Text>
          <ArrowRight size={BOOST_HOME_VIEW_ALL_ICON} color="#f5f5f5" />
        </Pressable>
      </View>
      <HorizontalOverflowRow clampEdges height={trackHeight} trackStyle={styles.row}>
        {products.map((product) => (
          <BoostProductMiniCard
            key={String(product._id)}
            product={product as never}
            width={cardWidth}
            showWishlist={false}
            showTitle
            priceBelowTitle
            framed
            titleColor="#f5f5f5"
            priceColor="#f5f5f5"
          />
        ))}
      </HorizontalOverflowRow>
    </View>
  );
};
