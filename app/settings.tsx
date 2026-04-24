import { Save } from "lucide-react-native";
import { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppButton } from "../src/components/AppButton";
import { Field } from "../src/components/Field";
import { SegmentedControl } from "../src/components/SegmentedControl";
import { useAttendance } from "../src/context/AttendanceContext";
import { colors } from "../src/theme/colors";
import type { AiProvider, VoiceLanguage } from "../src/types";

export default function SettingsScreen() {
  const { settings, openRouterKey, updateSettings, updateOpenRouterKey } = useAttendance();
  const [aiProvider, setAiProvider] = useState<AiProvider>(settings.aiProvider);
  const [openRouterModel, setOpenRouterModel] = useState(settings.openRouterModel);
  const [openRouterKeyInput, setOpenRouterKeyInput] = useState(openRouterKey);
  const [ollamaBaseUrl, setOllamaBaseUrl] = useState(settings.ollamaBaseUrl);
  const [ollamaModel, setOllamaModel] = useState(settings.ollamaModel);
  const [voiceLanguage, setVoiceLanguage] = useState<VoiceLanguage>(settings.voiceLanguage);

  async function save() {
    await updateSettings({
      aiProvider,
      openRouterModel: openRouterModel.trim() || "openai/gpt-4o-mini",
      ollamaBaseUrl: ollamaBaseUrl.trim() || "http://localhost:11434",
      ollamaModel: ollamaModel.trim() || "llama3.2:3b",
      voiceLanguage
    });
    await updateOpenRouterKey(openRouterKeyInput);
    Alert.alert("Settings saved", "Voice and AI settings are ready for the next attendance session.");
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Voice</Text>
        <SegmentedControl
          value={voiceLanguage}
          onChange={setVoiceLanguage}
          options={[
            { label: "Hindi", value: "hi-IN" },
            { label: "English", value: "en-US" }
          ]}
        />
        <Text style={styles.helper}>This controls speech recognition and spoken names. Hindi mode still accepts common English responses.</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>AI fallback</Text>
        <SegmentedControl
          value={aiProvider}
          onChange={setAiProvider}
          options={[
            { label: "None", value: "none" },
            { label: "OpenRouter", value: "openrouter" },
            { label: "Ollama", value: "ollama" }
          ]}
        />
        <Text style={styles.helper}>
          Local keyword matching always runs first. AI is called only when the transcript is unclear.
        </Text>
      </View>

      {aiProvider === "openrouter" ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>OpenRouter</Text>
          <Field
            label="API key"
            value={openRouterKeyInput}
            onChangeText={setOpenRouterKeyInput}
            placeholder="sk-or-v1-..."
            secureTextEntry
            autoCapitalize="none"
            helper="BYOK only. This app stores the key on-device and sends unclear responses to OpenRouter cloud models."
          />
          <Field
            label="Model"
            value={openRouterModel}
            onChangeText={setOpenRouterModel}
            placeholder="openai/gpt-4o-mini"
            autoCapitalize="none"
          />
        </View>
      ) : null}

      {aiProvider === "ollama" ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ollama</Text>
          <Field
            label="Base URL"
            value={ollamaBaseUrl}
            onChangeText={setOllamaBaseUrl}
            placeholder="http://192.168.1.20:11434"
            autoCapitalize="none"
            helper="On a physical phone, use your computer's LAN IP instead of localhost."
          />
          <Field
            label="Model"
            value={ollamaModel}
            onChangeText={setOllamaModel}
            placeholder="llama3.2:3b"
            autoCapitalize="none"
            helper="Small local recommendations: llama3.2:3b, qwen2.5:3b, or phi3:mini."
          />
        </View>
      ) : null}

      <AppButton label="Save settings" tone="primary" icon={<Save color="#ffffff" size={18} />} onPress={() => void save()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 18,
    padding: 18,
    paddingBottom: 32
  },
  section: {
    gap: 12
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "900"
  },
  helper: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19
  }
});
