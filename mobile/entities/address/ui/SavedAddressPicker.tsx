import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { CHECKOUT_SAVED_ADDRESS_CUSTOM_ID } from "@/entities/address/lib/deliveryAddressFromSaved";
import { USER_SAVED_ADDRESSES_UI } from "@/shared/config";
import { nestedHorizontalScrollProps } from "@/shared/lib/nestedHorizontalScrollProps";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";

export type SavedAddressPickerItem = {
  id: string;
  label?: string;
  line: string;
  flat?: string;
  isDefault?: boolean;
};

type SavedAddressPickerProps = {
  addresses: SavedAddressPickerItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  disabled?: boolean;
  /** Ниже этого числа адресов список не показываем. */
  minCount?: number;
  sectionLabel: string;
  /** Подпись под заголовком — паритет web `.saved-address-picker__hint`. */
  sectionHint?: string | null;
  /** «Указать другой на карте» — в multiSelect через `onOtherPress`. */
  otherLabel?: string;
  otherSelected?: boolean;
  onOtherPress?: () => void;
  /**
   * Мультиселект: чекбоксы вместо радио.
   * Так веб выбирает точки самовывоза при создании товара.
   */
  multiSelect?: boolean;
  selectedIds?: readonly string[];
  onToggle?: (id: string) => void;
  /** Адрес без координат выбрать нельзя — точке нужны lat/lon. */
  isOptionDisabled?: (id: string) => boolean;
  optionHint?: (id: string) => string | null;
  layout?: "list" | "carousel";
};

/**
 * Радиогруппа сохранённых адресов + пункт «указать другой».
 * Порт `client/src/entities/address/ui/SavedAddressPicker.jsx` (+ его CSS).
 */
export const SavedAddressPicker = ({
  addresses,
  selectedId,
  onSelect,
  disabled = false,
  minCount = 1,
  sectionLabel,
  sectionHint = null,
  otherLabel,
  otherSelected = false,
  onOtherPress,
  multiSelect = false,
  selectedIds = [],
  onToggle,
  isOptionDisabled,
  optionHint,
  layout = "list",
}: SavedAddressPickerProps) => {
  const theme = useAppTheme();
  const isCarousel = layout === "carousel";

  if (!Array.isArray(addresses) || addresses.length < minCount) {
    return null;
  }

  const optionStyle = (active: boolean, dashed = false) => [
    styles.option,
    isCarousel && styles.optionCarousel,
    multiSelect && !isCarousel && styles.optionWithCheckbox,
    isCarousel
      ? {
          borderColor: active ? theme.colors.action : theme.colors.actionSoft,
          backgroundColor: active ? theme.colors.surface : theme.colors.actionSoft,
        }
      : {
          borderColor: active ? theme.colors.action : theme.colors.border,
          backgroundColor: dashed ? theme.colors.surfaceMuted : theme.colors.surface,
          borderStyle: dashed ? ("dashed" as const) : ("solid" as const),
        },
    active && !isCarousel && { borderWidth: 2 },
    active && isCarousel && styles.optionCarouselActive,
    disabled && styles.optionDisabled,
  ];

  const labelColor = (active: boolean) =>
    isCarousel ? (active ? theme.colors.text : theme.colors.action) : theme.colors.text;

  const renderCheckbox = (active: boolean) =>
    multiSelect && !isCarousel ? (
      <View
        style={[
          styles.checkbox,
          {
            borderColor: active ? theme.colors.action : theme.colors.border,
            backgroundColor: active ? theme.colors.action : "transparent",
          },
        ]}
      >
        {active ? (
          <Text style={[styles.checkboxTick, { color: theme.colors.onContrast }]}>
            ✓
          </Text>
        ) : null}
      </View>
    ) : null;

  const renderOption = (
    key: string,
    active: boolean,
    optionDisabled: boolean,
    onPress: () => void,
    content: ReactNode,
    accessibilityLabel?: string,
    dashed = false,
  ) => (
    <Pressable
      key={key}
      accessibilityRole={multiSelect ? "checkbox" : "radio"}
      accessibilityState={{ checked: active, disabled: optionDisabled }}
      accessibilityLabel={accessibilityLabel}
      disabled={optionDisabled}
      onPress={onPress}
      style={[optionStyle(active, dashed), optionDisabled && styles.optionDisabled]}
    >
      {renderCheckbox(active)}
      {multiSelect && !isCarousel ? (
        <View style={styles.optionBody}>{content}</View>
      ) : (
        content
      )}
    </Pressable>
  );

  const addressOptions = addresses.map((item) => {
    const active = multiSelect ? selectedIds.includes(item.id) : selectedId === item.id;
    const optionDisabled = disabled || isOptionDisabled?.(item.id) === true;
    const hint = optionHint?.(item.id) ?? null;
    const textColor = labelColor(active);

    return renderOption(
      item.id,
      active,
      optionDisabled,
      () => (multiSelect ? onToggle?.(item.id) : onSelect(item.id)),
      <>
        {item.label ? (
          <Text
            style={[
              styles.optionLabel,
              isCarousel && styles.optionLabelCarousel,
              { color: textColor },
            ]}
          >
            {item.label}
          </Text>
        ) : null}
        <Text
          style={[
            styles.optionLine,
            isCarousel && styles.optionLineCarousel,
            { color: textColor },
          ]}
          numberOfLines={isCarousel ? 4 : undefined}
        >
          {USER_SAVED_ADDRESSES_UI.FORMAT_LINE(item.line, item.flat ?? "")}
        </Text>
        {item.isDefault ? (
          <Text
            style={[
              styles.optionBadge,
              {
                color:
                  active || !isCarousel
                    ? theme.colors.textSecondary
                    : theme.colors.action,
              },
              !isCarousel && styles.optionBadgeList,
            ]}
          >
            {USER_SAVED_ADDRESSES_UI.LABEL_DEFAULT}
          </Text>
        ) : null}
        {hint ? (
          <Text
            style={[
              styles.optionBadge,
              !isCarousel && styles.optionBadgeList,
              { color: theme.colors.textMuted },
            ]}
          >
            {hint}
          </Text>
        ) : null}
      </>,
      item.label ?? USER_SAVED_ADDRESSES_UI.FORMAT_LINE(item.line, item.flat ?? ""),
    );
  });

  const showOther =
    Boolean(otherLabel) &&
    (multiSelect ? typeof onOtherPress === "function" : true);

  const otherOption = !showOther
    ? null
    : renderOption(
        CHECKOUT_SAVED_ADDRESS_CUSTOM_ID,
        multiSelect
          ? otherSelected
          : selectedId === CHECKOUT_SAVED_ADDRESS_CUSTOM_ID,
        disabled,
        () =>
          multiSelect
            ? onOtherPress?.()
            : onSelect(CHECKOUT_SAVED_ADDRESS_CUSTOM_ID),
        <Text
          style={[
            styles.optionLine,
            isCarousel && styles.optionLineCarousel,
            {
              color: labelColor(
                multiSelect
                  ? otherSelected
                  : selectedId === CHECKOUT_SAVED_ADDRESS_CUSTOM_ID,
              ),
            },
          ]}
          numberOfLines={isCarousel ? 4 : undefined}
        >
          {otherLabel}
        </Text>,
        otherLabel,
        multiSelect,
      );

  const listContent = (
    <>
      {addressOptions}
      {otherOption}
    </>
  );

  return (
    <View style={[styles.root, isCarousel && styles.rootCarousel]}>
      {!isCarousel ? (
        <>
          <Text style={[styles.label, { color: theme.colors.text }]}>
            {sectionLabel}
          </Text>
          {sectionHint ? (
            <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
              {sectionHint}
            </Text>
          ) : null}
        </>
      ) : null}
      {isCarousel ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.listCarouselScroll}
          contentContainerStyle={styles.listCarousel}
          accessibilityRole={multiSelect ? "list" : "radiogroup"}
          {...nestedHorizontalScrollProps}
        >
          {listContent}
        </ScrollView>
      ) : (
        <View
          style={styles.list}
          accessibilityRole={multiSelect ? "list" : "radiogroup"}
        >
          {listContent}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    gap: 8,
  },
  rootCarousel: {
    gap: 0,
  },
  label: {
    fontSize: 15.2,
    fontWeight: "700",
  },
  hint: {
    marginTop: -4,
    fontSize: 13.6,
    lineHeight: 19.7,
  },
  list: {
    gap: 8,
  },
  listCarouselScroll: {
    // web `.saved-address-picker__list--carousel` ≈ 97px с карточками 4.5rem
    minHeight: 97,
    flexGrow: 0,
  },
  listCarousel: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 12,
    paddingRight: 4,
  },
  option: {
    gap: 4,
    width: "100%",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 10,
  },
  optionWithCheckbox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  optionBody: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  checkbox: {
    width: 18,
    height: 18,
    marginTop: 2,
    borderRadius: 4,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxTick: {
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 14,
  },
  optionCarousel: {
    width: 168,
    minHeight: 97,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    flexGrow: 0,
    flexShrink: 0,
  },
  optionCarouselActive: {
    borderWidth: 2,
  },
  optionDisabled: {
    opacity: 0.55,
  },
  optionLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  optionLabelCarousel: {
    textAlign: "center",
  },
  optionLine: {
    fontSize: 14,
    lineHeight: 19.6,
  },
  optionLineCarousel: {
    fontSize: 13,
    lineHeight: 17,
    textAlign: "center",
  },
  optionBadge: {
    fontSize: 12,
    textAlign: "center",
  },
  optionBadgeList: {
    textAlign: "left",
  },
});
