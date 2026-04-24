import * as FileSystem from "expo-file-system";
import { useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { Download, Home, RotateCcw } from "lucide-react-native";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppButton } from "../src/components/AppButton";
import { StatusPill } from "../src/components/StatusPill";
import { useAttendance } from "../src/context/AttendanceContext";
import { exportAttendanceCsv } from "../src/lib/csv";
import { colors } from "../src/theme/colors";
import type { AttendanceStatus } from "../src/types";

const STATUS_OPTIONS: AttendanceStatus[] = ["present", "absent", "unclear"];

export default function SummaryScreen() {
  const router = useRouter();
  const { currentSession, currentRecords, totals, updateRecordStatus, resetCurrentSession } = useAttendance();

  if (!currentSession) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>No active session.</Text>
        <AppButton label="Home" icon={<Home color={colors.ink} size={18} />} onPress={() => router.replace("/")} />
      </View>
    );
  }

  async function exportCsv() {
    if (!currentSession) {
      return;
    }

    const csv = exportAttendanceCsv(currentSession, currentRecords);
    const safeClass = currentSession.className.replace(/[^a-z0-9_-]+/giu, "-").replace(/^-|-$/gu, "") || "class";
    const uri = `${FileSystem.cacheDirectory ?? ""}attendance-${safeClass}-${currentSession.date}.csv`;

    await FileSystem.writeAsStringAsync(uri, csv, {
      encoding: FileSystem.EncodingType.UTF8
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: "text/csv",
        dialogTitle: "Export attendance CSV"
      });
      return;
    }

    Alert.alert("CSV ready", uri);
  }

  function backHome() {
    resetCurrentSession();
    router.replace("/");
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{currentSession.className}</Text>
        <Text style={styles.subtitle}>{currentSession.date}</Text>
      </View>

      <View style={styles.totals}>
        <View style={styles.totalItem}>
          <Text style={styles.totalNumber}>{totals.present}</Text>
          <Text style={styles.totalLabel}>Present</Text>
        </View>
        <View style={styles.totalItem}>
          <Text style={styles.totalNumber}>{totals.absent}</Text>
          <Text style={styles.totalLabel}>Absent</Text>
        </View>
        <View style={styles.totalItem}>
          <Text style={styles.totalNumber}>{totals.unclear}</Text>
          <Text style={styles.totalLabel}>Unclear</Text>
        </View>
      </View>

      <View style={styles.actions}>
        <AppButton label="Export CSV" tone="primary" icon={<Download color="#ffffff" size={18} />} onPress={() => void exportCsv()} />
        <AppButton label="New session" icon={<RotateCcw color={colors.ink} size={18} />} onPress={backHome} />
      </View>

      <View style={styles.records}>
        {currentRecords.map((record) => (
          <View key={record.studentId} style={styles.record}>
            <View style={styles.recordTop}>
              <View style={styles.recordNameWrap}>
                <Text style={styles.recordName}>{record.name}</Text>
                <Text style={styles.recordMeta}>{record.rawTranscript || record.source}</Text>
              </View>
              <StatusPill status={record.status} />
            </View>
            <View style={styles.statusButtons}>
              {STATUS_OPTIONS.map((status) => (
                <AppButton
                  key={status}
                  label={status}
                  disabled={record.status === status}
                  onPress={() => void updateRecordStatus(record.studentId, status)}
                />
              ))}
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
    padding: 18,
    paddingBottom: 32
  },
  center: {
    alignItems: "center",
    backgroundColor: colors.canvas,
    flex: 1,
    gap: 14,
    justifyContent: "center",
    padding: 18
  },
  empty: {
    color: colors.muted,
    fontSize: 16
  },
  header: {
    gap: 4
  },
  title: {
    color: colors.ink,
    fontSize: 27,
    fontWeight: "900",
    letterSpacing: 0
  },
  subtitle: {
    color: colors.muted,
    fontSize: 15
  },
  totals: {
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 14
  },
  totalItem: {
    alignItems: "center",
    gap: 3
  },
  totalNumber: {
    color: colors.ink,
    fontSize: 26,
    fontWeight: "900"
  },
  totalLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "700"
  },
  actions: {
    flexDirection: "row",
    gap: 10
  },
  records: {
    gap: 12
  },
  record: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    gap: 12,
    padding: 14
  },
  recordTop: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between"
  },
  recordNameWrap: {
    flex: 1,
    gap: 3
  },
  recordName: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: "800"
  },
  recordMeta: {
    color: colors.muted,
    fontSize: 12
  },
  statusButtons: {
    flexDirection: "row",
    gap: 8
  }
});
