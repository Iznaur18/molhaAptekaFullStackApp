import { sellerPersonalCategoryHomeShelvesDataSchema } from "@molha/api-contract";
import type { z } from "zod";

import { apiClient, parseApiContractData } from "@/shared/api";
import { SELLER_PERSONAL_CATEGORY_PAGE_UI } from "@/shared/config";
import { formatApiErrorMessage } from "@/shared/lib";

export type HomeSellerShelf = z.infer<
  typeof sellerPersonalCategoryHomeShelvesDataSchema
>["shelves"][number];

export const fetchSellerPersonalCategoryHomeShelves = async ({
  regionCode,
}: { regionCode?: string } = {}): Promise<HomeSellerShelf[]> => {
  try {
    const { data } = await apiClient.get("/seller-personal-category/home-shelves", {
      params: regionCode ? { regionCode } : undefined,
    });
    const parsed = parseApiContractData(
      data,
      sellerPersonalCategoryHomeShelvesDataSchema,
    );
    return parsed.shelves;
  } catch (error) {
    throw new Error(
      formatApiErrorMessage(
        error,
        SELLER_PERSONAL_CATEGORY_PAGE_UI.FETCH_HOME_SHELVES_FALLBACK,
      ),
    );
  }
};
