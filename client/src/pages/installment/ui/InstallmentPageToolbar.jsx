import { INSTALLMENT_UI } from "../../../shared/config/appUiCopy.js";
import { INSTALLMENT_VIEW_FILTER_OPTIONS } from "../../../entities/installment/model/installmentViewFilters.js";

/**
 * @param {{
 *   viewFilter: string;
 *   onViewFilterChange: (value: string) => void;
 * }} props
 */
export function InstallmentPageToolbar({ viewFilter, onViewFilterChange }) {
  return (
    <div
      className="installment-hub__chips"
      role="tablist"
      aria-label={INSTALLMENT_UI.VIEW_FILTER_LABEL}
    >
      {INSTALLMENT_VIEW_FILTER_OPTIONS.map((option) => {
        const isActive = viewFilter === option.value;

        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            className={[
              "installment-hub__chip",
              isActive ? "installment-hub__chip_active" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-selected={isActive}
            onClick={() => onViewFilterChange(option.value)}
          >
            {INSTALLMENT_UI[option.labelKey]}
          </button>
        );
      })}
    </div>
  );
}
