/** @param {{productFromOneC?: unknown, productCategoryId?: unknown}} product */
export const hasUnmappedOneCCategory = (product) =>
  product.productFromOneC === true && !product.productCategoryId;

/**
 * @param {ReturnType<import('../ui/product-card/useProductCardViewModel.js').useProductCardViewModel>} vm
 */
export function shouldShowProductCardStatusSlot(vm) {
  if (
    vm.isMineMode &&
    !vm.isModerationQueue &&
    (vm.product.productIsAvailable === false || vm.purchaseLimit === 0)
  ) {
    return true;
  }

  if (
    !vm.isMineMode &&
    !vm.isModerationQueue &&
    vm.product.productIsAvailable === false
  ) {
    return true;
  }

  if (vm.isMineMode && vm.isPromotionActive) {
    return true;
  }

  if (vm.isMineMode && vm.isLoyaltyPointsOvercommitted) {
    return true;
  }

  return false;
}

/**
 * @param {ReturnType<import('../ui/product-card/useProductCardViewModel.js').useProductCardViewModel>} vm
 */
export function hasProductCardCatalogStatusBadges(vm) {
  return (
    vm.product.productGroupBuyActive === true ||
    hasUnmappedOneCCategory(vm.product) ||
    shouldShowProductCardStatusSlot(vm) ||
    Boolean(vm.nearDistanceLabel) ||
    Boolean(vm.hasReviewRating) ||
    vm.showAuctionBadge ||
    vm.showInstallmentBadge ||
    vm.showWholesaleBadge ||
    vm.showFlashSaleBadge ||
    vm.showRaffleBadge ||
    vm.showAffiliateBadge
  );
}
