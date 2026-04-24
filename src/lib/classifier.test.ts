import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { classifyLocally, normalizeTranscript } from "./classifier";

describe("classifyLocally", () => {
  it("recognizes English present responses", () => {
    assert.deepEqual(classifyLocally("Present"), { status: "present", source: "local" });
    assert.deepEqual(classifyLocally("I am here"), { status: "present", source: "local" });
    assert.deepEqual(classifyLocally("yes"), { status: "present", source: "local" });
  });

  it("recognizes Hindi present responses written in Latin script", () => {
    assert.deepEqual(classifyLocally("haan"), { status: "present", source: "local" });
    assert.deepEqual(classifyLocally("upasthit hoon"), { status: "present", source: "local" });
  });

  it("recognizes absent responses", () => {
    assert.deepEqual(classifyLocally("absent"), { status: "absent", source: "local" });
    assert.deepEqual(classifyLocally("not here"), { status: "absent", source: "local" });
    assert.deepEqual(classifyLocally("nahi"), { status: "absent", source: "local" });
  });

  it("keeps conflicting or empty responses unclear", () => {
    assert.deepEqual(classifyLocally("present absent"), { status: "unclear", source: "local" });
    assert.deepEqual(classifyLocally(""), { status: "unclear", source: "local" });
  });
});

describe("normalizeTranscript", () => {
  it("normalizes punctuation and spacing", () => {
    assert.equal(normalizeTranscript("  YES, here!  "), "yes here");
  });
});
