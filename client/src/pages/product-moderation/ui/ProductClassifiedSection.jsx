import { useEffect, useState } from "react";

import { useProductModerationMutations } from "../../../entities/product/model/useProductModerationMutations.js";
import { useClassifiedModerationProductsQuery } from "../../../entities/product/model/useClassifiedModerationProductsQuery.js";
import { ProductCard } from "../../../entities/product/ui/ProductCard.jsx";
import {
  API_CLIENT_UI,
  PRODUCT_MODERATION_PAGE_UI,
} from "../../../shared/config/appUiCopy.js";

const CLASSIFIED_PAGE_LIMIT = 20;
const DEFAULT_CLASS_FILTER = "unknown";
const CLASSIFY_CONFLICT_STATUS = 409;

/**
 * @param {number} currentPage
 * @param {number} nextTotalPages
 */
const clampClassifiedPage = (currentPage, nextTotalPages) => {
  if (nextTotalPages <= 0) {
    return 1;
  }
  return Math.min(currentPage, nextTotalPages);
};

/**
 * @param {unknown} error
 */
const isClassifyConflictError = (error) =>
  error instanceof Error && error.status === CLASSIFY_CONFLICT_STATUS;

/**
 * @param {{
 *   onSellerNameClick?: (userId: string) => void;
 *   onOpenDetails?: (product: import('../../../entities/product/model/types.js').ProductFromApi) => void;
 * }} props
 */
export function ProductClassifiedSection({ onSellerNameClick, onOpenDetails }) {
  const { classifyMutation } = useProductModerationMutations();
  const [classFilter, setClassFilter] = useState(DEFAULT_CLASS_FILTER);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pendingProductId, setPendingProductId] = useState(null);
  const [fulfillmentClasses, setFulfillmentClasses] = useState(
    /** @type {Record<string, string>} */ ({}),
  );
  const [cardErrors, setCardErrors] = useState(
    /** @type {Record<string, string>} */ ({}),
  );
  const [cardStatus, setCardStatus] = useState(
    /** @type {Record<string, string>} */ ({}),
  );
  const [lastSaveMessage, setLastSaveMessage] = useState("");
  const classifiedQuery = useClassifiedModerationProductsQuery({
    page,
    limit: CLASSIFIED_PAGE_LIMIT,
    productFulfillmentClass: classFilter === "all" ? undefined : classFilter,
    q: searchQuery || undefined,
  });
  const products = classifiedQuery.data?.products ?? [];
  const total = classifiedQuery.data?.total ?? 0;
  const totalPages = classifiedQuery.data?.totalPages ?? 0;
  const error =
    classifiedQuery.error instanceof Error
      ? classifiedQuery.error.message
      : API_CLIENT_UI.FETCH_CLASSIFIED_MODERATION_FALLBACK;

  useEffect(() => {
    if (!classifiedQuery.isSuccess) {
      return;
    }
    setPage((current) => clampClassifiedPage(current, totalPages));
  }, [classifiedQuery.isSuccess, totalPages]);

  const refreshClassifiedPage = async () => {
    const result = await classifiedQuery.refetch();
    const nextTotalPages = result.data?.totalPages ?? 0;
    setPage((current) => clampClassifiedPage(current, nextTotalPages));
  };

  const handleSaveClass = async (product) => {
    const productId = String(product._id);
    const scrollY = window.scrollY;
    try {
      setPendingProductId(productId);
      setCardErrors((prev) => ({ ...prev, [productId]: "" }));
      setCardStatus((prev) => ({ ...prev, [productId]: "" }));
      setLastSaveMessage("");
      const nextClass =
        fulfillmentClasses[productId] ?? product.productFulfillmentClass ?? "unknown";
      const saved = await classifyMutation.mutateAsync({
        productId,
        productFulfillmentClass: nextClass,
        productModerationContentHash: product.productModerationContentHash,
      });
      const savedClass = saved?.productFulfillmentClass ?? nextClass;
      const savedMessage = `${PRODUCT_MODERATION_PAGE_UI.FULFILLMENT_CLASS_SAVED}: ${savedClass}`;
      setCardStatus((prev) => ({
        ...prev,
        [productId]: savedMessage,
      }));
      setLastSaveMessage(savedMessage);
      setFulfillmentClasses((prev) => {
        const next = { ...prev };
        delete next[productId];
        return next;
      });
      await refreshClassifiedPage();
      requestAnimationFrame(() => window.scrollTo(0, scrollY));
    } catch (e) {
      const message =
        e instanceof Error
          ? e.message
          : API_CLIENT_UI.CLASSIFY_PRODUCT_FULFILLMENT_FALLBACK;
      setCardErrors((prev) => ({ ...prev, [productId]: message }));
      if (isClassifyConflictError(e)) {
        setFulfillmentClasses((prev) => {
          const next = { ...prev };
          delete next[productId];
          return next;
        });
        setCardStatus((prev) => ({ ...prev, [productId]: "" }));
      }
      await refreshClassifiedPage();
      requestAnimationFrame(() => window.scrollTo(0, scrollY));
    } finally {
      setPendingProductId(null);
    }
  };

  return (
    <section className="product-moderation-page__classified">
      <h2 className="product-moderation-page__classified-title">
        {PRODUCT_MODERATION_PAGE_UI.CLASSIFIED_TITLE}
      </h2>
      <form
        className="product-moderation-page__classified-filter"
        onSubmit={(event) => {
          event.preventDefault();
          setSearchQuery(searchInput.trim());
          setPage(1);
        }}
      >
        <label>
          {PRODUCT_MODERATION_PAGE_UI.CLASSIFIED_SEARCH_LABEL}
          <input
            value={searchInput}
            placeholder={PRODUCT_MODERATION_PAGE_UI.CLASSIFIED_SEARCH_PLACEHOLDER}
            onChange={(event) => setSearchInput(event.target.value)}
          />
        </label>
        <button type="submit" className="app-btn app-btn--secondary">
          {PRODUCT_MODERATION_PAGE_UI.CLASSIFIED_SEARCH_SUBMIT}
        </button>
      </form>
      <label className="product-moderation-page__classified-filter">
        {PRODUCT_MODERATION_PAGE_UI.CLASSIFIED_FILTER_LABEL}
        <select
          value={classFilter}
          onChange={(event) => {
            setClassFilter(event.target.value);
            setPage(1);
          }}
        >
          <option value="all">
            {PRODUCT_MODERATION_PAGE_UI.CLASSIFIED_FILTER_ALL}
          </option>
          <option value="unknown">
            {PRODUCT_MODERATION_PAGE_UI.FULFILLMENT_CLASS_UNKNOWN}
          </option>
          <option value="physical">
            {PRODUCT_MODERATION_PAGE_UI.FULFILLMENT_CLASS_PHYSICAL}
          </option>
          <option value="digital">
            {PRODUCT_MODERATION_PAGE_UI.FULFILLMENT_CLASS_DIGITAL}
          </option>
        </select>
      </label>
      {lastSaveMessage ? (
        <p className="product-moderation-page__state">{lastSaveMessage}</p>
      ) : null}
      {classifiedQuery.isPending ? (
        <p className="product-moderation-page__state">
          {PRODUCT_MODERATION_PAGE_UI.CLASSIFIED_LOADING}
        </p>
      ) : null}
      {classifiedQuery.isError ? (
        <p
          className="product-moderation-page__state product-moderation-page__state_error"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      {!classifiedQuery.isPending &&
      !classifiedQuery.isError &&
      products.length === 0 ? (
        <p className="product-moderation-page__state">
          {PRODUCT_MODERATION_PAGE_UI.CLASSIFIED_EMPTY}
        </p>
      ) : null}
      {products.length > 0 ? (
        <div
          className="product-moderation-page__list"
          role="list"
          aria-label={PRODUCT_MODERATION_PAGE_UI.CLASSIFIED_LIST_ARIA}
        >
          {products.map((product) => {
            const id = String(product._id);
            return (
              <div key={id} className="product-moderation-page__item" role="listitem">
                <ProductCard
                  product={product}
                  onSellerNameClick={onSellerNameClick}
                  onOpenDetails={() => onOpenDetails?.(product)}
                  isModerationQueue
                  moderationActions={{
                    rejectComment: "",
                    onRejectCommentChange: () => {},
                    onApprove: () => {},
                    onReject: () => {},
                    fulfillmentClass:
                      fulfillmentClasses[id] ??
                      product.productFulfillmentClass ??
                      "unknown",
                    onFulfillmentClassChange: (value) =>
                      setFulfillmentClasses((prev) => ({ ...prev, [id]: value })),
                    onSaveClass: () => void handleSaveClass(product),
                    isBusy: pendingProductId === id,
                    errorMessage: cardErrors[id] ?? "",
                    statusMessage: cardStatus[id] ?? "",
                  }}
                />
              </div>
            );
          })}
        </div>
      ) : null}
      {totalPages > 1 ? (
        <div className="product-moderation-page__classified-pager">
          <button
            type="button"
            className="app-btn app-btn--secondary"
            disabled={page <= 1 || classifiedQuery.isFetching}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            {PRODUCT_MODERATION_PAGE_UI.CLASSIFIED_PREV}
          </button>
          <p className="product-moderation-page__state">
            {PRODUCT_MODERATION_PAGE_UI.CLASSIFIED_PAGE(page, totalPages, total)}
          </p>
          <button
            type="button"
            className="app-btn app-btn--secondary"
            disabled={page >= totalPages || classifiedQuery.isFetching}
            onClick={() => setPage((current) => current + 1)}
          >
            {PRODUCT_MODERATION_PAGE_UI.CLASSIFIED_NEXT}
          </button>
        </div>
      ) : null}
    </section>
  );
}
