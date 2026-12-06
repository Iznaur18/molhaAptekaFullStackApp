import { isHomeCuratedCategoryListsVisible } from "../../../entities/curated-category-list/lib/isHomeCuratedCategoryListsVisible.js";
import { useHomeCuratedCategoryListsQuery } from "../../../entities/curated-category-list/model/useHomeCuratedCategoryListsQuery.js";

const EMPTY_HOME_CURATED_CATEGORY_LISTS = [];

/**
 * @param {Parameters<typeof isHomeCuratedCategoryListsVisible>[0] & {
 *   viewerRegionCode: string;
 * }} params
 */
export function useHomeCuratedCategoryLists(params) {
  const { viewerRegionCode, ...visibilityParams } = params;

  // Флаг оставляем для вкладки «Продавцы» на главной; сами curated-карусели
  // категорий убраны — личные категории только в /catalog.
  const showCuratedCategoryLists = isHomeCuratedCategoryListsVisible(visibilityParams);

  const curatedListsQuery = useHomeCuratedCategoryListsQuery({
    enabled: false,
    regionCode: viewerRegionCode,
  });

  return {
    showCuratedCategoryLists,
    homeCuratedCategoryLists: EMPTY_HOME_CURATED_CATEGORY_LISTS,
    curatedCategoryListsQuery: curatedListsQuery,
  };
}
