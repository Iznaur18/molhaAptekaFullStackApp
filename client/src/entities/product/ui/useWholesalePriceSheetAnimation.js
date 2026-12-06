import { useEnterExitMountAnimation } from "../../../shared/lib/useEnterExitMountAnimation.js";

export const WHOLESALE_PRICE_SHEET_ANIMATION = {
  enterMs: 280,
  exitMs: 220,
};

/**
 * @param {boolean} isOpen
 * @param {{ exitMs?: number }} [options]
 * @returns {{ mounted: boolean; isVisible: boolean }}
 */
export function useWholesalePriceSheetAnimation(isOpen, options = {}) {
  return useEnterExitMountAnimation(isOpen, {
    exitMs: options.exitMs ?? WHOLESALE_PRICE_SHEET_ANIMATION.exitMs,
  });
}
