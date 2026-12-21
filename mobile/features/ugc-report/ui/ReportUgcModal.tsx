import { useState } from "react";
import { Modal, Pressable, Text, TextInput, View } from "react-native";

import { PRODUCT_REPORT_TEXT_MAX_CHARS, PRODUCT_REPORT_UI } from "@/shared/config";
import { useAppTheme } from "@/shared/theme/AppThemeProvider";

type ReportUgcModalProps = {
  visible: boolean;
  title: string;
  onSubmit: (reportText: string) => Promise<void>;
  onClose: () => void;
};

export const ReportUgcModal = ({
  visible,
  title,
  onSubmit,
  onClose,
}: ReportUgcModalProps) => {
  const theme = useAppTheme();
  const [reportText, setReportText] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = () => {
    if (isSubmitting) {
      return;
    }
    setReportText("");
    setError("");
    onClose();
  };

  const handleSubmit = async () => {
    const text = reportText.trim();
    if (!text || text.length > PRODUCT_REPORT_TEXT_MAX_CHARS) {
      return;
    }
    setIsSubmitting(true);
    setError("");
    try {
      await onSubmit(text);
      setReportText("");
      onClose();
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : PRODUCT_REPORT_UI.SUBMIT,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <Pressable
        style={{
          flex: 1,
          backgroundColor: "rgba(15,23,42,0.45)",
          justifyContent: "flex-end",
        }}
        onPress={handleClose}
      >
        <Pressable
          style={{
            backgroundColor: theme.colors.surface,
            padding: 16,
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            gap: 10,
          }}
          onPress={() => undefined}
        >
          <Text style={{ color: theme.colors.text, fontSize: 18, fontWeight: "600" }}>
            {title}
          </Text>
          <TextInput
            value={reportText}
            onChangeText={setReportText}
            placeholder={PRODUCT_REPORT_UI.PLACEHOLDER}
            placeholderTextColor={theme.colors.textMuted}
            multiline
            style={{
              minHeight: 96,
              borderWidth: 1,
              borderColor: theme.colors.border,
              borderRadius: 12,
              padding: 10,
              color: theme.colors.text,
            }}
          />
          {error ? <Text style={{ color: theme.colors.danger }}>{error}</Text> : null}
          <View style={{ flexDirection: "row", gap: 8, justifyContent: "flex-end" }}>
            <Pressable onPress={handleClose}>
              <Text style={{ color: theme.colors.text }}>
                {PRODUCT_REPORT_UI.CANCEL}
              </Text>
            </Pressable>
            <Pressable onPress={() => void handleSubmit()} disabled={isSubmitting}>
              <Text style={{ color: theme.colors.primary }}>
                {isSubmitting
                  ? PRODUCT_REPORT_UI.SUBMIT_LOADING
                  : PRODUCT_REPORT_UI.SUBMIT}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};
