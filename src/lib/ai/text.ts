/**
 * OpenAI-compatible chat helper. Works with OpenAI, DeepSeek, Moonshot,
 * Qwen (dashscope compatible mode) and any other provider that implements
 * /chat/completions. Falls back to deterministic mock responses when no API
 * key is configured so the whole app runs locally for free.
 */

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export function isTextAiConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

export function textModel(): string {
  return process.env.TEXT_MODEL ?? "gpt-4o-mini";
}

export function visionModel(): string {
  return process.env.VISION_MODEL ?? textModel();
}

export async function chatComplete(
  messages: string | ChatMessage[],
  opts?: {
    model?: string;
    temperature?: number;
    jsonMode?: boolean;
    maxTokens?: number;
  },
): Promise<string> {
  const resolved: ChatMessage[] =
    typeof messages === "string"
      ? [{ role: "user", content: messages }]
      : messages;
  if (!isTextAiConfigured()) {
    return mockComplete(resolved);
  }
  const baseUrl = (
    process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1"
  ).replace(/\/$/, "");
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: opts?.model ?? textModel(),
      temperature: opts?.temperature ?? 0.7,
      messages: resolved,
      ...(opts?.jsonMode ? { response_format: { type: "json_object" } } : {}),
      ...(opts?.maxTokens ? { max_tokens: opts.maxTokens } : {}),
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Text AI request failed (${res.status}): ${text.slice(0, 500)}`);
  }
  const data = (await res.json()) as {
    choices: { message: { content: string } }[];
  };
  return data.choices?.[0]?.message?.content ?? "";
}

/** Vision-capable completion: text prompt plus one or more image URLs/base64. */
export async function visionComplete(
  prompt: string,
  imageDataUrls: string[],
  opts?: { model?: string; jsonMode?: boolean; temperature?: number },
): Promise<string> {
  if (!isTextAiConfigured()) {
    return mockVision(prompt, imageDataUrls.length);
  }
  const baseUrl = (
    process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1"
  ).replace(/\/$/, "");
  const content: Array<
    { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }
  > = [{ type: "text", text: prompt }];
  for (const url of imageDataUrls) {
    content.push({ type: "image_url", image_url: { url } });
  }
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: opts?.model ?? visionModel(),
      temperature: opts?.temperature ?? 0.2,
      messages: [{ role: "user", content }],
      ...(opts?.jsonMode ? { response_format: { type: "json_object" } } : {}),
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Vision AI request failed (${res.status}): ${text.slice(0, 500)}`);
  }
  const data = (await res.json()) as {
    choices: { message: { content: string } }[];
  };
  return data.choices?.[0]?.message?.content ?? "";
}

/** Parse JSON from a model response, tolerating markdown fences. */
export function parseJsonResponse<T>(raw: string): T {
  let text = raw.trim();
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenceMatch) text = fenceMatch[1].trim();
  const start = text.search(/[[{]/);
  if (start > 0) text = text.slice(start);
  return JSON.parse(text) as T;
}

// ---------------------------------------------------------------------------
// Mock responses (no API key) — deterministic, clearly-labelled placeholders
// ---------------------------------------------------------------------------

function mockComplete(messages: ChatMessage[]): string {
  const system = messages.find((m) => m.role === "system")?.content ?? "";
  const user = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  // If the caller asked for JSON, return a schema-plausible placeholder.
  if (system.includes("JSON") || user.includes("JSON")) {
    return JSON.stringify({
      mock: true,
      note: "Mock response: configure OPENAI_API_KEY to get real results.",
      input_preview: user.slice(0, 200),
    });
  }
  return [
    "[Mock response — set OPENAI_API_KEY to enable real AI]",
    "",
    `You asked: ${user.slice(0, 300)}${user.length > 300 ? "…" : ""}`,
    "",
    "This placeholder is returned because no text model API key is configured.",
    "Every other part of the app (credits, billing, storage) runs normally.",
  ].join("\n");
}

function mockVision(prompt: string, imageCount: number): string {
  return JSON.stringify({
    mock: true,
    note: "Mock vision response: configure OPENAI_API_KEY for real analysis.",
    images_received: imageCount,
    prompt_preview: prompt.slice(0, 200),
  });
}
