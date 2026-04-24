import type { ReactNode } from "react";
import { StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";
import { colors } from "../theme/colors";

type FieldProps = TextInputProps & {
  label: string;
  helper?: string;
  right?: ReactNode;
};

export function Field({ label, helper, right, style, ...inputProps }: FieldProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {right}
      </View>
      <TextInput
        placeholderTextColor="#8a8172"
        style={[styles.input, inputProps.multiline && styles.multiline, style]}
        {...inputProps}
      />
      {helper ? <Text style={styles.helper}>{helper}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 7
  },
  labelRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  label: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "700"
  },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    color: colors.ink,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  multiline: {
    minHeight: 150,
    textAlignVertical: "top"
  },
  helper: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17
  }
});
