import { useQuery } from "@tanstack/react-query";

import { fetchClassifiedModerationProducts } from "../api/fetchClassifiedModerationProducts.js";
import { moderationQueryKeys } from "./moderationQueryKeys.js";

/**
 * @param {{
 *   page?: number;
 *   limit?: number;
 *   productFulfillmentClass?: string;
 *   q?: string;
 *   enabled?: boolean;
 * }} [params]
 */
export function useClassifiedModerationProductsQuery({
  page = 1,
  limit = 20,
  productFulfillmentClass,
  q,
  enabled = true,
} = {}) {
  return useQuery({
    queryKey: moderationQueryKeys.classified({
      page,
      limit,
      productFulfillmentClass,
      q,
    }),
    enabled,
    queryFn: () =>
      fetchClassifiedModerationProducts({
        page,
        limit,
        productFulfillmentClass,
        q,
      }),
  });
}
