import {
  PRODUCT_DELIVERY_CARRIER_LABEL_RU,
  formatLoyaltyPointsAmount,
  resolveProductDeliveryCarrier,
} from "@molha/api-contract";
import { Link } from "react-router-dom";

import { formatPriceRub } from "../../../shared/lib/formatPriceRub.js";
import {
  CART_DELIVERY_FEE_UI,
  CART_PAGE_UI,
  CHECKOUT_FORM_UI,
} from "../../../shared/config/appUiCopy.js";
import { CheckoutCarrierDeliveryCost } from "../../../features/checkout/ui/CheckoutCarrierDeliveryCost.jsx";
import { CheckoutSellerDeliveryCost } from "../../../features/checkout/ui/CheckoutSellerDeliveryCost.jsx";

import { hasMixedDeliveryCarriers } from "../../../entities/cart/lib/hasMixedDeliveryCarriers.js";

import { CartLineItem } from "./CartLineItem.jsx";
import { CartSelectAllRow } from "./CartSelectAllRow.jsx";

import "../../../features/checkout/ui/CheckoutFulfillmentCards.css";
import "./CartFulfillmentSection.css";

/**
 * Подпись службы у строки товара: «ЛОБО», «Курьеры Gitorg», «Доставка
 * продавцом» или «Только самовывоз».
 *
 * @param {Record<string, any> | null | undefined} product
 */
function formatCartLineCarrierLabel(product) {
  const carrier = resolveProductDeliveryCarrier(product ?? {});
  return carrier
    ? (PRODUCT_DELIVERY_CARRIER_LABEL_RU[carrier] ?? "")
    : CART_PAGE_UI.LINE_PICKUP_ONLY;
}

/**
 * @param {{
 *   title: string;
 *   note?: string | null;
 *   fixedOrder?: boolean;
 *   lines: import('../../../entities/cart/lib/selectCartLines.js').CartLine[];
 *   selectedCount: number;
 *   areAllSelected: boolean;
 *   onToggleAll: () => void;
 *   isLineSelected: (productId: string) => boolean;
 *   onToggleSelected: (productId: string) => void;
 *   onProductClick: (product: unknown) => void;
 *   summary: {
 *     selectedTotal: number;
 *     selectedListTotal: number;
 *     selectedDiscount: number;
 *     selectedPromoDiscount: number;
 *     selectedWholesaleDiscount: number;
 *     fullTotal: number;
 *     hasPartialSelection: boolean;
 *     checkoutBlockReason: string | null;
 *     selectedLines: unknown[];
 *   };
 *   canCheckout: boolean;
 *   onCheckout?: (() => void) | null;
 *   checkoutFormId?: string | null;
 *   checkoutBeforeDock?: import('react').ReactNode;
 *   isCheckoutSubmitting?: boolean;
 *   checkoutCtaLabel?: string | null;
 *   showDeliveryFeeNote?: boolean;
 *   sellerDelivery?: {
 *     tariff: unknown;
 *     goodsTotalRub?: number;
 *   } | null;
 *   sellerDeliveryDistance?: import('react').ComponentProps<
 *     typeof CheckoutSellerDeliveryCost
 *   >['distance'];
 *   deliveryFee?: {
 *     value: number;
 *     onChange: (next: number) => void;
 *   } | null;
 *   pointsTotal?: number | null;
 * }} props
 */
export function CartFulfillmentSection({
  title,
  note = null,
  fixedOrder,
  lines,
  selectedCount,
  areAllSelected,
  onToggleAll,
  isLineSelected,
  onToggleSelected,
  onProductClick,
  summary,
  canCheckout,
  onCheckout = null,
  checkoutFormId = null,
  checkoutBeforeDock = null,
  isCheckoutSubmitting = false,
  checkoutCtaLabel = null,
  deliveryFee = null,
  showDeliveryFeeNote = false,
  sellerDelivery = null,
  sellerDeliveryDistance = null,
  carrierDeliveryCost = null,
  pointsTotal = null,
}) {
  // У товаров продавца разные службы — подписываем службу у каждой строки,
  // иначе непонятно, с какого товара снять галочку.
  const showLineCarriers = hasMixedDeliveryCarriers(lines.map((line) => line.product));

  if (lines.length === 0) {
    return null;
  }

  const selectedItemsCount = summary.selectedLines.reduce(
    (sum, line) => sum + (Number(line?.quantity) || 0),
    0,
  );
  const showCheckoutActions = Boolean(onCheckout || checkoutFormId);
  const ctaLabel =
    checkoutCtaLabel ||
    (isCheckoutSubmitting
      ? CHECKOUT_FORM_UI.SUBMIT_LOADING
      : CART_PAGE_UI.CHECKOUT_SELLER);
  const ctaDisabled = !canCheckout || isCheckoutSubmitting;
  const showSellerDeliveryCost = Boolean(sellerDelivery);
  // Служба назвала цену — показываем её и сумму вместе с товарами.
  const showCarrierDeliveryCost =
    !showSellerDeliveryCost && Number(carrierDeliveryCost?.feeRub) > 0;
  const gitorgCourierFeeRub = Number(deliveryFee?.value) || 0;
  // Чаевые курьеру Gitorg — в «К оплате», как цена СДЭК/Яндекса.
  const showGitorgCourierFeeInTotal =
    !showSellerDeliveryCost &&
    !showCarrierDeliveryCost &&
    deliveryFee != null &&
    gitorgCourierFeeRub > 0;

  return (
    <section className="cart-fulfillment">
      <header className="cart-fulfillment__header">
        <h2 className="cart-fulfillment__title">{title}</h2>
        {note ? (
          <p className="cart-fulfillment__note" role="note">
            {note}
          </p>
        ) : null}
      </header>

      {!fixedOrder && (
        <CartSelectAllRow
          selectedCount={selectedCount}
          totalCount={lines.length}
          areAllSelected={areAllSelected}
          onToggleAll={onToggleAll}
        />
      )}

      <ul className="cart-page__list" role="list">
        {lines.map((line) => (
          <li key={line.productId} className="cart-page__item" role="listitem">
            <CartLineItem
              line={line}
              fixedOrder={fixedOrder}
              selected={fixedOrder || isLineSelected(line.productId)}
              onToggleSelected={onToggleSelected}
              onProductClick={onProductClick}
              carrierLabel={
                showLineCarriers ? formatCartLineCarrierLabel(line.product) : ""
              }
            />
          </li>
        ))}
      </ul>
      {checkoutBeforeDock}

      {/* Сумма курьеру Gitorg — прямо над «Оформить»: это часть итога, а не
          настройка списка товаров. */}
      {deliveryFee ? (
        <div className="cart-fulfillment__fee">
          <div className="cart-fulfillment__fee-row">
            <div className="cart-fulfillment__fee-copy">
              <span className="cart-fulfillment__fee-label">
                {CART_DELIVERY_FEE_UI.LABEL}
              </span>
              <span className="cart-fulfillment__fee-hint">
                {CART_DELIVERY_FEE_UI.HINT}
              </span>
            </div>
            <div className="cart-fulfillment__fee-controls">
              <button
                type="button"
                className="cart-fulfillment__fee-btn"
                aria-label={CART_DELIVERY_FEE_UI.DECREASE}
                onClick={() => deliveryFee.onChange(deliveryFee.value - 25)}
                disabled={deliveryFee.value <= CART_DELIVERY_FEE_UI.MIN_RUB}
              >
                −
              </button>
              <span className="cart-fulfillment__fee-value">
                {formatPriceRub(deliveryFee.value)}
              </span>
              <button
                type="button"
                className="cart-fulfillment__fee-btn"
                aria-label={CART_DELIVERY_FEE_UI.INCREASE}
                onClick={() => deliveryFee.onChange(deliveryFee.value + 25)}
              >
                +
              </button>
            </div>
          </div>
          {/* Частые суммы — одним нажатием; степпер выше — для точной. */}
          <div
            className="cart-fulfillment__fee-presets"
            role="group"
            aria-label={CART_DELIVERY_FEE_UI.PRESETS_ARIA}
          >
            {CART_DELIVERY_FEE_UI.PRESETS_RUB.map((amount) => (
              <button
                key={amount}
                type="button"
                className={[
                  "cart-fulfillment__fee-preset",
                  deliveryFee.value === amount
                    ? "cart-fulfillment__fee-preset--active"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-pressed={deliveryFee.value === amount}
                onClick={() => deliveryFee.onChange(amount)}
              >
                {formatPriceRub(amount)}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="cart-fulfillment__dock">
        <div className="cart-fulfillment__dock-top">
          <div className="cart-page__dock-total">
            <div className="cart-page__dock-total-row cart-page__dock-total-row--meta">
              <span className="cart-page__total-label">{CART_PAGE_UI.TOTAL_LABEL}</span>
              <span className="cart-page__items-count">
                {CART_PAGE_UI.ITEMS_COUNT(selectedItemsCount)}
              </span>
            </div>
            {summary.selectedDiscount > 0 || summary.selectedPromoDiscount > 0 ? (
              <div className="cart-page__dock-total-row cart-page__dock-total-row--meta">
                <span className="cart-page__total-label">
                  {CART_PAGE_UI.PRICE_LABEL}
                </span>
                <span className="cart-page__list-price">
                  {formatPriceRub(summary.selectedListTotal)}
                </span>
              </div>
            ) : null}
            {summary.selectedDiscount > 0 ? (
              <div className="cart-page__dock-total-row cart-page__dock-total-row--discount">
                <span className="cart-page__discount-label">
                  {CART_PAGE_UI.DISCOUNT_LABEL}
                </span>
                <span className="cart-page__discount-value">
                  {CART_PAGE_UI.DISCOUNT_AMOUNT(
                    formatPriceRub(summary.selectedDiscount),
                  )}
                </span>
              </div>
            ) : null}
            {summary.selectedPromoDiscount > 0 ? (
              <div className="cart-page__dock-total-row cart-page__dock-total-row--discount">
                <span className="cart-page__discount-label">
                  {CART_PAGE_UI.PROMO_DISCOUNT_LABEL}
                </span>
                <span className="cart-page__discount-value">
                  {CART_PAGE_UI.DISCOUNT_AMOUNT(
                    formatPriceRub(summary.selectedPromoDiscount),
                  )}
                </span>
              </div>
            ) : null}
            {summary.selectedWholesaleDiscount > 0 ? (
              <div className="cart-page__dock-total-row cart-page__dock-total-row--discount">
                <span className="cart-page__discount-label">
                  {CART_PAGE_UI.WHOLESALE_DISCOUNT_LABEL}
                </span>
                <span className="cart-page__discount-value">
                  {CART_PAGE_UI.DISCOUNT_AMOUNT(
                    formatPriceRub(summary.selectedWholesaleDiscount),
                  )}
                </span>
              </div>
            ) : null}
            {showDeliveryFeeNote ? (
              <div className="cart-page__dock-total-row cart-page__dock-total-row--meta">
                <span className="cart-page__discount-label">
                  {CART_PAGE_UI.DELIVERY_FEE_LABEL}
                </span>
                <span className="cart-page__delivery-fee-value">
                  {CART_PAGE_UI.DELIVERY_FEE_VALUE}
                </span>
              </div>
            ) : null}

            {pointsTotal != null ? (
              // Товары за баллы: сумма в баллах, рублями — только доставка.
              <div className="cart-page__dock-total-row">
                <span className="cart-page__payable-label">
                  {CART_PAGE_UI.POINTS_PAYABLE_LABEL}
                </span>
                <span className="cart-page__total-value">
                  {formatLoyaltyPointsAmount(pointsTotal)}
                </span>
              </div>
            ) : null}
            {showCarrierDeliveryCost ? (
              <CheckoutCarrierDeliveryCost
                cost={carrierDeliveryCost}
                goodsTotalRub={summary.selectedTotal}
              />
            ) : showSellerDeliveryCost ? (
              <CheckoutSellerDeliveryCost
                tariff={sellerDelivery.tariff}
                goodsTotalRub={sellerDelivery.goodsTotalRub ?? summary.selectedTotal}
                distance={sellerDeliveryDistance}
              />
            ) : pointsTotal != null ? (
              showGitorgCourierFeeInTotal ? (
                <div className="cart-page__dock-total-row">
                  <span className="cart-page__payable-label">
                    {CART_PAGE_UI.DELIVERY_FEE_LABEL}
                  </span>
                  <span className="cart-page__total-value">
                    {formatPriceRub(gitorgCourierFeeRub)}
                  </span>
                </div>
              ) : null
            ) : (
              <div className="cart-page__dock-total-row">
                <span className="cart-page__payable-label">
                  {CART_PAGE_UI.PAYABLE_LABEL}
                </span>
                <span className="cart-page__total-value">
                  {formatPriceRub(
                    summary.selectedTotal +
                      (showGitorgCourierFeeInTotal ? gitorgCourierFeeRub : 0),
                  )}
                </span>
              </div>
            )}
          </div>
        </div>

        {pointsTotal != null ? (
          <p className="cart-page__checkout-hint">{CART_PAGE_UI.POINTS_PAYMENT_NOTE}</p>
        ) : null}
        {showCheckoutActions ? (
          <>
            {!canCheckout && summary.checkoutBlockReason ? (
              <p className="cart-page__checkout-hint">{summary.checkoutBlockReason}</p>
            ) : null}

            {checkoutFormId ? (
              <button
                type="submit"
                className="cart-page__checkout-cta"
                form={checkoutFormId}
                disabled={ctaDisabled}
              >
                {ctaLabel}
              </button>
            ) : (
              <button
                type="button"
                className="cart-page__checkout-cta"
                disabled={ctaDisabled}
                onClick={onCheckout ?? undefined}
              >
                {ctaLabel}
              </button>
            )}

            <p className="cart-page__checkout-legal">
              {CART_PAGE_UI.CHECKOUT_LEGAL_HINT_PREFIX}
              <Link className="cart-page__checkout-legal-link" to="/legal/privacy">
                {CART_PAGE_UI.CHECKOUT_LEGAL_PRIVACY_LINK}
              </Link>
              {CART_PAGE_UI.CHECKOUT_LEGAL_HINT_MIDDLE}
              <Link className="cart-page__checkout-legal-link" to="/legal/offer">
                {CART_PAGE_UI.CHECKOUT_LEGAL_OFFER_LINK}
              </Link>
            </p>
          </>
        ) : null}
      </div>
    </section>
  );
}
