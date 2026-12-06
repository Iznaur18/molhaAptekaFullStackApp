import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemedRefreshControl } from "@/shared/ui/ThemedRefreshControl";

import { useAuthSessionQuery } from "@/entities/session/model/useAuthSessionQuery";
import { useGuestProfileLoginMenuBannerImageQuery } from "@/entities/site-header-banner/model/useGuestProfileLoginMenuBannerImageQuery";
import { PROFILE_SECTION_OVERVIEW } from "@/features/profile-hub/model/profileSections";
import { ProfileAccountShell } from "@/features/profile-tab/ui/ProfileAccountShell";
import { ProfileTabOverviewSection } from "@/features/profile-tab/ui/ProfileTabOverviewSection";
import { ThemePreferenceToggle } from "@/features/theme-settings/ui/ThemePreferenceToggle";
import { AUTH_UI, LEGAL_UI } from "@/shared/config";
import { formatApiErrorMessage } from "@/shared/lib";
import { resolveUploadedMediaUrl } from "@/shared/lib/resolveMediaUrl";
import { useStableAuthHeroHeight } from "@/shared/lib/useStableAuthHeroHeight";
import { useProfileAdaptiveLayout } from "@/shared/model/useProfileAdaptiveLayout";
import { useScreenLayout } from "@/shared/model/useScreenLayout";
import { useProfileScreenStyles } from "@/shared/theme/profileChromeStyles";
import { AppButton } from "@/shared/ui/AppButton";
import { CachedProductImage } from "@/shared/ui/CachedProductImage";
import { ScreenErrorState, ScreenLoadingState } from "@/shared/ui/ScreenStates";

export default function ProfileScreen() {
  const router = useRouter();
  const scrollRef = useRef<ScrollView>(null);
  const styles = useProfileScreenStyles();
  const insets = useSafeAreaInsets();
  const { contentPaddingBottom } = useScreenLayout();
  const { isPhoneLayout } = useProfileAdaptiveLayout();
  const guestHeroHeight = useStableAuthHeroHeight();
  const sessionQuery = useAuthSessionQuery();
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  const user = sessionQuery.data?.user;
  const isLoggedIn = Boolean(user);
  const isSessionLoading = sessionQuery.isPending && sessionQuery.data === undefined;

  const guestProfileLoginMenuBannerImageQuery =
    useGuestProfileLoginMenuBannerImageQuery({
      enabled: !isLoggedIn && !isSessionLoading,
    });

  useFocusEffect(
    useCallback(() => {
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ y: 0, animated: false });
      });
    }, []),
  );

  const handleOverviewPress = () => {
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handleManualRefresh = useCallback(async () => {
    setIsManualRefreshing(true);
    try {
      await sessionQuery.refetch();
    } finally {
      setIsManualRefreshing(false);
    }
  }, [sessionQuery]);

  if (isSessionLoading) {
    return (
      <View style={[styles.safeArea, { paddingTop: insets.top }]}>
        <ScreenLoadingState message={AUTH_UI.SESSION_CHECK} />
      </View>
    );
  }

  if (sessionQuery.isError && sessionQuery.data === undefined) {
    return (
      <View style={[styles.safeArea, { paddingTop: insets.top }]}>
        <ScreenErrorState
          message={formatApiErrorMessage(sessionQuery.error, AUTH_UI.SESSION_ERROR)}
          onRetry={() => sessionQuery.refetch()}
        />
      </View>
    );
  }

  if (!isLoggedIn) {
    const guestProfileLoginMenuBannerImageUrl =
      guestProfileLoginMenuBannerImageQuery.data ?? null;
    const guestProfileLoginMenuBannerImageUri = guestProfileLoginMenuBannerImageUrl
      ? resolveUploadedMediaUrl(guestProfileLoginMenuBannerImageUrl)
      : null;

    return (
      <SafeAreaView edges={["left", "right", "bottom"]} style={styles.guestSafeArea}>
        <ScrollView
          style={styles.guestSafeArea}
          contentContainerStyle={[
            styles.guestScrollContent,
            { paddingBottom: contentPaddingBottom },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.guestColumn}>
            <View style={[styles.guestHero, { height: guestHeroHeight }]}>
              {guestProfileLoginMenuBannerImageUri ? (
                <CachedProductImage
                  uri={guestProfileLoginMenuBannerImageUri}
                  style={styles.guestHeroImage}
                  contentFit="cover"
                />
              ) : (
                <View style={styles.guestHeroSkeleton} />
              )}
            </View>

            <View style={styles.guestBody}>
              <Text style={styles.title}>{AUTH_UI.PROFILE_TITLE}</Text>
              <Text style={styles.subtitle}>{AUTH_UI.GUEST_STATUS}</Text>
              <View style={styles.actions}>
                <AppButton
                  label={AUTH_UI.GUEST_PROFILE_ACTION_BUTTON}
                  variant="primary"
                  style={styles.actionButton}
                  onPress={() => router.push("/(auth)/login")}
                />
              </View>
              <Pressable
                style={styles.legalLink}
                onPress={() => router.push("/legal/privacy")}
              >
                <Text style={styles.legalLinkText}>{LEGAL_UI.PRIVACY_LINK}</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const overviewBlocks = (
    <>
      <ProfileTabOverviewSection
        onEditPress={() => router.push({ pathname: "/profile/edit" })}
        onOverviewPress={handleOverviewPress}
      />

      {isPhoneLayout ? (
        <View style={styles.overviewFooter}>
          <ThemePreferenceToggle />
        </View>
      ) : null}
    </>
  );

  return (
    <ProfileAccountShell
      activeSectionId={PROFILE_SECTION_OVERVIEW}
      mode="overview"
      scrollRef={scrollRef}
      refreshControl={
        <ThemedRefreshControl
          refreshing={isManualRefreshing}
          onRefresh={handleManualRefresh}
        />
      }
    >
      {overviewBlocks}
    </ProfileAccountShell>
  );
}
