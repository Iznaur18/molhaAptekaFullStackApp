import { useEffect, useState } from "react";

import { CURATED_LIST_VIEW_ALL_SHEET_ANIMATION } from "@/entities/curated-product-list/lib/curatedListViewAllSheetAnimation";

/**
 * Блокирует тапы на время slide-in (паритет web).
 */
export function useSheetEnterInteractionGate({
  active,
  enterMs = CURATED_LIST_VIEW_ALL_SHEET_ANIMATION.enterMs,
}: {
  active: boolean;
  enterMs?: number;
}): boolean {
  const [interactionsEnabled, setInteractionsEnabled] = useState(false);

  useEffect(() => {
    if (!active) {
      setInteractionsEnabled(false);
      return undefined;
    }

    setInteractionsEnabled(false);
    const timer = setTimeout(() => {
      setInteractionsEnabled(true);
    }, enterMs);

    return () => {
      clearTimeout(timer);
    };
  }, [active, enterMs]);

  return interactionsEnabled;
}
