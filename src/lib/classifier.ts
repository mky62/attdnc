import type { AttendanceSource, AttendanceStatus } from "../types";

export type ClassificationResult = {
  status: AttendanceStatus;
  source: AttendanceSource;
};

const PRESENT_WORDS = [
  "present",
  "yes",
  "here",
  "haan",
  "han",
  "ha",
  "upasthit",
  "upasthit hoon",
  "available",
  "ji"
];

const ABSENT_WORDS = [
  "absent",
  "no",
  "not here",
  "nahi",
  "nahin",
  "anupasthit",
  "not present",
  "unavailable"
];

export function normalizeTranscript(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function classifyLocally(transcript: string): ClassificationResult {
  const normalized = normalizeTranscript(transcript);

  if (!normalized) {
    return { status: "unclear", source: "local" };
  }

  const hasAbsent = ABSENT_WORDS.some((word) => containsPhrase(normalized, word));
  const hasPresent = PRESENT_WORDS.some((word) => containsPhrase(normalized, word));

  if (hasPresent && !hasAbsent) {
    return { status: "present", source: "local" };
  }

  if (hasAbsent && !hasPresent) {
    return { status: "absent", source: "local" };
  }

  return { status: "unclear", source: "local" };
}

function containsPhrase(normalizedTranscript: string, phrase: string): boolean {
  const normalizedPhrase = normalizeTranscript(phrase);
  const pattern = new RegExp(`(^|\\s)${escapeRegExp(normalizedPhrase)}($|\\s)`, "u");
  return pattern.test(normalizedTranscript);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
