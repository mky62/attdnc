import Voice from "@react-native-voice/voice";
import * as Speech from "expo-speech";
import { useRouter } from "expo-router";
import { Check, HelpCircle, RotateCcw, SkipForward, Undo2, X } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppButton } from "../src/components/AppButton";
import { useAttendance } from "../src/context/AttendanceContext";
import { classifyWithAi } from "../src/lib/ai";
import { classifyLocally } from "../src/lib/classifier";
import { colors } from "../src/theme/colors";
import type { AttendanceSource, AttendanceStatus } from "../src/types";

type SpeechResultsEvent = {
  value?: string[];
};

type SpeechErrorEvent = {
  error?: {
    message?: string;
  };
};

export default function AttendanceScreen() {
  const router = useRouter();
  const {
    currentSession,
    currentStudent,
    currentIndex,
    students,
    settings,
    openRouterKey,
    isComplete,
    markCurrent,
    undoLast,
    totals
  } = useAttendance();
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const processedStudentIdRef = useRef<string | null>(null);

  const handleTranscript = useCallback(
    async (text: string) => {
      if (!currentStudent || processedStudentIdRef.current === currentStudent.id) {
        return;
      }

      processedStudentIdRef.current = currentStudent.id;
      setProcessing(true);
      setTranscript(text);

      try {
        let result = classifyLocally(text);

        if (result.status === "unclear" && settings.aiProvider !== "none") {
          try {
            result = await classifyWithAi(text, settings, openRouterKey);
          } catch {
            result = { status: "unclear", source: settings.aiProvider as AttendanceSource };
          }
        }

        await markCurrent(result.status, text, result.source);
      } finally {
        setProcessing(false);
      }
    },
    [currentStudent, markCurrent, openRouterKey, settings]
  );

  const startListening = useCallback(async () => {
    setVoiceError("");
    setListening(true);

    try {
      await Voice.start(settings.voiceLanguage);
    } catch (error) {
      setListening(false);
      setVoiceError(error instanceof Error ? error.message : "Speech recognition did not start.");
    }
  }, [settings.voiceLanguage]);

  const repeatCurrent = useCallback(async () => {
    if (!currentStudent) {
      return;
    }

    processedStudentIdRef.current = null;
    setTranscript("");
    setVoiceError("");
    await Voice.stop().catch(() => undefined);
    setListening(false);

    Speech.stop();
    Speech.speak(currentStudent.name, {
      language: settings.voiceLanguage,
      rate: 0.88,
      onDone: () => {
        void startListening();
      },
      onError: () => {
        void startListening();
      }
    });
  }, [currentStudent, settings.voiceLanguage, startListening]);

  const manualMark = useCallback(
    async (status: AttendanceStatus, source: AttendanceSource = "manual") => {
      if (!currentStudent) {
        return;
      }

      processedStudentIdRef.current = currentStudent.id;
      await Voice.stop().catch(() => undefined);
      setListening(false);
      await markCurrent(status, transcript, source);
    },
    [currentStudent, markCurrent, transcript]
  );

  useEffect(() => {
    Voice.onSpeechResults = (event: SpeechResultsEvent) => {
      const text = event.value?.[0] ?? "";
      if (text) {
        void handleTranscript(text);
      }
    };
    Voice.onSpeechPartialResults = (event: SpeechResultsEvent) => {
      setTranscript(event.value?.[0] ?? "");
    };
    Voice.onSpeechEnd = () => {
      setListening(false);
    };
    Voice.onSpeechError = (event: SpeechErrorEvent) => {
      setListening(false);
      setVoiceError(event.error?.message ?? "Speech recognition stopped.");
    };

    return () => {
      Speech.stop();
      void Voice.destroy().then(Voice.removeAllListeners).catch(() => undefined);
    };
  }, [handleTranscript]);

  useEffect(() => {
    if (!currentSession) {
      router.replace("/");
      return;
    }

    if (isComplete) {
      router.replace("/summary");
      return;
    }

    void repeatCurrent();
  }, [currentSession, currentStudent?.id, isComplete, repeatCurrent, router]);

  async function undo() {
    await Voice.stop().catch(() => undefined);
    setListening(false);
    processedStudentIdRef.current = null;
    await undoLast();
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.progressRow}>
        <Text style={styles.progress}>
          {Math.min(currentIndex + 1, students.length)} / {students.length}
        </Text>
        <Text style={styles.meta}>
          {currentSession?.className} - {currentSession?.date}
        </Text>
      </View>

      <View style={styles.namePanel}>
        <Text style={styles.nameLabel}>Current student</Text>
        <Text adjustsFontSizeToFit numberOfLines={2} style={styles.name}>
          {currentStudent?.name ?? "Complete"}
        </Text>
        <Text style={[styles.listenState, listening && styles.listenStateActive]}>
          {processing ? "Processing response..." : listening ? "Listening..." : "Ready"}
        </Text>
      </View>

      <View style={styles.transcriptPanel}>
        <Text style={styles.panelTitle}>Heard response</Text>
        <Text style={styles.transcript}>{transcript || "Waiting for present / absent / haan / nahi..."}</Text>
        {voiceError ? (
          <Text style={styles.error}>
            {voiceError}
            {Platform.OS === "android" || Platform.OS === "ios"
              ? ""
              : " Native speech recognition needs a mobile development build."}
          </Text>
        ) : null}
      </View>

      <View style={styles.grid}>
        <AppButton label="Present" tone="success" icon={<Check color="#ffffff" size={18} />} onPress={() => void manualMark("present")} />
        <AppButton label="Absent" tone="danger" icon={<X color="#ffffff" size={18} />} onPress={() => void manualMark("absent")} />
        <AppButton label="Unclear" icon={<HelpCircle color={colors.ink} size={18} />} onPress={() => void manualMark("unclear")} />
        <AppButton label="Skip" icon={<SkipForward color={colors.ink} size={18} />} onPress={() => void manualMark("unclear", "skip")} />
      </View>

      <View style={styles.actions}>
        <AppButton label="Repeat" icon={<RotateCcw color={colors.ink} size={18} />} onPress={() => void repeatCurrent()} />
        <AppButton label="Undo" icon={<Undo2 color={colors.ink} size={18} />} onPress={() => void undo()} disabled={currentIndex === 0} />
      </View>

      <View style={styles.totals}>
        <Text style={styles.totalText}>Present {totals.present}</Text>
        <Text style={styles.totalText}>Absent {totals.absent}</Text>
        <Text style={styles.totalText}>Unclear {totals.unclear}</Text>
      </View>

      {settings.aiProvider === "openrouter" && !openRouterKey ? (
        <Text style={styles.warning} onPress={() => router.push("/settings")}>
          OpenRouter is selected, but no key is saved. Tap to open settings.
        </Text>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
    padding: 18,
    paddingBottom: 32
  },
  progressRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  progress: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: "900"
  },
  meta: {
    color: colors.muted,
    flexShrink: 1,
    fontSize: 13,
    textAlign: "right"
  },
  namePanel: {
    backgroundColor: colors.primaryDark,
    borderRadius: 8,
    gap: 12,
    minHeight: 230,
    justifyContent: "center",
    padding: 20
  },
  nameLabel: {
    color: "#d7fff7",
    fontSize: 13,
    fontWeight: "800",
    textTransform: "uppercase"
  },
  name: {
    color: "#ffffff",
    fontSize: 48,
    fontWeight: "900",
    letterSpacing: 0,
    lineHeight: 54
  },
  listenState: {
    color: "#d7fff7",
    fontSize: 16,
    fontWeight: "700"
  },
  listenStateActive: {
    color: "#ffffff"
  },
  transcriptPanel: {
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    gap: 7,
    padding: 14
  },
  panelTitle: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "800"
  },
  transcript: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22
  },
  error: {
    color: colors.negative,
    fontSize: 13,
    lineHeight: 19
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  actions: {
    flexDirection: "row",
    gap: 10
  },
  totals: {
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 14
  },
  totalText: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: "800"
  },
  warning: {
    color: colors.warning,
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 19
  }
});
