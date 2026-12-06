import { useState } from "react";

import { useCart } from "../../cart/model/useCart.js";
import { resolveProductCatalogPriceRub } from "../../product/lib/resolveProductCatalogPriceRub.js";
import { resolveProductImageUrl } from "../../product/lib/resolveProductImageUrl.js";
import { resolveProductPurchaseButtonState } from "../../product/lib/resolveProductPurchaseButtonState.js";
import { isCurrentUserProductSeller } from "../../product/lib/isCurrentUserProductSeller.js";
import { PRODUCT_IMAGE_PLACEHOLDER_URL } from "../../product/model/productConstants.js";
import { useAuthSession } from "../../user/model/useAuthSession.js";
import {
  ADD_TO_CART_UI,
  CURATED_PRODUCT_COMPACT_CARD_UI,
} from "../../../shared/config/appUiCopy.js";
import { formatPriceRub } from "../../../shared/lib/formatPriceRub.js";

import "./CuratedSheetProductCard.css";

/**
 * Карточка сетки sheet «Все»: фото, цена, название, «+» в корзину (Lavka).
 *
 * @param {{
 *   product: import('../../product/model/types.js').ProductFromApi;
 *   onOpen: (product: import('../../product/model/types.js').ProductFromApi) => void;
 *   onRequestLogin?: () => void;
 * }} props
 */
export function CuratedSheetProductCard({ product, onOpen, onRequestLogin }) {
  const [failed, setFailed] = useState(false);
  const { items, addItem } = useCart();
  const { isAuthorized, user } = useAuthSession();
  const resolved = resolveProductImageUrl(product);
  const imageUrl = failed || !resolved ? PRODUCT_IMAGE_PLACEHOLDER_URL : resolved;
  const priceLabel = formatPriceRub(resolveProductCatalogPriceRub(product));
  const name = String(product.productName ?? "").trim();
  const quantity = items[product._id] ?? 0;
  const purchase = resolveProductPurchaseButtonState({
    product,
    isOwnProduct: isCurrentUserProductSeller(product, user?._id ?? null),
  });
  const canAdd = purchase.canShowAddToCart === true;

  const handleAdd = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!canAdd) {
      return;
    }
    if (!isAuthorized) {
      onRequestLogin?.();
      return;
    }
    addItem(product._id, 1, resolveProductCatalogPriceRub(product));
  };

  return (
    <article className="curated-sheet-product-card">
      <div className="curated-sheet-product-card__media">
        <button
          type="button"
          className="curated-sheet-product-card__image-btn"
          onClick={() => onOpen(product)}
          aria-label={CURATED_PRODUCT_COMPACT_CARD_UI.OPEN_ARIA(name)}
        >
          <img
            className="curated-sheet-product-card__image"
            src={imageUrl}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            onError={() => setFailed(true)}
          />
        </button>
        {canAdd ? (
          <button
            type="button"
            className={[
              "curated-sheet-product-card__add",
              quantity > 0 ? "curated-sheet-product-card__add--in-cart" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            onClick={handleAdd}
            aria-label={
              quantity > 0 ? ADD_TO_CART_UI.QUANTITY_ARIA : ADD_TO_CART_UI.ADD
            }
          >
            {quantity > 0 ? (
              quantity
            ) : (
              <span className="curated-sheet-product-card__plus" aria-hidden="true">
                <span className="curated-sheet-product-card__plus-bar curated-sheet-product-card__plus-bar--h" />
                <span className="curated-sheet-product-card__plus-bar curated-sheet-product-card__plus-bar--v" />
              </span>
            )}
          </button>
        ) : null}
      </div>
      <button
        type="button"
        className="curated-sheet-product-card__meta"
        onClick={() => onOpen(product)}
        aria-label={CURATED_PRODUCT_COMPACT_CARD_UI.OPEN_ARIA(name)}
      >
        <p className="curated-sheet-product-card__price">{priceLabel}</p>
        {name ? <p className="curated-sheet-product-card__name">{name}</p> : null}
      </button>
    </article>
  );
}
