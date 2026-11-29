import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
  type LayoutRectangle,
} from "react-native";

import {
  CATALOG_SORT_LABEL_RU,
  CATALOG_SORT_OPTIONS_MY_PRODUCTS,
  MY_PRODUCTS_MODERATION_FILTER_LABEL_RU,
  MY_PRODUCTS_MODERATION_FILTER_OPTIONS,
} from "@/entities/product/model/productConstants";
import { formatSellerProductsQuota } from "@/entities/product/lib/sellerProductsLimit";
import { SellerStorePauseControl } from "@/entities/seller-store-pause/ui/SellerStorePauseControl";
import { useMySellerStorePauseQuery } from "@/entities/seller-store-pause/model/useSellerStorePause";
import { MY_PRODUCTS_PAGE_UI } from "@/shared/config";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import { useMyProductsCatalogToolbarStyles } from "@/shared/theme/myProductsCatalogToolbarStyles";

type MyProductsCatalogToolbarProps = {
  catalogSort: string;
  onCatalogSortChange: (value: string) => void;
  moderationFilter: string;
  onModerationFilterChange: (value: string) => void;
  myProductsTotal: number | null;
  sellerProductsLimit: number | null;
  isAdmin: boolean;
  isModerationTrusted?: boolean;
};

const MENU_GAP_PX = 6;
const MENU_MIN_WIDTH = 232;
const SORT_MENU_MIN_WIDTH = 200;
const SCREEN_EDGE_PAD = 8;

/** web: menu `top: calc(100% + 6px); right: 0` относительно иконки. */
const resolveAnchoredMenuStyle = (anchor: LayoutRectangle, minWidth: number) => {
  const windowWidth = Dimensions.get("window").width;
  const width = Math.max(minWidth, anchor.width);
  const preferredLeft = anchor.x + anchor.width - width;
  const left = Math.min(
    Math.max(SCREEN_EDGE_PAD, preferredLeft),
    Math.max(SCREEN_EDGE_PAD, windowWidth - width - SCREEN_EDGE_PAD),
  );
  return {
    top: anchor.y + anchor.height + MENU_GAP_PX,
    left,
    minWidth: width,
  };
};

/** Паритет web `MyProductsCatalogToolbar`: чипы + sort icon + ⋯. */
export const MyProductsCatalogToolbar = ({
  catalogSort,
  onCatalogSortChange,
  moderationFilter,
  onModerationFilterChange,
  myProductsTotal,
  sellerProductsLimit,
  isAdmin,
  isModerationTrusted = false,
}: MyProductsCatalogToolbarProps) => {
  const styles = useMyProductsCatalogToolbarStyles();
  const theme = useAppTheme();
  const sortAnchorRef = useRef<View>(null);
  const moreAnchorRef = useRef<View>(null);
  const [sortOpen, setSortOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sortAnchor, setSortAnchor] = useState<LayoutRectangle | null>(null);
  const [moreAnchor, setMoreAnchor] = useState<LayoutRectangle | null>(null);
  const { data: storePause } = useMySellerStorePauseQuery();

  const showProductsQuota = sellerProductsLimit != null && !isAdmin;
  const productsQuotaText =
    showProductsQuota && sellerProductsLimit != null
      ? formatSellerProductsQuota(myProductsTotal, sellerProductsLimit)
      : null;

  const canPauseStore =
    storePause != null && !storePause.paused && storePause.visibleProductCount > 0;
  const hasMenu = productsQuotaText != null || canPauseStore;

  const sortTitle = useMemo(() => {
    const label = CATALOG_SORT_LABEL_RU[catalogSort] ?? "";
    return `${MY_PRODUCTS_PAGE_UI.SORT_LABEL}: ${label}`;
  }, [catalogSort]);

  const openSortMenu = useCallback(() => {
    sortAnchorRef.current?.measureInWindow((x, y, width, height) => {
      setSortAnchor({ x, y, width, height });
      setSortOpen(true);
    });
  }, []);

  const openMoreMenu = useCallback(() => {
    moreAnchorRef.current?.measureInWindow((x, y, width, height) => {
      setMoreAnchor({ x, y, width, height });
      setMenuOpen(true);
    });
  }, []);

  const closeMoreMenu = useCallback(() => {
    setMenuOpen(false);
  }, []);

  return (
    <View style={styles.root}>
      <View style={styles.row}>
        <ScrollView
          horizontal
          style={styles.chips}
          contentContainerStyle={styles.chipsContent}
          showsHorizontalScrollIndicator={false}
          accessibilityLabel={MY_PRODUCTS_PAGE_UI.MODERATION_STATUS_FILTER_LABEL}
        >
          {MY_PRODUCTS_MODERATION_FILTER_OPTIONS.map((filterKey) => {
            const isActive = filterKey === moderationFilter;
            return (
              <Pressable
                key={filterKey || "all"}
                style={[styles.chip, isActive ? styles.chipActive : null]}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                onPress={() => onModerationFilterChange(filterKey)}
              >
                <Text
                  style={[styles.chipText, isActive ? styles.chipTextActive : null]}
                >
                  {MY_PRODUCTS_MODERATION_FILTER_LABEL_RU[filterKey]}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View ref={sortAnchorRef} collapsable={false}>
          <Pressable
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel={MY_PRODUCTS_PAGE_UI.SORT_LABEL}
            accessibilityHint={sortTitle}
            onPress={openSortMenu}
          >
            <MaterialIcons name="swap-vert" size={18} color={theme.colors.text} />
          </Pressable>
        </View>

        {hasMenu ? (
          <View ref={moreAnchorRef} collapsable={false}>
            <Pressable
              style={styles.iconButton}
              accessibilityRole="button"
              accessibilityLabel={MY_PRODUCTS_PAGE_UI.MORE_MENU_ARIA}
              accessibilityState={{ expanded: menuOpen }}
              onPress={openMoreMenu}
            >
              <MaterialIcons name="more-horiz" size={18} color={theme.colors.text} />
            </Pressable>
          </View>
        ) : null}
      </View>

      <SellerStorePauseControl mode="banner" />

      {isModerationTrusted ? (
        <Text style={styles.trustNotice}>{MY_PRODUCTS_PAGE_UI.TRUSTED_NOTICE}</Text>
      ) : null}

      <Modal
        visible={sortOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSortOpen(false)}
      >
        <Pressable style={styles.menuBackdrop} onPress={() => setSortOpen(false)}>
          {sortAnchor ? (
            <Pressable
              style={[
                styles.menuCard,
                resolveAnchoredMenuStyle(sortAnchor, SORT_MENU_MIN_WIDTH),
              ]}
              onPress={() => {}}
            >
              {CATALOG_SORT_OPTIONS_MY_PRODUCTS.map((sortKey) => {
                const active = sortKey === catalogSort;
                return (
                  <Pressable
                    key={sortKey}
                    style={[styles.menuOption, active ? styles.menuOptionActive : null]}
                    onPress={() => {
                      onCatalogSortChange(sortKey);
                      setSortOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.menuOptionText,
                        active ? styles.menuOptionTextActive : null,
                      ]}
                    >
                      {CATALOG_SORT_LABEL_RU[sortKey]}
                    </Text>
                  </Pressable>
                );
              })}
            </Pressable>
          ) : null}
        </Pressable>
      </Modal>

      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={closeMoreMenu}
      >
        <Pressable style={styles.menuBackdrop} onPress={closeMoreMenu}>
          {moreAnchor ? (
            <Pressable
              style={[
                styles.menuCard,
                resolveAnchoredMenuStyle(moreAnchor, MENU_MIN_WIDTH),
              ]}
              onPress={() => {}}
            >
              {productsQuotaText ? (
                <View
                  style={styles.quota}
                  accessibilityLabel={`${MY_PRODUCTS_PAGE_UI.QUOTA_LABEL}: ${productsQuotaText}`}
                >
                  <Text style={styles.quotaLabel}>
                    {MY_PRODUCTS_PAGE_UI.QUOTA_LABEL}
                  </Text>
                  <Text style={styles.quotaValue}>{productsQuotaText}</Text>
                </View>
              ) : null}
              {canPauseStore ? (
                <View style={productsQuotaText ? styles.pauseDivider : undefined}>
                  <SellerStorePauseControl
                    mode="action"
                    onBeforeConfirm={closeMoreMenu}
                  />
                </View>
              ) : null}
            </Pressable>
          ) : null}
        </Pressable>
      </Modal>
    </View>
  );
};
