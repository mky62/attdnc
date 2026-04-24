import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import { useRouter } from "expo-router";
import { CalendarDays, FileUp, Mic, Play, Settings } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppButton } from "../src/components/AppButton";
import { Field } from "../src/components/Field";
import { useAttendance } from "../src/context/AttendanceContext";
import { namesFromCsv, namesFromPaste } from "../src/lib/csv";
import { todayLocalDate } from "../src/lib/dates";
import { colors } from "../src/theme/colors";

export default function SetupScreen() {
  const router = useRouter();
  const { ready, sessions, startSession } = useAttendance();
  const [className, setClassName] = useState("");
  const [date, setDate] = useState(todayLocalDate());
  const [rosterText, setRosterText] = useState("");

  const names = useMemo(() => namesFromPaste(rosterText), [rosterText]);
  const lastSession = sessions[0];

  async function importCsv() {
    const result = await DocumentPicker.getDocumentAsync({
      type: ["text/csv", "text/comma-separated-values", "application/csv", "text/plain"],
      copyToCacheDirectory: true
    });

    if (result.canceled) {
      return;
    }

    const asset = result.assets[0];
    if (!asset?.uri) {
      return;
    }

    const contents = await FileSystem.readAsStringAsync(asset.uri);
    const importedNames = namesFromCsv(contents);

    if (importedNames.length === 0) {
      Alert.alert("No names found", "The CSV should contain student names in the first non-empty column.");
      return;
    }

    setRosterText(importedNames.join("\n"));
  }

  async function begin() {
    if (names.length === 0) {
      Alert.alert("Add names", "Paste names or import a CSV before starting attendance.");
      return;
    }

    await startSession({
      className,
      date,
      names
    });
    router.push("/attendance");
  }

  if (!ready) {
    return (
      <View style={styles.center}>
        <Text style={styles.loading}>Loading attendance data...</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.hero}>
        <View style={styles.iconBadge}>
          <Mic color="#ffffff" size={26} />
        </View>
        <View style={styles.heroText}>
          <Text style={styles.title}>Voice-first attendance</Text>
          <Text style={styles.subtitle}>Speak each name, listen for Hindi or English responses, and export the roll call.</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Field label="Class" value={className} onChangeText={setClassName} placeholder="Class 8 A" />
        <Field
          label="Date"
          value={date}
          onChangeText={setDate}
          placeholder="YYYY-MM-DD"
          right={<CalendarDays color={colors.muted} size={18} />}
        />
        <Field
          label="Names"
          value={rosterText}
          onChangeText={setRosterText}
          multiline
          placeholder={"Aarav Sharma\nDiya Patel\nKabir Singh"}
          helper={`${names.length} student${names.length === 1 ? "" : "s"} ready. Paste one name per line or import a CSV.`}
        />
      </View>

      <View style={styles.actions}>
        <AppButton label="Import CSV" icon={<FileUp color={colors.ink} size={18} />} onPress={importCsv} />
        <AppButton label="Start" icon={<Play color="#ffffff" size={18} />} tone="primary" onPress={begin} />
      </View>

      <AppButton label="Settings" icon={<Settings color={colors.ink} size={18} />} onPress={() => router.push("/settings")} />

      {lastSession ? (
        <View style={styles.history}>
          <Text style={styles.historyTitle}>Last saved session</Text>
          <Text style={styles.historyText}>
            {lastSession.className} on {lastSession.date}
          </Text>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 18,
    padding: 18,
    paddingBottom: 32
  },
  center: {
    alignItems: "center",
    backgroundColor: colors.canvas,
    flex: 1,
    justifyContent: "center"
  },
  loading: {
    color: colors.muted,
    fontSize: 16
  },
  hero: {
    alignItems: "center",
    flexDirection: "row",
    gap: 14
  },
  iconBadge: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 8,
    height: 54,
    justifyContent: "center",
    width: 54
  },
  heroText: {
    flex: 1,
    gap: 4
  },
  title: {
    color: colors.ink,
    fontSize: 25,
    fontWeight: "900",
    letterSpacing: 0
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20
  },
  section: {
    gap: 14
  },
  actions: {
    flexDirection: "row",
    gap: 10
  },
  history: {
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
    padding: 14
  },
  historyTitle: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "800"
  },
  historyText: {
    color: colors.muted,
    fontSize: 14
  }
});
