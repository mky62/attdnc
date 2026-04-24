import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AttendanceProvider } from "../src/context/AttendanceContext";
import { colors } from "../src/theme/colors";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AttendanceProvider>
        <Stack
          screenOptions={{
            contentStyle: { backgroundColor: colors.canvas },
            headerStyle: { backgroundColor: colors.canvas },
            headerTitleStyle: { color: colors.ink, fontWeight: "800" },
            headerShadowVisible: false
          }}
        >
          <Stack.Screen name="index" options={{ title: "Attendance" }} />
          <Stack.Screen name="attendance" options={{ title: "Voice Roll Call" }} />
          <Stack.Screen name="summary" options={{ title: "Summary" }} />
          <Stack.Screen name="settings" options={{ title: "Settings" }} />
        </Stack>
      </AttendanceProvider>
    </SafeAreaProvider>
  );
}
