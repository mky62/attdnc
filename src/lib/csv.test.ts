import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { exportAttendanceCsv, namesFromCsv, namesFromPaste, parseCsvRows } from "./csv";
import type { AttendanceRecord, Session } from "../types";

describe("namesFromPaste", () => {
  it("deduplicates pasted names while preserving order", () => {
    assert.deepEqual(namesFromPaste("Asha\nRavi\nasha\n"), ["Asha", "Ravi"]);
  });
});

describe("namesFromCsv", () => {
  it("extracts names from the first non-empty column", () => {
    assert.deepEqual(namesFromCsv("name,roll\nAsha,1\nRavi,2\n"), ["Asha", "Ravi"]);
  });

  it("handles quoted commas", () => {
    assert.deepEqual(namesFromCsv("student\n\"Patel, Diya\"\n"), ["Patel, Diya"]);
  });
});

describe("parseCsvRows", () => {
  it("parses quoted cells", () => {
    assert.deepEqual(parseCsvRows("a,\"b,b\",\"c\"\"d\""), [["a", "b,b", "c\"d"]]);
  });
});

describe("exportAttendanceCsv", () => {
  it("exports the required columns with escaped responses", () => {
    const session: Session = {
      id: "s1",
      className: "Class 8",
      date: "2026-04-24",
      createdAt: "2026-04-24T00:00:00.000Z"
    };
    const records: AttendanceRecord[] = [
      {
        sessionId: "s1",
        studentId: "u1",
        name: "Asha",
        status: "present",
        rawTranscript: "yes, here",
        source: "local",
        markedAt: "2026-04-24T01:00:00.000Z"
      }
    ];

    assert.equal(
      exportAttendanceCsv(session, records),
      'class,date,name,status,response,source,time\nClass 8,2026-04-24,Asha,present,"yes, here",local,2026-04-24T01:00:00.000Z'
    );
  });
});
