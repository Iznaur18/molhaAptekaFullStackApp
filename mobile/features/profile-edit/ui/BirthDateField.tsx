import { createElement, useMemo, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";

import {
  formatBirthDateForInput,
  parseBirthDateInputToIsoDate,
} from "@/entities/user/lib/birthDateInputMask";
import { EDIT_PROFILE_UI } from "@/shared/config";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";
import { useEditProfileFormStyles } from "@/shared/theme/editProfileFormStyles";

type BirthDateFieldProps = {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  label: string;
};

const MONTH_LABELS_RU = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
] as const;

const CURRENT_YEAR = new Date().getFullYear();
const MIN_YEAR = 1900;
const YEAR_OPTIONS = Array.from(
  { length: CURRENT_YEAR - MIN_YEAR + 1 },
  (_, index) => CURRENT_YEAR - index,
);

const daysInMonth = (year: number, month: number): number => {
  if (!year || !month) return 31;
  return new Date(year, month, 0).getDate();
};

const pad2 = (value: number): string => String(value).padStart(2, "0");

const parseParts = (
  masked: string,
): { day: number; month: number; year: number } | null => {
  const iso = parseBirthDateInputToIsoDate(masked);
  if (!iso) return null;
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return null;
  return { day: d, month: m, year: y };
};

const toMasked = (day: number, month: number, year: number): string => {
  const maxDay = daysInMonth(year, month);
  const safeDay = Math.min(day, maxDay);
  return `${pad2(safeDay)}.${pad2(month)}.${year}`;
};

type WheelProps = {
  options: { value: number; label: string }[];
  selected: number;
  onSelect: (value: number) => void;
  style?: StyleProp<ViewStyle>;
  itemStyle?: StyleProp<TextStyle>;
  itemActiveStyle?: StyleProp<TextStyle>;
};

const WheelColumn = ({
  options,
  selected,
  onSelect,
  style,
  itemStyle,
  itemActiveStyle,
}: WheelProps) => (
  <ScrollView style={style} nestedScrollEnabled keyboardShouldPersistTaps="handled">
    {options.map((option) => {
      const active = option.value === selected;
      return (
        <Pressable
          key={option.value}
          onPress={() => onSelect(option.value)}
          style={{ paddingVertical: 10, paddingHorizontal: 6 }}
        >
          <Text
            style={[itemStyle, active && itemActiveStyle]}
            numberOfLines={1}
          >
            {option.label}
          </Text>
        </Pressable>
      );
    })}
  </ScrollView>
);

/** web `<input type="date">` / native: день · месяц · год. */
export const BirthDateField = ({
  value,
  onChange,
  disabled = false,
  label,
}: BirthDateFieldProps) => {
  const theme = useAppTheme();
  const styles = useEditProfileFormStyles();
  const [open, setOpen] = useState(false);

  const parts = parseParts(value);
  const [draftDay, setDraftDay] = useState(parts?.day ?? 1);
  const [draftMonth, setDraftMonth] = useState(parts?.month ?? 1);
  const [draftYear, setDraftYear] = useState(parts?.year ?? CURRENT_YEAR - 18);

  const dayOptions = useMemo(() => {
    const count = daysInMonth(draftYear, draftMonth);
    return Array.from({ length: count }, (_, index) => ({
      value: index + 1,
      label: pad2(index + 1),
    }));
  }, [draftMonth, draftYear]);

  const monthOptions = useMemo(
    () =>
      MONTH_LABELS_RU.map((monthLabel, index) => ({
        value: index + 1,
        label: monthLabel,
      })),
    [],
  );

  const yearOptions = useMemo(
    () => YEAR_OPTIONS.map((year) => ({ value: year, label: String(year) })),
    [],
  );

  const displayValue = value.trim()
    ? value
    : EDIT_PROFILE_UI.PLACEHOLDER_BIRTH_DATE;

  const openPicker = () => {
    if (disabled) return;
    const next = parseParts(value);
    setDraftDay(next?.day ?? 1);
    setDraftMonth(next?.month ?? 1);
    setDraftYear(next?.year ?? CURRENT_YEAR - 18);
    setOpen(true);
  };

  const commit = () => {
    onChange(toMasked(draftDay, draftMonth, draftYear));
    setOpen(false);
  };

  const clear = () => {
    onChange("");
    setOpen(false);
  };

  if (Platform.OS === "web") {
    const isoValue = parseBirthDateInputToIsoDate(value) ?? "";
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.input}>
          {createElement("input", {
            type: "date",
            value: isoValue,
            disabled,
            max: `${CURRENT_YEAR}-12-31`,
            min: `${MIN_YEAR}-01-01`,
            onChange: (event: { target: { value: string } }) => {
              const nextIso = event.target.value;
              onChange(nextIso ? formatBirthDateForInput(nextIso) : "");
            },
            style: {
              width: "100%",
              border: "none",
              outline: "none",
              background: "transparent",
              color: theme.colors.text,
              font: "inherit",
              fontSize: 15,
              padding: 0,
              margin: 0,
            },
          })}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        style={[styles.selectTrigger, disabled && styles.selectTriggerDisabled]}
        disabled={disabled}
        onPress={openPicker}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <Text
          style={[
            styles.selectValue,
            !value.trim() ? { color: theme.colors.textMuted } : null,
          ]}
          numberOfLines={1}
        >
          {displayValue}
        </Text>
        <Text style={styles.selectChevron}>▾</Text>
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          style={styles.birthDateBackdrop}
          onPress={() => setOpen(false)}
        />
        <View style={styles.birthDateSheet}>
          <Text style={styles.birthDateSheetTitle}>{label}</Text>
          <View style={styles.birthDateWheels}>
            <WheelColumn
              options={dayOptions}
              selected={Math.min(draftDay, dayOptions.length)}
              onSelect={setDraftDay}
              style={styles.birthDateWheel}
              itemStyle={styles.birthDateWheelItem}
              itemActiveStyle={styles.birthDateWheelItemActive}
            />
            <WheelColumn
              options={monthOptions}
              selected={draftMonth}
              onSelect={(month) => {
                setDraftMonth(month);
                setDraftDay((day) => Math.min(day, daysInMonth(draftYear, month)));
              }}
              style={styles.birthDateWheelMonth}
              itemStyle={styles.birthDateWheelItem}
              itemActiveStyle={styles.birthDateWheelItemActive}
            />
            <WheelColumn
              options={yearOptions}
              selected={draftYear}
              onSelect={(year) => {
                setDraftYear(year);
                setDraftDay((day) => Math.min(day, daysInMonth(year, draftMonth)));
              }}
              style={styles.birthDateWheel}
              itemStyle={styles.birthDateWheelItem}
              itemActiveStyle={styles.birthDateWheelItemActive}
            />
          </View>
          <View style={styles.birthDateActions}>
            <Pressable
              onPress={clear}
              style={styles.birthDateSecondaryBtn}
              accessibilityRole="button"
            >
              <Text style={styles.birthDateSecondaryBtnText}>
                {EDIT_PROFILE_UI.CLEAR_FIELD}
              </Text>
            </Pressable>
            <Pressable
              onPress={commit}
              style={styles.birthDatePrimaryBtn}
              accessibilityRole="button"
            >
              <Text style={styles.birthDatePrimaryBtnText}>
                {EDIT_PROFILE_UI.SUBMIT}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
};
