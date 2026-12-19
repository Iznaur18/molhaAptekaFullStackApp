import { useState } from "react";

import { formatIsoDateTime } from "../../../shared/lib/formatIsoDateTime.js";
import {
  UGC_REPORT_RESOLUTION_DISMISS,
  UGC_REPORT_RESOLUTION_HIDE,
} from "@molha/api-contract";
import { resolveUgcReports } from "../api/ugcReportApi.js";
import { PRODUCT_REPORTS_PAGE_UI } from "../../../shared/config/appUiCopy.js";

import "../../product-report/ui/ProductReportGroupCard.css";

/**
 * @param {{
 *   group: {
 *     targetType: string;
 *     targetId: string;
 *     targetPreview?: string;
 *     seedReportId?: string | null;
 *     reportCount: number;
 *     reports: Array<{
 *       _id: string;
 *       reportText: string;
 *       createdAt?: string;
 *       reporter?: { _id?: string; userName?: string } | null;
 *     }>;
 *   };
 *   onResolved: () => void;
 *   onOpenUser?: (userId: string) => void;
 * }} props
 */
export function UgcReportGroupCard({ group, onResolved, onOpenUser }) {
  const [staffNote, setStaffNote] = useState("");
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  const hideLabel =
    group.targetType === "user"
      ? PRODUCT_REPORTS_PAGE_UI.ACTION_CLOSE_USER
      : group.targetType === "question"
        ? PRODUCT_REPORTS_PAGE_UI.ACTION_HIDE_QUESTION
        : PRODUCT_REPORTS_PAGE_UI.ACTION_HIDE_REVIEW;

  const handleResolve = async (resolution) => {
    const note = staffNote.trim();
    if (note.length === 0) {
      setError("Укажите комментарий staff");
      return;
    }
    if (!group.seedReportId) {
      setError("Жалоба не найдена");
      return;
    }
    setError("");
    setIsBusy(true);
    try {
      await resolveUgcReports(group.seedReportId, { resolution, staffNote: note });
      onResolved();
    } catch (resolveError) {
      setError(resolveError instanceof Error ? resolveError.message : "Ошибка");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <article className="product-report-group-card product-report-group-card--compact">
      <header className="product-report-group-card__header">
        <h3 className="product-report-group-card__title">
          {group.targetPreview || group.targetId}
        </h3>
        <span className="product-report-group-card__count">
          {PRODUCT_REPORTS_PAGE_UI.REPORTS_COUNT_LABEL(group.reportCount)}
        </span>
      </header>
      <ul className="product-report-group-card__reports" role="list">
        {group.reports.map((report) => {
          const reporterName =
            report.reporter?.userName?.trim() || report.reporter?._id || "";
          return (
            <li key={report._id} className="product-report-group-card__report">
              <p className="product-report-group-card__report-meta">
                {PRODUCT_REPORTS_PAGE_UI.REPORT_ITEM_META(
                  reporterName,
                  formatIsoDateTime(report.createdAt),
                )}
                {report.reporter?._id && onOpenUser ? (
                  <button
                    type="button"
                    className="product-report-group-card__reporter-link"
                    onClick={() => onOpenUser(String(report.reporter._id))}
                  >
                    {PRODUCT_REPORTS_PAGE_UI.OPEN_REPORTER}
                  </button>
                ) : null}
              </p>
              <p className="product-report-group-card__report-text">
                {report.reportText}
              </p>
            </li>
          );
        })}
      </ul>
      <label className="product-report-group-card__staff-label">
        {PRODUCT_REPORTS_PAGE_UI.STAFF_NOTE_LABEL}
        <textarea
          className="product-report-group-card__staff-note"
          value={staffNote}
          onChange={(event) => setStaffNote(event.target.value)}
          placeholder={PRODUCT_REPORTS_PAGE_UI.STAFF_NOTE_PLACEHOLDER}
          rows={2}
          disabled={isBusy}
        />
      </label>
      {error ? (
        <p className="product-report-group-card__error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="product-report-group-card__actions">
        <button
          type="button"
          className="app-btn app-btn--secondary"
          disabled={isBusy}
          onClick={() => void handleResolve(UGC_REPORT_RESOLUTION_DISMISS)}
        >
          {isBusy
            ? PRODUCT_REPORTS_PAGE_UI.ACTION_PENDING
            : PRODUCT_REPORTS_PAGE_UI.ACTION_DISMISS}
        </button>
        <button
          type="button"
          className="app-btn app-btn--outline"
          disabled={isBusy}
          onClick={() => void handleResolve(UGC_REPORT_RESOLUTION_HIDE)}
        >
          {hideLabel}
        </button>
      </div>
    </article>
  );
}
