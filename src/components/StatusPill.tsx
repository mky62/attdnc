import { StyleSheet, Text, View } from "react-native";
import type { AttendanceStatus } from "../types";

export function StatusPill({ status }: { status: AttendanceStatus }) {
  return (
    <View style={[styles.pill, styles[status]]}>
      <Text style={styles.label}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  present: {
    backgroundColor: "#dff3e6"
  },
  absent: {
    backgroundColor: "#ffe2de"
  },
  unclear: {
    backgroundColor: "#fff0c2"
  },
  label: {
    color: "#202124",
    fontSize: 12,
    fontWeight: "800",
    textTransform: "capitalize"
  }
});
