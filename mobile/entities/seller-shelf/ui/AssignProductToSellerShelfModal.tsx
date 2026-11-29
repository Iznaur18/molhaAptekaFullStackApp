import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { assignProductToSellerShelf } from "@/entities/seller-shelf/api/sellerShelfApi";
import { requestSellerShelvesPanelExpand } from "@/entities/seller-shelf/lib/sellerShelvesPanelEvents";
import { sellerShelfQueryKeys } from "@/entities/seller-shelf/model/sellerShelfQueryKeys";
import { myProductsQueryKeys } from "@/shared/api";
import { SELLER_SHELF_UI } from "@/shared/config";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import { createThemedStyles } from "@/shared/theme/createThemedStyles";

type AssignProductToSellerShelfModalProps = {
  product: (Record<string, unknown> & { _id: string }) | null;
  onClose: () => void;
  onSuccess?: (message: string) => void;
  onError?: (message: string) => void;
};

/** Паритет web: scrim fade 280ms, sheet slide отдельно. */
const ENTER_MS = 280;
const EXIT_MS = 220;
const ENTER_EASE = Easing.bezier(0.215, 0.61, 0.355, 1);
const EXIT_EASE = Easing.bezier(0.55, 0.055, 0.675, 1);

const useStyles = createThemedStyles((theme) => ({
  root: {
    flex: 1,
    justifyContent: "flex-end",
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
  },
  dismiss: {
    ...StyleSheet.absoluteFillObject,
  },
  panel: {
    maxHeight: "72%",
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    backgroundColor: theme.colors.surface,
    paddingTop: 16,
    paddingHorizontal: 16,
    gap: 12,
  },
  title: {
    fontSize: 17,
    fontWeight: "700",
    color: theme.colors.text,
  },
  state: {
    fontSize: 14,
    color: theme.colors.textMuted,
  },
  stateError: { color: theme.colors.danger },
  item: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceMuted,
  },
  itemCurrent: {
    borderColor: theme.colors.action,
    backgroundColor: theme.colors.actionSurface,
  },
  itemName: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    fontWeight: "600",
    color: theme.colors.text,
  },
  itemMeta: {
    flexShrink: 0,
    fontSize: 13,
    color: theme.colors.textMuted,
  },
  closeBtn: {
    marginTop: 4,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: "#fff",
  },
  closeText: {
    fontWeight: "600",
    color: "#111",
  },
}));

/** Паритет web `AssignProductToSellerShelfModal`. */
export const AssignProductToSellerShelfModal = ({
  product,
  onClose,
  onSuccess,
  onError,
}: AssignProductToSellerShelfModalProps) => {
  const styles = useStyles();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const isOpen = Boolean(product);
  const [pendingShelfId, setPendingShelfId] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const progress = useSharedValue(0);
  const slideDistance = Dimensions.get("window").height * 0.5;

  useEffect(() => {
    if (isOpen) {
      setModalVisible(true);
      progress.value = withTiming(1, { duration: ENTER_MS, easing: ENTER_EASE });
      return;
    }
    if (!modalVisible) {
      return;
    }
    progress.value = withTiming(
      0,
      { duration: EXIT_MS, easing: EXIT_EASE },
      (finished) => {
        if (finished) {
          runOnJS(setModalVisible)(false);
        }
      },
    );
  }, [isOpen, modalVisible, progress]);

  const scrimStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.value) * slideDistance }],
  }));

  const shelvesQuery = useQuery({
    queryKey: sellerShelfQueryKeys.mine(),
    queryFn: async () => {
      const { fetchMySellerShelves } =
        await import("@/entities/seller-shelf/api/sellerShelfApi");
      return fetchMySellerShelves();
    },
    enabled: isOpen,
  });

  const shelves = shelvesQuery.data?.shelves ?? [];
  const currentShelfId =
    product?.sellerShelfId != null ? String(product.sellerShelfId) : "";
  const productId = product?._id != null ? String(product._id) : "";

  useEffect(() => {
    if (!isOpen || shelvesQuery.isLoading || shelvesQuery.isError) {
      return;
    }
    if (shelves.length > 0) {
      return;
    }
    requestSellerShelvesPanelExpand();
    onSuccess?.(SELLER_SHELF_UI.EMPTY);
    onClose();
  }, [
    isOpen,
    onClose,
    onSuccess,
    shelves.length,
    shelvesQuery.isError,
    shelvesQuery.isLoading,
  ]);

  const assignMutation = useMutation({
    mutationFn: (shelfId: string) => assignProductToSellerShelf(shelfId, productId),
    onMutate: (shelfId) => {
      setPendingShelfId(shelfId);
    },
    onSuccess: (_data, shelfId) => {
      void queryClient.invalidateQueries({ queryKey: sellerShelfQueryKeys.mine() });
      void queryClient.invalidateQueries({ queryKey: myProductsQueryKeys.all });
      const shelfName =
        shelves.find((shelf) => String(shelf._id) === String(shelfId))?.name ?? "";
      onSuccess?.(SELLER_SHELF_UI.ASSIGN_PRODUCT_SUCCESS(shelfName));
      onClose();
    },
    onError: (error) => {
      onError?.(
        error instanceof Error ? error.message : SELLER_SHELF_UI.ASSIGN_PRODUCT_ERROR,
      );
    },
    onSettled: () => {
      setPendingShelfId(null);
    },
  });

  const handlePickShelf = (shelfId: string) => {
    if (!productId || assignMutation.isPending) {
      return;
    }
    if (String(shelfId) === currentShelfId) {
      onClose();
      return;
    }
    assignMutation.mutate(String(shelfId));
  };

  return (
    <Modal
      visible={modalVisible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        {/* Затемнение только fade — не едет вместе с шитом. */}
        <Animated.View style={[styles.scrim, scrimStyle]} pointerEvents="none" />
        <Pressable
          style={styles.dismiss}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={SELLER_SHELF_UI.ASSIGN_CANCEL}
        />
        <Animated.View
          style={[
            styles.panel,
            panelStyle,
            { paddingBottom: Math.max(insets.bottom, 20) },
          ]}
        >
          <Text style={styles.title}>{SELLER_SHELF_UI.ASSIGN_PRODUCT_MODAL_TITLE}</Text>

          {shelvesQuery.isLoading ? (
            <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
              <ActivityIndicator color={theme.colors.action} />
              <Text style={styles.state}>{SELLER_SHELF_UI.LOADING}</Text>
            </View>
          ) : null}

          {shelvesQuery.isError ? (
            <Text style={[styles.state, styles.stateError]} accessibilityRole="alert">
              {shelvesQuery.error instanceof Error
                ? shelvesQuery.error.message
                : SELLER_SHELF_UI.LOAD_ERROR}
            </Text>
          ) : null}

          {!shelvesQuery.isLoading && shelves.length === 0 ? (
            <Text style={styles.state}>{SELLER_SHELF_UI.EMPTY}</Text>
          ) : null}

          {shelves.length > 0 ? (
            <ScrollView contentContainerStyle={{ gap: 8 }}>
              {shelves.map((shelf) => {
                const shelfId = String(shelf._id);
                const isCurrent = shelfId === currentShelfId;
                const isPending = pendingShelfId === shelfId;
                return (
                  <Pressable
                    key={shelfId}
                    style={[styles.item, isCurrent ? styles.itemCurrent : null]}
                    disabled={assignMutation.isPending}
                    onPress={() => handlePickShelf(shelfId)}
                  >
                    <Text style={styles.itemName} numberOfLines={1}>
                      {shelf.name}
                    </Text>
                    <Text style={styles.itemMeta}>
                      {isPending
                        ? SELLER_SHELF_UI.ASSIGN_PRODUCT_PENDING
                        : isCurrent
                          ? SELLER_SHELF_UI.ASSIGN_PRODUCT_CURRENT
                          : SELLER_SHELF_UI.PRODUCT_COUNT(shelf.productCount)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}

          <Pressable style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeText}>{SELLER_SHELF_UI.ASSIGN_CANCEL}</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
};
