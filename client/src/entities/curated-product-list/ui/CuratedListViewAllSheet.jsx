import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { CURATED_LIST_CAROUSEL_UI } from "../../../shared/config/appUiCopy.js";
import { getTopModalFocusLayer } from "../../../shared/lib/modalFocusStack.js";
import { useDialogFocusTrap } from "../../../shared/lib/useDialogFocusTrap.js";
import { useScrollLock } from "../../../shared/lib/useScrollLock.js";
import { useWholesalePriceSheetAnimation } from "../../product/ui/useWholesalePriceSheetAnimation.js";
import {
  CURATED_CATEGORY_LIST_HOME_CARD_GAP_PX,
  CURATED_CATEGORY_LIST_HOME_CARD_MAX_WIDTH_PX,
  CURATED_CATEGORY_LIST_HOME_CARD_MIN_WIDTH_PX,
} from "../../curated-category-list/lib/curatedCategoryListHomeLayout.js";
import { CuratedCategoryCompactCard } from "../../curated-category-list/ui/CuratedCategoryCompactCard.jsx";
import { CURATED_LIST_VIEW_ALL_SHEET_ANIMATION } from "../lib/curatedListViewAllSheetAnimation.js";
import {
  CURATED_PRODUCT_LIST_HOME_CARD_GAP_PX,
  CURATED_PRODUCT_LIST_HOME_CARD_MAX_WIDTH_PX,
  CURATED_PRODUCT_LIST_HOME_CARD_MIN_WIDTH_PX,
} from "../lib/curatedProductListHomeLayout.js";
import { useSheetEnterInteractionGate } from "../lib/useSheetEnterInteractionGate.js";
import { CuratedSheetProductCard } from "./CuratedSheetProductCard.jsx";
import { CuratedSheetProductCardSkeletonGrid } from "./CuratedSheetProductCardSkeleton.jsx";

import "../../curated-category-list/ui/CuratedCategoryCompactCard.css";
import "./CuratedListViewAllSheet.css";
import "./CuratedSheetProductCard.css";

const TITLE_ID = "curated-list-view-all-sheet-title";

/**
 * Bottom sheet «Все» из curated-карусели.
 * Товары: фиксированная высота панели (85dvh) → скелетон и сетка в одном
 * «окне», без прыжка; контент монтируется после slide-in + fade-in.
 *
 * @param {{
 *   isOpen: boolean;
 *   title: string;
 *   subtitle?: string;
 *   headerIcon?: import('react').ReactNode;
 *   onClose: () => void;
 *   products?: import('../../product/model/types.js').ProductFromApi[];
 *   onOpenProduct?: (product: import('../../product/model/types.js').ProductFromApi) => void;
 *   onRequestLogin?: () => void;
 *   categories?: import('../../curated-category-list/model/types.js').HomeCuratedCategoryFromApi[];
 *   onOpenCategory?: (category: import('../../curated-category-list/model/types.js').HomeCuratedCategoryFromApi) => void;
 * }} props
 */
export function CuratedListViewAllSheet({
  isOpen,
  title,
  subtitle = "",
  headerIcon = null,
  onClose,
  products = [],
  onOpenProduct,
  onRequestLogin,
  categories = [],
  onOpenCategory,
}) {
  const panelRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  const { mounted, isVisible } = useWholesalePriceSheetAnimation(isOpen, {
    exitMs: CURATED_LIST_VIEW_ALL_SHEET_ANIMATION.exitMs,
  });
  const showProducts = products.length > 0 && typeof onOpenProduct === "function";
  const showCategories =
    !showProducts && categories.length > 0 && typeof onOpenCategory === "function";
  const cardGapPx = showCategories
    ? CURATED_CATEGORY_LIST_HOME_CARD_GAP_PX
    : CURATED_PRODUCT_LIST_HOME_CARD_GAP_PX;
  const cardMinPx = showCategories
    ? CURATED_CATEGORY_LIST_HOME_CARD_MIN_WIDTH_PX
    : CURATED_PRODUCT_LIST_HOME_CARD_MIN_WIDTH_PX;
  const cardMaxPx = showCategories
    ? CURATED_CATEGORY_LIST_HOME_CARD_MAX_WIDTH_PX
    : CURATED_PRODUCT_LIST_HOME_CARD_MAX_WIDTH_PX;

  const sheetEntering = Boolean(mounted && isVisible);
  const interactionsEnabled = useSheetEnterInteractionGate({
    active: sheetEntering,
    enterMs: CURATED_LIST_VIEW_ALL_SHEET_ANIMATION.enterMs,
  });

  const [productsMounted, setProductsMounted] = useState(false);
  const [productsVisible, setProductsVisible] = useState(false);
  const [skeletonMounted, setSkeletonMounted] = useState(true);

  // Полный unmount sheet — сброс к скелетону для следующего открытия.
  useEffect(() => {
    if (mounted) {
      return undefined;
    }
    setProductsMounted(false);
    setProductsVisible(false);
    setSkeletonMounted(true);
    return undefined;
  }, [mounted]);

  // Закрытие: плавно гасим товары, сетку держим до конца exit.
  useEffect(() => {
    if (!showProducts || isOpen) {
      return undefined;
    }
    setProductsVisible(false);
    return undefined;
  }, [isOpen, showProducts]);

  // Открытие: после enter — mount сетки → fade-in → убрать скелетон.
  useEffect(() => {
    if (!isOpen || !sheetEntering || !showProducts || !interactionsEnabled) {
      return undefined;
    }

    let fadeTimer = /** @type {ReturnType<typeof setTimeout> | null} */ (null);
    let removeSkeletonTimer = /** @type {ReturnType<typeof setTimeout> | null} */ (
      null
    );
    const raf = window.requestAnimationFrame(() => {
      setProductsMounted(true);
      fadeTimer = window.setTimeout(() => {
        setProductsVisible(true);
        removeSkeletonTimer = window.setTimeout(() => {
          setSkeletonMounted(false);
        }, CURATED_LIST_VIEW_ALL_SHEET_ANIMATION.contentFadeMs);
      }, 32);
    });

    return () => {
      window.cancelAnimationFrame(raf);
      if (fadeTimer != null) {
        window.clearTimeout(fadeTimer);
      }
      if (removeSkeletonTimer != null) {
        window.clearTimeout(removeSkeletonTimer);
      }
    };
  }, [interactionsEnabled, isOpen, sheetEntering, showProducts]);

  const handleOpenProduct = (product) => {
    if (!interactionsEnabled) {
      return;
    }
    onClose();
    onOpenProduct?.(product);
  };

  const handleOpenCategory = (category) => {
    if (!interactionsEnabled) {
      return;
    }
    onClose();
    onOpenCategory?.(category);
  };

  const handleDismiss = () => {
    if (!interactionsEnabled) {
      return;
    }
    onClose();
  };

  useScrollLock(mounted);
  useDialogFocusTrap(panelRef, {
    active: isOpen && isVisible && interactionsEnabled,
    initialFocusRef: panelRef,
  });

  useEffect(() => {
    if (!isOpen || !interactionsEnabled) {
      return undefined;
    }

    const onKeyDown = (event) => {
      if (event.key !== "Escape") {
        return;
      }
      const topLayer = getTopModalFocusLayer();
      if (!topLayer || topLayer.container !== panelRef.current) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };

    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [interactionsEnabled, isOpen, onClose]);

  if (!mounted) {
    return null;
  }

  return createPortal(
    <div
      className={[
        "curated-list-view-all-sheet__backdrop",
        isVisible ? "curated-list-view-all-sheet__backdrop--open" : "",
        showCategories ? "curated-list-view-all-sheet__backdrop--categories" : "",
        showProducts ? "curated-list-view-all-sheet__backdrop--products" : "",
        interactionsEnabled && isOpen
          ? ""
          : "curated-list-view-all-sheet__backdrop--enter-locked",
      ]
        .filter(Boolean)
        .join(" ")}
      style={{
        "--curated-sheet-card-gap": `${cardGapPx}px`,
        "--curated-sheet-card-min": `${cardMinPx}px`,
        "--curated-sheet-card-max": `${cardMaxPx}px`,
      }}
    >
      <button
        type="button"
        className="curated-list-view-all-sheet__dismiss"
        aria-label={CURATED_LIST_CAROUSEL_UI.SHEET_CLOSE_ARIA}
        onClick={handleDismiss}
        disabled={!interactionsEnabled}
        tabIndex={interactionsEnabled ? 0 : -1}
      />
      <div
        ref={panelRef}
        className={[
          "curated-list-view-all-sheet__panel",
          showProducts ? "curated-list-view-all-sheet__panel--products" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        role="dialog"
        aria-modal="true"
        aria-labelledby={TITLE_ID}
        aria-label={CURATED_LIST_CAROUSEL_UI.SHEET_ARIA}
        aria-busy={(showProducts && !productsVisible) || undefined}
        tabIndex={-1}
      >
        <div className="curated-list-view-all-sheet__body">
          <div className="curated-list-view-all-sheet__heading-row">
            {headerIcon ? (
              <span className="curated-list-view-all-sheet__icon" aria-hidden>
                {headerIcon}
              </span>
            ) : null}
            <div className="curated-list-view-all-sheet__headings">
              <h2 id={TITLE_ID} className="curated-list-view-all-sheet__title">
                {title}
              </h2>
              {subtitle ? (
                <p className="curated-list-view-all-sheet__subtitle">{subtitle}</p>
              ) : null}
            </div>
          </div>
          {showProducts ? (
            <div className="curated-list-view-all-sheet__stage">
              {skeletonMounted ? (
                <div
                  className={[
                    "curated-list-view-all-sheet__stage-skeleton",
                    productsVisible
                      ? "curated-list-view-all-sheet__stage-skeleton--hidden"
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  <CuratedSheetProductCardSkeletonGrid />
                </div>
              ) : null}
              {productsMounted ? (
                <ul
                  className={[
                    "curated-list-view-all-sheet__grid",
                    "curated-list-view-all-sheet__grid--fade-in",
                    productsVisible ? "is-visible" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  role="list"
                >
                  {products.map((product) => (
                    <li
                      key={product._id}
                      className="curated-list-view-all-sheet__grid-item"
                    >
                      <CuratedSheetProductCard
                        product={product}
                        onOpen={handleOpenProduct}
                        onRequestLogin={onRequestLogin}
                      />
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
          {showCategories ? (
            <ul
              className="curated-list-view-all-sheet__grid curated-list-view-all-sheet__grid--categories"
              role="list"
            >
              {categories.map((category) => (
                <li
                  key={category.itemKey}
                  className="curated-list-view-all-sheet__grid-item"
                >
                  <CuratedCategoryCompactCard
                    category={category}
                    onOpen={handleOpenCategory}
                    showDetails
                  />
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
