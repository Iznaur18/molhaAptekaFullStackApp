import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";

import { useLogoutMutation } from "@/entities/session/model/useLogoutMutation";
import { useAuthSessionQuery } from "@/entities/session/model/useAuthSessionQuery";
import { useDeleteAccountMutation } from "@/entities/user/model/useDeleteAccountMutation";
import { resolveProfileNavIconName } from "@/features/profile-hub/lib/profileNavIcons";
import { buildProfileNavItemPresentation } from "@/features/profile-hub/lib/profileNavItemPresentation";
import {
  API_CLIENT_UI,
  DELETE_ACCOUNT_UI,
  MY_PROFILE_PAGE_UI,
} from "@/shared/config";
import { formatApiErrorMessage } from "@/shared/lib";
import { useAppThemeSettings } from "@/shared/theme/AppThemeProvider";
import {
  useProfileHubMenuStyles,
  useProfileMobileNavSheetStyles,
} from "@/shared/theme/profileChromeStyles";
import { AppButton } from "@/shared/ui/AppButton";

const NAV_ICON_SIZE = 18;
const NAV_ICON_STROKE = 2.25;
const LogoutIcon = resolveProfileNavIconName("logout");
const DeleteIcon = resolveProfileNavIconName("delete-account");

type ProfileNavLogoutFooterProps = {
  onLoggedOut?: () => void;
};

const deleteConfirmToken = (user: {
  userName?: string | null;
  email?: string | null;
}) => {
  const name = String(user.userName ?? "").trim();
  if (name) return name;
  return String(user.email ?? "").trim();
};

export const ProfileNavLogoutFooter = ({
  onLoggedOut,
}: ProfileNavLogoutFooterProps) => {
  const router = useRouter();
  const sheetStyles = useProfileMobileNavSheetStyles();
  const menuStyles = useProfileHubMenuStyles();
  const { theme, colorScheme } = useAppThemeSettings();
  const sessionQuery = useAuthSessionQuery();
  const logoutMutation = useLogoutMutation();
  const deleteAccountMutation = useDeleteAccountMutation();

  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");

  const user = sessionQuery.data?.user ?? null;
  const userId = user?._id ? String(user._id) : "";
  const token = user ? deleteConfirmToken(user) : "";
  const canSubmitDelete =
    Boolean(userId) && token.length > 0 && deleteConfirmText.trim() === token;

  const dangerPresentation = useMemo(
    () =>
      buildProfileNavItemPresentation("red", {
        isActive: false,
        isCta: false,
        colorScheme,
        onContrastColor: theme.colors.onContrast,
      }),
    [colorScheme, theme.colors.onContrast],
  );

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      setLogoutConfirmOpen(false);
      onLoggedOut?.();
    } catch {
      // mutation error below
    }
  };

  const handleDelete = async () => {
    if (!canSubmitDelete || !userId) return;
    try {
      await deleteAccountMutation.mutateAsync(userId);
      setDeleteModalOpen(false);
      setDeleteConfirmText("");
      onLoggedOut?.();
      router.replace("/");
    } catch {
      // mutation error in modal
    }
  };

  const closeDeleteModal = () => {
    if (deleteAccountMutation.isPending) return;
    setDeleteModalOpen(false);
    setDeleteConfirmText("");
  };

  return (
    <View style={sheetStyles.logoutGroup}>
      {logoutMutation.isError ? (
        <Text style={sheetStyles.logoutError}>
          {formatApiErrorMessage(logoutMutation.error, API_CLIENT_UI.LOGOUT_FALLBACK)}
        </Text>
      ) : null}

      {!logoutConfirmOpen ? (
        <Pressable
          style={[menuStyles.item, dangerPresentation.container]}
          onPress={() => setLogoutConfirmOpen(true)}
          disabled={logoutMutation.isPending}
          accessibilityRole="button"
        >
          <View style={[menuStyles.itemIconWrap, dangerPresentation.iconWrap]}>
            <LogoutIcon
              size={NAV_ICON_SIZE}
              color={dangerPresentation.iconColor}
              strokeWidth={NAV_ICON_STROKE}
            />
          </View>
          <Text
            style={[
              menuStyles.itemLabel,
              dangerPresentation.label,
              { color: theme.colors.danger },
            ]}
          >
            {MY_PROFILE_PAGE_UI.LOGOUT}
          </Text>
        </Pressable>
      ) : (
        <View style={sheetStyles.logoutConfirm}>
          <Text style={sheetStyles.logoutQuestion}>
            {MY_PROFILE_PAGE_UI.LOGOUT_CONFIRM}
          </Text>
          <View style={sheetStyles.logoutActions}>
            <Pressable
              style={sheetStyles.logoutYes}
              onPress={() => void handleLogout()}
              disabled={logoutMutation.isPending}
            >
              <Text style={sheetStyles.logoutYesText}>
                {MY_PROFILE_PAGE_UI.LOGOUT_YES}
              </Text>
            </Pressable>
            <Pressable
              style={sheetStyles.logoutCancel}
              onPress={() => setLogoutConfirmOpen(false)}
              disabled={logoutMutation.isPending}
            >
              <Text style={sheetStyles.logoutCancelText}>
                {MY_PROFILE_PAGE_UI.LOGOUT_CANCEL}
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {userId ? (
        <Pressable
          style={[menuStyles.item, dangerPresentation.container]}
          onPress={() => setDeleteModalOpen(true)}
          disabled={deleteAccountMutation.isPending}
          accessibilityRole="button"
        >
          <View style={[menuStyles.itemIconWrap, dangerPresentation.iconWrap]}>
            <DeleteIcon
              size={NAV_ICON_SIZE}
              color={dangerPresentation.iconColor}
              strokeWidth={NAV_ICON_STROKE}
            />
          </View>
          <Text
            style={[
              menuStyles.itemLabel,
              dangerPresentation.label,
              { color: theme.colors.danger },
            ]}
          >
            {DELETE_ACCOUNT_UI.NAV_BUTTON}
          </Text>
        </Pressable>
      ) : null}

      <Modal
        visible={deleteModalOpen}
        transparent
        animationType="fade"
        onRequestClose={closeDeleteModal}
      >
        <View style={sheetStyles.deleteModalRoot}>
          <Pressable
            style={sheetStyles.deleteModalBackdrop}
            onPress={closeDeleteModal}
          />
          <View style={sheetStyles.deleteModalCard}>
            <Text style={sheetStyles.deleteModalTitle}>
              {DELETE_ACCOUNT_UI.DELETE_CONFIRM_TITLE}
            </Text>
            <Text style={sheetStyles.deleteModalHint}>
              {DELETE_ACCOUNT_UI.DELETE_CONFIRM_HINT(token)}
            </Text>
            <TextInput
              style={sheetStyles.deleteModalInput}
              value={deleteConfirmText}
              onChangeText={setDeleteConfirmText}
              placeholder={DELETE_ACCOUNT_UI.DELETE_CONFIRM_PLACEHOLDER}
              placeholderTextColor={theme.colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!deleteAccountMutation.isPending}
            />
            {deleteAccountMutation.isError ? (
              <Text style={sheetStyles.logoutError}>
                {deleteAccountMutation.error instanceof Error
                  ? deleteAccountMutation.error.message
                  : DELETE_ACCOUNT_UI.FALLBACK_ERROR}
              </Text>
            ) : null}
            <View style={sheetStyles.logoutActions}>
              <AppButton
                label={
                  deleteAccountMutation.isPending
                    ? DELETE_ACCOUNT_UI.DELETE_LOADING
                    : DELETE_ACCOUNT_UI.DELETE_SUBMIT
                }
                variant="danger"
                onPress={() => void handleDelete()}
                disabled={!canSubmitDelete || deleteAccountMutation.isPending}
              />
              <AppButton
                label={DELETE_ACCOUNT_UI.DELETE_CANCEL}
                variant="secondary"
                onPress={closeDeleteModal}
                disabled={deleteAccountMutation.isPending}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};
