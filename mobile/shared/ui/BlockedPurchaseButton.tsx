import { Text, View } from "react-native";

import { ADD_TO_CART_UI } from "@/shared/config";
import { FIXED_FONT_PROPS } from "@/shared/lib/fixedTypography";
import { PRODUCT_DETAIL_OUT_OF_STOCK_BUTTON_LAYOUT as OOS_BTN } from "@/entities/product/lib/productDetailOutOfStockButtonLayout";
import { useAddToCartButtonStyles } from "@/shared/theme/uploadFieldStyles";
import { SquircleView } from "@/shared/ui/SquircleView";

type BlockedPurchaseButtonProps = {
  label?: string;
  /** `card` — карточка главного экрана, высота как у «В корзину» там же. */
  variant?:
    | "default"
    | "detailDock"
    | "teaser"
    | "installment"
    | "offer"
    | "card"
    | "banner";
};

export const BlockedPurchaseButton = ({
  label = ADD_TO_CART_UI.BLOCKED,
  variant = "default",
}: BlockedPurchaseButtonProps) => {
  const styles = useAddToCartButtonStyles();
  const isDetailDock = variant === "detailDock";
  const isTeaser = variant === "teaser";
  const fixedFontProps = isDetailDock ? FIXED_FONT_PROPS : {};

  if (isTeaser) {
    return (
      <View style={styles.teaserBlockedButton}>
        <Text style={styles.teaserBlockedButtonText} {...fixedFontProps}>
          {label}
        </Text>
      </View>
    );
  }

  if (variant === "banner") {
    return (
      <View
        style={[styles.detailOutOfStockButton, styles.bannerBlockedButton]}
        accessibilityRole="text"
      >
        <Text style={styles.detailOutOfStockButtonText}>{label}</Text>
      </View>
    );
  }

  if (variant === "card") {
    return (
      <SquircleView
        radius={OOS_BTN.borderRadius}
        style={[styles.detailOutOfStockButton, styles.cardBlockedButton]}
        accessibilityRole="text"
      >
        <Text style={[styles.detailOutOfStockButtonText, styles.cardButtonText]}>
          {label}
        </Text>
      </SquircleView>
    );
  }

  if (variant === "installment" || variant === "offer") {
    return (
      <SquircleView radius={OOS_BTN.borderRadius} style={styles.detailOutOfStockButton}>
        <Text style={styles.detailOutOfStockButtonText} {...fixedFontProps}>
          {label}
        </Text>
      </SquircleView>
    );
  }

  if (isDetailDock) {
    return (
      <SquircleView radius={20} style={styles.detailDockOutOfStockButton}>
        <Text style={styles.detailDockOutOfStockButtonText} {...fixedFontProps}>
          {label}
        </Text>
      </SquircleView>
    );
  }

  return (
    <SquircleView radius={OOS_BTN.borderRadius} style={styles.detailOutOfStockButton}>
      <Text style={styles.detailOutOfStockButtonText} {...fixedFontProps}>
        {label}
      </Text>
    </SquircleView>
  );
};
