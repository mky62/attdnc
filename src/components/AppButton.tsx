import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "../theme/colors";

type AppButtonTone = "primary" | "neutral" | "success" | "danger";

type AppButtonProps = {
  label: string;
  onPress: () => void;
  icon?: ReactNode;
  tone?: AppButtonTone;
  disabled?: boolean;
};

export function AppButton({ label, onPress, icon, tone = "neutral", disabled = false }: AppButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles[tone],
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed
      ]}
    >
      <View style={styles.content}>
        {icon}
        <Text style={[styles.label, tone !== "neutral" && styles.inverseLabel]}>{label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16
  },
  content: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    justifyContent: "center"
  },
  label: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: "700"
  },
  inverseLabel: {
    color: "#ffffff"
  },
  primary: {
    backgroundColor: colors.primary,
    borderColor: colors.primary
  },
  neutral: {
    backgroundColor: colors.surface
  },
  success: {
    backgroundColor: colors.positive,
    borderColor: colors.positive
  },
  danger: {
    backgroundColor: colors.negative,
    borderColor: colors.negative
  },
  disabled: {
    opacity: 0.45
  },
  pressed: {
    transform: [{ scale: 0.98 }]
  }
});
