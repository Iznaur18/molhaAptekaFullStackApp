import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { Pressable, Text, View } from "react-native";

import {
  useMySellerStorePauseQuery,
  useSetMySellerStorePauseMutation,
} from "@/entities/seller-store-pause/model/useSellerStorePause";
import { SELLER_STORE_PAUSE_UI } from "@/shared/config";
import { confirmDestructiveAction } from "@/shared/lib/confirmDestructiveAction";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import { useSellerStorePauseStyles } from "@/shared/theme/sellerStorePauseStyles";

type SellerStorePauseControlProps = {
  mode: "action" | "banner";
  /** Перед confirm — закрыть меню ⋯, чтобы диалог не перекрывался Modal. */
  onBeforeConfirm?: () => void;
};

/** Паритет web `SellerStorePauseControl`. */
export const SellerStorePauseControl = ({
  mode,
  onBeforeConfirm,
}: SellerStorePauseControlProps) => {
  const styles = useSellerStorePauseStyles();
  const theme = useAppTheme();
  const { data: storePause } = useMySellerStorePauseQuery();
  const mutation = useSetMySellerStorePauseMutation();

  if (!storePause) {
    return null;
  }

  const { paused, visibleProductCount, pausedProductCount } = storePause;

  const runToggle = () => {
    mutation.mutate(!paused);
  };

  const confirmToggle = () => {
    const message = paused
      ? SELLER_STORE_PAUSE_UI.RESUME_CONFIRM(pausedProductCount)
      : SELLER_STORE_PAUSE_UI.PAUSE_CONFIRM(visibleProductCount);
    // Alert.alert на web — no-op → confirmDestructiveAction (window.confirm).
    confirmDestructiveAction({
      title: paused
        ? SELLER_STORE_PAUSE_UI.RESUME_BUTTON
        : SELLER_STORE_PAUSE_UI.PAUSE_BUTTON,
      message,
      confirmLabel: paused
        ? SELLER_STORE_PAUSE_UI.RESUME_BUTTON
        : SELLER_STORE_PAUSE_UI.PAUSE_BUTTON,
      cancelLabel: "Отмена",
      onConfirm: () => {
        onBeforeConfirm?.();
        runToggle();
      },
    });
  };

  const errorNode = mutation.isError ? (
    <Text style={styles.error} accessibilityRole="alert">
      {mutation.error instanceof Error
        ? mutation.error.message
        : SELLER_STORE_PAUSE_UI.ERROR_FALLBACK}
    </Text>
  ) : null;

  if (mode === "banner") {
    if (!paused) {
      return null;
    }
    return (
      <View style={styles.banner} accessibilityRole="summary">
        <View style={styles.bannerBody}>
          <Text style={styles.bannerTitle}>{SELLER_STORE_PAUSE_UI.PAUSED_TITLE}</Text>
          <Text style={styles.bannerText}>
            {SELLER_STORE_PAUSE_UI.PAUSED_TEXT(pausedProductCount)}
          </Text>
          {errorNode}
        </View>
        <Pressable
          style={styles.resumeButton}
          disabled={mutation.isPending}
          onPress={confirmToggle}
        >
          <Text style={styles.resumeButtonText}>
            {mutation.isPending
              ? SELLER_STORE_PAUSE_UI.RESUME_PENDING
              : SELLER_STORE_PAUSE_UI.RESUME_BUTTON}
          </Text>
        </Pressable>
      </View>
    );
  }

  if (paused || visibleProductCount === 0) {
    return null;
  }

  return (
    <View>
      <Pressable
        style={styles.pauseButton}
        disabled={mutation.isPending}
        onPress={confirmToggle}
        accessibilityRole="button"
      >
        <MaterialIcons name="visibility-off" size={16} color={theme.colors.text} />
        <Text style={styles.pauseButtonText}>
          {mutation.isPending
            ? SELLER_STORE_PAUSE_UI.PAUSE_PENDING
            : SELLER_STORE_PAUSE_UI.PAUSE_BUTTON}
        </Text>
      </Pressable>
      {errorNode}
    </View>
  );
};
