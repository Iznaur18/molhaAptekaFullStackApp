import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo } from "react";
import { View } from "react-native";

import {
  INSTALLMENT_VIEW_FILTER_PURCHASES,
  INSTALLMENT_VIEW_FILTER_SALES,
  INSTALLMENT_VIEW_SIDE_QUERY,
  normalizeInstallmentViewFilter,
  type InstallmentViewFilter,
} from "@/entities/installment/model/installmentViewFilters";
import { InstallmentPaymentsPage } from "@/features/installment-payments-page/ui/InstallmentPaymentsPage";
import { InstallmentSalesPage } from "@/features/installment-sales-page/ui/InstallmentSalesPage";
import { InstallmentPageToolbar } from "@/features/installment-page/ui/InstallmentPageToolbar";

export const InstallmentPage = () => {
  const router = useRouter();
  const params = useLocalSearchParams<{ side?: string | string[] }>();
  const rawSide = Array.isArray(params.side) ? params.side[0] : params.side;
  const viewFilter = useMemo(() => normalizeInstallmentViewFilter(rawSide), [rawSide]);

  const setViewFilter = useCallback(
    (value: InstallmentViewFilter) => {
      const next = normalizeInstallmentViewFilter(value);
      if (next === INSTALLMENT_VIEW_FILTER_PURCHASES) {
        router.replace("/hub/installment" as never);
        return;
      }
      router.replace({
        pathname: "/hub/installment",
        params: { [INSTALLMENT_VIEW_SIDE_QUERY]: next },
      } as never);
    },
    [router],
  );

  const toolbar = (
    <InstallmentPageToolbar
      viewFilter={viewFilter}
      onViewFilterChange={(value) => {
        setViewFilter(normalizeInstallmentViewFilter(value));
      }}
    />
  );

  return (
    <View style={{ flex: 1 }}>
      {viewFilter === INSTALLMENT_VIEW_FILTER_SALES ? (
        <InstallmentSalesPage activeSectionId="installment" leadingSlot={toolbar} />
      ) : (
        <InstallmentPaymentsPage activeSectionId="installment" leadingSlot={toolbar} />
      )}
    </View>
  );
};
