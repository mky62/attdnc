import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { makeId } from "../lib/dates";
import {
  DEFAULT_SETTINGS,
  loadOpenRouterKey,
  loadRecords,
  loadSessions,
  loadSettings,
  saveOpenRouterKey,
  saveRecords,
  saveSessions,
  saveSettings
} from "../lib/storage";
import type {
  AttendanceRecord,
  AttendanceSettings,
  AttendanceSource,
  AttendanceStatus,
  AttendanceTotals,
  Session,
  Student
} from "../types";

type StartSessionInput = {
  className: string;
  date: string;
  names: string[];
};

type AttendanceContextValue = {
  ready: boolean;
  settings: AttendanceSettings;
  openRouterKey: string;
  sessions: Session[];
  currentSession: Session | null;
  students: Student[];
  currentIndex: number;
  records: AttendanceRecord[];
  currentRecords: AttendanceRecord[];
  currentStudent: Student | null;
  totals: AttendanceTotals;
  isComplete: boolean;
  startSession: (input: StartSessionInput) => Promise<void>;
  markCurrent: (status: AttendanceStatus, rawTranscript: string, source: AttendanceSource) => Promise<void>;
  undoLast: () => Promise<void>;
  updateRecordStatus: (studentId: string, status: AttendanceStatus) => Promise<void>;
  resetCurrentSession: () => void;
  updateSettings: (settings: AttendanceSettings) => Promise<void>;
  updateOpenRouterKey: (key: string) => Promise<void>;
};

const AttendanceContext = createContext<AttendanceContextValue | null>(null);

export function AttendanceProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<AttendanceSettings>(DEFAULT_SETTINGS);
  const [openRouterKey, setOpenRouterKey] = useState("");
  const [sessions, setSessions] = useState<Session[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [currentSession, setCurrentSession] = useState<Session | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    let mounted = true;

    async function hydrate() {
      const [storedSettings, storedSessions, storedRecords, storedOpenRouterKey] = await Promise.all([
        loadSettings(),
        loadSessions(),
        loadRecords(),
        loadOpenRouterKey()
      ]);

      if (!mounted) {
        return;
      }

      setSettings(storedSettings);
      setSessions(storedSessions);
      setRecords(storedRecords);
      setOpenRouterKey(storedOpenRouterKey ?? "");
      setReady(true);
    }

    void hydrate();

    return () => {
      mounted = false;
    };
  }, []);

  const currentRecords = useMemo(() => {
    if (!currentSession) {
      return [];
    }

    return records.filter((record) => record.sessionId === currentSession.id);
  }, [currentSession, records]);

  const currentStudent = students[currentIndex] ?? null;
  const isComplete = currentSession !== null && currentIndex >= students.length;

  const totals = useMemo<AttendanceTotals>(() => {
    return currentRecords.reduce(
      (accumulator, record) => {
        accumulator[record.status] += 1;
        accumulator.total += 1;
        return accumulator;
      },
      { present: 0, absent: 0, unclear: 0, total: 0 }
    );
  }, [currentRecords]);

  const startSession = useCallback(async (input: StartSessionInput) => {
    const session: Session = {
      id: makeId("session"),
      className: input.className.trim() || "Class",
      date: input.date,
      createdAt: new Date().toISOString()
    };
    const nextStudents = input.names.map((name) => ({ id: makeId("student"), name }));
    const nextSessions = [session, ...sessions];

    setCurrentSession(session);
    setStudents(nextStudents);
    setCurrentIndex(0);
    setSessions(nextSessions);
    await saveSessions(nextSessions);
  }, [sessions]);

  const markCurrent = useCallback(
    async (status: AttendanceStatus, rawTranscript: string, source: AttendanceSource) => {
      if (!currentSession || !currentStudent) {
        return;
      }

      const record: AttendanceRecord = {
        sessionId: currentSession.id,
        studentId: currentStudent.id,
        name: currentStudent.name,
        status,
        rawTranscript,
        source,
        markedAt: new Date().toISOString()
      };

      const withoutExisting = records.filter(
        (item) => item.sessionId !== currentSession.id || item.studentId !== currentStudent.id
      );
      const nextRecords = [...withoutExisting, record];

      setRecords(nextRecords);
      setCurrentIndex((value) => value + 1);
      await saveRecords(nextRecords);
    },
    [currentSession, currentStudent, records]
  );

  const undoLast = useCallback(async () => {
    if (!currentSession || currentIndex <= 0) {
      return;
    }

    const previousStudent = students[currentIndex - 1];
    if (!previousStudent) {
      return;
    }

    const nextRecords = records.filter(
      (record) => record.sessionId !== currentSession.id || record.studentId !== previousStudent.id
    );

    setRecords(nextRecords);
    setCurrentIndex((value) => Math.max(0, value - 1));
    await saveRecords(nextRecords);
  }, [currentIndex, currentSession, records, students]);

  const updateRecordStatus = useCallback(
    async (studentId: string, status: AttendanceStatus) => {
      const nextRecords = records.map((record) =>
        record.studentId === studentId ? { ...record, status, source: "manual" as const } : record
      );
      setRecords(nextRecords);
      await saveRecords(nextRecords);
    },
    [records]
  );

  const resetCurrentSession = useCallback(() => {
    setCurrentSession(null);
    setStudents([]);
    setCurrentIndex(0);
  }, []);

  const updateSettings = useCallback(async (nextSettings: AttendanceSettings) => {
    setSettings(nextSettings);
    await saveSettings(nextSettings);
  }, []);

  const updateOpenRouterKey = useCallback(async (key: string) => {
    setOpenRouterKey(key);
    await saveOpenRouterKey(key);
  }, []);

  const value = useMemo<AttendanceContextValue>(
    () => ({
      ready,
      settings,
      openRouterKey,
      sessions,
      currentSession,
      students,
      currentIndex,
      records,
      currentRecords,
      currentStudent,
      totals,
      isComplete,
      startSession,
      markCurrent,
      undoLast,
      updateRecordStatus,
      resetCurrentSession,
      updateSettings,
      updateOpenRouterKey
    }),
    [
      ready,
      settings,
      openRouterKey,
      sessions,
      currentSession,
      students,
      currentIndex,
      records,
      currentRecords,
      currentStudent,
      totals,
      isComplete,
      startSession,
      markCurrent,
      undoLast,
      updateRecordStatus,
      resetCurrentSession,
      updateSettings,
      updateOpenRouterKey
    ]
  );

  return <AttendanceContext.Provider value={value}>{children}</AttendanceContext.Provider>;
}

export function useAttendance() {
  const context = useContext(AttendanceContext);
  if (!context) {
    throw new Error("useAttendance must be used within AttendanceProvider");
  }

  return context;
}
