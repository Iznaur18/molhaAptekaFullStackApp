import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useCallback, useRef, useState } from "react";
import {
  Dimensions,
  Modal,
  Pressable,
  Text,
  View,
  type LayoutRectangle,
} from "react-native";

import { PRODUCT_CARD_UI, SELLER_SHELF_UI } from "@/shared/config";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import { createThemedStyles } from "@/shared/theme/createThemedStyles";

type MyProductCompactCardOverflowMenuProps = {
  showCopy: boolean;
  showAssignToShelf?: boolean;
  showDelete?: boolean;
  isDeletePending?: boolean;
  hasOpenSales?: boolean;
  disabled?: boolean;
  onCopyProduct?: () => void;
  onAssignToShelf?: () => void;
  onDeleteProduct?: () => void;
};

const MENU_GAP_PX = 6;
const MENU_MIN_WIDTH = 168;
const SCREEN_EDGE_PAD = 8;

/** Паритет web `MyProductCompactCardOverflowMenu` — одна кнопка ⋯. */
export const MyProductCompactCardOverflowMenu = ({
  showCopy,
  showAssignToShelf = false,
  showDelete = false,
  isDeletePending = false,
  hasOpenSales = false,
  disabled = false,
  onCopyProduct,
  onAssignToShelf,
  onDeleteProduct,
}: MyProductCompactCardOverflowMenuProps) => {
  const styles = useStyles();
  const theme = useAppTheme();
  const anchorRef = useRef<View>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [anchor, setAnchor] = useState<LayoutRectangle | null>(null);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
    setIsDeleteConfirmOpen(false);
  }, []);

  if (!showCopy && !showDelete && !showAssignToShelf) {
    return null;
  }

  const deleteLocked = hasOpenSales === true;
  const actionsDisabled = disabled || isDeletePending;

  const openMenu = () => {
    if (actionsDisabled) {
      return;
    }
    if (isOpen) {
      closeMenu();
      return;
    }
    anchorRef.current?.measureInWindow((x, y, width, height) => {
      setAnchor({ x, y, width, height });
      setIsOpen(true);
      setIsDeleteConfirmOpen(false);
    });
  };

  const windowWidth = Dimensions.get("window").width;
  const menuWidth = MENU_MIN_WIDTH;
  const preferredLeft = anchor ? anchor.x + anchor.width - menuWidth : SCREEN_EDGE_PAD;
  const menuLeft = Math.min(
    Math.max(SCREEN_EDGE_PAD, preferredLeft),
    Math.max(SCREEN_EDGE_PAD, windowWidth - menuWidth - SCREEN_EDGE_PAD),
  );
  const menuTop = anchor ? anchor.y + anchor.height + MENU_GAP_PX : 0;

  return (
    <View ref={anchorRef} collapsable={false} style={styles.more}>
      <Pressable
        style={[styles.moreBtn, actionsDisabled ? styles.disabled : null]}
        accessibilityRole="button"
        accessibilityLabel={PRODUCT_CARD_UI.MORE_ACTIONS_ARIA}
        accessibilityState={{ expanded: isOpen, disabled: actionsDisabled }}
        disabled={actionsDisabled}
        onPress={openMenu}
      >
        <MaterialIcons name="more-vert" size={18} color={theme.colors.text} />
      </Pressable>

      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        onRequestClose={closeMenu}
      >
        <Pressable style={styles.backdrop} onPress={closeMenu}>
          {anchor ? (
            <Pressable
              style={[
                styles.menu,
                { top: menuTop, left: menuLeft, minWidth: menuWidth },
              ]}
              onPress={() => {}}
              accessibilityRole="menu"
              accessibilityLabel={PRODUCT_CARD_UI.MORE_ACTIONS_ARIA}
            >
              {isDeletePending ? (
                <Text style={styles.hint} accessibilityRole="summary">
                  {PRODUCT_CARD_UI.DELETE_PRODUCT_PENDING}
                </Text>
              ) : isDeleteConfirmOpen ? (
                <View
                  style={styles.confirm}
                  accessibilityLabel={PRODUCT_CARD_UI.DELETE_CONFIRM_QUESTION}
                >
                  <Text style={styles.hint}>
                    {PRODUCT_CARD_UI.DELETE_CONFIRM_QUESTION}
                  </Text>
                  <View style={styles.confirmActions}>
                    <Pressable
                      style={styles.confirmCancel}
                      onPress={() => setIsDeleteConfirmOpen(false)}
                    >
                      <Text style={styles.confirmCancelText}>
                        {PRODUCT_CARD_UI.DELETE_CONFIRM_CANCEL}
                      </Text>
                    </Pressable>
                    <Pressable
                      style={styles.confirmYes}
                      onPress={() => {
                        closeMenu();
                        onDeleteProduct?.();
                      }}
                    >
                      <Text style={styles.confirmYesText}>
                        {PRODUCT_CARD_UI.DELETE_CONFIRM_YES}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <>
                  {showAssignToShelf ? (
                    <Pressable
                      style={styles.menuItem}
                      accessibilityRole="menuitem"
                      onPress={() => {
                        closeMenu();
                        onAssignToShelf?.();
                      }}
                    >
                      <Text style={styles.menuItemText}>
                        {SELLER_SHELF_UI.ASSIGN_PRODUCT_MENU}
                      </Text>
                    </Pressable>
                  ) : null}
                  {showCopy ? (
                    <Pressable
                      style={styles.menuItem}
                      accessibilityRole="menuitem"
                      onPress={() => {
                        closeMenu();
                        onCopyProduct?.();
                      }}
                    >
                      <Text style={styles.menuItemText}>
                        {PRODUCT_CARD_UI.COPY_PRODUCT}
                      </Text>
                    </Pressable>
                  ) : null}
                  {showDelete ? (
                    <>
                      <Pressable
                        style={styles.menuItem}
                        accessibilityRole="menuitem"
                        disabled={deleteLocked}
                        onPress={() => {
                          if (deleteLocked || actionsDisabled) {
                            return;
                          }
                          setIsDeleteConfirmOpen(true);
                        }}
                      >
                        <Text
                          style={[
                            styles.menuItemText,
                            styles.menuItemDanger,
                            deleteLocked ? styles.disabled : null,
                          ]}
                        >
                          {PRODUCT_CARD_UI.DELETE_PRODUCT_MENU}
                        </Text>
                      </Pressable>
                      {deleteLocked ? (
                        <Text style={styles.hint}>
                          {PRODUCT_CARD_UI.OPEN_SALES_LOCKED_HINT}
                        </Text>
                      ) : null}
                    </>
                  ) : null}
                </>
              )}
            </Pressable>
          ) : null}
        </Pressable>
      </Modal>
    </View>
  );
};

const useStyles = createThemedStyles((theme) => ({
  more: {
    width: 33,
    height: 33,
    flexGrow: 0,
    flexShrink: 0,
    alignSelf: "center",
  },
  moreBtn: {
    width: 33,
    height: 33,
    minHeight: 33,
    maxHeight: 33,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: {
    opacity: 0.55,
  },
  backdrop: {
    flex: 1,
    backgroundColor: "transparent",
  },
  menu: {
    position: "absolute",
    zIndex: 20,
    maxWidth: 260,
    padding: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  menuItem: {
    width: "100%",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  menuItemText: {
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 16,
    color: theme.colors.text,
    textAlign: "left",
  },
  menuItemDanger: {
    color: theme.colors.danger,
  },
  hint: {
    marginTop: 6,
    marginHorizontal: 4,
    marginBottom: 4,
    fontSize: 12,
    lineHeight: 16,
    color: theme.colors.textMuted,
  },
  confirm: {
    alignItems: "center",
    gap: 8,
    padding: 4,
  },
  confirmActions: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    width: "100%",
  },
  confirmCancel: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  confirmCancelText: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.text,
  },
  confirmYes: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: theme.colors.danger,
  },
  confirmYesText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#fff",
  },
}));
