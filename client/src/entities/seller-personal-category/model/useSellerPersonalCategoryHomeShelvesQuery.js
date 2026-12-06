import { useQuery } from "@tanstack/react-query";

import { fetchSellerPersonalCategoryHomeShelves } from "../api/sellerPersonalCategoryApi.js";
import { sellerPersonalCategoryQueryKeys } from "./sellerPersonalCategoryQueryKeys.js";

/**
 * @param {{ enabled?: boolean; regionCode?: string }} [params]
 */
export function useSellerPersonalCategoryHomeShelvesQuery({
  enabled = true,
  regionCode = "",
} = {}) {
  return useQuery({
    queryKey: sellerPersonalCategoryQueryKeys.homeShelves(regionCode),
    enabled,
    queryFn: async () => {
      const data = await fetchSellerPersonalCategoryHomeShelves({
        regionCode: regionCode || undefined,
      });
      return data.shelves;
    },
    staleTime: 60_000,
  });
}
