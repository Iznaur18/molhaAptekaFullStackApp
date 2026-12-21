import { Feather } from "@expo/vector-icons";
import {
  LOYALTY_POINTS_ADMIN_FREE_CREDIT_MAX,
  LOYALTY_POINTS_ADMIN_FREE_CREDIT_MIN,
} from "@molha/api-contract";
import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Linking,
  Pressable,
  Text,
  TextInput,
  View,
  type AccessibilityState,
} from "react-native";

import { useUserAccess } from "@/entities/access/model/useUserAccess";
import {
  forgetPendingPaymentId,
  readPendingPaymentId,
  rememberPendingPaymentId,
} from "@/entities/payment/lib/pendingPaymentStorage";
import { useCreateLoyaltyPointsPaymentMutation } from "@/entities/payment/model/useCreateLoyaltyPointsPaymentMutation";
import { useMyPaymentQuery } from "@/entities/payment/model/useMyPaymentQuery";
import { usePaymentConfigQuery } from "@/entities/payment/model/usePaymentConfigQuery";
import { useIsAuthorized } from "@/entities/session/model/useIsAuthorized";
import { useAdminCreditOwnLoyaltyPointsMutation } from "@/entities/user/model/useAdminCreditOwnLoyaltyPointsMutation";
import { useMyLoyaltyPointsStatusQuery } from "@/entities/user/model/useMyLoyaltyPointsStatusQuery";
import {
  LOYALTY_POINTS_PURCHASE_MAX_RUB,
  LOYALTY_POINTS_PURCHASE_MIN_RUB,
  LOYALTY_POINTS_RETURN_PATH,
} from "@/features/loyalty-points-page/model/loyaltyPointsPurchaseConstants";
import { useProfileAccountNestedListScroll } from "@/features/profile-tab/model/ProfileAccountScrollContext";
import { ProfileAccountScrollBody } from "@/features/profile-tab/ui/ProfileAccountScrollBody";
import { ProfileMobileNavSheet } from "@/features/profile-tab/ui/ProfileMobileNavSheet";
import { ProfileMobileSectionToggle } from "@/features/profile-tab/ui/ProfileMobileSectionToggle";
import {
  LOYALTY_POINTS_PAGE_UI,
  MY_PROFILE_PAGE_UI,
  PAYMENT_UI,
} from "@/shared/config";
import { getMobilePlatformFeatureAccess } from "@/shared/config/getMobilePlatformFeatureAccess";
import { PLATFORM_FEATURE_BLOCKED_MESSAGE } from "@/shared/config/platformFeatureAccess";
import { rublesToLoyaltyPoints } from "@/shared/config/loyaltyPointsConstants";
import { formatApiErrorMessage } from "@/shared/lib";
import { pluralizeRuBall } from "@/shared/lib/pluralizeRuBall";
import { formatRubPriceInput, parseRubPriceInput } from "@/shared/lib/rubPriceInput";
import { useProfileAdaptiveLayout } from "@/shared/model/useProfileAdaptiveLayout";
import { useScreenLayout } from "@/shared/model/useScreenLayout";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import { useLoyaltyPointsPageStyles } from "@/shared/theme/loyaltyPointsPageStyles";
import { AppButton } from "@/shared/ui/AppButton";
import { ScreenErrorState, ScreenLoadingState } from "@/shared/ui/ScreenStates";

/** Иконки пунктов «на что тратить» — по порядку LOYALTY_POINTS_PAGE_UI.USES. */
const USE_ICONS: (keyof typeof Feather.glyphMap)[] = [
  "award",
  "trending-up",
  "play-circle",
  "gift",
];

export const LoyaltyPointsPage = () => {
  const router = useRouter();
  const theme = useAppTheme();
  const styles = useLoyaltyPointsPageStyles();
  const { isDrawerLayout } = useProfileAdaptiveLayout();
  const { centeredContentStyle, contentPaddingBottom } = useScreenLayout();
  const { outerScrollOwns, scrollEnabled } = useProfileAccountNestedListScroll();
  const isAuthorized = useIsAuthorized();
  const { isAdmin } = useUserAccess();
  const statusQuery = useMyLoyaltyPointsStatusQuery(isAuthorized);
  const adminCreditMutation = useAdminCreditOwnLoyaltyPointsMutation();
  const [navSheetVisible, setNavSheetVisible] = useState(false);
  const [purchaseAmountInput, setPurchaseAmountInput] = useState("");
  const [purchaseValidationError, setPurchaseValidationError] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [comingSoonMessage, setComingSoonMessage] = useState("");
  const [watchedPaymentId, setWatchedPaymentId] = useState("");
  const [adminAmountInput, setAdminAmountInput] = useState("");
  const [adminValidationError, setAdminValidationError] = useState("");
  const [adminSuccessMessage, setAdminSuccessMessage] = useState("");

  const paymentConfigQuery = usePaymentConfigQuery({ enabled: isAuthorized });
  const createPaymentMutation = useCreateLoyaltyPointsPaymentMutation();
  const isCardPaymentEnabled = paymentConfigQuery.data?.cardPaymentEnabled === true;

  const watchedPaymentQuery = useMyPaymentQuery({
    paymentId: watchedPaymentId || null,
  });
  const watchedPayment = watchedPaymentQuery.data;

  useFocusEffect(
    useCallback(() => {
      if (isAuthorized) {
        void statusQuery.refetch();
      }
      void (async () => {
        const pendingId = await readPendingPaymentId();
        if (pendingId) {
          setWatchedPaymentId(pendingId);
        }
      })();
    }, [isAuthorized, statusQuery.refetch]),
  );

  useEffect(() => {
    if (watchedPayment && watchedPayment.status !== "created") {
      void forgetPendingPaymentId();
    }
  }, [watchedPayment]);

  const purchaseAmountRub = useMemo(
    () => parseRubPriceInput(purchaseAmountInput),
    [purchaseAmountInput],
  );

  const purchasePointsPreview = useMemo(() => {
    if (purchaseAmountRub == null) {
      return 0;
    }
    return rublesToLoyaltyPoints(purchaseAmountRub);
  }, [purchaseAmountRub]);

  const adminAmountPoints = useMemo(
    () => parseRubPriceInput(adminAmountInput),
    [adminAmountInput],
  );

  const handlePurchaseAmountChange = (value: string) => {
    setPurchaseAmountInput(formatRubPriceInput(value));
    setPurchaseValidationError("");
    setComingSoonMessage("");
    setPaymentError("");
  };

  const handleAdminAmountChange = (value: string) => {
    setAdminAmountInput(formatRubPriceInput(value));
    setAdminValidationError("");
    setAdminSuccessMessage("");
  };

  const handlePurchaseSubmit = async () => {
    setComingSoonMessage("");
    setPaymentError("");
    if (!getMobilePlatformFeatureAccess().loyaltyTopUpEnabled) {
      setPaymentError(PLATFORM_FEATURE_BLOCKED_MESSAGE.loyaltyTopUp);
      return;
    }
    if (purchaseAmountRub == null) {
      setPurchaseValidationError(LOYALTY_POINTS_PAGE_UI.PURCHASE_AMOUNT_MIN(1));
      return;
    }
    if (purchaseAmountRub < LOYALTY_POINTS_PURCHASE_MIN_RUB) {
      setPurchaseValidationError(
        LOYALTY_POINTS_PAGE_UI.PURCHASE_AMOUNT_MIN(LOYALTY_POINTS_PURCHASE_MIN_RUB),
      );
      return;
    }
    if (purchaseAmountRub > LOYALTY_POINTS_PURCHASE_MAX_RUB) {
      setPurchaseValidationError(
        LOYALTY_POINTS_PAGE_UI.PURCHASE_AMOUNT_MAX(LOYALTY_POINTS_PURCHASE_MAX_RUB),
      );
      return;
    }
    setPurchaseValidationError("");

    if (!isCardPaymentEnabled) {
      setComingSoonMessage(
        LOYALTY_POINTS_PAGE_UI.COMING_SOON_AMOUNT(
          purchaseAmountRub,
          purchasePointsPreview,
        ),
      );
      return;
    }

    try {
      const payment = await createPaymentMutation.mutateAsync({
        amountRub: purchaseAmountRub,
        returnUrl: `${LOYALTY_POINTS_RETURN_PATH}?paid=1`,
      });
      await rememberPendingPaymentId(payment.paymentId);
      if (!payment.confirmationUrl) {
        setPaymentError(LOYALTY_POINTS_PAGE_UI.PAY_ERROR);
        return;
      }
      try {
        await Linking.openURL(payment.confirmationUrl);
      } catch (openError) {
        console.warn("[payment] open confirmation url failed", openError);
        setPaymentError(PAYMENT_UI.OPEN_URL_ERROR);
        return;
      }
    } catch (error) {
      setPaymentError(formatApiErrorMessage(error, LOYALTY_POINTS_PAGE_UI.PAY_ERROR));
    }
  };

  const handleAdminFreeCreditSubmit = async () => {
    setAdminSuccessMessage("");
    if (adminAmountPoints == null) {
      setAdminValidationError(
        LOYALTY_POINTS_PAGE_UI.ADMIN_FREE_AMOUNT_MIN(
          LOYALTY_POINTS_ADMIN_FREE_CREDIT_MIN,
        ),
      );
      return;
    }
    if (adminAmountPoints < LOYALTY_POINTS_ADMIN_FREE_CREDIT_MIN) {
      setAdminValidationError(
        LOYALTY_POINTS_PAGE_UI.ADMIN_FREE_AMOUNT_MIN(
          LOYALTY_POINTS_ADMIN_FREE_CREDIT_MIN,
        ),
      );
      return;
    }
    if (adminAmountPoints > LOYALTY_POINTS_ADMIN_FREE_CREDIT_MAX) {
      setAdminValidationError(
        LOYALTY_POINTS_PAGE_UI.ADMIN_FREE_AMOUNT_MAX(
          LOYALTY_POINTS_ADMIN_FREE_CREDIT_MAX,
        ),
      );
      return;
    }

    setAdminValidationError("");
    try {
      const result = await adminCreditMutation.mutateAsync({
        amount: adminAmountPoints,
      });
      setAdminSuccessMessage(
        LOYALTY_POINTS_PAGE_UI.ADMIN_FREE_SUCCESS(
          result.credited,
          result.loyaltyPointsBalance,
        ),
      );
      setAdminAmountInput("");
    } catch (error) {
      setAdminValidationError(
        formatApiErrorMessage(error, LOYALTY_POINTS_PAGE_UI.FETCH_FALLBACK),
      );
    }
  };

  if (!isAuthorized) {
    return (
      <View style={styles.centered}>
        <Text style={styles.hint}>{LOYALTY_POINTS_PAGE_UI.LOGIN_HINT}</Text>
        <Pressable
          style={styles.loginButton}
          onPress={() => router.push("/(auth)/login")}
        >
          <Text style={styles.loginButtonText}>
            {LOYALTY_POINTS_PAGE_UI.LOGIN_BUTTON}
          </Text>
        </Pressable>
      </View>
    );
  }

  if (statusQuery.isPending) {
    return <ScreenLoadingState message={LOYALTY_POINTS_PAGE_UI.LOADING} />;
  }

  if (statusQuery.isError) {
    return (
      <ScreenErrorState
        message={formatApiErrorMessage(
          statusQuery.error,
          LOYALTY_POINTS_PAGE_UI.FETCH_FALLBACK,
        )}
        onRetry={() => statusQuery.refetch()}
      />
    );
  }

  const balance = statusQuery.data?.loyaltyPointsBalance ?? 0;
  const loyaltyTopUpEnabled = getMobilePlatformFeatureAccess().loyaltyTopUpEnabled;
  const loyaltyUses = loyaltyTopUpEnabled
    ? LOYALTY_POINTS_PAGE_UI.USES
    : [
        "Бонус за покупку у продавца (поле на товаре)",
        "Оплата подтверждённых физических товаров",
      ];
  const canSubmitPurchase =
    purchaseAmountRub != null &&
    purchaseAmountRub >= LOYALTY_POINTS_PURCHASE_MIN_RUB &&
    purchaseAmountRub <= LOYALTY_POINTS_PURCHASE_MAX_RUB &&
    !createPaymentMutation.isPending;
  const canSubmitAdminCredit =
    adminAmountPoints != null &&
    adminAmountPoints >= LOYALTY_POINTS_ADMIN_FREE_CREDIT_MIN &&
    adminAmountPoints <= LOYALTY_POINTS_ADMIN_FREE_CREDIT_MAX &&
    !adminCreditMutation.isPending;

  return (
    <>
      <ProfileAccountScrollBody
        style={[styles.container, scrollEnabled ? centeredContentStyle : null]}
        contentContainerStyle={[
          styles.scroll,
          styles.content,
          !isDrawerLayout ? styles.contentInAccountShell : null,
          { paddingBottom: outerScrollOwns ? 0 : contentPaddingBottom },
        ]}
        accessibilityLabel={LOYALTY_POINTS_PAGE_UI.PAGE_ARIA}
      >
        <View style={styles.header}>
          <ProfileMobileSectionToggle
            activeLabel={MY_PROFILE_PAGE_UI.TAB_LOYALTY_POINTS}
            onPress={() => setNavSheetVisible(true)}
          />

          <View
            style={styles.balanceCard}
            accessibilityLabel={LOYALTY_POINTS_PAGE_UI.BALANCE_POINTS(balance)}
          >
            <View style={styles.balanceTextBlock}>
              <Text style={styles.balanceCaption}>
                {LOYALTY_POINTS_PAGE_UI.BALANCE_CAPTION}
              </Text>
              <View style={styles.balanceRow}>
                <Text style={styles.balanceValue}>{balance}</Text>
                <Text style={styles.balanceUnit}>{pluralizeRuBall(balance)}</Text>
              </View>
              <Text style={styles.balanceInfo}>{LOYALTY_POINTS_PAGE_UI.INFO}</Text>
            </View>
            <View style={styles.balanceIconWrap}>
              <Feather name="award" size={26} color={theme.colors.onContrast} />
            </View>
          </View>

          {loyaltyTopUpEnabled ? (
            <View style={styles.purchase}>
              <Text style={styles.purchaseTitle}>
                {LOYALTY_POINTS_PAGE_UI.PURCHASE_SECTION}
              </Text>
              <Text style={styles.purchaseLabel}>
                {LOYALTY_POINTS_PAGE_UI.PURCHASE_AMOUNT_LABEL}
              </Text>
              <TextInput
                style={styles.purchaseInput}
                value={purchaseAmountInput}
                onChangeText={handlePurchaseAmountChange}
                keyboardType="number-pad"
                inputMode="numeric"
                placeholder={String(LOYALTY_POINTS_PURCHASE_MIN_RUB)}
                placeholderTextColor={theme.colors.textMuted}
                // `invalid` — web-only (react-native-web → aria-invalid); RN-типы его не знают.
                accessibilityState={
                  {
                    invalid: Boolean(purchaseValidationError),
                  } as unknown as AccessibilityState
                }
              />
              <Text style={styles.purchaseHint}>
                {LOYALTY_POINTS_PAGE_UI.PURCHASE_AMOUNT_HINT}
              </Text>
              {purchasePointsPreview > 0 ? (
                <Text style={styles.purchasePreview}>
                  {LOYALTY_POINTS_PAGE_UI.PURCHASE_POINTS_PREVIEW(
                    purchasePointsPreview,
                  )}
                </Text>
              ) : null}
              {purchaseValidationError ? (
                <Text style={styles.purchaseError} accessibilityRole="alert">
                  {purchaseValidationError}
                </Text>
              ) : null}
              <AppButton
                label={
                  createPaymentMutation.isPending
                    ? LOYALTY_POINTS_PAGE_UI.PAY_REDIRECT
                    : LOYALTY_POINTS_PAGE_UI.BUY
                }
                variant="primary"
                style={styles.buyButton}
                onPress={() => {
                  void handlePurchaseSubmit();
                }}
                disabled={!canSubmitPurchase}
              />
              {comingSoonMessage ? (
                <Text style={styles.soon} accessibilityRole="text">
                  {comingSoonMessage}
                </Text>
              ) : null}
              {paymentError ? (
                <Text style={styles.purchaseError} accessibilityRole="alert">
                  {paymentError}
                </Text>
              ) : null}
              {watchedPayment?.status === "created" ? (
                <Text style={styles.soon} accessibilityRole="text">
                  {LOYALTY_POINTS_PAGE_UI.PAY_PENDING}
                </Text>
              ) : null}
              {watchedPayment?.status === "succeeded" ? (
                <Text style={styles.soon} accessibilityRole="text">
                  {LOYALTY_POINTS_PAGE_UI.PAY_SUCCESS(
                    watchedPayment.creditedPoints ?? purchasePointsPreview,
                  )}
                </Text>
              ) : null}
              {watchedPayment?.status === "canceled" ? (
                <Text style={styles.purchaseError} accessibilityRole="alert">
                  {LOYALTY_POINTS_PAGE_UI.PAY_CANCELED}
                </Text>
              ) : null}
            </View>
          ) : null}

          {isAdmin ? (
            <View style={styles.purchase}>
              <Text style={styles.purchaseTitle}>
                {LOYALTY_POINTS_PAGE_UI.ADMIN_FREE_SECTION}
              </Text>
              <Text style={styles.purchaseLabel}>
                {LOYALTY_POINTS_PAGE_UI.ADMIN_FREE_AMOUNT_LABEL}
              </Text>
              <TextInput
                style={styles.purchaseInput}
                value={adminAmountInput}
                onChangeText={handleAdminAmountChange}
                keyboardType="number-pad"
                inputMode="numeric"
                placeholder={String(LOYALTY_POINTS_ADMIN_FREE_CREDIT_MIN)}
                placeholderTextColor={theme.colors.textMuted}
                editable={!adminCreditMutation.isPending}
                accessibilityState={
                  {
                    invalid: Boolean(adminValidationError),
                  } as unknown as AccessibilityState
                }
              />
              <Text style={styles.purchaseHint}>
                {LOYALTY_POINTS_PAGE_UI.ADMIN_FREE_AMOUNT_HINT}
              </Text>
              {adminValidationError ? (
                <Text style={styles.purchaseError} accessibilityRole="alert">
                  {adminValidationError}
                </Text>
              ) : null}
              {adminSuccessMessage ? (
                <Text style={styles.soon} accessibilityRole="text">
                  {adminSuccessMessage}
                </Text>
              ) : null}
              <AppButton
                label={
                  adminCreditMutation.isPending
                    ? LOYALTY_POINTS_PAGE_UI.ADMIN_FREE_SUBMITTING
                    : LOYALTY_POINTS_PAGE_UI.ADMIN_FREE_SUBMIT
                }
                variant="primary"
                style={styles.buyButton}
                onPress={() => {
                  void handleAdminFreeCreditSubmit();
                }}
                disabled={!canSubmitAdminCredit}
              />
            </View>
          ) : null}

          <View style={styles.usesCard}>
            <Text style={styles.usesTitle}>{LOYALTY_POINTS_PAGE_UI.USES_TITLE}</Text>
            {loyaltyUses.map((item, index) => (
              <View key={item} style={styles.useRow}>
                <View style={styles.useIconWrap}>
                  <Feather
                    name={USE_ICONS[index] ?? "check-circle"}
                    size={16}
                    color={theme.colors.action}
                  />
                </View>
                <Text style={styles.useText}>{item}</Text>
              </View>
            ))}
          </View>
        </View>
      </ProfileAccountScrollBody>

      <ProfileMobileNavSheet
        visible={navSheetVisible}
        activeSectionId="loyalty-points"
        onClose={() => setNavSheetVisible(false)}
        onOverviewPress={() => router.replace("/(tabs)/me")}
      />
    </>
  );
};
