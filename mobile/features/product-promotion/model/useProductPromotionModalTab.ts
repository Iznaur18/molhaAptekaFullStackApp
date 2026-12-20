import { useEffect, useState } from "react";

import {
  PRODUCT_PROMOTION_MODAL_DEFAULT_TAB,
  PRODUCT_PROMOTION_MODAL_TAB_MANAGE,
  PRODUCT_PROMOTION_MODAL_TAB_PROMOTION,
  type ProductPromotionModalTabId,
} from "@/features/product-promotion/lib/productPromotionModalTabs";

type UseProductPromotionModalTabParams = {
  visible: boolean;
  showManageTab: boolean;
  showPromotionTab?: boolean;
};

export const useProductPromotionModalTab = ({
  visible,
  showManageTab,
  showPromotionTab = true,
}: UseProductPromotionModalTabParams) => {
  const defaultTab = showPromotionTab
    ? PRODUCT_PROMOTION_MODAL_DEFAULT_TAB
    : PRODUCT_PROMOTION_MODAL_TAB_MANAGE;
  const [activeTabId, setActiveTabId] =
    useState<ProductPromotionModalTabId>(defaultTab);

  useEffect(() => {
    if (!visible) {
      setActiveTabId(defaultTab);
      return;
    }

    if (activeTabId === PRODUCT_PROMOTION_MODAL_TAB_MANAGE && !showManageTab) {
      setActiveTabId(defaultTab);
    }
    if (activeTabId === PRODUCT_PROMOTION_MODAL_TAB_PROMOTION && !showPromotionTab) {
      setActiveTabId(PRODUCT_PROMOTION_MODAL_TAB_MANAGE);
    }
  }, [activeTabId, defaultTab, showManageTab, showPromotionTab, visible]);

  return {
    activeTabId,
    setActiveTabId,
    isPromotionTab: activeTabId === PRODUCT_PROMOTION_MODAL_TAB_PROMOTION,
    isManageTab: activeTabId === PRODUCT_PROMOTION_MODAL_TAB_MANAGE,
  };
};
