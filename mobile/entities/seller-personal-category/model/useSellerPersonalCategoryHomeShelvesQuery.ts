import { useQuery } from "@tanstack/react-query";

import { sellerPersonalCategoryQueryKeys } from "@/shared/api";

import { fetchSellerPersonalCategoryHomeShelves } from "../api/fetchSellerPersonalCategoryHomeShelves";

export const useSellerPersonalCategoryHomeShelvesQuery = ({
  enabled = true,
  regionCode = "",
}: { enabled?: boolean; regionCode?: string } = {}) => {
  return useQuery({
    queryKey: sellerPersonalCategoryQueryKeys.homeShelves(regionCode),
    queryFn: () =>
      fetchSellerPersonalCategoryHomeShelves({
        regionCode: regionCode || undefined,
      }),
    enabled,
    staleTime: 60_000,
  });
};
