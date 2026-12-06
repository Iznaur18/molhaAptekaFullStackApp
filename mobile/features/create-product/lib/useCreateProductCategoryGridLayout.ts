import { useCallback, useState } from "react";
import type { LayoutChangeEvent } from "react-native";

import {
  CATALOG_BROWSER_GRID_GAP,
  resolveCatalogBrowserGridColumns,
  useCatalogBrowserGridLayout,
} from "@/features/catalog-browser/lib/useCatalogBrowserGridLayout";
import { resolveGridTileWidth } from "@/shared/lib/resolveGridTileWidth";
import { useScreenLayout } from "@/shared/model/useScreenLayout";

/**
 * Сетка категорий в create-product живёт внутри wizard body (pad 20), а не
 * screen gutter (pad 8). Ширина плиток от `useCatalogBrowserGridLayout` —
 * завышена → 3-я колонка не влезает, flexWrap даёт 2 в ряд.
 *
 * Канон: ширина только из `onLayout` самой сетки. Breakpoints колонок — от
 * viewport (как CatalogCategoriesGrid.css).
 */
export const useCreateProductCategoryGridLayout = () => {
  const screenLayout = useScreenLayout();
  const fallback = useCatalogBrowserGridLayout();
  const [measuredWidth, setMeasuredWidth] = useState(0);

  const columns = resolveCatalogBrowserGridColumns(screenLayout.layoutWidth);
  const gap = CATALOG_BROWSER_GRID_GAP;
  const contentWidth = measuredWidth > 0 ? measuredWidth : fallback.contentWidth;
  const tileWidth = resolveGridTileWidth(contentWidth, columns, gap);

  const onGridLayout = useCallback((event: LayoutChangeEvent) => {
    const next = Math.floor(event.nativeEvent.layout.width);
    if (!(next > 0)) {
      return;
    }
    setMeasuredWidth((prev) => (prev === next ? prev : next));
  }, []);

  return {
    columns,
    gap,
    contentWidth,
    tileWidth,
    onGridLayout,
  };
};
