import { Pressable, Text, View } from "react-native";

import { isProductPromoteButtonDisabled } from "@/entities/product/lib/isProductPromoteButtonDisabled";
import { MyProductCompactCardOverflowMenu } from "@/entities/product/ui/MyProductCompactCardOverflowMenu";
import { PRODUCT_CARD_UI } from "@/shared/config";
import { useProductCardSellerToolbarStyles } from "@/shared/theme/catalogProductStyles";

type ProductCardSellerToolbarProps = {
  onPromote?: () => void;
  onEdit?: () => void;
  onCopy?: () => void;
  onAssignToShelf?: () => void;
  onDeleteProduct?: () => void;
  canEdit?: boolean;
  hasOpenSales?: boolean;
  isDeletePending?: boolean;
  isAvailabilityTogglePending?: boolean;
  isAuctionTogglePending?: boolean;
  variant?: "default" | "compact";
};

export const ProductCardSellerToolbar = ({
  onPromote,
  onEdit,
  onCopy,
  onAssignToShelf,
  onDeleteProduct,
  canEdit = true,
  hasOpenSales = false,
  isDeletePending = false,
  isAvailabilityTogglePending = false,
  isAuctionTogglePending = false,
  variant = "default",
}: ProductCardSellerToolbarProps) => {
  const styles = useProductCardSellerToolbarStyles();
  const promoteDisabled = isProductPromoteButtonDisabled({
    isDeletePending,
    isAvailabilityTogglePending,
    isAuctionTogglePending,
  });
  const showPromote = typeof onPromote === "function";
  const showEdit = typeof onEdit === "function" && canEdit;
  const showCopy = typeof onCopy === "function";
  const showAssignToShelf = typeof onAssignToShelf === "function";
  const showDelete = typeof onDeleteProduct === "function";
  const showMore = showCopy || showAssignToShelf || showDelete;

  if (!showPromote && !showEdit && !showMore) {
    return null;
  }

  return (
    <View
      style={[styles.toolbar, isCompact(variant) && styles.toolbarCompact]}
      accessibilityLabel={PRODUCT_CARD_UI.FOOTER_ACTIONS_ARIA}
    >
      {showPromote ? (
        <Pressable
          style={[
            styles.promoteButton,
            isCompact(variant) && styles.promoteButtonCompact,
            promoteDisabled && styles.buttonDisabled,
          ]}
          disabled={promoteDisabled}
          onPress={onPromote}
        >
          <Text style={styles.promoteButtonText} numberOfLines={1}>
            {PRODUCT_CARD_UI.PROMOTION_BUTTON}
          </Text>
        </Pressable>
      ) : null}
      {showEdit ? (
        <Pressable
          style={[
            styles.editButton,
            isCompact(variant) && styles.editButtonCompact,
            isDeletePending && styles.buttonDisabled,
          ]}
          disabled={isDeletePending}
          onPress={onEdit}
        >
          <Text style={styles.editButtonText} numberOfLines={1}>
            {PRODUCT_CARD_UI.EDIT_PRODUCT}
          </Text>
        </Pressable>
      ) : null}
      {showMore ? (
        <MyProductCompactCardOverflowMenu
          showCopy={showCopy}
          showAssignToShelf={showAssignToShelf}
          showDelete={showDelete}
          isDeletePending={isDeletePending}
          hasOpenSales={hasOpenSales}
          disabled={isDeletePending}
          onCopyProduct={onCopy}
          onAssignToShelf={onAssignToShelf}
          onDeleteProduct={onDeleteProduct}
        />
      ) : null}
    </View>
  );
};

const isCompact = (variant: "default" | "compact") => variant === "compact";
