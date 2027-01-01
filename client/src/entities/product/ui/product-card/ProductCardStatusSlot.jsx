import { PRODUCT_CARD_UI } from "../../../../shared/config/appUiCopy.js";
import { hasUnmappedOneCCategory } from "../../lib/hasProductCardCatalogStatusBadges.js";

/**
 * @param {{
 *   vm: ReturnType<import('./useProductCardViewModel.js').useProductCardViewModel>;
 * }} props
 */
export function ProductCardStatusSlot({ vm }) {
  return (
    <>
      {vm.product.productGroupBuyActive && (
        <span className="product-card__auction-badge">Групповая покупка</span>
      )}
      <AvailabilityStatus vm={vm} />
      {hasUnmappedOneCCategory(vm.product) ? (
        <span className="product-card__category-badge" role="status">
          {PRODUCT_CARD_UI.NO_CATEGORY_BADGE}
        </span>
      ) : null}
    </>
  );
}

/** @param {Parameters<typeof ProductCardStatusSlot>[0]} props */
function AvailabilityStatus({ vm }) {
  if (
    vm.isMineMode &&
    !vm.isModerationQueue &&
    (vm.product.productIsAvailable === false || vm.purchaseLimit === 0)
  ) {
    return (
      <p className="product-card__hidden-badge" role="status">
        {PRODUCT_CARD_UI.HIDDEN_FROM_CATALOG_BADGE}
      </p>
    );
  }

  if (
    !vm.isMineMode &&
    !vm.isModerationQueue &&
    vm.product.productIsAvailable === false
  ) {
    return (
      <p className="product-card__hidden-badge" role="status">
        {PRODUCT_CARD_UI.HIDDEN_FROM_CATALOG_BADGE}
      </p>
    );
  }

  if (vm.isMineMode && vm.isPromotionActive) {
    return (
      <p className="product-card__promotion-badge" role="status">
        {PRODUCT_CARD_UI.PROMOTED_TIER_UNTIL(
          vm.getPromotionTierLabel(),
          vm.getPromotionUntil(),
        )}
      </p>
    );
  }

  if (vm.isMineMode && vm.isLoyaltyPointsOvercommitted) {
    return (
      <p className="product-card__loyalty-overcommitted-badge" role="alert">
        {PRODUCT_CARD_UI.LOYALTY_POINTS_OVERCOMMITTED_BADGE}
      </p>
    );
  }

  return null;
}
