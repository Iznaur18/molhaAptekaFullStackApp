import { izProductBadgeColors } from "@izibuy/design-tokens";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  type LayoutChangeEvent,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Line } from "react-native-svg";

import { SellerStorefrontSheet } from "@/entities/user/ui/SellerStorefrontSheet";
import { FORTUNE_WHEEL_SECTION_UI as UI } from "@/shared/config";
import { shouldShowSellerGameCardTitle } from "@/shared/lib/sellerGameCardLayout";
import { useSellerGamesStyles } from "@/shared/theme/sellerGamesStyles";
import { AppButton } from "@/shared/ui/AppButton";
import { GradientFill } from "@/shared/ui/GradientFill";

const GAME_ACCENT = izProductBadgeColors.gameAccent;

import type { FortuneWheelSector, FortuneWheelSpin } from "../api/fortuneWheelApi";
import { fortuneWheelQueryKeys } from "../model/fortuneWheelQueryKeys";
import { useSellerFortuneWheelStateQuery } from "../model/useSellerFortuneWheelStateQuery";
import { useSpinFortuneWheelMutation } from "../model/useSpinFortuneWheelMutation";
import { resolveSectorAngles } from "../lib/resolveSectorAngles";
import { FortuneWheelView } from "./FortuneWheelView";

/** Длительность вращения — паритет web SPIN_DURATION_MS (синхрон с CSS). */
const SPIN_DURATION_MS = 4200;
const SPIN_TURNS = 5;

/** Оранжевое колесо на тёмной кнопке — паритет web FortuneWheelToggleIcon. */
function FortuneWheelToggleIcon() {
  return (
    <Svg width={34} height={34} viewBox="0 0 48 48" fill="none">
      <Circle cx={24} cy={24} r={17} stroke={GAME_ACCENT} strokeWidth={4} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
        const rad = ((deg - 90) * Math.PI) / 180;
        return (
          <Line
            key={deg}
            x1={24 + 5 * Math.cos(rad)}
            y1={24 + 5 * Math.sin(rad)}
            x2={24 + 15 * Math.cos(rad)}
            y2={24 + 15 * Math.sin(rad)}
            stroke={GAME_ACCENT}
            strokeWidth={3}
            strokeLinecap="round"
          />
        );
      })}
      <Circle cx={24} cy={24} r={4} fill={GAME_ACCENT} />
    </Svg>
  );
}

function formatExpiresTime(isoDate?: string | null): string {
  const date = isoDate ? new Date(isoDate) : null;
  if (!date || Number.isNaN(date.getTime())) {
    return "";
  }
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

/**
 * Целевой угол ротора — паритет web resolveTargetRotation: стрелка смотрит
 * вверх, середину выпавшей секции докручиваем до верха + полные обороты.
 */
function resolveTargetRotation(
  currentRotation: number,
  sectorIndex: number,
  sectors: FortuneWheelSector[],
): number {
  const angles = resolveSectorAngles(sectors);
  const sector = angles[sectorIndex];
  if (!sector) {
    return currentRotation;
  }
  const delta = (((-sector.midDeg - currentRotation) % 360) + 360) % 360;
  return currentRotation + SPIN_TURNS * 360 + delta;
}

type SellerFortuneWheelGameProps = {
  sellerId: string;
  isAuthorized: boolean;
  isSelf: boolean;
};

/**
 * «Колесо фортуны» на витрине продавца — паритет web
 * `SellerFortuneWheelSection` + `SellerFortuneWheelSheet`. Один спин в день,
 * секцию выбирает сервер, клиент только анимирует остановку.
 */
export const SellerFortuneWheelGame = ({
  sellerId,
  isAuthorized,
  isSelf,
}: SellerFortuneWheelGameProps) => {
  const router = useRouter();
  const styles = useSellerGamesStyles();
  const queryClient = useQueryClient();
  const [showTitle, setShowTitle] = useState(true);
  const onCellLayout = useCallback((event: LayoutChangeEvent) => {
    setShowTitle(shouldShowSellerGameCardTitle(event.nativeEvent.layout.width));
  }, []);
  // ВРЕМЕННО для локального теста — паритет web allowSelfPlay.
  const allowSelfPlay = __DEV__;
  const hiddenForSelf = isSelf && !allowSelfPlay;

  const stateQuery = useSellerFortuneWheelStateQuery({
    sellerId,
    enabled: !hiddenForSelf,
  });
  const spinMutation = useSpinFortuneWheelMutation({ sellerId });
  const [sheetOpen, setSheetOpen] = useState(false);

  /**
   * Вращение: на web — обычный state + CSS-transition (как web-версия игры;
   * RN Animated на react-native-web ротор не крутит — см. паттерн
   * useHomeCatalogUsersStretchMenuAnimation), на native — reanimated.
   */
  const isWeb = Platform.OS === "web";
  const rotationShared = useSharedValue(0);
  const [webRotation, setWebRotation] = useState(0);
  /** Последний целевой угол — стартовая точка следующего спина. */
  const rotationValueRef = useRef(0);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [spinning, setSpinning] = useState(false);
  /** Результат текущего спина: от сервера получен, ждёт конца анимации. */
  const pendingResultRef = useRef<FortuneWheelSpin | null>(null);
  /** Раскрытый результат (после остановки колеса). */
  const [revealedResult, setRevealedResult] = useState<FortuneWheelSpin | null>(null);
  const [localError, setLocalError] = useState("");

  const rotorAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotationShared.value}deg` }],
  }));
  // Native — reanimated; web — угол и transition ставятся императивно
  // на DOM-ноду ротора в FortuneWheelView (RNW вырезает их из style).
  const rotorStyle = rotorAnimatedStyle;
  const rotorTransition = isWeb
    ? `transform ${SPIN_DURATION_MS}ms cubic-bezier(0.12, 0.75, 0.08, 1)`
    : undefined;

  useEffect(() => {
    return () => {
      if (settleTimerRef.current) {
        clearTimeout(settleTimerRef.current);
      }
    };
  }, []);

  const state = stateQuery.data;

  const sectors = useMemo(
    () => (Array.isArray(state?.sectors) ? state.sectors : []),
    [state],
  );

  const priorIndex = state?.todaySpin?.sectorIndex;
  const priorAngle =
    priorIndex == null ? 0 : -(resolveSectorAngles(sectors)[priorIndex]?.midDeg ?? 0);
  useEffect(() => {
    if (!spinning && !revealedResult && rotationValueRef.current === 0) {
      rotationShared.value = priorAngle;
    }
  }, [priorAngle, rotationShared, spinning, revealedResult]);

  if (hiddenForSelf || !state || state.enabled !== true) {
    return null;
  }

  const canSpin = state.canSpin === true;
  const todaySpin = state.todaySpin ?? null;
  const activeWin = state.activeWin ?? null;
  const showLoginTeaser = state.requiresAuth === true && !isAuthorized;

  const handleSpinSettled = () => {
    queryClient.invalidateQueries({
      queryKey: fortuneWheelQueryKeys.stateBySeller(String(sellerId)),
    });
  };

  const settleSpin = () => {
    if (settleTimerRef.current) {
      clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
    const result = pendingResultRef.current;
    if (!result) {
      setSpinning(false);
      return;
    }
    pendingResultRef.current = null;
    setRevealedResult(result);
    setSpinning(false);
    handleSpinSettled();
  };

  const handleSpin = async () => {
    if (!canSpin || spinning) {
      return;
    }
    setSpinning(true);
    setLocalError("");
    setRevealedResult(null);
    try {
      const result = await spinMutation.mutateAsync();
      if (!result || !Number.isInteger(result.sectorIndex)) {
        throw new Error(UI.SPIN_FALLBACK);
      }
      pendingResultRef.current = result;
      const target = resolveTargetRotation(
        rotationValueRef.current,
        result.sectorIndex,
        sectors,
      );
      rotationValueRef.current = target;
      if (isWeb) {
        // Web: CSS-transition из rotorStyle доезжает до target сама.
        setWebRotation(target);
      } else {
        rotationShared.value = withTiming(target, {
          duration: SPIN_DURATION_MS,
          easing: Easing.bezier(0.12, 0.75, 0.08, 1),
        });
      }
      // Результат раскрываем строго по таймеру — колбэки анимаций не нужны.
      settleTimerRef.current = setTimeout(settleSpin, SPIN_DURATION_MS + 100);
    } catch (error) {
      pendingResultRef.current = null;
      setSpinning(false);
      setLocalError(error instanceof Error ? error.message : UI.SPIN_FALLBACK);
    }
  };

  const playedResult = spinning ? null : (revealedResult ?? todaySpin ?? null);
  const prizeSectors = sectors
    .filter((sector) => sector?.enabled !== false)
    .slice()
    .sort((a, b) => b.discountPercent - a.discountPercent);
  const showWinResult = Boolean(playedResult?.result === "win" && playedResult?.prize);
  const showEmptyResult = Boolean(playedResult?.result === "empty");
  const winIsProduct = Boolean(showWinResult && playedResult?.prize?.prizeProductId);
  const landedIndex = revealedResult
    ? revealedResult.sectorIndex
    : (todaySpin?.sectorIndex ?? null);
  const playedExpiresAt =
    revealedResult?.prize?.expiresAt ?? todaySpin?.winExpiresAt ?? null;

  return (
    <View style={styles.gameCell} onLayout={onCellLayout}>
      <Pressable
        style={({ pressed }) => [styles.toggle, pressed && styles.togglePressed]}
        onPress={() => {
          setRevealedResult(null);
          setLocalError("");
          setSheetOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={UI.TITLE}
      >
        <GradientFill colors={["#242c3f", "#171d2b"]} style={styles.toggleGradient} />
        <View
          style={[styles.toggleContent, !showTitle && styles.toggleContentIconOnly]}
        >
          <FortuneWheelToggleIcon />
          {showTitle ? (
            <View style={styles.toggleHead}>
              <Text style={styles.toggleTitle} numberOfLines={1}>
                {UI.TITLE}
              </Text>
            </View>
          ) : null}
          <ChevronRight size={20} color="rgba(255, 255, 255, 0.85)" />
        </View>
      </Pressable>

      <SellerStorefrontSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={UI.TITLE}
        gameSubtitle={UI.SUBTITLE}
        closeLabel={UI.CLOSE}
      >
        {showLoginTeaser ? (
          <View style={styles.teaser}>
            <Text style={styles.teaserText}>{UI.LOGIN_TEASER}</Text>
            <AppButton
              label={UI.LOGIN_BUTTON}
              variant="primary"
              onPress={() => {
                setSheetOpen(false);
                router.push("/(auth)/login");
              }}
            />
          </View>
        ) : (
          <>
            <FortuneWheelView
              sectors={sectors}
              rotorStyle={rotorStyle}
              rotationDeg={isWeb ? webRotation || priorAngle : undefined}
              rotorTransition={spinning ? rotorTransition : undefined}
              spinning={spinning}
              landedIndex={spinning ? null : landedIndex}
              hubLabel={spinning ? UI.SPINNING : UI.SPIN}
              // canSpin с сервера (в development — без дневного лимита):
              // не блокируем хаб из-за локального playedResult.
              hubDisabled={!canSpin || sectors.length === 0 || spinning}
              onHubPress={() => void handleSpin()}
            />

            <ScrollView
              nestedScrollEnabled
              style={{ height: 152, flexGrow: 0, flexShrink: 0 }}
              contentContainerStyle={styles.feedback}
            >
              {showWinResult || showEmptyResult ? (
                <View
                  accessibilityLiveRegion="polite"
                  style={[
                    styles.result,
                    showWinResult && styles.resultWin,
                    styles.wheelResult,
                  ]}
                >
                  <Text style={styles.resultCaption}>{UI.RESULT_CAPTION}</Text>
                  <Text style={styles.resultTitle}>
                    {showWinResult
                      ? winIsProduct
                        ? UI.WIN_PRODUCT_TITLE(
                            playedResult?.prize?.prizeProductName ?? "",
                          )
                        : UI.WIN_TITLE(playedResult?.prize?.discountPercent ?? 0)
                      : UI.EMPTY_TITLE}
                  </Text>
                  <Text style={styles.resultText}>
                    {showWinResult
                      ? winIsProduct
                        ? playedResult?.cartPrize?.ok === false
                          ? (playedResult.cartPrize.message ?? UI.CART_PRIZE_ADD_FAILED)
                          : playedResult?.cartPrize?.alreadyInCart
                            ? UI.WIN_PRODUCT_ALREADY_IN_CART
                            : UI.WIN_PRODUCT_APPLIES
                        : UI.WIN_APPLIES
                      : UI.EMPTY_HINT}
                  </Text>
                  {showWinResult && playedExpiresAt ? (
                    <View style={styles.timerPill}>
                      <Text style={styles.timerPillText}>
                        ⏳ {UI.WIN_EXPIRES(formatExpiresTime(playedExpiresAt))}
                      </Text>
                    </View>
                  ) : null}
                </View>
              ) : localError ? (
                <Text style={[styles.hint, styles.hintError]} accessibilityRole="alert">
                  {localError}
                </Text>
              ) : activeWin && !canSpin && !spinning ? (
                <Text style={styles.hint}>
                  {activeWin.prizeProductId
                    ? UI.ACTIVE_PRODUCT_WIN_NOTICE(activeWin.prizeProductName ?? "")
                    : UI.ACTIVE_WIN_NOTICE(activeWin.discountPercent ?? 0)}
                </Text>
              ) : prizeSectors.length > 0 ? (
                <>
                  <Text style={styles.prizesTitle}>{UI.PRIZES_TITLE}</Text>
                  <View style={styles.prizesList}>
                    {prizeSectors.map((sector, index) => (
                      <View key={index} style={styles.prizeChip}>
                        <Text style={styles.prizeChipText}>
                          {sector.prizeProductId
                            ? UI.PRIZE_CHIP_PRODUCT
                            : UI.PRIZE_CHIP(
                                sector.discountPercent,
                                sector.durationHours,
                              )}
                        </Text>
                      </View>
                    ))}
                  </View>
                </>
              ) : null}
            </ScrollView>
          </>
        )}
      </SellerStorefrontSheet>
    </View>
  );
};
