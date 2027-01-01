import { useState } from "react";

import {
  formatLoyaltyPointsAmount,
  FORTUNE_WHEEL_ORDER_PROMO_CODE,
  LUCKY_BOX_ORDER_PROMO_CODE,
} from "@molha/api-contract";

import { useCart } from "../../../entities/cart/model/useCart.js";
import { getCartLineStockHint } from "../../../entities/cart/lib/getCartLineStockHint.js";
import { getProductCartQuantityLimit } from "../../../entities/product/lib/getProductPurchaseLimit.js";
import { resolveProductImageUrl } from "../../../entities/product/lib/resolveProductImageUrl.js";
import { PRODUCT_IMAGE_PLACEHOLDER_URL } from "../../../entities/product/model/productConstants.js";
import {
  CART_PAGE_UI,
  COMMON_UI,
  FORTUNE_WHEEL_SECTION_UI,
  LUCKY_BOX_SECTION_UI,
  PRODUCT_BUY_N_FREE_UI,
  PRODUCT_FLASH_SALE_UI,
  PRODUCT_PROMO_CODE_UI,
} from "../../../shared/config/appUiCopy.js";
import { formatPriceRub } from "../../../shared/lib/formatPriceRub.js";
import { AppIcon, Trash2 } from "../../../shared/ui/icon/index.js";

import "../../../entities/product/ui/ProductPriceDisplay.css";
import "./CartLineItem.css";

/** Паритет mobile `CART_LINE_IMAGE_SIZE`. */
const CART_LINE_IMAGE_SIZE_PX = 72;

/**
 * @param {{
 *   line: import('../../../entities/cart/lib/selectCartLines.js').CartLine;
 *   selected: boolean;
 *  fixedOrder?: boolean;
 *   onToggleSelected: (productId: string) => void;
 *   onProductClick?: (product: import('../../../entities/product/model/types.js').ProductFromApi) => void;
 *   carrierLabel?: string;
 * }} props
 *   carrierLabel: служба доставки товара — показываем, когда товары продавца
 *   едут разными службами, чтобы было видно, какой снять галочкой.
 */
export function CartLineItem({
  line,
  fixedOrder = false,
  selected,
  onToggleSelected,
  onProductClick,
  carrierLabel = "",
}) {
  const { setItemQuantity, removeItem } = useCart();
  const [imageFailed, setImageFailed] = useState(false);
  const product = line.product;
  const heading = product?.productName?.trim() || COMMON_UI.EM_DASH;
  const retailPrice = Math.floor(Number(product?.productPrice)) || 0;
  const unitPrice = Math.floor(Number(line.unitPrice)) || 0;
  const isPointsSale = line.isPointsSale === true;
  const showRetailStrike =
    !isPointsSale &&
    retailPrice > unitPrice &&
    (line.isPromoApplied === true || line.isWholesaleApplied === true);
  // Товар за баллы: и цена, и сумма строки — в баллах.
  const unitPriceText = isPointsSale
    ? formatLoyaltyPointsAmount(line.pointsUnitPrice)
    : formatPriceRub(unitPrice);
  const retailPriceText = formatPriceRub(retailPrice);
  const lineTotalText = isPointsSale
    ? formatLoyaltyPointsAmount(line.pointsLineTotal)
    : formatPriceRub(line.lineTotal);
  const buyNFreeUnits = Math.floor(Number(line.buyNFreeUnits) || 0);
  const prizeFreeUnits = Math.floor(Number(line.prizeFreeUnits) || 0);
  const paidQty = Math.max(0, line.quantity - buyNFreeUnits);
  const buyNFreeHint =
    buyNFreeUnits > 0
      ? PRODUCT_BUY_N_FREE_UI.CART_LINE_HINT(paidQty, unitPriceText)
      : null;
  const prizeHint =
    prizeFreeUnits > 0 ? CART_PAGE_UI.PRIZE_LINE_HINT(prizeFreeUnits) : null;
  const purchaseLimit = getProductCartQuantityLimit(product);
  const stockHint = getCartLineStockHint(purchaseLimit, line.quantity);
  const resolvedImage = resolveProductImageUrl(product);
  const imageUrl =
    imageFailed || !resolvedImage ? PRODUCT_IMAGE_PLACEHOLDER_URL : resolvedImage;

  const handleDecrease = () => {
    if (line.quantity <= 1) {
      removeItem(line.productId);
      return;
    }
    setItemQuantity(line.productId, line.quantity - 1);
  };

  const handleIncrease = () => {
    if (purchaseLimit > 0 && line.quantity >= purchaseLimit) {
      return;
    }
    setItemQuantity(line.productId, line.quantity + 1);
  };

  const handleRemove = () => removeItem(line.productId);
  const handleOpenProduct = () => {
    if (product) {
      onProductClick?.(product);
    }
  };
  const increaseDisabled = purchaseLimit > 0 && line.quantity >= purchaseLimit;

  return (
    <article className="cart-line">
      <div className="cart-line__card">
        <div className="cart-line__main">
          {product ? (
            <button
              type="button"
              className="cart-line__image-wrap"
              onClick={handleOpenProduct}
              aria-label={heading}
            >
              <img
                className="cart-line__image"
                src={imageUrl}
                alt=""
                width={CART_LINE_IMAGE_SIZE_PX}
                height={CART_LINE_IMAGE_SIZE_PX}
                loading="lazy"
                decoding="async"
                onError={() => setImageFailed(true)}
              />
            </button>
          ) : (
            <span className="cart-line__image-wrap">
              <img
                className="cart-line__image"
                src={imageUrl}
                alt=""
                width={CART_LINE_IMAGE_SIZE_PX}
                height={CART_LINE_IMAGE_SIZE_PX}
                loading="lazy"
                decoding="async"
                onError={() => setImageFailed(true)}
              />
            </span>
          )}

          <div className="cart-line__info">
            <p
              className="product-price-display product-price-display--cart"
              aria-label={
                showRetailStrike
                  ? `Цена ${unitPriceText}, было ${retailPriceText}`
                  : `Цена ${unitPriceText}`
              }
            >
              <span className="product-price-display__current">{unitPriceText}</span>
              {showRetailStrike ? (
                <span className="product-price-display__old">{retailPriceText}</span>
              ) : null}
            </p>
            {line.isWholesaleApplied ? (
              <p className="cart-line__wholesale-badge" role="status">
                {CART_PAGE_UI.WHOLESALE_LINE_BADGE}
              </p>
            ) : null}
            {prizeFreeUnits > 0 ? (
              <p className="cart-line__wholesale-badge" role="status">
                {CART_PAGE_UI.PRIZE_LINE_BADGE}
              </p>
            ) : null}
            {line.isPromoApplied ? (
              <p className="cart-line__wholesale-badge" role="status">
                {line.promoCode === LUCKY_BOX_ORDER_PROMO_CODE
                  ? LUCKY_BOX_SECTION_UI.CART_LINE_LABEL
                  : line.promoCode === FORTUNE_WHEEL_ORDER_PROMO_CODE
                    ? FORTUNE_WHEEL_SECTION_UI.CART_LINE_LABEL
                    : PRODUCT_PROMO_CODE_UI.CART_PROMO_LABEL}
                {line.promoDiscountPercent != null
                  ? ` ${PRODUCT_PROMO_CODE_UI.CART_PROMO_PERCENT(line.promoDiscountPercent)}`
                  : ""}
              </p>
            ) : null}
            {line.priceIncreasedSinceAdd ? (
              <p className="cart-line__price-warning" role="status">
                {PRODUCT_FLASH_SALE_UI.CART_PRICE_CHANGED_WARNING}
              </p>
            ) : null}
            {stockHint ? <p className="cart-line__stock-hint">{stockHint}</p> : null}
            {product ? (
              <button
                type="button"
                className="cart-line__name-button"
                onClick={handleOpenProduct}
              >
                {heading}
              </button>
            ) : (
              <p className="cart-line__name">{heading}</p>
            )}
            {carrierLabel ? (
              <span className="cart-line__carrier">{carrierLabel}</span>
            ) : null}
          </div>
        </div>

        <div className="cart-line__action-row">
          <button
            type="button"
            className="cart-line__remove"
            disabled={fixedOrder}
            onClick={handleRemove}
            aria-label={CART_PAGE_UI.REMOVE_LINE_ARIA}
          >
            <AppIcon icon={Trash2} size="md" />
          </button>

          <div className="cart-line__stepper-wrap">
            <div className="cart-line__stepper" role="group">
              <button
                type="button"
                className="cart-line__step-button"
                disabled={fixedOrder}
                onClick={handleDecrease}
              >
                −
              </button>
              <span className="cart-line__quantity">{line.quantity}</span>
              <button
                type="button"
                className="cart-line__step-button"
                onClick={handleIncrease}
                disabled={fixedOrder || increaseDisabled}
              >
                +
              </button>
            </div>
          </div>

          <span className="cart-line__total">{lineTotalText}</span>
        </div>
        {buyNFreeHint ? (
          <p className="cart-line__buy-n-free-hint">{buyNFreeHint}</p>
        ) : null}
        {prizeHint ? <p className="cart-line__buy-n-free-hint">{prizeHint}</p> : null}
      </div>

      <button
        type="button"
        className={["cart-line__select", selected && "cart-line__select_checked"]
          .filter(Boolean)
          .join(" ")}
        onClick={() => onToggleSelected(line.productId)}
        disabled={fixedOrder}
        role="checkbox"
        aria-checked={selected}
        aria-label={CART_PAGE_UI.SELECT_LINE_ARIA}
      />
    </article>
  );
}
