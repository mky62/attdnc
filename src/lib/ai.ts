import type { AiProvider, AttendanceSettings, AttendanceSource, AttendanceStatus } from "../types";

type ChatMessage = {
  role: "system" | "user";
  content: string;
};

type ChatResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
};

type FetchLike = typeof fetch;

export type AiClassification = {
  status: AttendanceStatus;
  source: AttendanceSource;
};

export async function classifyWithAi(
  transcript: string,
  settings: AttendanceSettings,
  openRouterKey: string,
  fetcher: FetchLike = fetch
): Promise<AiClassification> {
  if (settings.aiProvider === "openrouter") {
    return classifyWithOpenRouter(transcript, settings.openRouterModel, openRouterKey, fetcher);
  }

  if (settings.aiProvider === "ollama") {
    return classifyWithOllama(transcript, settings.ollamaBaseUrl, settings.ollamaModel, fetcher);
  }

  return { status: "unclear", source: "local" };
}

export function parseAiStatusFromText(text: string): AttendanceStatus {
  const trimmed = text.trim();

  try {
    const parsed = JSON.parse(trimmed) as { status?: unknown };
    return normalizeAiStatus(parsed.status);
  } catch {
    return normalizeAiStatus(trimmed);
  }
}

async function classifyWithOpenRouter(
  transcript: string,
  model: string,
  apiKey: string,
  fetcher: FetchLike
): Promise<AiClassification> {
  if (!apiKey.trim()) {
    return { status: "unclear", source: "openrouter" };
  }

  const response = await fetcher("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "X-Title": "Voice Attendance Agent"
    },
    body: JSON.stringify({
      model,
      response_format: { type: "json_object" },
      messages: buildMessages(transcript)
    })
  });

  return parseChatResponse(response, "openrouter");
}

async function classifyWithOllama(
  transcript: string,
  baseUrl: string,
  model: string,
  fetcher: FetchLike
): Promise<AiClassification> {
  const url = `${baseUrl.replace(/\/+$/u, "")}/v1/chat/completions`;
  const response = await fetcher(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      response_format: { type: "json_object" },
      messages: buildMessages(transcript)
    })
  });

  return parseChatResponse(response, "ollama");
}

function buildMessages(transcript: string): ChatMessage[] {
  return [
    {
      role: "system",
      content:
        "Classify a teacher attendance response. Return only JSON with status: present, absent, or unclear. Hindi and English are both possible."
    },
    {
      role: "user",
      content: `Spoken response: ${transcript}`
    }
  ];
}

async function parseChatResponse(
  response: Response,
  source: Extract<AiProvider, "openrouter" | "ollama">
): Promise<AiClassification> {
  if (!response.ok) {
    return { status: "unclear", source };
  }

  const body = (await response.json()) as ChatResponse;
  const content = body.choices?.[0]?.message?.content ?? "";
  return { status: parseAiStatusFromText(content), source };
}

function normalizeAiStatus(value: unknown): AttendanceStatus {
  if (typeof value !== "string") {
    return "unclear";
  }

  const lowered = value.toLowerCase();
  if (lowered.includes("present") && !lowered.includes("absent")) {
    return "present";
  }

  if (lowered.includes("absent")) {
    return "absent";
  }

  return "unclear";
}
