export const INSTALLMENT_VIEW_FILTER_OPTIONS = [
  { value: "purchases", labelKey: "VIEW_FILTER_PURCHASES" },
  { value: "sales", labelKey: "VIEW_FILTER_SALES" },
] as const;

export const INSTALLMENT_VIEW_FILTER_PURCHASES = "purchases";
export const INSTALLMENT_VIEW_FILTER_SALES = "sales";

export const INSTALLMENT_VIEW_SIDE_QUERY = "side";

export type InstallmentViewFilter =
  | typeof INSTALLMENT_VIEW_FILTER_PURCHASES
  | typeof INSTALLMENT_VIEW_FILTER_SALES;

export const normalizeInstallmentViewFilter = (
  raw: string | null | undefined,
): InstallmentViewFilter => {
  if (raw === INSTALLMENT_VIEW_FILTER_SALES) {
    return INSTALLMENT_VIEW_FILTER_SALES;
  }
  return INSTALLMENT_VIEW_FILTER_PURCHASES;
};
