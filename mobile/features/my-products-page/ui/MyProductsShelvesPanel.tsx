import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import {
  SELLER_SHELF_MAX_PER_SELLER,
  SELLER_SHELF_NAME_MAX_CHARS,
} from "@molha/api-contract";

import {
  createSellerShelf,
  deleteSellerShelf,
  patchSellerShelf,
  reorderSellerShelves,
} from "@/entities/seller-shelf/api/sellerShelfApi";
import { subscribeSellerShelvesPanelExpand } from "@/entities/seller-shelf/lib/sellerShelvesPanelEvents";
import { sellerShelfQueryKeys } from "@/entities/seller-shelf/model/sellerShelfQueryKeys";
import { SELLER_SHELF_UI } from "@/shared/config";
import { COMMERCE_CARD_FOLD_LAYOUT as FOLD } from "@/shared/lib/commerceCardFoldLayout";
import { MY_PRODUCTS_PAGE_LAYOUT as L } from "@/shared/lib/guestProfileLayout";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import { createThemedStyles } from "@/shared/theme/createThemedStyles";
import { CommerceCardFoldPanel } from "@/shared/ui/CommerceCardFoldPanel";
import { ProductModalShell } from "@/shared/ui/ProductModalShell";

const useStyles = createThemedStyles((theme) => ({
  root: {
    gap: 0,
    overflow: "hidden",
    borderRadius: L.shelvesRadius,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  toggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: L.shelvesToggleGap,
    paddingVertical: L.shelvesPaddingY,
    paddingHorizontal: 16,
  },
  toggleMain: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "nowrap",
    alignItems: "baseline",
    gap: 10,
    minWidth: 0,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text,
    flexShrink: 0,
  },
  collapsedCount: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.textMuted,
  },
  toggleAction: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.action,
  },
  foldInner: {
    gap: 14,
    paddingTop: 14,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  hint: {
    margin: 0,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: theme.colors.surfaceMuted,
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.textMuted,
  },
  createRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 14,
    backgroundColor: theme.colors.surfaceMuted,
  },
  input: {
    flexGrow: 1,
    flexBasis: 160,
    minWidth: 0,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: theme.colors.surface,
    color: theme.colors.text,
    fontSize: 15,
  },
  createBtn: {
    flexShrink: 0,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  createBtnDisabled: { opacity: 0.5 },
  createBtnText: {
    fontWeight: "600",
    color: theme.colors.text,
  },
  state: {
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.textMuted,
  },
  stateError: { color: theme.colors.danger },
  list: {
    gap: 12,
    paddingBottom: 2,
  },
  item: {
    width: 172,
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  itemMain: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    minWidth: 0,
  },
  count: {
    flexShrink: 0,
    paddingVertical: 3,
    paddingHorizontal: 9,
    borderRadius: 999,
    backgroundColor: theme.colors.actionSurface,
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.action,
  },
  nameText: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.text,
  },
  tools: {
    flexDirection: "row",
    gap: 6,
  },
  toolBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  toolBtnDisabled: { opacity: 0.4 },
  toolBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.text,
  },
  assignNameBtn: {
    gap: 4,
    paddingVertical: 8,
  },
  assignNameLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: theme.colors.textMuted,
  },
  assignNameValue: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text,
  },
  assignNameAction: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.action,
  },
  footerRow: {
    flexDirection: "row",
    gap: 10,
    justifyContent: "flex-end",
  },
  footerBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  footerBtnSecondary: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  footerBtnDanger: {
    backgroundColor: theme.colors.danger,
  },
  footerBtnText: {
    fontWeight: "600",
    color: theme.colors.text,
  },
  footerBtnTextDanger: {
    fontWeight: "600",
    color: theme.colors.onContrast,
  },
}));

/** Паритет web `MyProductsShelvesPanel`: create + горизонтальный список, товары через ⋯. */
export const MyProductsShelvesPanel = () => {
  const theme = useAppTheme();
  const styles = useStyles();
  const queryClient = useQueryClient();
  const [newName, setNewName] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);
  const [manageShelfId, setManageShelfId] = useState<string | null>(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const [editName, setEditName] = useState("");

  const shelvesQuery = useQuery({
    queryKey: sellerShelfQueryKeys.mine(),
    queryFn: async () => {
      const { fetchMySellerShelves } =
        await import("@/entities/seller-shelf/api/sellerShelfApi");
      return fetchMySellerShelves();
    },
  });

  const shelves = shelvesQuery.data?.shelves ?? [];
  const nameMaxChars = shelvesQuery.data?.nameMaxChars ?? SELLER_SHELF_NAME_MAX_CHARS;
  const maxShelves = shelvesQuery.data?.maxShelves ?? SELLER_SHELF_MAX_PER_SELLER;
  const atLimit = shelves.length >= maxShelves;
  const manageShelf = useMemo(
    () =>
      shelves.find((shelf) => String(shelf._id) === String(manageShelfId ?? "")) ??
      null,
    [manageShelfId, shelves],
  );

  const [reduceMotion, setReduceMotion] = useState(false);
  const countProgress = useSharedValue(1);

  useEffect(() => {
    let alive = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (alive) setReduceMotion(Boolean(enabled));
    });
    const sub = AccessibilityInfo.addEventListener?.(
      "reduceMotionChanged",
      (enabled: boolean) => setReduceMotion(Boolean(enabled)),
    );
    return () => {
      alive = false;
      sub?.remove?.();
    };
  }, []);

  useEffect(() => {
    return subscribeSellerShelvesPanelExpand(() => {
      setIsExpanded(true);
    });
  }, []);

  useEffect(() => {
    const duration = reduceMotion ? FOLD.reducedDurationMs : FOLD.durationMs;
    // Счётчик виден только в свёрнутом виде — паритет web opacity/max-width.
    countProgress.value = withTiming(isExpanded ? 0 : 1, {
      duration,
      easing: Easing.inOut(Easing.ease),
    });
  }, [countProgress, isExpanded, reduceMotion]);

  const collapsedCountStyle = useAnimatedStyle(() => ({
    opacity: countProgress.value,
    maxWidth: countProgress.value * 160,
    overflow: "hidden" as const,
  }));

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: sellerShelfQueryKeys.mine() });
  };

  const closeManage = () => {
    setManageShelfId(null);
    setIsRenaming(false);
    setEditName("");
  };

  const createMutation = useMutation({
    mutationFn: () => createSellerShelf(newName.trim()),
    onSuccess: () => {
      setNewName("");
      setErrorMessage("");
      invalidate();
    },
    onError: (error) => {
      setErrorMessage(
        error instanceof Error ? error.message : SELLER_SHELF_UI.LOAD_ERROR,
      );
    },
  });

  const patchMutation = useMutation({
    mutationFn: (input: { shelfId: string; name: string }) =>
      patchSellerShelf(input.shelfId, { name: input.name }),
    onSuccess: () => {
      setIsRenaming(false);
      setEditName("");
      invalidate();
    },
    onError: (error) => {
      setErrorMessage(
        error instanceof Error ? error.message : SELLER_SHELF_UI.LOAD_ERROR,
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteSellerShelf,
    onSuccess: (_data, shelfId) => {
      if (manageShelfId === shelfId) {
        closeManage();
      }
      invalidate();
    },
    onError: (error) => {
      setErrorMessage(
        error instanceof Error ? error.message : SELLER_SHELF_UI.LOAD_ERROR,
      );
    },
  });

  const reorderMutation = useMutation({
    mutationFn: reorderSellerShelves,
    onSuccess: invalidate,
    onError: (error) => {
      setErrorMessage(
        error instanceof Error ? error.message : SELLER_SHELF_UI.LOAD_ERROR,
      );
    },
  });

  const moveShelf = (shelfId: string, direction: -1 | 1) => {
    const index = shelves.findIndex((shelf) => shelf._id === shelfId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= shelves.length) {
      return;
    }
    const ordered = shelves.map((shelf) => shelf._id);
    const [item] = ordered.splice(index, 1);
    ordered.splice(target, 0, item);
    reorderMutation.mutate(ordered);
  };

  const startRename = () => {
    if (!manageShelf) {
      return;
    }
    setErrorMessage("");
    setIsRenaming(true);
    setEditName(manageShelf.name);
  };

  const cancelRename = () => {
    setIsRenaming(false);
    setEditName("");
  };

  const commitRename = () => {
    if (!manageShelfId || !manageShelf) {
      cancelRename();
      return;
    }
    const trimmed = editName.trim();
    if (!trimmed || trimmed === manageShelf.name) {
      cancelRename();
      return;
    }
    patchMutation.mutate({ shelfId: manageShelfId, name: trimmed });
  };

  const confirmDelete = () => {
    if (!manageShelfId) {
      return;
    }
    Alert.alert(SELLER_SHELF_UI.DELETE, SELLER_SHELF_UI.DELETE_CONFIRM, [
      { text: SELLER_SHELF_UI.ASSIGN_CANCEL, style: "cancel" },
      {
        text: SELLER_SHELF_UI.DELETE,
        style: "destructive",
        onPress: () => deleteMutation.mutate(manageShelfId),
      },
    ]);
  };

  return (
    <View style={styles.root} accessibilityLabel={SELLER_SHELF_UI.TITLE}>
      <Pressable
        style={styles.toggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: isExpanded }}
        accessibilityLabel={SELLER_SHELF_UI.EXPAND_TOGGLE(isExpanded)}
        onPress={() => setIsExpanded((prev) => !prev)}
      >
        <View style={styles.toggleMain}>
          <Text style={styles.title}>{SELLER_SHELF_UI.TITLE}</Text>
          {shelves.length > 0 ? (
            <Animated.View
              style={collapsedCountStyle}
              pointerEvents="none"
              accessibilityElementsHidden={isExpanded}
              importantForAccessibility={isExpanded ? "no-hide-descendants" : "yes"}
            >
              <Text style={styles.collapsedCount} numberOfLines={1}>
                {SELLER_SHELF_UI.COLLAPSED_COUNT(shelves.length)}
              </Text>
            </Animated.View>
          ) : null}
        </View>
        <Text style={styles.toggleAction}>
          {SELLER_SHELF_UI.EXPAND_TOGGLE(isExpanded)}
        </Text>
      </Pressable>

      {/* 350ms height fold — паритет web grid 0fr→1fr. */}
      <CommerceCardFoldPanel open={isExpanded} innerStyle={styles.foldInner}>
        <Text style={styles.hint}>{SELLER_SHELF_UI.HINT}</Text>

        <View style={styles.createRow}>
          <TextInput
            style={styles.input}
            value={newName}
            onChangeText={setNewName}
            placeholder={SELLER_SHELF_UI.CREATE_PLACEHOLDER}
            placeholderTextColor={theme.colors.textMuted}
            maxLength={nameMaxChars}
            editable={!atLimit && !createMutation.isPending}
            returnKeyType="done"
            onSubmitEditing={() => {
              if (!newName.trim() || atLimit || createMutation.isPending) {
                return;
              }
              createMutation.mutate();
            }}
          />
          <Pressable
            style={[
              styles.createBtn,
              (!newName.trim() || atLimit || createMutation.isPending) &&
                styles.createBtnDisabled,
            ]}
            disabled={!newName.trim() || atLimit || createMutation.isPending}
            onPress={() => createMutation.mutate()}
          >
            <Text style={styles.createBtnText}>
              {createMutation.isPending
                ? SELLER_SHELF_UI.CREATE_PENDING
                : SELLER_SHELF_UI.CREATE}
            </Text>
          </Pressable>
        </View>

        {atLimit ? (
          <Text style={styles.state}>{SELLER_SHELF_UI.LIMIT_REACHED}</Text>
        ) : null}

        {shelvesQuery.isLoading ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <ActivityIndicator />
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

        {errorMessage ? (
          <Text style={[styles.state, styles.stateError]} accessibilityRole="alert">
            {errorMessage}
          </Text>
        ) : null}

        {!shelvesQuery.isLoading && shelves.length === 0 ? (
          <Text style={styles.state}>{SELLER_SHELF_UI.EMPTY}</Text>
        ) : null}

        {shelves.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.list}
          >
            {shelves.map((shelf, index) => (
              <View key={shelf._id} style={styles.item}>
                <Pressable
                  style={styles.itemMain}
                  accessibilityRole="button"
                  accessibilityLabel={SELLER_SHELF_UI.ASSIGN_TITLE(shelf.name)}
                  onPress={() => {
                    setErrorMessage("");
                    setManageShelfId(String(shelf._id));
                    setIsRenaming(false);
                    setEditName("");
                  }}
                >
                  <Text style={styles.count}>
                    {SELLER_SHELF_UI.PRODUCT_COUNT(shelf.productCount)}
                  </Text>
                  <Text style={styles.nameText} numberOfLines={1}>
                    {shelf.name}
                  </Text>
                </Pressable>
                <View style={styles.tools}>
                  <Pressable
                    style={[
                      styles.toolBtn,
                      (index === 0 || reorderMutation.isPending) &&
                        styles.toolBtnDisabled,
                    ]}
                    accessibilityLabel={SELLER_SHELF_UI.MOVE_LEFT_ARIA}
                    disabled={index === 0 || reorderMutation.isPending}
                    onPress={() => moveShelf(shelf._id, -1)}
                  >
                    <Text style={styles.toolBtnText}>←</Text>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.toolBtn,
                      (index >= shelves.length - 1 || reorderMutation.isPending) &&
                        styles.toolBtnDisabled,
                    ]}
                    accessibilityLabel={SELLER_SHELF_UI.MOVE_RIGHT_ARIA}
                    disabled={index >= shelves.length - 1 || reorderMutation.isPending}
                    onPress={() => moveShelf(shelf._id, 1)}
                  >
                    <Text style={styles.toolBtnText}>→</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </ScrollView>
        ) : null}
      </CommerceCardFoldPanel>

      <Modal
        visible={Boolean(manageShelfId)}
        transparent
        animationType="fade"
        onRequestClose={closeManage}
      >
        <ProductModalShell
          size="md"
          title={
            manageShelf ? SELLER_SHELF_UI.ASSIGN_MODAL_TITLE : SELLER_SHELF_UI.ASSIGN
          }
          onClose={closeManage}
          scrollBody={false}
          footer={
            <View style={styles.footerRow}>
              <Pressable
                style={[styles.footerBtn, styles.footerBtnDanger]}
                disabled={
                  !manageShelfId || deleteMutation.isPending || patchMutation.isPending
                }
                onPress={confirmDelete}
              >
                <Text style={styles.footerBtnTextDanger}>
                  {deleteMutation.isPending
                    ? SELLER_SHELF_UI.DELETE_PENDING
                    : SELLER_SHELF_UI.DELETE}
                </Text>
              </Pressable>
              <Pressable
                style={[styles.footerBtn, styles.footerBtnSecondary]}
                disabled={deleteMutation.isPending || patchMutation.isPending}
                onPress={closeManage}
              >
                <Text style={styles.footerBtnText}>
                  {SELLER_SHELF_UI.ASSIGN_CANCEL}
                </Text>
              </Pressable>
            </View>
          }
        >
          {manageShelf ? (
            <View>
              {isRenaming ? (
                <TextInput
                  style={styles.input}
                  value={editName}
                  onChangeText={setEditName}
                  maxLength={nameMaxChars}
                  autoFocus
                  editable={!patchMutation.isPending}
                  accessibilityLabel={SELLER_SHELF_UI.RENAME_LABEL}
                  placeholderTextColor={theme.colors.textMuted}
                  onBlur={commitRename}
                  onSubmitEditing={commitRename}
                />
              ) : (
                <Pressable
                  style={styles.assignNameBtn}
                  accessibilityRole="button"
                  accessibilityLabel={SELLER_SHELF_UI.RENAME_NAME_ARIA}
                  onPress={startRename}
                >
                  <Text style={styles.assignNameLabel}>
                    {SELLER_SHELF_UI.RENAME_LABEL}
                  </Text>
                  <Text style={styles.assignNameValue}>{manageShelf.name}</Text>
                  <Text style={styles.assignNameAction}>
                    {SELLER_SHELF_UI.RENAME_TAP_HINT}
                  </Text>
                </Pressable>
              )}
            </View>
          ) : null}
        </ProductModalShell>
      </Modal>
    </View>
  );
};
