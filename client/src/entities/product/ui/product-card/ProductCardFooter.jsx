import { PRODUCT_CARD_UI } from "../../../../shared/config/appUiCopy.js";
import { ProductModerationDetailsFooter } from "../ProductModerationDetailsFooter.jsx";
import { ProductCardPurchaseButton } from "./ProductCardPurchaseButton.jsx";

/**
 * @param {{
 *   vm: ReturnType<import('./useProductCardViewModel.js').useProductCardViewModel>;
 *   sellerToolbar: import('react').ReactNode;
 *   stopCardDetailsActivation: (event: import('react').SyntheticEvent) => void;
 * }} props
 */
export function ProductCardFooter({ vm, sellerToolbar, stopCardDetailsActivation }) {
  if (!vm.showFooterActions) {
    return null;
  }

  return (
    <div
      className="product-card__footer-actions"
      aria-label={PRODUCT_CARD_UI.FOOTER_ACTIONS_ARIA}
      onClick={stopCardDetailsActivation}
      onKeyDown={stopCardDetailsActivation}
    >
      {vm.isModerationQueue && vm.moderationActions ? (
        <ProductModerationDetailsFooter
          rejectComment={vm.moderationActions.rejectComment}
          onRejectCommentChange={vm.moderationActions.onRejectCommentChange}
          onApprove={vm.moderationActions.onApprove}
          onReject={vm.moderationActions.onReject}
          onDelete={vm.moderationActions.onDelete}
          canDelete={vm.moderationActions.canDelete}
          hasOpenSales={vm.moderationActions.hasOpenSales}
          isBusy={vm.moderationActions.isBusy}
          errorMessage={vm.moderationActions.errorMessage}
          fulfillmentClass={vm.moderationActions.fulfillmentClass}
          onFulfillmentClassChange={vm.moderationActions.onFulfillmentClassChange}
          onSaveClass={vm.moderationActions.onSaveClass}
          statusMessage={vm.moderationActions.statusMessage}
        />
      ) : null}
      {sellerToolbar}
      <ProductCardPurchaseButton vm={vm} />
    </div>
  );
}
