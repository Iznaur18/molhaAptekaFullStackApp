import { Pressable, Text, View } from "react-native";

import { INSTALLMENT_VIEW_FILTER_OPTIONS } from "@/entities/installment/model/installmentViewFilters";
import { INSTALLMENT_UI } from "@/shared/config";
import { useAuctionPageStyles } from "@/shared/theme/auctionPageStyles";

type InstallmentPageToolbarProps = {
  viewFilter: string;
  onViewFilterChange: (value: string) => void;
};

export const InstallmentPageToolbar = ({
  viewFilter,
  onViewFilterChange,
}: InstallmentPageToolbarProps) => {
  const styles = useAuctionPageStyles();

  return (
    <View
      style={styles.viewSwitch}
      accessibilityRole="tablist"
      accessibilityLabel={INSTALLMENT_UI.VIEW_FILTER_LABEL}
    >
      {INSTALLMENT_VIEW_FILTER_OPTIONS.map((option) => {
        const isActive = viewFilter === option.value;
        const label =
          option.labelKey === "VIEW_FILTER_SALES"
            ? INSTALLMENT_UI.VIEW_FILTER_SALES
            : INSTALLMENT_UI.VIEW_FILTER_PURCHASES;

        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            style={[styles.viewSwitchTab, isActive ? styles.viewSwitchTabActive : null]}
            onPress={() => onViewFilterChange(option.value)}
          >
            <Text
              style={[
                styles.viewSwitchTabText,
                isActive ? styles.viewSwitchTabTextActive : null,
              ]}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};
