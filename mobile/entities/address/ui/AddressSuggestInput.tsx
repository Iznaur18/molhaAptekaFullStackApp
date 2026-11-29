import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";

import { fetchAddressGeolocate } from "@/entities/address/api/fetchAddressGeolocate";
import {
  isAddressServiceUnavailable,
  resetAddressServiceUnavailable,
  subscribeAddressServiceAvailability,
} from "@/entities/address/api/addressServiceAvailability";
import { mapDadataSuggestion } from "@/entities/address/lib/mapDadataSuggestion";
import { resolveMapGeolocatePick } from "@/entities/address/lib/resolveMapGeolocatePick";
import { MapPointPicker } from "@/entities/maps/ui/MapPointPicker";
import { ADDRESS_DELIVERY_UI } from "@/shared/config";
import { textInputFocusScrollProps } from "@/shared/lib/scrollTextInputIntoViewOnFocus";
import { useAppTheme, useAppThemeSettings } from "@/shared/theme/AppThemeProvider";
import {
  useAddressSuggestStyles,
  useFormFieldStyles,
} from "@/shared/theme/formChromeStyles";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import {
  ADDRESS_SUGGEST_DEBOUNCE_MS,
  ADDRESS_SUGGEST_MIN_QUERY_LENGTH,
} from "../model/constants";
import { useAddressSuggestionsQuery } from "../model/useAddressSuggestionsQuery";
import type { AddressSuggestionDto, RuDeliveryAddressValue } from "../model/types";

const MAP_GEOLOCATE_DEBOUNCE_MS = 350;
/** Тёмная тема: action = серебро → фиолет на CTA карты (как «Добавить точку»). */
const DARK_MAP_DONE_BG = "#7c3aed";
const DARK_MAP_DONE_TEXT = "#ffffff";

type AddressSuggestInputProps = {
  value: RuDeliveryAddressValue;
  onChange: (next: RuDeliveryAddressValue) => void;
  disabled?: boolean;
  displayOnly?: boolean;
  placeholder?: string;
  label?: string;
  maxLength?: number;
  containerStyle?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
  inputStyle?: StyleProp<TextStyle>;
  showMap?: boolean;
  /** Паритет web `lineOpensMap`: тап по полю открывает карту. */
  lineOpensMap?: boolean;
  /** Паритет web `hideMapOpenButton`: без отдельной кнопки «Указать на карте». */
  hideMapOpenButton?: boolean;
  autoFocus?: boolean;
};

export type AddressSuggestInputHandle = {
  openMap: () => void;
};

export const AddressSuggestInput = forwardRef<
  AddressSuggestInputHandle,
  AddressSuggestInputProps
>(function AddressSuggestInput(
  {
    value,
    onChange,
    disabled = false,
    displayOnly = false,
    placeholder,
    label,
    maxLength,
    containerStyle,
    labelStyle,
    inputStyle,
    showMap = true,
    lineOpensMap = false,
    hideMapOpenButton = false,
    autoFocus = false,
  },
  ref,
) {
  const theme = useAppTheme();
  const { colorScheme } = useAppThemeSettings();
  const insets = useSafeAreaInsets();
  const fieldStyles = useFormFieldStyles();
  const suggestStyles = useAddressSuggestStyles();
  const valueRef = useRef(value);
  valueRef.current = value;
  const isDark = colorScheme === "dark";
  const mapDoneBg = isDark ? DARK_MAP_DONE_BG : theme.colors.action;
  const mapDoneText = isDark ? DARK_MAP_DONE_TEXT : theme.colors.onContrast;
  const geolocateSeqRef = useRef(0);
  const mapInputRef = useRef<TextInput>(null);
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [mapOpen, setMapOpen] = useState(false);
  const [mapSuggestPanelOpen, setMapSuggestPanelOpen] = useState(true);
  const [serviceDown, setServiceDown] = useState(() => isAddressServiceUnavailable());
  const [mapStatus, setMapStatus] = useState<"idle" | "loading" | "error">("idle");
  const [mapError, setMapError] = useState<string | null>(null);

  const trimmedLine = value.line.trim();
  const suggestEnabled =
    trimmedLine.length >= ADDRESS_SUGGEST_MIN_QUERY_LENGTH &&
    !value.selectedFromSuggest &&
    !serviceDown;

  useEffect(() => {
    return subscribeAddressServiceAvailability(() => {
      setServiceDown(isAddressServiceUnavailable());
    });
  }, []);

  useEffect(() => {
    if (!suggestEnabled) {
      setDebouncedQuery("");
      return undefined;
    }

    const timer = setTimeout(() => {
      setDebouncedQuery(trimmedLine);
    }, ADDRESS_SUGGEST_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [suggestEnabled, trimmedLine]);

  useEffect(() => {
    if (!mapOpen) {
      return undefined;
    }
    setMapSuggestPanelOpen(true);
    const focusTimer = setTimeout(() => {
      mapInputRef.current?.focus();
    }, 40);
    return () => clearTimeout(focusTimer);
  }, [mapOpen]);

  const activeQuery = suggestEnabled ? debouncedQuery : "";

  const suggestionsQuery = useAddressSuggestionsQuery({
    query: activeQuery,
    enabled: suggestEnabled && activeQuery.length >= ADDRESS_SUGGEST_MIN_QUERY_LENGTH,
  });

  const suggestions = suggestEnabled ? (suggestionsQuery.data ?? []) : [];
  const isSuggestFetching = suggestionsQuery.fetchStatus === "fetching";

  const patch = (patchValue: Partial<RuDeliveryAddressValue>) => {
    onChange({ ...valueRef.current, ...patchValue });
  };

  const handleLineChange = (text: string) => {
    if (mapOpen) {
      setMapSuggestPanelOpen(true);
    }
    setMapError(null);
    setMapStatus("idle");
    patch({
      line: text,
      selectedFromSuggest: false,
      fiasId: "",
      geo: null,
      regionCode: null,
      flat: "",
    });
  };

  const handleClearLine = () => {
    if (disabled) {
      return;
    }
    setMapError(null);
    setMapStatus("idle");
    setDebouncedQuery("");
    patch({
      line: "",
      selectedFromSuggest: false,
      fiasId: "",
      geo: null,
      regionCode: null,
      flat: "",
    });
  };

  const handlePickSuggestion = (suggestion: AddressSuggestionDto) => {
    const mapped = mapDadataSuggestion(suggestion);
    // Дом/участок: ФИАС или номер без ФИАС с координатами — иначе форма
    // крутит «выберите из подсказок», хотя пользователь уже кликнул дом.
    const isHouse = mapped.isComplete;
    setMapError(null);
    setMapStatus("idle");
    patch({
      line: mapped.line,
      fiasId: mapped.fiasId,
      geo: mapped.geo,
      regionCode: mapped.regionCode,
      selectedFromSuggest: isHouse,
    });
    setDebouncedQuery(isHouse ? "" : mapped.line);
    if (mapOpen) {
      setMapSuggestPanelOpen(!isHouse);
    }
  };

  const handleMapPointChange = ({ lat, lon }: { lat: number; lon: number }) => {
    if (disabled) {
      return;
    }

    setMapSuggestPanelOpen(false);
    const seq = ++geolocateSeqRef.current;
    patch({
      geo: { lat, lon },
      selectedFromSuggest: false,
      fiasId: "",
      regionCode: null,
      flat: "",
    });
    setMapStatus("loading");
    setMapError(null);

    setTimeout(() => {
      if (seq !== geolocateSeqRef.current) {
        return;
      }

      void fetchAddressGeolocate({ lat, lon })
        .then((list) => {
          if (seq !== geolocateSeqRef.current) {
            return;
          }
          const pick = resolveMapGeolocatePick(list);
          if (!pick) {
            setMapStatus("error");
            setMapError(ADDRESS_DELIVERY_UI.MAP_GEOLOCATE_EMPTY);
            return;
          }
          const mapped = mapDadataSuggestion(pick.suggestion);
          setMapStatus(pick.isHouse ? "idle" : "error");
          setMapError(pick.isHouse ? null : ADDRESS_DELIVERY_UI.MAP_GEOLOCATE_NO_HOUSE);
          patch({
            line: mapped.line,
            fiasId: mapped.fiasId,
            // Keep the user-chosen pin; DaData house centroid often differs.
            geo: { lat, lon },
            regionCode: mapped.regionCode,
            selectedFromSuggest: pick.isHouse,
          });
          setDebouncedQuery(pick.isHouse ? "" : mapped.line);
        })
        .catch((error: unknown) => {
          if (seq !== geolocateSeqRef.current) {
            return;
          }
          setMapStatus("error");
          setMapError(
            error instanceof Error && error.message
              ? error.message
              : ADDRESS_DELIVERY_UI.MAP_GEOLOCATE_ERROR,
          );
        });
    }, MAP_GEOLOCATE_DEBOUNCE_MS);
  };

  const mapOpensFromLine = displayOnly && showMap;
  const lineMapTrigger = lineOpensMap && showMap && !displayOnly;
  /** Тап по строке открывает карту (displayOnly или lineOpensMap — паритет web). */
  const lineOpensMapUi = mapOpensFromLine || lineMapTrigger;
  const openMapFromLine = () => {
    if (disabled) {
      return;
    }
    if (lineOpensMapUi) {
      setMapOpen(true);
    }
  };
  useImperativeHandle(ref, () => ({
    openMap: () => {
      if (!disabled && showMap) {
        setMapOpen(true);
      }
    },
  }));
  const showStandaloneMapButton =
    showMap && !displayOnly && !hideMapOpenButton && !lineOpensMap;

  const showMapStatusHints =
    showMap && !mapOpen && (mapStatus === "loading" || Boolean(mapError));

  const showInlineSuggestList =
    !displayOnly &&
    !lineMapTrigger &&
    !mapOpen &&
    suggestEnabled &&
    suggestions.length > 0;

  const showMapSearchList =
    mapOpen &&
    mapSuggestPanelOpen &&
    !disabled &&
    suggestions.length > 0 &&
    !value.selectedFromSuggest &&
    trimmedLine.length >= ADDRESS_SUGGEST_MIN_QUERY_LENGTH;

  const showMapSuggestNotes =
    mapOpen &&
    mapSuggestPanelOpen &&
    debouncedQuery.length >= ADDRESS_SUGGEST_MIN_QUERY_LENGTH;

  return (
    <View style={[suggestStyles.wrap, containerStyle]}>
      <Text style={[fieldStyles.labelStrong, labelStyle]}>
        {label ?? ADDRESS_DELIVERY_UI.LABEL_LINE}
      </Text>
      <View style={styles.inputRow}>
        {lineOpensMapUi ? (
          <Pressable
            style={[
              fieldStyles.input,
              fieldStyles.inputCompact,
              // Pressable принимает только ViewStyle; текстовая часть стиля
              // применяется ниже, к самому Text внутри.
              inputStyle as StyleProp<ViewStyle>,
              disabled ? styles.displayOnlyDisabled : null,
            ]}
            onPress={openMapFromLine}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={`${label ?? ADDRESS_DELIVERY_UI.LABEL_LINE}. ${ADDRESS_DELIVERY_UI.MAP_OPEN}`}
          >
            <Text
              style={[
                styles.displayOnlyText,
                {
                  color: value.line ? theme.colors.text : theme.colors.textMuted,
                },
              ]}
              numberOfLines={3}
            >
              {value.line || placeholder || ADDRESS_DELIVERY_UI.PLACEHOLDER_LINE}
            </Text>
          </Pressable>
        ) : (
          <TextInput
            style={[
              fieldStyles.input,
              fieldStyles.inputCompact,
              inputStyle,
              value.line && !disabled && !displayOnly ? styles.inputWithClear : null,
            ]}
            value={value.line}
            onChangeText={displayOnly ? undefined : handleLineChange}
            placeholder={placeholder ?? ADDRESS_DELIVERY_UI.PLACEHOLDER_LINE}
            placeholderTextColor={theme.colors.textMuted}
            editable={!disabled && !displayOnly}
            autoCorrect={false}
            autoFocus={autoFocus}
            maxLength={maxLength}
            caretHidden={displayOnly}
            showSoftInputOnFocus={!displayOnly}
            {...(displayOnly ? {} : textInputFocusScrollProps)}
          />
        )}
        {value.line && !disabled && !displayOnly ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={ADDRESS_DELIVERY_UI.CLEAR_LINE_ARIA}
            onPress={handleClearLine}
            hitSlop={8}
            style={styles.clearBtn}
          >
            <View
              style={[
                styles.clearBtnCircle,
                { backgroundColor: `${theme.colors.ink}14` },
              ]}
            >
              <Svg width={11} height={11} viewBox="0 0 12 12">
                <Path
                  d="M2.2 2.2l7.6 7.6M9.8 2.2L2.2 9.8"
                  stroke={theme.colors.textSecondary}
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  fill="none"
                />
              </Svg>
            </View>
          </Pressable>
        ) : null}
      </View>

      {serviceDown ? (
        <View
          style={[
            styles.serviceBanner,
            {
              borderColor: `${theme.colors.action}47`,
              backgroundColor: theme.colors.actionSoft,
            },
          ]}
        >
          <Text
            style={[styles.serviceBannerText, { color: theme.colors.textSecondary }]}
          >
            {ADDRESS_DELIVERY_UI.SERVICE_UNAVAILABLE}
          </Text>
          <Pressable
            disabled={disabled}
            onPress={() => {
              resetAddressServiceUnavailable();
              setServiceDown(false);
            }}
            style={[
              styles.serviceRetry,
              {
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.surface,
                opacity: disabled ? 0.6 : 1,
              },
            ]}
          >
            <Text
              style={{ color: theme.colors.action, fontWeight: "600", fontSize: 13 }}
            >
              {ADDRESS_DELIVERY_UI.SERVICE_RETRY}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {!displayOnly &&
      !lineMapTrigger &&
      !mapOpen &&
      suggestEnabled &&
      isSuggestFetching ? (
        <ActivityIndicator style={suggestStyles.loader} color={theme.colors.action} />
      ) : null}

      {showInlineSuggestList ? (
        <ScrollView
          style={suggestStyles.suggestions}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
        >
          {suggestions.map((item, index) => (
            <Pressable
              key={`${item.value}-${index}`}
              style={suggestStyles.suggestionRow}
              onPress={() => handlePickSuggestion(item)}
            >
              <Text style={suggestStyles.suggestionText}>{item.value}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      {!displayOnly &&
      !lineMapTrigger &&
      !mapOpen &&
      suggestEnabled &&
      !isSuggestFetching &&
      activeQuery.length >= ADDRESS_SUGGEST_MIN_QUERY_LENGTH &&
      suggestions.length === 0 ? (
        <Text style={fieldStyles.hint}>{ADDRESS_DELIVERY_UI.NO_SUGGESTIONS}</Text>
      ) : null}

      {showStandaloneMapButton ? (
        <View style={styles.mapBlock}>
          <Text style={fieldStyles.hint}>{ADDRESS_DELIVERY_UI.MAP_PICK_HINT}</Text>
          <Pressable
            disabled={disabled}
            onPress={() => setMapOpen(true)}
            style={{
              alignSelf: "flex-start",
              paddingVertical: 8,
              paddingHorizontal: 12,
              borderRadius: 10,
              backgroundColor: theme.colors.actionSoft,
              opacity: disabled ? 0.6 : 1,
            }}
          >
            <Text
              style={{ color: theme.colors.action, fontWeight: "600", fontSize: 14 }}
            >
              {ADDRESS_DELIVERY_UI.MAP_OPEN}
            </Text>
          </Pressable>
          {showMapStatusHints ? (
            <>
              {mapStatus === "loading" ? (
                <Text style={fieldStyles.hint}>
                  {ADDRESS_DELIVERY_UI.MAP_GEOLOCATE_LOADING}
                </Text>
              ) : null}
              {mapError ? (
                <Text style={[fieldStyles.hint, { color: theme.colors.danger }]}>
                  {mapError}
                </Text>
              ) : null}
            </>
          ) : null}
        </View>
      ) : null}

      {showMap && !displayOnly && !showStandaloneMapButton && showMapStatusHints ? (
        <View style={styles.mapBlock}>
          {mapStatus === "loading" ? (
            <Text style={fieldStyles.hint}>
              {ADDRESS_DELIVERY_UI.MAP_GEOLOCATE_LOADING}
            </Text>
          ) : null}
          {mapError ? (
            <Text style={[fieldStyles.hint, { color: theme.colors.danger }]}>
              {mapError}
            </Text>
          ) : null}
        </View>
      ) : null}

      {showMap && displayOnly && showMapStatusHints ? (
        <View style={styles.mapBlock}>
          {mapStatus === "loading" ? (
            <Text style={fieldStyles.hint}>
              {ADDRESS_DELIVERY_UI.MAP_GEOLOCATE_LOADING}
            </Text>
          ) : null}
          {mapError ? (
            <Text style={[fieldStyles.hint, { color: theme.colors.danger }]}>
              {mapError}
            </Text>
          ) : null}
        </View>
      ) : null}

      <Modal
        visible={mapOpen}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setMapOpen(false)}
      >
        <View
          style={{
            flex: 1,
            minHeight: Math.max(360, Math.floor((insets.top + 600) * 0.7)),
            backgroundColor: "#e8f0ea",
          }}
        >
          <MapPointPicker
            lat={value.geo?.lat ?? null}
            lon={value.geo?.lon ?? null}
            disabled={disabled}
            fill
            onPointChange={handleMapPointChange}
          />

          <View
            pointerEvents="box-none"
            style={[styles.mapTopOverlay, { paddingTop: Math.max(insets.top, 12) }]}
          >
            <View
              style={[
                styles.mapSearchCard,
                {
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.surface,
                },
              ]}
            >
              <TextInput
                ref={mapInputRef}
                style={[
                  styles.mapSearchInput,
                  { color: theme.colors.text },
                  value.line && !disabled ? styles.inputWithClear : null,
                ]}
                value={value.line}
                onChangeText={disabled ? undefined : handleLineChange}
                onFocus={() => setMapSuggestPanelOpen(true)}
                placeholder={placeholder ?? ADDRESS_DELIVERY_UI.PLACEHOLDER_LINE}
                placeholderTextColor={theme.colors.textMuted}
                editable={!disabled}
                autoCorrect={false}
                maxLength={maxLength}
                returnKeyType="search"
                accessibilityLabel={label ?? ADDRESS_DELIVERY_UI.LABEL_LINE}
              />
              {value.line && !disabled ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={ADDRESS_DELIVERY_UI.CLEAR_LINE_ARIA}
                  onPress={handleClearLine}
                  hitSlop={8}
                  style={styles.mapSearchClear}
                >
                  <View
                    style={[
                      styles.clearBtnCircle,
                      { backgroundColor: `${theme.colors.ink}14` },
                    ]}
                  >
                    <Svg width={11} height={11} viewBox="0 0 12 12">
                      <Path
                        d="M2.2 2.2l7.6 7.6M9.8 2.2L2.2 9.8"
                        stroke={theme.colors.textSecondary}
                        strokeWidth={1.6}
                        strokeLinecap="round"
                        fill="none"
                      />
                    </Svg>
                  </View>
                </Pressable>
              ) : null}
            </View>

            {showMapSearchList ? (
              <ScrollView
                style={[
                  styles.mapSuggestions,
                  {
                    borderColor: theme.colors.border,
                    backgroundColor: theme.colors.surface,
                  },
                ]}
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled
              >
                {suggestions.map((item, index) => (
                  <Pressable
                    key={`${item.value}-${index}`}
                    style={[
                      styles.mapSuggestionRow,
                      { borderBottomColor: theme.colors.border },
                    ]}
                    onPress={() => handlePickSuggestion(item)}
                  >
                    <Text
                      style={[styles.mapSuggestionText, { color: theme.colors.text }]}
                    >
                      {item.value}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            ) : null}

            {showMapSuggestNotes && isSuggestFetching ? (
              <Text style={[styles.mapNote, { color: theme.colors.textSecondary }]}>
                {ADDRESS_DELIVERY_UI.SUGGESTIONS_LOADING}
              </Text>
            ) : null}
            {showMapSuggestNotes && suggestionsQuery.isError ? (
              <Text style={[styles.mapNote, { color: theme.colors.danger }]}>
                {ADDRESS_DELIVERY_UI.SUGGEST_ERROR}
              </Text>
            ) : null}
            {showMapSuggestNotes &&
            !isSuggestFetching &&
            !suggestionsQuery.isError &&
            suggestions.length === 0 ? (
              <Text style={[styles.mapNote, { color: theme.colors.textSecondary }]}>
                {ADDRESS_DELIVERY_UI.NO_SUGGESTIONS}
              </Text>
            ) : null}
          </View>

          <View
            pointerEvents="box-none"
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              gap: 8,
              paddingHorizontal: 16,
              paddingTop: 24,
              paddingBottom: Math.max(insets.bottom, 16),
            }}
          >
            {mapStatus === "loading" ? (
              <Text style={[fieldStyles.hint, styles.overlayHint]}>
                {ADDRESS_DELIVERY_UI.MAP_GEOLOCATE_LOADING}
              </Text>
            ) : null}
            {mapError ? (
              <Text
                style={[
                  fieldStyles.hint,
                  styles.overlayCard,
                  { color: theme.colors.danger },
                ]}
              >
                {mapError}
              </Text>
            ) : null}
            {!mapSuggestPanelOpen && value.line ? (
              <Text
                style={[styles.overlayCard, { color: theme.colors.ink }]}
                numberOfLines={2}
              >
                {value.line}
              </Text>
            ) : null}
            <Pressable
              onPress={() => setMapOpen(false)}
              style={{
                paddingVertical: 14,
                borderRadius: 12,
                backgroundColor: mapDoneBg,
                alignItems: "center",
                shadowColor: mapDoneBg,
                shadowOpacity: 0.35,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 4 },
                elevation: 4,
              }}
            >
              <Text
                style={{
                  color: mapDoneText,
                  fontWeight: "700",
                  fontSize: 16,
                }}
              >
                {ADDRESS_DELIVERY_UI.MAP_DONE}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
});

const styles = StyleSheet.create({
  inputRow: {
    position: "relative",
    width: "100%",
  },
  inputWithClear: {
    paddingRight: 38,
  },
  displayOnlyText: {
    fontSize: 15,
    lineHeight: 22,
  },
  displayOnlyDisabled: {
    opacity: 0.6,
  },
  clearBtn: {
    position: "absolute",
    right: 8,
    top: 0,
    bottom: 0,
    width: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  clearBtnCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  mapTopOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    zIndex: 2,
    gap: 8,
    paddingHorizontal: 16,
  },
  mapSearchCard: {
    position: "relative",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    shadowColor: "#0f172a",
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  mapSearchInput: {
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    lineHeight: 20,
  },
  mapSearchClear: {
    position: "absolute",
    right: 8,
    top: 0,
    bottom: 0,
    width: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  mapSuggestions: {
    maxHeight: 220,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#0f172a",
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  mapSuggestionRow: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  mapSuggestionText: {
    fontSize: 14,
    lineHeight: 20,
  },
  mapNote: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.94)",
    fontSize: 13,
    lineHeight: 17,
    overflow: "hidden",
  },
  mapBlock: {
    gap: 6,
    marginTop: 8,
  },
  serviceBanner: {
    marginTop: 8,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
  },
  serviceBannerText: {
    flex: 1,
    minWidth: 160,
    fontSize: 13,
    lineHeight: 17,
  },
  serviceRetry: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
  },
  overlayHint: {
    paddingHorizontal: 4,
    textShadowColor: "rgba(255,255,255,0.9)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  overlayCard: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.94)",
    fontSize: 14,
    lineHeight: 18,
    overflow: "hidden",
  },
});
