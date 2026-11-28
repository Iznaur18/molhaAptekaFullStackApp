import { useState } from "react";
import { Text, View } from "react-native";

import { useAuthSessionQuery } from "@/entities/session/model/useAuthSessionQuery";
import { EmailVerificationModal } from "@/features/email-verify/ui/EmailVerificationModal";
import { EMAIL_VERIFICATION_UI } from "@/shared/config";
import { createThemedStyles } from "@/shared/theme/createThemedStyles";
import { AppButton } from "@/shared/ui/AppButton";

const useStyles = createThemedStyles((theme) => ({
  banner: {
    marginHorizontal: theme.spacing[4],
    marginTop: theme.spacing[2],
    marginBottom: theme.spacing[2],
    padding: 14,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.warningSurface,
    borderWidth: 1,
    borderColor: theme.colors.warningBorder,
  },
  text: {
    fontSize: theme.typography.fontBase,
    color: theme.colors.warningText,
    textAlign: "center",
  },
  button: {
    marginTop: 10,
    alignSelf: "center",
  },
}));

/**
 * Пока email не подтверждён — висит в «Уведомлениях».
 * На профиле / обзоре не показываем.
 */
export const EmailVerificationBanner = () => {
  const styles = useStyles();
  const sessionQuery = useAuthSessionQuery();
  const [modalVisible, setModalVisible] = useState(false);

  const user = sessionQuery.data?.user;
  const needsEmailVerification =
    Boolean(user) &&
    Boolean(String(user?.email ?? "").trim()) &&
    user?.isEmailVerified !== true;

  if (!needsEmailVerification) {
    return null;
  }

  return (
    <>
      <View style={styles.banner} accessibilityRole="summary">
        <Text style={styles.text}>{EMAIL_VERIFICATION_UI.BANNER}</Text>
        <AppButton
          label={EMAIL_VERIFICATION_UI.OPEN_BUTTON}
          variant="ghost"
          onPress={() => setModalVisible(true)}
          style={styles.button}
        />
      </View>

      <EmailVerificationModal
        visible={modalVisible}
        email={user?.email ?? ""}
        onClose={() => setModalVisible(false)}
        onVerified={() => {
          setModalVisible(false);
          void sessionQuery.refetch();
        }}
      />
    </>
  );
};
