import { useQuery } from "@tanstack/react-query";

import { categoryDisplayQueryKeys } from "@/shared/api";
import { DEFAULT_QUERY_STALE_TIME_MS } from "@/shared/config";

import { fetchProductCategoryDisplays } from "../api/fetchProductCategoryDisplays";

export const useProductCategoryDisplaysQuery = () => {
  return useQuery({
    queryKey: categoryDisplayQueryKeys.all,
    queryFn: fetchProductCategoryDisplays,
    staleTime: DEFAULT_QUERY_STALE_TIME_MS,
    select: (data) => data.displays,
  });
};

/** Паритет с web `useCategoryTileImagesMode`. */
export type CategoryTileImagesMode = "pending" | "on" | "off";

/**
 * Картинки на плитках ВЛОЖЕННЫХ категорий — общий переключатель админа;
 * первый уровень каталога всегда с картинками.
 * `pending` — ответа ещё нет: картинку не рисуем (как на web), чтобы при
 * выключенных картинках она не мелькала.
 */
export const useCategoryTileImagesMode = (): CategoryTileImagesMode => {
  const query = useQuery({
    queryKey: categoryDisplayQueryKeys.all,
    queryFn: fetchProductCategoryDisplays,
    staleTime: DEFAULT_QUERY_STALE_TIME_MS,
    select: (data) => data.tileImagesEnabled,
  });

  if (query.data === undefined) {
    return query.isError ? "on" : "pending";
  }
  return query.data ? "on" : "off";
};

/** `true` только когда админ явно включил картинки на вложенных плитках. */
export const useCategoryTileImagesEnabled = (): boolean => {
  return useCategoryTileImagesMode() === "on";
};
