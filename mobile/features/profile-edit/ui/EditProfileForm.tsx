import {
  USER_BUSINESS_HOURS_WEEKDAY_LABELS_RU,
  USER_FULL_NAME_MAX_LENGTH,
} from "@molha/api-contract";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  KeyboardAvoidingView,
  type LayoutRectangle,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { sanitizeUserNameInputLive } from "@molha/api-contract";
import { useRouter } from "expo-router";
import Pencil from "lucide-react-native/icons/pencil";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { confirmPhoneBind, requestPhoneBind } from "@/entities/session/api/phoneAuth";
import { confirmEmailBind, requestEmailBind } from "@/entities/session/api/emailBind";
import { changePassword } from "@/entities/session/api/passwordReset";
import { buildPatchUserProfileBody } from "@/entities/user/lib/buildPatchUserProfileBody";
import {
  mapUserToEditProfileForm,
  type EditProfileFormState,
} from "@/entities/user/lib/mapUserToEditProfileForm";
import { maskRuPhoneInput } from "@/entities/user/lib/ruPhone";
import { validateEditProfileForm } from "@/entities/user/lib/validateEditProfileForm";
import { usePatchUserProfileMutation } from "@/entities/user/model/usePatchUserProfileMutation";
import {
  USER_GENDER_FEMALE,
  USER_GENDER_LABEL_RU,
  USER_GENDER_MALE,
  USER_GENDER_NO_SELECTED,
  NOTES_ABOUT_USER_MAX_CHARS,
} from "@/entities/user/model/constants";
import { UserSavedAddressesEditor } from "@/entities/address/ui/UserSavedAddressesEditor";
import { RuRegionSelect } from "@/entities/region/ui/RuRegionSelect";
import { ProfileAvatarUpload } from "@/features/image-upload/ui/ProfileAvatarUpload";
import { ProfileBackgroundUpload } from "@/features/image-upload/ui/ProfileBackgroundUpload";
import { BirthDateField } from "@/features/profile-edit/ui/BirthDateField";
import { EditProfileSocialLinksFields } from "@/features/profile-edit/ui/EditProfileSocialLinksFields";
import { PROFILE_SECTION_EDIT_PROFILE } from "@/features/profile-hub/model/profileSections";
import { ProfileMobileNavSheet } from "@/features/profile-tab/ui/ProfileMobileNavSheet";
import { ProfileMobileSectionToggle } from "@/features/profile-tab/ui/ProfileMobileSectionToggle";
import {
  AUTH_UI,
  EDIT_PROFILE_UI,
  MY_PROFILE_PAGE_UI,
  USER_SAVED_ADDRESSES_UI,
} from "@/shared/config";
import { keepDigitsOnly } from "@/shared/lib/rubPriceInput";
import { useScreenLayout } from "@/shared/model/useScreenLayout";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import { useEditProfileFormStyles } from "@/shared/theme/editProfileFormStyles";
import { AppButton } from "@/shared/ui/AppButton";
import { PasswordTextInput } from "@/shared/ui/PasswordTextInput";

const GENDER_OPTIONS = [
  USER_GENDER_MALE,
  USER_GENDER_FEMALE,
  USER_GENDER_NO_SELECTED,
] as const;
const BIND_CODE_LENGTH = 6;

type EditProfileFormProps = {
  user: Record<string, unknown> & {
    _id: string;
    email?: string;
    isPhoneVerified?: boolean;
    isEmailVerified?: boolean;
  };
  onCancel: () => void;
  focusAddress?: boolean;
};

export const EditProfileForm = ({
  user,
  onCancel,
  focusAddress = false,
}: EditProfileFormProps) => {
  const router = useRouter();
  const theme = useAppTheme();
  const styles = useEditProfileFormStyles();
  const insets = useSafeAreaInsets();
  const initialForm = useMemo(() => mapUserToEditProfileForm(user), [user]);
  const [baselineForm, setBaselineForm] = useState(initialForm);
  const [form, setForm] = useState<EditProfileFormState>(initialForm);
  const [navSheetVisible, setNavSheetVisible] = useState(false);
  const [genderMenuOpen, setGenderMenuOpen] = useState(false);
  const [genderMenuAnchor, setGenderMenuAnchor] = useState<LayoutRectangle | null>(
    null,
  );
  const genderControlRef = useRef<View>(null);
  const [addressDraftOpen, setAddressDraftOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [phoneBindCode, setPhoneBindCode] = useState("");
  const [phoneBindOtpSent, setPhoneBindOtpSent] = useState(false);
  const [phoneBindLoading, setPhoneBindLoading] = useState(false);
  const [phoneBindNotice, setPhoneBindNotice] = useState("");
  const [phoneLocalVerified, setPhoneLocalVerified] = useState(
    user.isPhoneVerified === true,
  );
  const [emailBindCode, setEmailBindCode] = useState("");
  const [emailBindOtpSent, setEmailBindOtpSent] = useState(false);
  const [emailBindLoading, setEmailBindLoading] = useState(false);
  const [emailBindNotice, setEmailBindNotice] = useState("");
  const [emailLocalVerified, setEmailLocalVerified] = useState(
    user.isEmailVerified === true,
  );
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPasswordConfirm, setNewPasswordConfirm] = useState("");
  const [passwordChangeLoading, setPasswordChangeLoading] = useState(false);
  const [passwordChangeNotice, setPasswordChangeNotice] = useState("");
  const patchMutation = usePatchUserProfileMutation();
  const scrollRef = useRef<ScrollView>(null);
  // Как web `.app-shell`: gutter phone 8px; на планшете колонка центрируется.
  const { centeredContentStyle, contentPaddingHorizontal } = useScreenLayout();
  const addressOffsetRef = useRef(0);

  useEffect(() => {
    if (!focusAddress) {
      return undefined;
    }
    const timer = setTimeout(() => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, addressOffsetRef.current - 24),
        animated: true,
      });
    }, 350);
    return () => clearTimeout(timer);
  }, [focusAddress]);

  const updateField = <K extends keyof EditProfileFormState>(
    key: K,
    value: EditProfileFormState[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrorMessage("");
    setSuccessMessage("");
  };

  const tryChangePasswordIfNeeded = async (): Promise<
    { ok: true; message: string } | { ok: false; message: string } | null
  > => {
    const hasValues = Boolean(currentPassword || newPassword || newPasswordConfirm);
    if (!hasValues) {
      return null;
    }
    if (!currentPassword.trim()) {
      return { ok: false, message: EDIT_PROFILE_UI.PASSWORD_CURRENT_REQUIRED };
    }
    if (newPassword.length < EDIT_PROFILE_UI.PASSWORD_MIN_LENGTH) {
      return { ok: false, message: EDIT_PROFILE_UI.PASSWORD_TOO_SHORT };
    }
    if (newPassword !== newPasswordConfirm) {
      return { ok: false, message: EDIT_PROFILE_UI.PASSWORD_MISMATCH };
    }

    setPasswordChangeLoading(true);
    setPasswordChangeNotice("");
    try {
      const result = await changePassword({
        currentPassword,
        newPassword,
        newPasswordConfirm,
      });
      setCurrentPassword("");
      setNewPassword("");
      setNewPasswordConfirm("");
      const message =
        typeof result.message === "string" && result.message
          ? result.message
          : EDIT_PROFILE_UI.PASSWORD_CHANGE_SUCCESS;
      setPasswordChangeNotice(message);
      return { ok: true, message };
    } catch (error) {
      return {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : EDIT_PROFILE_UI.PASSWORD_CHANGE_ERROR,
      };
    } finally {
      setPasswordChangeLoading(false);
    }
  };

  /** web `ChangePasswordControls` — отдельная кнопка «Сменить пароль». */
  const handleChangePasswordClick = async () => {
    setErrorMessage("");
    setSuccessMessage("");
    setPasswordChangeNotice("");
    if (!currentPassword && !newPassword && !newPasswordConfirm) {
      setErrorMessage(EDIT_PROFILE_UI.PASSWORD_CURRENT_REQUIRED);
      return;
    }
    const result = await tryChangePasswordIfNeeded();
    if (!result) {
      setErrorMessage(EDIT_PROFILE_UI.PASSWORD_CURRENT_REQUIRED);
      return;
    }
    if (!result.ok) {
      setErrorMessage(result.message);
      return;
    }
    setSuccessMessage(result.message);
  };

  const handleSubmit = async () => {
    // Незакрытый черновик адреса потерялся бы молча при сохранении.
    if (addressDraftOpen) {
      setErrorMessage(USER_SAVED_ADDRESSES_UI.ERROR_DRAFT_OPEN);
      return;
    }

    const validationError = validateEditProfileForm(form);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    const emailTrim = form.email.trim().toLowerCase();
    const phoneTrim = form.userPhoneNumber.trim();
    if (!emailTrim && baselineForm.email.trim()) {
      setErrorMessage(EDIT_PROFILE_UI.EMAIL_CLEAR_FORBIDDEN);
      return;
    }
    if (emailTrim !== baselineForm.email.trim().toLowerCase() && !emailLocalVerified) {
      setErrorMessage(EDIT_PROFILE_UI.EMAIL_CHANGE_PENDING);
      return;
    }
    if (!phoneTrim && baselineForm.userPhoneNumber.trim()) {
      setErrorMessage(EDIT_PROFILE_UI.PHONE_CLEAR_FORBIDDEN);
      return;
    }
    if (phoneTrim !== baselineForm.userPhoneNumber.trim() && !phoneLocalVerified) {
      setErrorMessage(EDIT_PROFILE_UI.PHONE_CHANGE_PENDING);
      return;
    }

    setErrorMessage("");
    setSuccessMessage("");

    // Как web: если поля пароля тронуты — сначала смена пароля, потом PATCH.
    const passwordResult = await tryChangePasswordIfNeeded();
    if (passwordResult?.ok === false) {
      setErrorMessage(passwordResult.message);
      return;
    }

    try {
      const body = buildPatchUserProfileBody(form, baselineForm);
      if (Object.keys(body).length === 0) {
        if (passwordResult?.ok === true) {
          setSuccessMessage(passwordResult.message);
          return;
        }
        setErrorMessage(EDIT_PROFILE_UI.NOTHING_TO_SAVE);
        return;
      }

      const updatedUser = await patchMutation.mutateAsync({ userId: user._id, body });
      const nextForm = mapUserToEditProfileForm({
        ...updatedUser,
        email: form.email,
        userPhoneNumber: form.userPhoneNumber,
        isEmailVerified: emailLocalVerified,
        isPhoneVerified: phoneLocalVerified,
      });
      setBaselineForm(nextForm);
      setForm(nextForm);
      setSuccessMessage(
        passwordResult?.ok === true ? passwordResult.message : EDIT_PROFILE_UI.SAVED,
      );
    } catch (error) {
      setSuccessMessage("");
      setErrorMessage(
        error instanceof Error ? error.message : EDIT_PROFILE_UI.SAVE_ERROR,
      );
    }
  };

  const isSubmitting = patchMutation.isPending || passwordChangeLoading;
  const notesChars = form.notesAboutUser.length;
  const isPhoneVerified = user.isPhoneVerified === true || phoneLocalVerified;
  const showPhoneVerify =
    form.userPhoneNumber.trim() !== "" &&
    (!isPhoneVerified || form.userPhoneNumber !== baselineForm.userPhoneNumber);
  const isEmailVerified = user.isEmailVerified === true || emailLocalVerified;
  const showEmailVerify =
    form.email.trim() !== "" &&
    (!isEmailVerified ||
      form.email.trim().toLowerCase() !== baselineForm.email.trim().toLowerCase());

  const handleRequestPhoneBind = async () => {
    setPhoneBindLoading(true);
    setPhoneBindNotice("");
    setErrorMessage("");

    try {
      await requestPhoneBind({ phoneNumber: form.userPhoneNumber.trim() });
      setPhoneBindOtpSent(true);
      setPhoneBindNotice(EDIT_PROFILE_UI.PHONE_VERIFY_SENT);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : EDIT_PROFILE_UI.PHONE_VERIFY_REQUEST_ERROR,
      );
    } finally {
      setPhoneBindLoading(false);
    }
  };

  const handleConfirmPhoneBind = async () => {
    if (phoneBindCode.length !== BIND_CODE_LENGTH) {
      setErrorMessage(EDIT_PROFILE_UI.PHONE_VERIFY_CODE_REQUIRED);
      return;
    }

    setPhoneBindLoading(true);
    setPhoneBindNotice("");
    setErrorMessage("");

    try {
      await confirmPhoneBind({ code: phoneBindCode });
      setPhoneBindCode("");
      setPhoneBindOtpSent(false);
      setPhoneBindNotice(EDIT_PROFILE_UI.PHONE_VERIFY_SUCCESS);
      setSuccessMessage(EDIT_PROFILE_UI.PHONE_VERIFY_SUCCESS);
      setPhoneLocalVerified(true);
      setBaselineForm((prev) => ({ ...prev, userPhoneNumber: form.userPhoneNumber }));
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : EDIT_PROFILE_UI.PHONE_VERIFY_ERROR,
      );
    } finally {
      setPhoneBindLoading(false);
    }
  };

  const handleRequestEmailBind = async () => {
    setEmailBindLoading(true);
    setEmailBindNotice("");
    setErrorMessage("");

    try {
      await requestEmailBind({ email: form.email.trim().toLowerCase() });
      setEmailBindOtpSent(true);
      setEmailBindNotice(EDIT_PROFILE_UI.EMAIL_VERIFY_SENT);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : EDIT_PROFILE_UI.EMAIL_VERIFY_REQUEST_ERROR,
      );
    } finally {
      setEmailBindLoading(false);
    }
  };

  const handleConfirmEmailBind = async () => {
    if (emailBindCode.length !== BIND_CODE_LENGTH) {
      setErrorMessage(EDIT_PROFILE_UI.EMAIL_VERIFY_CODE_REQUIRED);
      return;
    }

    setEmailBindLoading(true);
    setEmailBindNotice("");
    setErrorMessage("");

    try {
      const result = await confirmEmailBind({ code: emailBindCode });
      const nextEmail = String(result.email ?? form.email)
        .trim()
        .toLowerCase();
      setEmailBindCode("");
      setEmailBindOtpSent(false);
      setEmailBindNotice(EDIT_PROFILE_UI.EMAIL_VERIFY_SUCCESS);
      setSuccessMessage(EDIT_PROFILE_UI.EMAIL_VERIFY_SUCCESS);
      setEmailLocalVerified(true);
      setForm((prev) => ({ ...prev, email: nextEmail }));
      setBaselineForm((prev) => ({ ...prev, email: nextEmail }));
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : EDIT_PROFILE_UI.EMAIL_VERIFY_ERROR,
      );
    } finally {
      setEmailBindLoading(false);
    }
  };

  const fieldLabel = (label: string, required?: boolean) => (
    <Text style={styles.label}>
      {label}
      {required ? <Text style={styles.labelRequired}> *</Text> : null}
    </Text>
  );

  const section = (
    title: string,
    children: ReactNode,
    onLayout?: (event: { nativeEvent: { layout: { y: number } } }) => void,
  ) => (
    <View onLayout={onLayout}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionAccent} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      <View style={styles.card}>{children}</View>
    </View>
  );

  return (
    <View style={styles.root}>
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scroll,
            centeredContentStyle,
            { paddingHorizontal: contentPaddingHorizontal },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <ProfileMobileSectionToggle
            activeLabel={MY_PROFILE_PAGE_UI.EDIT_PROFILE}
            onPress={() => setNavSheetVisible(true)}
          />

          <View style={styles.hero}>
            <View style={styles.heroText}>
              <Text style={styles.heroTitle}>{EDIT_PROFILE_UI.TITLE}</Text>
              <Text style={styles.heroIntro}>{EDIT_PROFILE_UI.HERO_INTRO}</Text>
            </View>
            <View style={styles.heroIcon} accessibilityElementsHidden>
              <Pencil size={22} color={theme.colors.onContrast} strokeWidth={2} />
            </View>
          </View>

          {/* Зона: оформление профиля (аватар + фон) */}
          {section(
            EDIT_PROFILE_UI.SECTION_APPEARANCE,
            <View style={styles.mediaCard}>
              <ProfileAvatarUpload
                avatarUrl={form.userAvatarUrl}
                disabled={isSubmitting}
                onAvatarUrlChange={(url) => updateField("userAvatarUrl", url)}
                onError={setErrorMessage}
              />
              <ProfileBackgroundUpload
                mode={form.backgroundMode}
                presetId={form.backgroundPresetId}
                imageUrl={form.backgroundImageUrl}
                focus={form.userBackgroundFocus}
                disabled={isSubmitting}
                onModeChange={(m) => updateField("backgroundMode", m)}
                onPresetChange={(id) => updateField("backgroundPresetId", id)}
                onImageUrlChange={(url) => updateField("backgroundImageUrl", url)}
                onFocusChange={(nextFocus) =>
                  updateField("userBackgroundFocus", nextFocus)
                }
                onError={setErrorMessage}
              />
            </View>,
          )}

          {/* Зона: аккаунт (email + никнейм) */}
          {section(
            EDIT_PROFILE_UI.SECTION_ACCOUNT,
            <>
              <View style={styles.field}>
                {fieldLabel(EDIT_PROFILE_UI.LABEL_EMAIL)}
                <TextInput
                  style={styles.input}
                  value={form.email}
                  onChangeText={(value) => {
                    updateField("email", value.trim().toLowerCase());
                    setEmailLocalVerified(false);
                    setEmailBindOtpSent(false);
                    setEmailBindCode("");
                    setEmailBindNotice("");
                  }}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  editable={!isSubmitting && !emailBindLoading}
                  placeholderTextColor={theme.colors.textMuted}
                />
                {showEmailVerify ? (
                  <View style={{ gap: 8, marginTop: 4 }}>
                    {!emailBindOtpSent ? (
                      <Pressable
                        onPress={() => void handleRequestEmailBind()}
                        disabled={isSubmitting || emailBindLoading}
                      >
                        <Text style={styles.hint}>
                          {emailBindLoading
                            ? EDIT_PROFILE_UI.EMAIL_VERIFY_SEND_LOADING
                            : EDIT_PROFILE_UI.EMAIL_VERIFY_SEND}
                        </Text>
                      </Pressable>
                    ) : (
                      <>
                        <TextInput
                          style={styles.input}
                          value={emailBindCode}
                          onChangeText={(value) =>
                            setEmailBindCode(
                              keepDigitsOnly(value).slice(0, BIND_CODE_LENGTH),
                            )
                          }
                          keyboardType="number-pad"
                          textContentType="oneTimeCode"
                          maxLength={BIND_CODE_LENGTH}
                          placeholder={EDIT_PROFILE_UI.EMAIL_VERIFY_CODE_PLACEHOLDER}
                          placeholderTextColor={theme.colors.textMuted}
                          editable={!emailBindLoading}
                        />
                        <AppButton
                          label={EDIT_PROFILE_UI.EMAIL_VERIFY_CONFIRM}
                          variant="secondary"
                          onPress={() => void handleConfirmEmailBind()}
                          disabled={emailBindLoading}
                        />
                      </>
                    )}
                    {emailBindNotice ? (
                      <Text style={[styles.feedback, styles.feedbackSuccess]}>
                        {emailBindNotice}
                      </Text>
                    ) : null}
                  </View>
                ) : isEmailVerified ? (
                  <Text style={styles.hint}>{EDIT_PROFILE_UI.EMAIL_VERIFIED}</Text>
                ) : null}
              </View>
              <View style={styles.field}>
                {fieldLabel(EDIT_PROFILE_UI.LABEL_USERNAME)}
                <TextInput
                  style={styles.input}
                  value={form.userName}
                  onChangeText={(value) =>
                    updateField("userName", sanitizeUserNameInputLive(value))
                  }
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!isSubmitting}
                  placeholderTextColor={theme.colors.textMuted}
                />
                <Text style={styles.hint}>{EDIT_PROFILE_UI.USERNAME_HINT}</Text>
              </View>
              <View style={[styles.field, styles.passwordBlock]}>
                <Text style={styles.subsectionTitle}>
                  {EDIT_PROFILE_UI.SECTION_PASSWORD}
                </Text>
                <View style={styles.field}>
                  <Text style={styles.label}>
                    {EDIT_PROFILE_UI.LABEL_CURRENT_PASSWORD}
                  </Text>
                  <PasswordTextInput
                    value={currentPassword}
                    onChangeText={(value) => {
                      setCurrentPassword(value);
                      setPasswordChangeNotice("");
                      setErrorMessage("");
                      setSuccessMessage("");
                    }}
                    textContentType="password"
                    editable={!isSubmitting}
                    style={styles.passwordField}
                  />
                </View>
                <View style={styles.field}>
                  <Text style={styles.label}>{EDIT_PROFILE_UI.LABEL_NEW_PASSWORD}</Text>
                  <PasswordTextInput
                    value={newPassword}
                    onChangeText={(value) => {
                      setNewPassword(value);
                      setPasswordChangeNotice("");
                      setErrorMessage("");
                      setSuccessMessage("");
                    }}
                    textContentType="newPassword"
                    editable={!isSubmitting}
                    style={styles.passwordField}
                  />
                </View>
                <View style={styles.field}>
                  <Text style={styles.label}>
                    {EDIT_PROFILE_UI.LABEL_NEW_PASSWORD_CONFIRM}
                  </Text>
                  <PasswordTextInput
                    value={newPasswordConfirm}
                    onChangeText={(value) => {
                      setNewPasswordConfirm(value);
                      setPasswordChangeNotice("");
                      setErrorMessage("");
                      setSuccessMessage("");
                    }}
                    textContentType="newPassword"
                    editable={!isSubmitting}
                    style={styles.passwordField}
                  />
                </View>
                {passwordChangeNotice ? (
                  <Text style={[styles.feedback, styles.feedbackSuccess]}>
                    {passwordChangeNotice}
                  </Text>
                ) : null}
                <AppButton
                  label={
                    passwordChangeLoading
                      ? EDIT_PROFILE_UI.PASSWORD_CHANGE_LOADING
                      : EDIT_PROFILE_UI.PASSWORD_CHANGE_SUBMIT
                  }
                  variant="secondary"
                  onPress={() => void handleChangePasswordClick()}
                  disabled={isSubmitting || passwordChangeLoading}
                />
              </View>
            </>,
          )}

          {/* Зона: личные данные (телефон, дата рождения, пол) */}
          {section(
            EDIT_PROFILE_UI.SECTION_BUSINESS_HOURS,
            <>
              <View style={styles.field}>
                <View style={styles.switchRow}>
                  <Text style={styles.label}>
                    {EDIT_PROFILE_UI.LABEL_BUSINESS_HOURS_ENABLED}
                  </Text>
                  <Switch
                    value={form.userBusinessHoursEnabled}
                    onValueChange={(value) =>
                      updateField("userBusinessHoursEnabled", value)
                    }
                    disabled={isSubmitting}
                  />
                </View>
              </View>
              {form.userBusinessHoursEnabled ? (
                <>
                  <View style={styles.field}>
                    <Text style={styles.label}>
                      {EDIT_PROFILE_UI.LABEL_BUSINESS_HOURS_DAYS}
                    </Text>
                    <View style={styles.weekdayRow}>
                      {USER_BUSINESS_HOURS_WEEKDAY_LABELS_RU.map((label, index) => {
                        const selected = form.userBusinessHoursWeekdays.includes(index);
                        return (
                          <Pressable
                            key={label}
                            style={[
                              styles.weekdayChip,
                              selected ? styles.weekdayChipSelected : null,
                            ]}
                            disabled={isSubmitting}
                            onPress={() => {
                              const next = selected
                                ? form.userBusinessHoursWeekdays.filter(
                                    (day) => day !== index,
                                  )
                                : [...form.userBusinessHoursWeekdays, index].sort(
                                    (a, b) => a - b,
                                  );
                              updateField("userBusinessHoursWeekdays", next);
                            }}
                          >
                            <Text
                              style={[
                                styles.weekdayChipText,
                                selected ? styles.weekdayChipTextSelected : null,
                              ]}
                            >
                              {label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                  <View style={styles.field}>
                    <Text style={styles.label}>
                      {EDIT_PROFILE_UI.LABEL_BUSINESS_HOURS_OPEN}
                    </Text>
                    <TextInput
                      style={styles.input}
                      value={form.userBusinessHoursOpenTime}
                      onChangeText={(value) =>
                        updateField("userBusinessHoursOpenTime", value)
                      }
                      editable={!isSubmitting}
                      placeholder="09:00"
                      placeholderTextColor={theme.colors.textMuted}
                    />
                  </View>
                  <View style={styles.field}>
                    <Text style={styles.label}>
                      {EDIT_PROFILE_UI.LABEL_BUSINESS_HOURS_CLOSE}
                    </Text>
                    <TextInput
                      style={styles.input}
                      value={form.userBusinessHoursCloseTime}
                      onChangeText={(value) =>
                        updateField("userBusinessHoursCloseTime", value)
                      }
                      editable={!isSubmitting}
                      placeholder="18:00"
                      placeholderTextColor={theme.colors.textMuted}
                    />
                  </View>
                  <Text style={styles.hint}>{EDIT_PROFILE_UI.HINT_BUSINESS_HOURS}</Text>
                </>
              ) : null}
            </>,
          )}

          {section(
            EDIT_PROFILE_UI.SECTION_PERSONAL,
            <>
              <View style={styles.field}>
                {fieldLabel(EDIT_PROFILE_UI.LABEL_FULL_NAME)}
                <TextInput
                  style={styles.input}
                  value={form.userFullName}
                  onChangeText={(value) => updateField("userFullName", value)}
                  editable={!isSubmitting}
                  placeholder="Иван Иванов"
                  placeholderTextColor={theme.colors.textMuted}
                  maxLength={USER_FULL_NAME_MAX_LENGTH}
                  autoComplete="name"
                />
                <Text style={styles.hint}>{EDIT_PROFILE_UI.HINT_FULL_NAME}</Text>
              </View>
              <View style={styles.field}>
                {fieldLabel(EDIT_PROFILE_UI.LABEL_PHONE)}
                <TextInput
                  style={styles.input}
                  value={form.userPhoneNumber}
                  onChangeText={(value) => {
                    updateField("userPhoneNumber", maskRuPhoneInput(value));
                    setPhoneLocalVerified(false);
                    setPhoneBindOtpSent(false);
                    setPhoneBindCode("");
                    setPhoneBindNotice("");
                  }}
                  keyboardType="phone-pad"
                  editable={!isSubmitting && !phoneBindLoading}
                  placeholder={AUTH_UI.PHONE_PLACEHOLDER}
                  placeholderTextColor={theme.colors.textMuted}
                />
                {showPhoneVerify ? (
                  <View style={{ gap: 8, marginTop: 4 }}>
                    {!phoneBindOtpSent ? (
                      <Pressable
                        onPress={() => void handleRequestPhoneBind()}
                        disabled={isSubmitting || phoneBindLoading}
                      >
                        <Text style={styles.hint}>
                          {phoneBindLoading
                            ? EDIT_PROFILE_UI.PHONE_VERIFY_SEND_LOADING
                            : EDIT_PROFILE_UI.PHONE_VERIFY_SEND}
                        </Text>
                      </Pressable>
                    ) : (
                      <>
                        <TextInput
                          style={styles.input}
                          value={phoneBindCode}
                          onChangeText={(value) =>
                            setPhoneBindCode(
                              keepDigitsOnly(value).slice(0, BIND_CODE_LENGTH),
                            )
                          }
                          keyboardType="number-pad"
                          textContentType="oneTimeCode"
                          maxLength={BIND_CODE_LENGTH}
                          placeholder={EDIT_PROFILE_UI.PHONE_VERIFY_CODE_PLACEHOLDER}
                          placeholderTextColor={theme.colors.textMuted}
                          editable={!phoneBindLoading}
                        />
                        <AppButton
                          label={EDIT_PROFILE_UI.PHONE_VERIFY_BUTTON}
                          variant="secondary"
                          onPress={() => void handleConfirmPhoneBind()}
                          disabled={phoneBindLoading}
                        />
                      </>
                    )}
                    {phoneBindNotice ? (
                      <Text style={[styles.feedback, styles.feedbackSuccess]}>
                        {phoneBindNotice}
                      </Text>
                    ) : null}
                  </View>
                ) : null}
              </View>
              <BirthDateField
                label={EDIT_PROFILE_UI.LABEL_BIRTH_DATE}
                value={form.userBirthDate}
                disabled={isSubmitting}
                onChange={(next) => updateField("userBirthDate", next)}
              />
              <View style={styles.field}>
                {fieldLabel(EDIT_PROFILE_UI.LABEL_GENDER)}
                <Pressable
                  ref={genderControlRef}
                  style={[
                    styles.selectTrigger,
                    isSubmitting && styles.selectTriggerDisabled,
                  ]}
                  disabled={isSubmitting}
                  accessibilityRole="button"
                  accessibilityLabel={EDIT_PROFILE_UI.LABEL_GENDER}
                  accessibilityState={{
                    expanded: genderMenuOpen,
                    disabled: isSubmitting,
                  }}
                  onPress={() => {
                    if (isSubmitting) return;
                    if (genderMenuOpen) {
                      setGenderMenuOpen(false);
                      return;
                    }
                    genderControlRef.current?.measureInWindow((x, y, width, height) => {
                      setGenderMenuAnchor({ x, y, width, height });
                      setGenderMenuOpen(true);
                    });
                  }}
                >
                  <Text style={styles.selectValue} numberOfLines={1}>
                    {USER_GENDER_LABEL_RU[form.userGender]}
                  </Text>
                  <Text style={styles.selectChevron}>{genderMenuOpen ? "▴" : "▾"}</Text>
                </Pressable>
                <Modal
                  visible={genderMenuOpen}
                  transparent
                  animationType="fade"
                  onRequestClose={() => setGenderMenuOpen(false)}
                >
                  <Pressable
                    style={styles.selectBackdrop}
                    onPress={() => setGenderMenuOpen(false)}
                    accessibilityLabel={EDIT_PROFILE_UI.CANCEL}
                  />
                  {genderMenuAnchor ? (
                    <View
                      style={[
                        styles.selectMenu,
                        {
                          top: genderMenuAnchor.y + genderMenuAnchor.height + 4,
                          left: genderMenuAnchor.x,
                          width: genderMenuAnchor.width,
                        },
                      ]}
                    >
                      {GENDER_OPTIONS.map((option, index) => {
                        const selected = form.userGender === option;
                        const isLast = index === GENDER_OPTIONS.length - 1;
                        return (
                          <Pressable
                            key={option}
                            style={[
                              styles.selectMenuItem,
                              isLast && styles.selectMenuItemLast,
                              selected && styles.selectMenuItemActive,
                            ]}
                            onPress={() => {
                              updateField("userGender", option);
                              setGenderMenuOpen(false);
                            }}
                          >
                            <Text
                              style={[
                                styles.selectMenuItemText,
                                selected && styles.selectMenuItemTextActive,
                              ]}
                              numberOfLines={1}
                            >
                              {USER_GENDER_LABEL_RU[option]}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  ) : null}
                </Modal>
              </View>
              <RuRegionSelect
                value={form.userRegionCode}
                disabled={isSubmitting}
                required
                label={EDIT_PROFILE_UI.LABEL_REGION}
                onChange={(userRegionCode) =>
                  updateField("userRegionCode", userRegionCode)
                }
              />
              <Text style={styles.hint}>{EDIT_PROFILE_UI.HINT_REGION}</Text>
              <UserSavedAddressesEditor
                value={form.savedAddresses}
                autoStartAdd={focusAddress}
                disabled={isSubmitting}
                onEditingChange={setAddressDraftOpen}
                onChange={(savedAddresses) => {
                  setForm((prev) => {
                    const defaultAddress =
                      savedAddresses.find((item) => item.isDefault) ?? null;
                    return {
                      ...prev,
                      savedAddresses,
                      ...(defaultAddress?.regionCode
                        ? { userRegionCode: defaultAddress.regionCode }
                        : {}),
                    };
                  });
                  setErrorMessage("");
                  setSuccessMessage("");
                }}
              />
            </>,
            (event) => {
              addressOffsetRef.current = event.nativeEvent.layout.y;
            },
          )}

          {/* Зона: уведомления */}
          {section(
            EDIT_PROFILE_UI.SECTION_NOTIFICATIONS,
            <View style={styles.switchRow}>
              <View style={styles.switchTextWrap}>
                <Text style={styles.switchLabel}>
                  {EDIT_PROFILE_UI.LABEL_NOTIFICATIONS}
                </Text>
              </View>
              <Switch
                value={form.notificationsEnabled}
                onValueChange={(value) => updateField("notificationsEnabled", value)}
                disabled={isSubmitting}
              />
            </View>,
          )}

          {/* Зона: о себе */}
          {section(
            EDIT_PROFILE_UI.SECTION_ABOUT,
            <View style={styles.field}>
              {fieldLabel(EDIT_PROFILE_UI.LABEL_NOTES)}
              <TextInput
                style={[styles.input, styles.inputMultiline]}
                value={form.notesAboutUser}
                onChangeText={(value) => updateField("notesAboutUser", value)}
                multiline
                maxLength={NOTES_ABOUT_USER_MAX_CHARS}
                editable={!isSubmitting}
                placeholderTextColor={theme.colors.textMuted}
              />
              <Text
                style={[
                  styles.charMeter,
                  notesChars > NOTES_ABOUT_USER_MAX_CHARS && styles.charMeterOver,
                ]}
              >
                {EDIT_PROFILE_UI.CHARS_USED(notesChars, NOTES_ABOUT_USER_MAX_CHARS)}
              </Text>
            </View>,
          )}

          {section(
            EDIT_PROFILE_UI.SECTION_SOCIAL,
            <EditProfileSocialLinksFields
              form={form}
              onChange={(fieldId, value) => updateField(fieldId, value)}
              disabled={isSubmitting}
            />,
          )}
        </ScrollView>

        <View
          style={[
            styles.footer,
            {
              paddingHorizontal: contentPaddingHorizontal,
              paddingBottom: Math.max(insets.bottom, theme.spacing[3]),
            },
          ]}
        >
          {errorMessage ? (
            <Text style={[styles.feedback, styles.feedbackError]}>{errorMessage}</Text>
          ) : null}
          {successMessage ? (
            <Text style={[styles.feedback, styles.feedbackSuccess]}>
              {successMessage}
            </Text>
          ) : null}
          <View style={styles.footerActions}>
            <View style={styles.footerAction}>
              <AppButton
                label={EDIT_PROFILE_UI.CANCEL}
                variant="secondary"
                onPress={onCancel}
                disabled={isSubmitting}
                style={styles.footerActionButton}
              />
            </View>
            <View style={styles.footerAction}>
              <AppButton
                label={
                  isSubmitting ? EDIT_PROFILE_UI.SUBMIT_LOADING : EDIT_PROFILE_UI.SUBMIT
                }
                variant="primary"
                onPress={() => void handleSubmit()}
                disabled={isSubmitting}
                style={styles.footerActionButton}
              />
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>

      <ProfileMobileNavSheet
        visible={navSheetVisible}
        activeSectionId={PROFILE_SECTION_EDIT_PROFILE}
        onClose={() => setNavSheetVisible(false)}
        onOverviewPress={() => {
          setNavSheetVisible(false);
          router.replace("/(tabs)/me");
        }}
      />
    </View>
  );
};
