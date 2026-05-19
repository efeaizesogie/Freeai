import { PROVIDER_BY_ID, type ProviderId, type ProviderInfo } from "../data/providers";
import type { ChatMessage, KeyStore } from "./storage";

/**
 * Provider clients. Every adapter implements `chat()` and returns the
 * assistant's reply text. They all run client-side from the user's browser,
 * which is why providers without permissive CORS (Cloudflare, NVIDIA) are
 * marked `browserCallable: false` in the catalog.
 *
 * The router (`runChat`) lets the user either pick a specific provider/model
 * or fall back through the chain in catalog order until one succeeds —
 * the same idea as FreeLLMAPI's `model: "auto"` mode.
 */

export interface ChatRequest {
  messages: ChatMessage[];
  systemPrompt?: string;
  /** Specific provider/model. Omit for fallback-chain "auto" mode. */
  provider?: ProviderId;
  model?: string;
  signal?: AbortSignal;
}

export interface ChatResult {
  content: string;
  provider: ProviderId;
  model: string;
}

type Adapter = (
  apiKey: string,
  model: string,
  messages: ChatMessage[],
  signal?: AbortSignal,
  extra?: { accountId?: string },
) => Promise<string>;

/* -------------------------------------------------------------------------- */
/* Generic OpenAI-compatible POST                                             */
/* -------------------------------------------------------------------------- */

async function postOpenAI(
  url: string,
  apiKey: string,
  model: string,
  messages: ChatMessage[],
  signal?: AbortSignal,
  extraHeaders: Record<string, string> = {},
): Promise<string> {
  const body = {
    model,
    messages: messages.map((m) => ({ role: m.role, content: m.content })),
    temperature: 0.7,
  };
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      ...extraHeaders,
    },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`${res.status} ${res.statusText}${text ? ` — ${text.slice(0, 200)}` : ""}`);
  }
  const json = (await res.json()) as {
    choices?: { message?: { content?: string | null } }[];
  };
  const content = json.choices?.[0]?.message?.content ?? "";
  if (!content) throw new Error("Empty response from provider");
  return content;
}

/* -------------------------------------------------------------------------- */
/* Provider adapters                                                          */
/* -------------------------------------------------------------------------- */

const groq: Adapter = (key, model, messages, signal) =>
  postOpenAI("https://api.groq.com/openai/v1/chat/completions", key, model, messages, signal);

const openrouter: Adapter = (key, model, messages, signal) =>
  postOpenAI("https://openrouter.ai/api/v1/chat/completions", key, model, messages, signal, {
    "HTTP-Referer": typeof window !== "undefined" ? window.location.origin : "https://freeai.local",
    "X-Title": "FreeAI",
  });

const mistral: Adapter = (key, model, messages, signal) =>
  postOpenAI("https://api.mistral.ai/v1/chat/completions", key, model, messages, signal);

const cerebras: Adapter = (key, model, messages, signal) =>
  postOpenAI("https://api.cerebras.ai/v1/chat/completions", key, model, messages, signal);

const sambanova: Adapter = (key, model, messages, signal) =>
  postOpenAI("https://api.sambanova.ai/v1/chat/completions", key, model, messages, signal);

const github: Adapter = (key, model, messages, signal) =>
  postOpenAI("https://models.github.ai/inference/chat/completions", key, model, messages, signal);

const zai: Adapter = (key, model, messages, signal) =>
  postOpenAI("https://api.z.ai/api/paas/v4/chat/completions", key, model, messages, signal);

const cohere: Adapter = async (key, model, messages, signal) => {
  // Cohere has its own schema; we map OpenAI roles onto v2 chat.
  const res = await fetch("https://api.cohere.com/v2/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
    }),
    signal,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`${res.status} ${res.statusText}${text ? ` — ${text.slice(0, 200)}` : ""}`);
  }
  const json = (await res.json()) as { message?: { content?: { text?: string }[] } };
  const text = json.message?.content?.map((p) => p.text ?? "").join("") ?? "";
  if (!text) throw new Error("Empty response from Cohere");
  return text;
};

const gemini: Adapter = async (key, model, messages, signal) => {
  // Google's REST schema differs — system prompt is a separate field, and
  // each turn is a "content" with parts.
  const sys = messages.find((m) => m.role === "system");
  const turns = messages.filter((m) => m.role !== "system");
  const body: Record<string, unknown> = {
    contents: turns.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
  };
  if (sys) {
    body.systemInstruction = { parts: [{ text: sys.content }] };
  }
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model,
  )}:generateContent?key=${encodeURIComponent(key)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`${res.status} ${res.statusText}${text ? ` — ${text.slice(0, 200)}` : ""}`);
  }
  const json = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text =
    json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!text) throw new Error("Empty response from Gemini");
  return text;
};

const cloudflare: Adapter = async (key, model, messages, signal, extra) => {
  if (!extra?.accountId) throw new Error("Cloudflare requires an account ID — add it in Settings.");
  const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
    extra.accountId,
  )}/ai/v1/chat/completions`;
  return postOpenAI(url, key, model, messages, signal);
};

const nvidia: Adapter = (key, model, messages, signal) =>
  postOpenAI("https://integrate.api.nvidia.com/v1/chat/completions", key, model, messages, signal);

const ADAPTERS: Record<ProviderId, Adapter> = {
  groq,
  openrouter,
  mistral,
  cerebras,
  sambanova,
  github,
  zai,
  cohere,
  gemini,
  cloudflare,
  nvidia,
};

/* -------------------------------------------------------------------------- */
/* Router                                                                     */
/* -------------------------------------------------------------------------- */

function defaultModel(p: ProviderInfo): string {
  return p.models[0]?.id ?? "";
}

/**
 * Resolve which provider/model order to try. When `provider`/`model` is
 * specified we use exactly that. Otherwise we walk the catalog and keep
 * every provider that has an API key configured.
 */
function buildPlan(req: ChatRequest, keys: KeyStore): { provider: ProviderId; model: string }[] {
  if (req.provider) {
    const info = PROVIDER_BY_ID[req.provider];
    return [{ provider: req.provider, model: req.model || defaultModel(info) }];
  }
  const plan: { provider: ProviderId; model: string }[] = [];
  for (const provider of Object.keys(PROVIDER_BY_ID) as ProviderId[]) {
    const info = PROVIDER_BY_ID[provider];
    if (!info.browserCallable) continue;
    const stored = keys[provider];
    if (!stored?.apiKey) continue;
    plan.push({ provider, model: defaultModel(info) });
  }
  return plan;
}

export async function runChat(req: ChatRequest, keys: KeyStore): Promise<ChatResult> {
  const plan = buildPlan(req, keys);
  if (plan.length === 0) {
    throw new Error(
      req.provider
        ? "Add an API key for this provider in Settings to use it."
        : "Add at least one provider API key in Settings, then try again.",
    );
  }

  const messages: ChatMessage[] = [...req.messages];
  if (req.systemPrompt && !messages.some((m) => m.role === "system")) {
    messages.unshift({ role: "system", content: req.systemPrompt });
  }

  const errors: string[] = [];
  for (const step of plan) {
    const stored = keys[step.provider];
    if (!stored?.apiKey) {
      errors.push(`${step.provider}: no API key`);
      continue;
    }
    try {
      const content = await ADAPTERS[step.provider](
        stored.apiKey,
        step.model,
        messages,
        req.signal,
        { accountId: stored.accountId },
      );
      return { content, provider: step.provider, model: step.model };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      errors.push(`${step.provider} (${step.model}): ${msg}`);
      // Bail out immediately on user abort — no point retrying.
      if (req.signal?.aborted) throw new Error("Request cancelled");
    }
  }
  throw new Error(`All providers failed.\n${errors.join("\n")}`);
}
