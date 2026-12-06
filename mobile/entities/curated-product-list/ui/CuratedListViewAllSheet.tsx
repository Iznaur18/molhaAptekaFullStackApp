import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { HomeCuratedCategory } from "@/entities/curated-category-list/api/fetchHomeCuratedCategoryLists";
import { CuratedCategoryCompactCard } from "@/entities/curated-category-list/ui/CuratedCategoryCompactCard";
import {
  CURATED_LIST_VIEW_ALL_SHEET_LAYOUT as L,
  resolveCuratedSheetProductCardHeight,
  resolveCuratedSheetProductCardWidth,
} from "@/entities/curated-product-list/lib/curatedListViewAllSheetLayout";
import { CURATED_LIST_VIEW_ALL_SHEET_ANIMATION } from "@/entities/curated-product-list/lib/curatedListViewAllSheetAnimation";
import { useSheetEnterInteractionGate } from "@/entities/curated-product-list/lib/useSheetEnterInteractionGate";
import { CuratedSheetProductCard } from "@/entities/curated-product-list/ui/CuratedSheetProductCard";
import { CuratedSheetProductCardSkeletonGrid } from "@/entities/curated-product-list/ui/CuratedSheetProductCardSkeleton";
import { useWholesalePriceSheetAnimation } from "@/entities/product/model/useWholesalePriceSheetAnimation";
import { CURATED_LIST_CAROUSEL_UI } from "@/shared/config";
import { useCuratedListViewAllSheetStyles } from "@/shared/theme/curatedListViewAllSheetStyles";
import { ModalSheetGradientBackdrop } from "@/shared/ui/ModalSheetGradientBackdrop";

type CuratedListViewAllSheetProps = {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  headerIcon?: ReactNode;
  onClose: () => void;
  products?: Array<Record<string, unknown> & { _id: string; productName?: string }>;
  categories?: HomeCuratedCategory[];
  onOpenCategory?: (category: HomeCuratedCategory) => void;
};

/**
 * Bottom sheet «Все» — паритет web.
 * Высота panel в px (не %), иначе на RN/% web схлопывается.
 */
export const CuratedListViewAllSheet = ({
  isOpen,
  title,
  subtitle = "",
  headerIcon = null,
  onClose,
  products = [],
  categories = [],
  onOpenCategory,
}: CuratedListViewAllSheetProps) => {
  const styles = useCuratedListViewAllSheetStyles();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [contentWidth, setContentWidth] = useState(0);

  const windowHeight = useMemo(() => Dimensions.get("window").height, []);
  const sheetSlideDistance = windowHeight;
  const productsPanelHeight = Math.round(windowHeight * L.maxHeightRatio);

  const { modalVisible, backdropAnimatedStyle, sheetAnimatedStyle, useCssTransition } =
    useWholesalePriceSheetAnimation(isOpen, sheetSlideDistance, {
      enterMs: CURATED_LIST_VIEW_ALL_SHEET_ANIMATION.enterMs,
      exitMs: CURATED_LIST_VIEW_ALL_SHEET_ANIMATION.exitMs,
    });

  const BackdropContainer = useCssTransition ? View : Animated.View;
  const SheetContainer = useCssTransition ? View : Animated.View;

  const showProducts = products.length > 0;
  const showCategories =
    !showProducts && categories.length > 0 && typeof onOpenCategory === "function";

  const productCardWidth = useMemo(
    () => resolveCuratedSheetProductCardWidth(contentWidth),
    [contentWidth],
  );
  const productCardHeight = useMemo(
    () => resolveCuratedSheetProductCardHeight(productCardWidth),
    [productCardWidth],
  );

  const interactionsEnabled = useSheetEnterInteractionGate({
    active: Boolean(isOpen && modalVisible),
    enterMs: CURATED_LIST_VIEW_ALL_SHEET_ANIMATION.enterMs,
  });

  const [productsMounted, setProductsMounted] = useState(false);
  const [productsVisible, setProductsVisible] = useState(false);
  const [skeletonMounted, setSkeletonMounted] = useState(true);

  useEffect(() => {
    if (modalVisible) {
      return undefined;
    }
    setProductsMounted(false);
    setProductsVisible(false);
    setSkeletonMounted(true);
    return undefined;
  }, [modalVisible]);

  useEffect(() => {
    if (!showProducts || isOpen) {
      return undefined;
    }
    setProductsVisible(false);
    setProductsMounted(false);
    return undefined;
  }, [isOpen, showProducts]);

  useEffect(() => {
    if (!isOpen || !modalVisible || !showProducts || !interactionsEnabled) {
      return undefined;
    }

    let fadeTimer: ReturnType<typeof setTimeout> | null = null;
    let removeSkeletonTimer: ReturnType<typeof setTimeout> | null = null;
    const id = requestAnimationFrame(() => {
      setProductsMounted(true);
      fadeTimer = setTimeout(() => {
        setProductsVisible(true);
        removeSkeletonTimer = setTimeout(() => {
          setSkeletonMounted(false);
        }, CURATED_LIST_VIEW_ALL_SHEET_ANIMATION.contentFadeMs);
      }, 48);
    });

    return () => {
      cancelAnimationFrame(id);
      if (fadeTimer != null) {
        clearTimeout(fadeTimer);
      }
      if (removeSkeletonTimer != null) {
        clearTimeout(removeSkeletonTimer);
      }
    };
  }, [interactionsEnabled, isOpen, modalVisible, showProducts]);

  const handleContentLayout = useCallback((event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.width;
    setContentWidth((prev) => (prev === next ? prev : next));
  }, []);

  const openProduct = useCallback(
    (productId: string) => {
      if (!interactionsEnabled || !isOpen) {
        return;
      }
      onClose();
      router.push(`/product/${productId}` as never);
    },
    [interactionsEnabled, isOpen, onClose, router],
  );

  const openCategory = useCallback(
    (category: HomeCuratedCategory) => {
      if (!interactionsEnabled || !isOpen) {
        return;
      }
      onClose();
      onOpenCategory?.(category);
    },
    [interactionsEnabled, isOpen, onClose, onOpenCategory],
  );

  const handleDismiss = useCallback(() => {
    if (!interactionsEnabled || !isOpen) {
      return;
    }
    onClose();
  }, [interactionsEnabled, isOpen, onClose]);

  if (!modalVisible) {
    return null;
  }

  const canMeasureGrid = contentWidth > 0;
  const showSkeletonLayer = showProducts && skeletonMounted && !productsVisible;
  const showProductsLayer = showProducts && productsMounted && productsVisible;

  return (
    <Modal
      visible={modalVisible}
      transparent
      animationType="none"
      onRequestClose={handleDismiss}
    >
      <View
        style={styles.backdrop}
        pointerEvents={interactionsEnabled && isOpen ? "auto" : "box-none"}
      >
        <BackdropContainer
          style={[StyleSheet.absoluteFillObject, backdropAnimatedStyle]}
          pointerEvents="none"
        >
          <ModalSheetGradientBackdrop />
        </BackdropContainer>
        <Pressable
          style={styles.dismiss}
          onPress={handleDismiss}
          disabled={!interactionsEnabled || !isOpen}
          accessibilityRole="button"
          accessibilityLabel={CURATED_LIST_CAROUSEL_UI.SHEET_CLOSE_ARIA}
          pointerEvents={interactionsEnabled && isOpen ? "auto" : "none"}
        />
        <SheetContainer
          style={[
            styles.panel,
            showProducts
              ? {
                  height: productsPanelHeight,
                  minHeight: productsPanelHeight,
                  maxHeight: productsPanelHeight,
                }
              : null,
            sheetAnimatedStyle,
          ]}
          accessibilityLabel={CURATED_LIST_CAROUSEL_UI.SHEET_ARIA}
          accessibilityViewIsModal
          pointerEvents={interactionsEnabled && isOpen ? "auto" : "none"}
        >
          <ScrollView
            style={styles.bodyScroll}
            contentContainerStyle={[
              styles.body,
              { paddingBottom: L.bodyPadding + Math.max(insets.bottom, 0) },
            ]}
            bounces={false}
            keyboardShouldPersistTaps="handled"
            scrollEnabled={interactionsEnabled && isOpen}
          >
            <View onLayout={handleContentLayout}>
              <View style={styles.headingRow}>
                {headerIcon ? (
                  <View style={styles.icon} accessibilityElementsHidden>
                    {headerIcon}
                  </View>
                ) : null}
                <View style={styles.headings}>
                  <Text
                    style={styles.title}
                    accessibilityRole="header"
                    nativeID="curated-list-view-all-sheet-title"
                  >
                    {title}
                  </Text>
                  {subtitle ? (
                    <Text style={styles.subtitle} numberOfLines={2}>
                      {subtitle}
                    </Text>
                  ) : null}
                </View>
              </View>

              {showProducts && canMeasureGrid ? (
                <View style={{ marginTop: L.bodyGap }}>
                  {showSkeletonLayer ? (
                    <CuratedSheetProductCardSkeletonGrid
                      cardWidth={productCardWidth}
                      cardHeight={productCardHeight}
                      gap={L.productCardGap}
                    />
                  ) : null}
                  {showProductsLayer ? (
                    <Animated.View
                      key="sheet-products"
                      entering={FadeIn.duration(
                        CURATED_LIST_VIEW_ALL_SHEET_ANIMATION.contentFadeMs,
                      )}
                      exiting={FadeOut.duration(
                        CURATED_LIST_VIEW_ALL_SHEET_ANIMATION.contentFadeMs,
                      )}
                      style={[styles.grid, { gap: L.productCardGap }]}
                    >
                      {products.map((product) => (
                        <View key={product._id} style={{ width: productCardWidth }}>
                          <CuratedSheetProductCard
                            product={product}
                            width={productCardWidth}
                            onOpen={() => openProduct(product._id)}
                          />
                        </View>
                      ))}
                    </Animated.View>
                  ) : null}
                </View>
              ) : null}

              {showCategories && canMeasureGrid ? (
                <View style={[styles.gridCategories, { marginTop: L.bodyGap }]}>
                  {categories.map((category) => (
                    <CuratedCategoryCompactCard
                      key={category.itemKey}
                      category={category}
                      width={contentWidth}
                      onOpen={openCategory}
                    />
                  ))}
                </View>
              ) : null}
            </View>
          </ScrollView>
        </SheetContainer>
      </View>
    </Modal>
  );
};
