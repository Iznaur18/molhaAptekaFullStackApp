import { useCallback, useEffect, useMemo } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";

import {
  INSTALLMENT_VIEW_FILTER_PURCHASES,
  INSTALLMENT_VIEW_FILTER_SALES,
  INSTALLMENT_VIEW_SIDE_QUERY,
  normalizeInstallmentViewFilter,
} from "../../../entities/installment/model/installmentViewFilters.js";
import { mainViewToPathname } from "../../../shared/lib/homeMainViewPaths.js";
import { InstallmentPaymentsPage } from "../../installment-payments/ui/InstallmentPaymentsPage.jsx";
import { InstallmentSalesPage } from "../../installment-sales/ui/InstallmentSalesPage.jsx";
import { InstallmentPageToolbar } from "./InstallmentPageToolbar.jsx";

import "./InstallmentPage.css";

/**
 * @param {{
 *   isAuthorized?: boolean;
 *   onRequestLogin?: () => void;
 *   onCounterpartyClick?: (userId: string) => void;
 *   onProductClick?: (productId: string) => void;
 *   onQueueChanged?: () => void;
 * }} props
 */
export function InstallmentPage({
  isAuthorized = false,
  onRequestLogin,
  onCounterpartyClick,
  onProductClick,
  onQueueChanged,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const viewFilter = useMemo(
    () => normalizeInstallmentViewFilter(searchParams.get(INSTALLMENT_VIEW_SIDE_QUERY)),
    [searchParams],
  );

  useEffect(() => {
    const legacyPath = location.pathname;
    if (legacyPath === "/installment-payments") {
      navigate(
        {
          pathname: mainViewToPathname("installment"),
          search: `?${INSTALLMENT_VIEW_SIDE_QUERY}=${INSTALLMENT_VIEW_FILTER_PURCHASES}`,
        },
        { replace: true },
      );
      return;
    }
    if (legacyPath === "/installment-sales") {
      navigate(
        {
          pathname: mainViewToPathname("installment"),
          search: `?${INSTALLMENT_VIEW_SIDE_QUERY}=${INSTALLMENT_VIEW_FILTER_SALES}`,
        },
        { replace: true },
      );
    }
  }, [location.pathname, navigate]);

  const handleViewFilterChange = useCallback(
    (value) => {
      const next = normalizeInstallmentViewFilter(value);
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          if (next === INSTALLMENT_VIEW_FILTER_PURCHASES) {
            params.delete(INSTALLMENT_VIEW_SIDE_QUERY);
          } else {
            params.set(INSTALLMENT_VIEW_SIDE_QUERY, next);
          }
          return params;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const panelProps = {
    isAuthorized,
    onRequestLogin,
    onCounterpartyClick,
    onProductClick,
    onQueueChanged,
  };

  return (
    <div className="installment-hub">
      <InstallmentPageToolbar
        viewFilter={viewFilter}
        onViewFilterChange={handleViewFilterChange}
      />
      {viewFilter === INSTALLMENT_VIEW_FILTER_SALES ? (
        <InstallmentSalesPage {...panelProps} />
      ) : (
        <InstallmentPaymentsPage {...panelProps} />
      )}
    </div>
  );
}
