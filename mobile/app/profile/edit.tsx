import { useLocalSearchParams, useRouter } from "expo-router";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuthSessionQuery } from "@/entities/session/model/useAuthSessionQuery";
import { EditProfileForm } from "@/features/profile-edit/ui/EditProfileForm";
import { AUTH_UI, EDIT_PROFILE_UI } from "@/shared/config";
import { formatApiErrorMessage } from "@/shared/lib";
import { useAuthGateStyles } from "@/shared/theme/formChromeStyles";
import { AppButton } from "@/shared/ui/AppButton";
import { PageCanvas } from "@/shared/ui/PageCanvas";
import { ScreenErrorState, ScreenLoadingState } from "@/shared/ui/ScreenStates";

export default function EditProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ focus?: string | string[] }>();
  const focusRaw = params.focus;
  const focusAddress = (Array.isArray(focusRaw) ? focusRaw[0] : focusRaw) === "address";
  const styles = useAuthGateStyles();
  const sessionQuery = useAuthSessionQuery();
  const user = sessionQuery.data?.user;
  const contentStyle = { flex: 1 as const, paddingTop: insets.top };

  const handleCancel = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(tabs)/me");
  };

  if (sessionQuery.isPending) {
    return (
      <PageCanvas>
        <View style={contentStyle}>
          <ScreenLoadingState message={AUTH_UI.SESSION_CHECK} />
        </View>
      </PageCanvas>
    );
  }

  if (sessionQuery.isError) {
    return (
      <PageCanvas>
        <View style={contentStyle}>
          <ScreenErrorState
            message={formatApiErrorMessage(sessionQuery.error, AUTH_UI.SESSION_ERROR)}
            onRetry={() => sessionQuery.refetch()}
          />
        </View>
      </PageCanvas>
    );
  }

  if (!user?._id) {
    return (
      <PageCanvas>
        <View style={[styles.centered, contentStyle]}>
          <Text style={styles.message}>{EDIT_PROFILE_UI.AUTH_REQUIRED}</Text>
          <AppButton
            label={AUTH_UI.LOGIN_BUTTON}
            variant="primary"
            onPress={() => router.push("/(auth)/login")}
          />
        </View>
      </PageCanvas>
    );
  }

  return (
    <PageCanvas>
      <View style={contentStyle}>
        <EditProfileForm
          user={user}
          focusAddress={focusAddress}
          onCancel={handleCancel}
        />
      </View>
    </PageCanvas>
  );
}
