import { useEffect, useState } from "react";

import { CURATED_LIST_VIEW_ALL_SHEET_ANIMATION } from "./curatedListViewAllSheetAnimation.js";

/**
 * Блокирует клики/Escape на время slide-in (enterMs).
 *
 * @param {{ active: boolean; enterMs?: number }} input
 */
export function useSheetEnterInteractionGate({
  active,
  enterMs = CURATED_LIST_VIEW_ALL_SHEET_ANIMATION.enterMs,
}) {
  const [interactionsEnabled, setInteractionsEnabled] = useState(false);

  useEffect(() => {
    if (!active) {
      setInteractionsEnabled(false);
      return undefined;
    }

    setInteractionsEnabled(false);
    const timer = window.setTimeout(() => {
      setInteractionsEnabled(true);
    }, enterMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [active, enterMs]);

  return interactionsEnabled;
}
