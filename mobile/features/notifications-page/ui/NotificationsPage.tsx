import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { ThemedRefreshControl } from "@/shared/ui/ThemedRefreshControl";

import { isNotificationRouteAvailable } from "@/entities/notification/lib/resolveNotificationRoute";
import { resolveInAppNotificationRoute } from "@/entities/notification/lib/resolveInAppNotificationRoute";
import {
  useInAppNotifications,
  type InAppNotification,
} from "@/entities/notification/model/useInAppNotifications";
import { useMarkInAppNotificationsReadMutation } from "@/entities/notification/model/useMarkInAppNotificationsReadMutation";
import { useIsAuthorized } from "@/entities/session/model/useIsAuthorized";
import { useAuthSessionQuery } from "@/entities/session/model/useAuthSessionQuery";
import { EmailVerificationBanner } from "@/features/email-verify/ui/EmailVerificationBanner";
import { API_CLIENT_UI, AUTH_UI, NOTIFICATIONS_PAGE_UI } from "@/shared/config";
import { formatApiErrorMessage, formatIsoDateTime } from "@/shared/lib";
import { reportClientIssue } from "@/shared/lib/reportClientIssue";
import { useScreenLayout } from "@/shared/model/useScreenLayout";
import { useNotificationsPageStyles } from "@/shared/theme/accountFeatureStyles";
import { AppButton } from "@/shared/ui/AppButton";
import { ScreenErrorState, ScreenLoadingState } from "@/shared/ui/ScreenStates";

const openNotificationTarget = (
  router: ReturnType<typeof useRouter>,
  item: InAppNotification,
) => {
  const route = resolveInAppNotificationRoute(item);
  if (route) {
    router.push(route);
  }
};

export const NotificationsPage = () => {
  const router = useRouter();
  const styles = useNotificationsPageStyles();
  // Как web `.app-shell`: на планшете колонка ограничена и центрируется.
  const { centeredContentStyle } = useScreenLayout();
  const isAuthorized = useIsAuthorized();
  const sessionQuery = useAuthSessionQuery();
  const liveNotifications = useInAppNotifications();
  const markReadMutation = useMarkInAppNotificationsReadMutation();
  const [clearError, setClearError] = useState("");
  const [sessionItems, setSessionItems] = useState<InAppNotification[]>([]);
  const liveRef = useRef(liveNotifications);
  const leaveMarkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  liveRef.current = liveNotifications;

  useFocusEffect(
    useCallback(() => {
      if (leaveMarkTimerRef.current != null) {
        clearTimeout(leaveMarkTimerRef.current);
        leaveMarkTimerRef.current = null;
      }

      const seed = liveRef.current;
      if (seed.length > 0) {
        setSessionItems(seed);
      }

      return () => {
        leaveMarkTimerRef.current = setTimeout(() => {
          leaveMarkTimerRef.current = null;
          const shouldMark = seed.length > 0 || liveRef.current.length > 0;
          setSessionItems([]);
          if (!shouldMark) {
            return;
          }
          void markReadMutation.mutateAsync().catch((error) => {
            reportClientIssue("NotificationsPage#markReadOnBlur", error);
            void sessionQuery.refetch();
          });
        }, 400);
      };
    }, [markReadMutation, sessionQuery]),
  );

  const notifications = sessionItems.length > 0 ? sessionItems : liveNotifications;

  const handleRefresh = useCallback(async () => {
    await sessionQuery.refetch();
  }, [sessionQuery]);

  const handleClear = async () => {
    if (notifications.length === 0 || markReadMutation.isPending) {
      return;
    }

    try {
      setClearError("");
      await markReadMutation.mutateAsync();
      setSessionItems([]);
    } catch (error) {
      setClearError(
        formatApiErrorMessage(error, API_CLIENT_UI.MARK_NOTIFICATIONS_READ_FALLBACK),
      );
    }
  };

  if (!isAuthorized) {
    return (
      <View style={styles.centered}>
        <Text style={styles.empty}>{NOTIFICATIONS_PAGE_UI.AUTH_REQUIRED}</Text>
        <AppButton
          label={AUTH_UI.LOGIN_BUTTON}
          variant="primary"
          onPress={() => router.push("/(auth)/login")}
        />
      </View>
    );
  }

  if (sessionQuery.isPending) {
    return <ScreenLoadingState message={NOTIFICATIONS_PAGE_UI.LOADING} />;
  }

  if (sessionQuery.isError) {
    return (
      <ScreenErrorState
        message={formatApiErrorMessage(
          sessionQuery.error,
          API_CLIENT_UI.FETCH_ME_FALLBACK,
        )}
        onRetry={() => {
          void sessionQuery.refetch();
        }}
      />
    );
  }

  return (
    <View style={[styles.root, centeredContentStyle]}>
      <View style={styles.toolbar}>
        <Text style={styles.count}>
          {NOTIFICATIONS_PAGE_UI.COUNT(notifications.length)}
        </Text>
        <Pressable
          style={styles.clearButton}
          onPress={() => void handleClear()}
          disabled={notifications.length === 0 || markReadMutation.isPending}
          accessibilityLabel={NOTIFICATIONS_PAGE_UI.CLEAR_ARIA}
        >
          <Text style={styles.clearText}>
            {markReadMutation.isPending
              ? NOTIFICATIONS_PAGE_UI.CLEAR_PENDING
              : NOTIFICATIONS_PAGE_UI.CLEAR}
          </Text>
        </Pressable>
      </View>

      <EmailVerificationBanner />

      {clearError ? (
        <View style={styles.errorBanner} accessibilityRole="alert">
          <Text style={styles.errorBannerMark} accessibilityElementsHidden>
            !
          </Text>
          <Text style={styles.errorBannerText}>{clearError}</Text>
        </View>
      ) : null}

      {notifications.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={styles.empty}>{NOTIFICATIONS_PAGE_UI.EMPTY}</Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          refreshControl={
            <ThemedRefreshControl
              refreshing={sessionQuery.isRefetching}
              onRefresh={handleRefresh}
            />
          }
          renderItem={({ item }) => {
            const isClickable = isNotificationRouteAvailable({
              kind: item.kind,
              productId: item.productId,
              actorUserId: item.actorUserId,
              notificationId: item._id,
            });

            return (
              <Pressable
                style={[styles.item, !isClickable && styles.itemStatic]}
                onPress={() => openNotificationTarget(router, item)}
                disabled={!isClickable}
              >
                <Text style={styles.message}>{item.message}</Text>
                <Text style={styles.createdAt}>
                  {formatIsoDateTime(item.createdAt)}
                </Text>
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
};
