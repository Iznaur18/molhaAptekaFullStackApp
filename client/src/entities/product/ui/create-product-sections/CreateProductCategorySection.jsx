import { normalizeCategoryDealType } from "@molha/api-contract";

import { CreateProductCategoryPicker } from "../../../product-category-tree/ui/CreateProductCategoryPicker.jsx";

/**
 * @param {{
 *   form: Record<string, unknown>;
 *   setForm: import('react').Dispatch<import('react').SetStateAction<Record<string, unknown>>>;
 *   isSubmitting: boolean;
 *   handleChange?: import('react').ChangeEventHandler<HTMLInputElement | HTMLTextAreaElement>;
 *   className?: string;
 *   stepTitleExtra?: import('react').ReactNode;
 * }} props
 */
export function CreateProductCategorySection({
  form,
  setForm,
  isSubmitting,
  className = "",
  stepTitleExtra = null,
}) {
  return (
    <div className={["create-product-section", className].filter(Boolean).join(" ")}>
      <CreateProductCategoryPicker
        value={{
          productCategoryId: form.productCategoryId,
          categoryBreadcrumbRu: form.categoryBreadcrumbRu,
          productCategory: form.productCategory,
        }}
        disabled={isSubmitting}
        stepTitleExtra={stepTitleExtra}
        onChange={({
          productCategoryId,
          categoryBreadcrumbRu,
          productCategory,
          defaultCharacteristicKeys = [],
          dealType,
        }) =>
          setForm((prev) => ({
            ...prev,
            productCategoryId,
            categoryBreadcrumbRu,
            productCategory,
            categoryDealType: normalizeCategoryDealType(dealType),
            categoryDefaultCharacteristicKeys: Array.isArray(defaultCharacteristicKeys)
              ? defaultCharacteristicKeys
              : [],
            ...(prev.productCharacteristicsSellerTouched === true
              ? {}
              : { productCharacteristicsAutoAppliedForCategoryId: null }),
          }))
        }
      />
    </div>
  );
}
