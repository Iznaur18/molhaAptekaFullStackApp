/** @type {Array<{ value: string; labelKey: string }>} */
export const INSTALLMENT_VIEW_FILTER_OPTIONS = [
  { value: "purchases", labelKey: "VIEW_FILTER_PURCHASES" },
  { value: "sales", labelKey: "VIEW_FILTER_SALES" },
];

export const INSTALLMENT_VIEW_FILTER_PURCHASES = "purchases";
export const INSTALLMENT_VIEW_FILTER_SALES = "sales";

export const INSTALLMENT_VIEW_SIDE_QUERY = "side";

/**
 * @param {string | null | undefined} raw
 */
export function normalizeInstallmentViewFilter(raw) {
  if (raw === INSTALLMENT_VIEW_FILTER_SALES) {
    return INSTALLMENT_VIEW_FILTER_SALES;
  }
  return INSTALLMENT_VIEW_FILTER_PURCHASES;
}
