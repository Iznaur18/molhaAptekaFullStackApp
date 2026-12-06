import { useState } from "react";
import { ArrowRight } from "lucide-react";

import { useCuratedCarouselImageDragScroll } from "../../curated-product-list/lib/useCuratedCarouselImageDragScroll.js";
import { HOME_PAGE_UI } from "../../../shared/config/appUiCopy.js";
import { formatPriceRub } from "../../../shared/lib/formatPriceRub.js";
import { resolveProductCatalogPriceRub } from "../../product/lib/resolveProductCatalogPriceRub.js";
import { resolveProductImageUrl } from "../../product/lib/resolveProductImageUrl.js";
import { PRODUCT_IMAGE_PLACEHOLDER_URL } from "../../product/model/productConstants.js";

import "../../product/ui/BoostProductsHomeSection.css";
import "./HomeSellerShelfSection.css";

/**
 * Полка продавца с активной ЛК в ленте главной — визуально как boost-home-section.
 *
 * @param {{
 *   shelf: {
 *     sellerId: string;
 *     labelRu: string;
 *     imageUrl?: string | null;
 *     products: import('../../product/model/types.js').ProductFromApi[];
 *   };
 *   onOpenProduct: (product: import('../../product/model/types.js').ProductFromApi) => void;
 *   onOpenSeller: (sellerId: string) => void;
 * }} props
 */
export function HomeSellerShelfSection({ shelf, onOpenProduct, onOpenSeller }) {
  const { ref: scrollRef, dragScrollProps } = useCuratedCarouselImageDragScroll();
  const [avatarFailed, setAvatarFailed] = useState(false);
  const products = Array.isArray(shelf.products) ? shelf.products : [];

  if (products.length === 0) {
    return null;
  }

  const title = String(shelf.labelRu ?? "").trim() || "Продавец";
  const avatarUrl =
    !avatarFailed && typeof shelf.imageUrl === "string" && shelf.imageUrl.trim()
      ? shelf.imageUrl.trim()
      : null;

  return (
    <section className="boost-home-section home-seller-shelf" aria-label={title}>
      <div className="boost-home-section__header">
        <span
          className="boost-home-section__icon home-seller-shelf__avatar"
          aria-hidden
        >
          {avatarUrl ? (
            <img
              className="home-seller-shelf__avatar-img"
              src={avatarUrl}
              alt=""
              loading="lazy"
              decoding="async"
              onError={() => setAvatarFailed(true)}
            />
          ) : (
            <span className="home-seller-shelf__avatar-fallback">
              {title.slice(0, 1).toUpperCase()}
            </span>
          )}
        </span>
        <div className="boost-home-section__headings">
          <h2 className="boost-home-section__title">{title}</h2>
        </div>
        <button
          type="button"
          className="boost-home-section__view-all"
          onClick={() => onOpenSeller(String(shelf.sellerId))}
        >
          {HOME_PAGE_UI.CATALOG_HOME_SELLER_SHELF_GO}
          <ArrowRight size={16} aria-hidden />
        </button>
      </div>
      <div ref={scrollRef} className="boost-home-section__scroll" {...dragScrollProps}>
        <ul className="boost-home-section__track" role="list">
          {products.map((product) => (
            <li key={product._id} className="boost-home-section__item">
              <ShelfProductMiniCard product={product} onOpen={onOpenProduct} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/**
 * @param {{
 *   product: import('../../product/model/types.js').ProductFromApi;
 *   onOpen: (product: import('../../product/model/types.js').ProductFromApi) => void;
 * }} props
 */
function ShelfProductMiniCard({ product, onOpen }) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveProductImageUrl(product);
  const imageUrl = failed || !resolved ? PRODUCT_IMAGE_PLACEHOLDER_URL : resolved;
  const priceLabel = formatPriceRub(resolveProductCatalogPriceRub(product));
  const productName = String(product.productName ?? "").trim();
  const openLabel = `Открыть товар ${productName}`;

  return (
    <article className="boost-mini-card home-seller-shelf__mini-card">
      <div className="boost-mini-card__media">
        <button
          type="button"
          className="boost-mini-card__image-wrap"
          onClick={() => onOpen(product)}
          aria-label={openLabel}
        >
          <img
            className="boost-mini-card__image"
            src={imageUrl}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            onError={() => setFailed(true)}
          />
        </button>
      </div>
      {productName ? (
        <button
          type="button"
          className="home-seller-shelf__mini-title"
          onClick={() => onOpen(product)}
          aria-label={openLabel}
        >
          <span className="home-seller-shelf__mini-title-text">{productName}</span>
        </button>
      ) : null}
      <button
        type="button"
        className="home-seller-shelf__mini-price"
        onClick={() => onOpen(product)}
        aria-label={openLabel}
      >
        {priceLabel}
      </button>
    </article>
  );
}
