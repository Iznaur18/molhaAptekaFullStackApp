import { useEffect, useState } from "react";

import {
  PRODUCT_CARD_UI,
  PRODUCT_MODERATION_PAGE_UI,
} from "../../../shared/config/appUiCopy.js";

import "./ProductModerationDetailsFooter.css";

/**
 * @param {{
 *   rejectComment: string;
 *   onRejectCommentChange: (value: string) => void;
 *   onApprove: () => void;
 *   onReject: () => void;
 *   onDelete?: () => void | Promise<void>;
 *   canDelete?: boolean;
 *   hasOpenSales?: boolean;
 *   isBusy?: boolean;
 *   errorMessage?: string;
 *   fulfillmentClass?: string;
 *   onFulfillmentClassChange?: (value: string) => void;
 *   onSaveClass?: () => void;
 *   statusMessage?: string;
 * }} props
 */
export function ProductModerationDetailsFooter({
  rejectComment,
  onRejectCommentChange,
  onApprove,
  onReject,
  onDelete,
  canDelete = false,
  hasOpenSales = false,
  isBusy = false,
  errorMessage = "",
  fulfillmentClass = "unknown",
  onFulfillmentClassChange,
  onSaveClass,
  statusMessage = "",
}) {
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const isClassifyOnly = typeof onSaveClass === "function";

  useEffect(() => {
    setIsDeleteConfirmOpen(false);
  }, [onDelete]);

  return (
    <div className="product-moderation-details-footer">
      {errorMessage ? (
        <p className="product-moderation-details-footer__error" role="alert">
          {errorMessage}
        </p>
      ) : null}
      {statusMessage ? (
        <p className="product-moderation-details-footer__status">{statusMessage}</p>
      ) : null}
      {typeof onFulfillmentClassChange === "function" ? (
        <label className="product-moderation-details-footer__reject-label">
          {PRODUCT_MODERATION_PAGE_UI.FULFILLMENT_CLASS_LABEL}
          <select
            className="product-moderation-details-footer__reject-input"
            value={fulfillmentClass}
            disabled={isBusy || isDeleteConfirmOpen}
            onChange={(event) => onFulfillmentClassChange(event.target.value)}
          >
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
      ) : null}
      {isClassifyOnly ? (
        <div className="product-moderation-details-footer__actions">
          <button
            type="button"
            className="app-btn app-btn--success product-moderation-details-footer__btn--wide"
            disabled={isBusy}
            onClick={onSaveClass}
          >
            {isBusy
              ? PRODUCT_MODERATION_PAGE_UI.ACTION_PENDING
              : PRODUCT_MODERATION_PAGE_UI.SAVE_FULFILLMENT_CLASS}
          </button>
        </div>
      ) : (
        <>
          <label className="product-moderation-details-footer__reject-label">
            {PRODUCT_MODERATION_PAGE_UI.REJECT_COMMENT_LABEL}
            <textarea
              className="product-moderation-details-footer__reject-input"
              rows={2}
              value={rejectComment}
              disabled={isBusy || isDeleteConfirmOpen}
              placeholder={PRODUCT_MODERATION_PAGE_UI.REJECT_COMMENT_PLACEHOLDER}
              onChange={(event) => onRejectCommentChange(event.target.value)}
            />
          </label>
          <div className="product-moderation-details-footer__actions">
            {canDelete && typeof onDelete === "function" ? (
              hasOpenSales ? (
                <p className="product-moderation-details-footer__open-sales-hint">
                  {PRODUCT_CARD_UI.OPEN_SALES_LOCKED_HINT}
                </p>
              ) : isDeleteConfirmOpen ? (
                <>
                  <p className="product-moderation-details-footer__delete-confirm-question">
                    {PRODUCT_CARD_UI.DELETE_CONFIRM_QUESTION}
                  </p>
                  <button
                    type="button"
                    className="app-btn app-btn--danger"
                    disabled={isBusy}
                    onClick={() => {
                      setIsDeleteConfirmOpen(false);
                      void onDelete();
                    }}
                  >
                    {PRODUCT_CARD_UI.DELETE_CONFIRM_YES}
                  </button>
                  <button
                    type="button"
                    className="app-btn app-btn--secondary"
                    disabled={isBusy}
                    onClick={() => setIsDeleteConfirmOpen(false)}
                  >
                    {PRODUCT_CARD_UI.DELETE_CONFIRM_CANCEL}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="app-btn app-btn--danger"
                  disabled={isBusy}
                  onClick={() => setIsDeleteConfirmOpen(true)}
                >
                  {PRODUCT_CARD_UI.DELETE_PRODUCT}
                </button>
              )
            ) : null}
            <button
              type="button"
              className="app-btn app-btn--outline"
              disabled={isBusy || isDeleteConfirmOpen}
              onClick={onReject}
            >
              {PRODUCT_MODERATION_PAGE_UI.REJECT}
            </button>
            <button
              type="button"
              className={[
                "app-btn app-btn--success",
                canDelete ? "product-moderation-details-footer__btn--wide" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              disabled={isBusy || isDeleteConfirmOpen}
              onClick={onApprove}
            >
              {isBusy
                ? PRODUCT_MODERATION_PAGE_UI.ACTION_PENDING
                : PRODUCT_MODERATION_PAGE_UI.APPROVE}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
