import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { getRuRegionByCode } from "@molha/api-contract";

import { RuRegionPickerSheet } from "./RuRegionPickerSheet";
import { REGION_UI } from "@/shared/config";
import { useRuRegionSelectStyles } from "@/shared/theme/ruRegionSelectStyles";

type RuRegionSelectProps = {
  value: string;
  onChange: (code: string) => void;
  disabled?: boolean;
  label?: string;
  required?: boolean;
};

export function RuRegionSelect({
  value,
  onChange,
  disabled = false,
  label = REGION_UI.LABEL,
  required = false,
}: RuRegionSelectProps) {
  const styles = useRuRegionSelectStyles();
  const [open, setOpen] = useState(false);

  const selectedLabel = getRuRegionByCode(value)?.name ?? "";

  const openSheet = () => {
    if (disabled) return;
    setOpen(true);
  };

  return (
    <>
      <View style={styles.wrap}>
        {label ? (
          <Text style={styles.label}>
            {label}
            {required ? <Text style={styles.labelRequired}> *</Text> : null}
          </Text>
        ) : null}
        <Pressable
          style={[styles.trigger, disabled && styles.triggerDisabled]}
          disabled={disabled}
          onPress={openSheet}
          accessibilityRole="button"
          accessibilityLabel={selectedLabel || REGION_UI.PLACEHOLDER}
          accessibilityState={{ disabled, expanded: open }}
        >
          <Text
            style={[styles.value, !selectedLabel && styles.placeholder]}
            numberOfLines={1}
          >
            {selectedLabel || REGION_UI.PLACEHOLDER}
          </Text>
          <Text style={styles.chevron} accessibilityElementsHidden>
            ›
          </Text>
        </Pressable>
      </View>

      <RuRegionPickerSheet
        open={open}
        value={value}
        onClose={() => setOpen(false)}
        onSelect={(code) => {
          onChange(code);
          setOpen(false);
        }}
      />
    </>
  );
}
