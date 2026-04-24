import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { classifyWithAi, parseAiStatusFromText } from "./ai";
import type { AttendanceSettings } from "../types";

const baseSettings: AttendanceSettings = {
  aiProvider: "openrouter",
  openRouterModel: "openai/gpt-4o-mini",
  ollamaBaseUrl: "http://localhost:11434",
  ollamaModel: "llama3.2:3b",
  voiceLanguage: "hi-IN"
};

describe("parseAiStatusFromText", () => {
  it("parses strict JSON status", () => {
    assert.equal(parseAiStatusFromText('{"status":"present"}'), "present");
    assert.equal(parseAiStatusFromText('{"status":"absent"}'), "absent");
  });

  it("falls back to unclear for invalid content", () => {
    assert.equal(parseAiStatusFromText("maybe"), "unclear");
  });
});

describe("classifyWithAi", () => {
  it("calls OpenRouter and parses the response", async () => {
    const fetcher = async () =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: "{\"status\":\"absent\"}" } }]
        }),
        { status: 200 }
      );

    assert.deepEqual(await classifyWithAi("nahi ji", baseSettings, "key", fetcher), {
      status: "absent",
      source: "openrouter"
    });
  });

  it("calls Ollama OpenAI-compatible endpoint", async () => {
    let calledUrl = "";
    const fetcher = async (url: RequestInfo | URL) => {
      calledUrl = String(url);
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: "{\"status\":\"present\"}" } }]
        }),
        { status: 200 }
      );
    };

    assert.deepEqual(
      await classifyWithAi("haan", { ...baseSettings, aiProvider: "ollama" }, "", fetcher),
      { status: "present", source: "ollama" }
    );
    assert.equal(calledUrl, "http://localhost:11434/v1/chat/completions");
  });
});
