import type { AttendanceRecord, Session } from "../types";

export function namesFromPaste(input: string): string[] {
  return uniqueNames(
    input
      .split(/\r?\n/u)
      .map((name) => name.trim())
      .filter(Boolean)
  );
}

export function namesFromCsv(input: string): string[] {
  const rows = parseCsvRows(input);
  const names = rows
    .map((row) => row.find((cell) => cell.trim().length > 0)?.trim() ?? "")
    .filter(Boolean);

  if (names[0] && /^(name|student|student name)$/iu.test(names[0])) {
    names.shift();
  }

  return uniqueNames(names);
}

export function exportAttendanceCsv(session: Session, records: AttendanceRecord[]): string {
  const header = ["class", "date", "name", "status", "response", "source", "time"];
  const rows = records.map((record) => [
    session.className,
    session.date,
    record.name,
    record.status,
    record.rawTranscript,
    record.source,
    record.markedAt
  ]);

  return [header, ...rows].map((row) => row.map(escapeCsvCell).join(",")).join("\n");
}

export function parseCsvRows(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    const next = input[index + 1];

    if (char === "\"" && inQuotes && next === "\"") {
      cell += "\"";
      index += 1;
      continue;
    }

    if (char === "\"") {
      inQuotes = !inQuotes;
      continue;
    }

    if (char === "," && !inQuotes) {
      row.push(cell);
      cell = "";
      continue;
    }

    if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") {
        index += 1;
      }
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      continue;
    }

    cell += char;
  }

  row.push(cell);
  rows.push(row);

  return rows.filter((items) => items.some((item) => item.trim().length > 0));
}

function uniqueNames(names: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  names.forEach((name) => {
    const key = name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(name);
    }
  });

  return result;
}

function escapeCsvCell(value: string): string {
  if (!/[",\n\r]/u.test(value)) {
    return value;
  }

  return `"${value.replace(/"/gu, "\"\"")}"`;
}
