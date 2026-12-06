import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { buildCatalogSubcategoryPickerTiles } from "@/entities/product-category-display/lib/buildCatalogSubcategoryPickerTiles";
import {
  buildResolvedProductCategoryDisplaysFromRoots,
  PRODUCT_CATEGORY_DISPLAY_PLACEHOLDER_IMAGE,
} from "@/entities/product-category-display/lib/resolveProductCategoryDisplay";
import {
  useCategoryTileImagesEnabled,
  useProductCategoryDisplaysQuery,
} from "@/entities/product-category-display/model/useProductCategoryDisplaysQuery";
import { useProductCategoryChildrenQuery } from "@/entities/product-category-tree/model/useProductCategoryChildrenQuery";
import { useProductCategoryRootsQuery } from "@/entities/product-category-tree/model/useProductCategoryRootsQuery";
import { useCreateProductCategoryGridLayout } from "@/features/create-product/lib/useCreateProductCategoryGridLayout";
import { CatalogBrowserTileCard } from "@/features/catalog-browser/ui/CatalogBrowserTileCard";
import { CREATE_PRODUCT_UI } from "@/shared/config";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import { useCategoryPickerSheetStyles } from "@/shared/theme/categoryPickerSheetStyles";

type CategoryNode = {
  id: string;
  labelRu: string;
  isLeaf: boolean;
  slug?: string;
  legacyProductCategory?: string | null;
  defaultCharacteristicKeys?: string[];
  dealType?: string;
};

type TrailItem = {
  id: string;
  labelRu: string;
};

export type CreateProductCategoryPickerProps = {
  selectedCategoryId: string | null;
  selectedCategoryLabel: string;
  disabled?: boolean;
  onSelect: (
    categoryId: string,
    label: string,
    defaultCharacteristicKeys: string[],
    dealType?: string,
  ) => void;
};

const normalizeNode = (raw: Record<string, unknown>): CategoryNode => ({
  id: String(raw.id ?? raw._id ?? ""),
  labelRu: String(raw.labelRu ?? raw.name ?? ""),
  isLeaf: raw.isLeaf === true,
  slug: typeof raw.slug === "string" ? raw.slug : undefined,
  legacyProductCategory:
    typeof raw.legacyProductCategory === "string" ? raw.legacyProductCategory : null,
  defaultCharacteristicKeys: Array.isArray(raw.defaultCharacteristicKeys)
    ? raw.defaultCharacteristicKeys.map(String)
    : [],
  dealType: typeof raw.dealType === "string" ? raw.dealType : undefined,
});

/**
 * Паритет web `CreateProductCategoryPicker`: без категории — плитки сразу на
 * шаге; после выбора — сводка + «Изменить категорию». Модалки нет.
 */
export const CreateProductCategoryPicker = ({
  selectedCategoryId,
  selectedCategoryLabel,
  disabled = false,
  onSelect,
}: CreateProductCategoryPickerProps) => {
  const theme = useAppTheme();
  const s = useCategoryPickerSheetStyles();
  const gridLayout = useCreateProductCategoryGridLayout();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [trail, setTrail] = useState<TrailItem[]>([]);

  const browsing = pickerOpen || !selectedCategoryId;
  const isRoot = trail.length === 0;
  const activeParentId = isRoot ? null : trail[trail.length - 1].id;

  const rootsQuery = useProductCategoryRootsQuery(browsing);
  const childrenQuery = useProductCategoryChildrenQuery(
    browsing ? activeParentId : null,
  );
  const displaysQuery = useProductCategoryDisplaysQuery();
  const tileImagesEnabled = useCategoryTileImagesEnabled();

  const options = useMemo<CategoryNode[]>(() => {
    if (isRoot) {
      return (rootsQuery.data ?? []).map((n) =>
        normalizeNode(n as unknown as Record<string, unknown>),
      );
    }
    return (
      (childrenQuery.data as { categories?: unknown[] } | null)?.categories ?? []
    ).map((n) => normalizeNode(n as Record<string, unknown>));
  }, [isRoot, rootsQuery.data, childrenQuery.data]);

  const displays = displaysQuery.data ?? [];

  const tiles = useMemo(() => {
    if (isRoot) {
      return buildResolvedProductCategoryDisplaysFromRoots(
        options.map((node) => ({
          id: node.id,
          slug: node.slug ?? node.id,
          labelRu: node.labelRu,
          legacyProductCategory: node.legacyProductCategory ?? null,
          isLeaf: node.isLeaf,
        })),
        displays,
      ).map((item) => ({
        key: item.categoryId ?? item.displaySlug,
        categoryId: item.categoryId ?? "",
        label: item.label,
        imageUrl: item.imageUrl,
      }));
    }

    const parent = trail[trail.length - 1];
    if (!parent) {
      return [];
    }

    return buildCatalogSubcategoryPickerTiles({
      parent,
      categories: options.map((node) => ({ id: node.id, labelRu: node.labelRu })),
      displays,
      includeViewAll: false,
    });
  }, [displays, isRoot, options, trail]);

  const tileLayoutProps = {
    tileWidth: gridLayout.tileWidth,
    columns: gridLayout.columns,
    gap: gridLayout.gap,
    contentWidth: gridLayout.contentWidth,
  };

  const isBrowseLoading = isRoot ? rootsQuery.isPending : childrenQuery.isPending;
  const browseError =
    (rootsQuery.error instanceof Error ? rootsQuery.error.message : "") ||
    (childrenQuery.error instanceof Error ? childrenQuery.error.message : "");

  const hasTree =
    rootsQuery.isPending || rootsQuery.isFetching
      ? null
      : (rootsQuery.data?.length ?? 0) > 0;

  const finishSelect = (
    categoryId: string,
    fullLabel: string,
    defaultCharacteristicKeys: string[] = [],
    dealType?: string,
  ) => {
    onSelect(categoryId, fullLabel, defaultCharacteristicKeys, dealType);
    setPickerOpen(false);
    setTrail([]);
  };

  const handleBrowsePick = (node: CategoryNode) => {
    if (disabled) {
      return;
    }
    if (node.isLeaf) {
      finishSelect(
        node.id,
        [...trail.map((t) => t.labelRu), node.labelRu].join(" › "),
        node.defaultCharacteristicKeys ?? [],
        node.dealType,
      );
      return;
    }
    setTrail((prev) => [...prev, { id: node.id, labelRu: node.labelRu }]);
  };

  const handleTilePress = (categoryId: string) => {
    const node = options.find((row) => row.id === categoryId);
    if (node) {
      handleBrowsePick(node);
    }
  };

  const handleBack = () => {
    if (disabled || trail.length === 0) {
      return;
    }
    setTrail((prev) => prev.slice(0, -1));
  };

  const openPicker = () => {
    if (disabled) {
      return;
    }
    setPickerOpen(true);
    setTrail([]);
  };

  if (hasTree === null && browsing) {
    return (
      <View style={s.statusWrapInline}>
        <ActivityIndicator size="small" color={theme.colors.textMuted} />
        <Text style={s.statusText}>{CREATE_PRODUCT_UI.CATEGORY_LOADING}</Text>
      </View>
    );
  }

  if (hasTree === false) {
    return (
      <Text style={s.statusText}>
        {browseError || CREATE_PRODUCT_UI.CATEGORY_EMPTY_TREE}
      </Text>
    );
  }

  if (!browsing && selectedCategoryId) {
    return (
      <View style={s.summaryWrap}>
        <Text style={s.summaryLabel}>{CREATE_PRODUCT_UI.CATEGORY_SELECTED_PREFIX}</Text>
        <Text style={s.summaryValue}>
          {selectedCategoryLabel || CREATE_PRODUCT_UI.LABEL_CATEGORY}
        </Text>
        <Pressable
          accessibilityRole="button"
          disabled={disabled}
          onPress={openPicker}
          style={({ pressed }) => [
            s.changeButton,
            disabled && s.changeButtonDisabled,
            pressed && !disabled ? s.changeButtonPressed : null,
          ]}
        >
          <Text style={s.changeButtonText}>{CREATE_PRODUCT_UI.CATEGORY_CHANGE}</Text>
        </Pressable>
      </View>
    );
  }

  const stepTitle = isRoot
    ? CREATE_PRODUCT_UI.CATEGORY_STEP_ROOT
    : (trail[trail.length - 1]?.labelRu ?? CREATE_PRODUCT_UI.CATEGORY_STEP_ROOT);

  return (
    <View style={s.inlineWrap}>
      {trail.length > 0 ? (
        <View
          style={s.trail}
          accessibilityLabel={CREATE_PRODUCT_UI.CATEGORY_TRAIL_ARIA}
        >
          {trail.map((step, index) => (
            <Text key={step.id} style={s.trailItem}>
              {step.labelRu}
              {index < trail.length - 1 ? " › " : ""}
            </Text>
          ))}
        </View>
      ) : null}

      <Text style={s.stepTitle}>{stepTitle}</Text>

      {browseError ? <Text style={s.errorText}>{browseError}</Text> : null}

      {isBrowseLoading ? (
        <View style={s.statusWrapInline}>
          <ActivityIndicator size="small" color={theme.colors.textMuted} />
        </View>
      ) : options.length === 0 ? (
        <Text style={s.statusText}>
          {isRoot
            ? CREATE_PRODUCT_UI.CATEGORY_EMPTY_TREE
            : CREATE_PRODUCT_UI.CATEGORY_EMPTY_LEVEL}
        </Text>
      ) : (
        <View
          style={[s.tilesGrid, { gap: gridLayout.gap }]}
          onLayout={gridLayout.onGridLayout}
        >
          {tiles.map((item) => (
            <CatalogBrowserTileCard
              key={item.key}
              label={item.label}
              imageUrl={item.imageUrl}
              placeholderImageUrl={PRODUCT_CATEGORY_DISPLAY_PLACEHOLDER_IMAGE}
              hideImage={!tileImagesEnabled && !isRoot}
              {...tileLayoutProps}
              disabled={disabled}
              onPress={() => handleTilePress(item.categoryId)}
            />
          ))}
        </View>
      )}

      {trail.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          disabled={disabled || isBrowseLoading}
          onPress={handleBack}
          style={({ pressed }) => [
            s.backButton,
            (disabled || isBrowseLoading) && s.backButtonDisabled,
            pressed && !disabled ? s.backButtonPressed : null,
          ]}
        >
          <Text style={s.backButtonText}>{CREATE_PRODUCT_UI.CATEGORY_BACK}</Text>
        </Pressable>
      ) : null}
    </View>
  );
};
