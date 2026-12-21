import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { fetchMyBlockedUsers } from "@/entities/user-block/api/fetchMyBlockedUsers";
import { unblockUser } from "@/entities/user-block/api/unblockUser";
import { useIsAuthorized } from "@/entities/session/model/useIsAuthorized";
import { ProfileMobileNavSheet } from "@/features/profile-tab/ui/ProfileMobileNavSheet";
import { ProfileMobileSectionToggle } from "@/features/profile-tab/ui/ProfileMobileSectionToggle";
import { BLOCKED_USERS_PAGE_UI, MY_PROFILE_PAGE_UI } from "@/shared/config";
import { useScreenLayout } from "@/shared/model/useScreenLayout";
import { AppButton } from "@/shared/ui/AppButton";
import { ScreenErrorState, ScreenLoadingState } from "@/shared/ui/ScreenStates";

export const BlockedUsersPage = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { centeredContentStyle } = useScreenLayout();
  const isAuthorized = useIsAuthorized();
  const [navSheetVisible, setNavSheetVisible] = useState(false);
  const listQuery = useQuery({
    queryKey: ["blocked-users", "me"],
    enabled: isAuthorized,
    queryFn: fetchMyBlockedUsers,
  });
  const unblockMutation = useMutation({
    mutationFn: (userId: string) => unblockUser(userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["blocked-users", "me"] });
    },
  });

  const header = (
    <ProfileMobileSectionToggle
      activeLabel={MY_PROFILE_PAGE_UI.TAB_BLOCKED_USERS}
      onPress={() => setNavSheetVisible(true)}
    />
  );
  const navSheet = (
    <ProfileMobileNavSheet
      visible={navSheetVisible}
      activeSectionId="blocked-users"
      onClose={() => setNavSheetVisible(false)}
      onOverviewPress={() => router.replace("/(tabs)/me")}
    />
  );

  if (!isAuthorized) {
    return (
      <View style={centeredContentStyle}>
        {header}
        <Text>{BLOCKED_USERS_PAGE_UI.LOGIN}</Text>
        <AppButton
          label={BLOCKED_USERS_PAGE_UI.LOGIN_ACTION}
          onPress={() => router.push("/(auth)/login")}
        />
        {navSheet}
      </View>
    );
  }

  if (listQuery.isPending) {
    return (
      <View style={centeredContentStyle}>
        {header}
        <ScreenLoadingState />
        {navSheet}
      </View>
    );
  }

  if (listQuery.error) {
    return (
      <View style={centeredContentStyle}>
        {header}
        <ScreenErrorState
          message={
            listQuery.error instanceof Error
              ? listQuery.error.message
              : BLOCKED_USERS_PAGE_UI.LOAD_ERROR
          }
          onRetry={() => void listQuery.refetch()}
        />
        {navSheet}
      </View>
    );
  }

  const users = listQuery.data?.users ?? [];

  return (
    <View style={centeredContentStyle}>
      {header}
      {users.length === 0 ? (
        <Text>{BLOCKED_USERS_PAGE_UI.EMPTY}</Text>
      ) : (
        users.map((user) => (
          <View
            key={user._id}
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              paddingVertical: 10,
            }}
          >
            <Pressable
              onPress={() =>
                router.push({ pathname: "/user/[id]", params: { id: user._id } })
              }
            >
              <Text>{user.userName || BLOCKED_USERS_PAGE_UI.UNKNOWN_USER}</Text>
            </Pressable>
            <AppButton
              label={BLOCKED_USERS_PAGE_UI.UNBLOCK}
              variant="secondary"
              disabled={unblockMutation.isPending}
              onPress={() => unblockMutation.mutate(user._id)}
            />
          </View>
        ))
      )}
      {unblockMutation.error ? (
        <Text>
          {unblockMutation.error instanceof Error
            ? unblockMutation.error.message
            : BLOCKED_USERS_PAGE_UI.UNBLOCK_ERROR}
        </Text>
      ) : null}
      {navSheet}
    </View>
  );
};
