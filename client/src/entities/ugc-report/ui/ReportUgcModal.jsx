import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";

import { PRODUCT_REPORT_TEXT_MAX_CHARS } from "../../product-report/model/constants.js";
import { PRODUCT_REPORT_MODAL_UI } from "../../../shared/config/appUiCopy.js";
import { useScrollLock } from "../../../shared/lib/useScrollLock.js";

import "../../product-report/ui/ReportProductModal.css";

const FORM_ID = "report-ugc-modal-form";

/**
 * @param {{
 *   isOpen: boolean;
 *   title: string;
 *   subtitle?: string;
 *   onSubmit: (reportText: string) => Promise<void>;
 *   onClose: () => void;
 *   onSubmitted: () => void;
 * }} props
 */
export function ReportUgcModal({
  isOpen,
  title,
  subtitle = "",
  onSubmit,
  onClose,
  onSubmitted,
}) {
  const titleId = useId();
  const [reportText, setReportText] = useState("");
  const [phase, setPhase] = useState("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) {
      setReportText("");
      setPhase("idle");
      setError("");
    }
  }, [isOpen]);

  useScrollLock(isOpen);

  const charCount = reportText.length;
  const isOverLimit = charCount > PRODUCT_REPORT_TEXT_MAX_CHARS;
  const isSubmitting = phase === "loading";

  const handleClose = () => {
    if (isSubmitting) {
      return;
    }
    onClose();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isOverLimit || reportText.trim().length === 0) {
      return;
    }
    setPhase("loading");
    setError("");
    try {
      await onSubmit(reportText.trim());
      onSubmitted();
      onClose();
    } catch (submitError) {
      setPhase("idle");
      setError(
        submitError instanceof Error
          ? submitError.message
          : PRODUCT_REPORT_MODAL_UI.SUBMIT,
      );
    }
  };

  if (!isOpen) {
    return null;
  }

  return createPortal(
    <div
      className="report-product-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <button
        type="button"
        className="report-product-modal__backdrop"
        aria-label={PRODUCT_REPORT_MODAL_UI.CANCEL}
        onClick={handleClose}
        disabled={isSubmitting}
      />
      <div className="report-product-modal__card">
        <h2 id={titleId} className="report-product-modal__title">
          {title}
        </h2>
        {subtitle ? (
          <p className="report-product-modal__product-name">{subtitle}</p>
        ) : null}
        <form
          id={FORM_ID}
          className="report-product-modal__form"
          onSubmit={handleSubmit}
        >
          <label className="report-product-modal__label" htmlFor={`${FORM_ID}-text`}>
            {PRODUCT_REPORT_MODAL_UI.LABEL_TEXT}
          </label>
          <textarea
            id={`${FORM_ID}-text`}
            className="report-product-modal__textarea"
            value={reportText}
            onChange={(event) => setReportText(event.target.value)}
            placeholder={PRODUCT_REPORT_MODAL_UI.PLACEHOLDER}
            rows={4}
            disabled={isSubmitting}
          />
          {error ? (
            <p className="report-product-modal__error" role="alert">
              {error}
            </p>
          ) : null}
        </form>
        <div className="report-product-modal__actions">
          <button
            type="button"
            className="app-btn app-btn--secondary report-product-modal__action"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            {PRODUCT_REPORT_MODAL_UI.CANCEL}
          </button>
          <button
            type="submit"
            form={FORM_ID}
            className="app-btn app-btn--primary report-product-modal__action"
            disabled={isSubmitting || reportText.trim().length === 0 || isOverLimit}
          >
            {isSubmitting
              ? PRODUCT_REPORT_MODAL_UI.SUBMIT_LOADING
              : PRODUCT_REPORT_MODAL_UI.SUBMIT}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
