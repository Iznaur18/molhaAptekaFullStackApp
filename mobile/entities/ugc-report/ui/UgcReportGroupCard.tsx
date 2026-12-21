import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

import type { UgcReportGroup } from "@/entities/ugc-report/api/ugcReportApi";
import { resolveUgcReports } from "@/entities/ugc-report/api/ugcReportApi";
import { PRODUCT_REPORTS_PAGE_UI } from "@/shared/config";
import { formatIsoDateTime } from "@/shared/lib";
import { useStaffReportGroupCardStyles } from "@/shared/theme/staffReportGroupCardStyles";

type UgcReportGroupCardProps = {
  group: UgcReportGroup;
  onResolved: () => void;
};

export const UgcReportGroupCard = ({ group, onResolved }: UgcReportGroupCardProps) => {
  const styles = useStaffReportGroupCardStyles();
  const [staffNote, setStaffNote] = useState("");
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  const hideLabel =
    group.targetType === "user"
      ? PRODUCT_REPORTS_PAGE_UI.ACTION_CLOSE_USER
      : group.targetType === "question"
        ? PRODUCT_REPORTS_PAGE_UI.ACTION_HIDE_QUESTION
        : PRODUCT_REPORTS_PAGE_UI.ACTION_HIDE_REVIEW;

  const handleResolve = async (resolution: "dismiss" | "hide") => {
    const note = staffNote.trim();
    if (!note) {
      setError("Укажите комментарий staff");
      return;
    }
    if (!group.seedReportId) {
      setError("Жалоба не найдена");
      return;
    }
    setError("");
    setIsBusy(true);
    try {
      await resolveUgcReports(group.seedReportId, { resolution, staffNote: note });
      onResolved();
    } catch (resolveError) {
      setError(resolveError instanceof Error ? resolveError.message : "Ошибка");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{group.targetPreview || group.targetId}</Text>
      <Text style={styles.count}>
        {PRODUCT_REPORTS_PAGE_UI.REPORTS_COUNT_LABEL(group.reportCount)}
      </Text>
      {group.reports.map((report) => (
        <View key={report._id}>
          <Text style={styles.reportMeta}>
            {PRODUCT_REPORTS_PAGE_UI.REPORT_ITEM_META(
              report.reporter?.userName?.trim() || report.reporter?._id || "",
              formatIsoDateTime(report.createdAt),
            )}
          </Text>
          <Text style={styles.reportText}>{report.reportText}</Text>
        </View>
      ))}
      <TextInput
        value={staffNote}
        onChangeText={setStaffNote}
        placeholder={PRODUCT_REPORTS_PAGE_UI.STAFF_NOTE_PLACEHOLDER}
        style={styles.staffInput}
        editable={!isBusy}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.actions}>
        <Pressable disabled={isBusy} onPress={() => void handleResolve("dismiss")}>
          <Text>{PRODUCT_REPORTS_PAGE_UI.ACTION_DISMISS}</Text>
        </Pressable>
        <Pressable disabled={isBusy} onPress={() => void handleResolve("hide")}>
          <Text>{hideLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
};
