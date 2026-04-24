import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import type { AttendanceRecord, AttendanceSettings, Session } from "../types";

const SETTINGS_KEY = "attendance.settings";
const SESSIONS_KEY = "attendance.sessions";
const RECORDS_KEY = "attendance.records";
const OPENROUTER_KEY = "attendance.openrouter.key";

export const DEFAULT_SETTINGS: AttendanceSettings = {
  aiProvider: "none",
  openRouterModel: "openai/gpt-4o-mini",
  ollamaBaseUrl: "http://localhost:11434",
  ollamaModel: "llama3.2:3b",
  voiceLanguage: "hi-IN"
};

export async function loadSettings(): Promise<AttendanceSettings> {
  const raw = await AsyncStorage.getItem(SETTINGS_KEY);
  if (!raw) {
    return DEFAULT_SETTINGS;
  }

  return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AttendanceSettings>) };
}

export async function saveSettings(settings: AttendanceSettings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export async function loadSessions(): Promise<Session[]> {
  return loadJson<Session[]>(SESSIONS_KEY, []);
}

export async function saveSessions(sessions: Session[]): Promise<void> {
  await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
}

export async function loadRecords(): Promise<AttendanceRecord[]> {
  return loadJson<AttendanceRecord[]>(RECORDS_KEY, []);
}

export async function saveRecords(records: AttendanceRecord[]): Promise<void> {
  await AsyncStorage.setItem(RECORDS_KEY, JSON.stringify(records));
}

export async function loadOpenRouterKey(): Promise<string> {
  return SecureStore.getItemAsync(OPENROUTER_KEY);
}

export async function saveOpenRouterKey(key: string): Promise<void> {
  if (key.trim()) {
    await SecureStore.setItemAsync(OPENROUTER_KEY, key.trim());
    return;
  }

  await SecureStore.deleteItemAsync(OPENROUTER_KEY);
}

async function loadJson<T>(key: string, fallback: T): Promise<T> {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) {
    return fallback;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
