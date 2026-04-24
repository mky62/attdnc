export type AttendanceStatus = "present" | "absent" | "unclear";

export type AttendanceSource =
  | "local"
  | "openrouter"
  | "ollama"
  | "manual"
  | "skip";

export type AiProvider = "none" | "openrouter" | "ollama";

export type VoiceLanguage = "en-US" | "hi-IN";

export type Student = {
  id: string;
  name: string;
};

export type Session = {
  id: string;
  className: string;
  date: string;
  createdAt: string;
};

export type AttendanceRecord = {
  sessionId: string;
  studentId: string;
  name: string;
  status: AttendanceStatus;
  rawTranscript: string;
  source: AttendanceSource;
  markedAt: string;
};

export type AttendanceSettings = {
  aiProvider: AiProvider;
  openRouterModel: string;
  ollamaBaseUrl: string;
  ollamaModel: string;
  voiceLanguage: VoiceLanguage;
};

export type AttendanceTotals = {
  present: number;
  absent: number;
  unclear: number;
  total: number;
};
