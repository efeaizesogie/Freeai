import { PROVIDER_BY_ID, type ProviderId, type ProviderInfo } from "../data/providers";
import {
  loadModels,
  saveModels,
  type ChatMessage,
  type DiscoveredModel,
  type KeyStore,
} from "./storage";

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
/* Live model discovery                                                       */
/* -------------------------------------------------------------------------- */

type Lister = (
  apiKey: string,
  signal?: AbortSignal,
  extra?: { accountId?: string },
) => Promise<DiscoveredModel[]>;

async function getJson(
  url: string,
  apiKey: string | null,
  signal?: AbortSignal,
  extraHeaders: Record<string, string> = {},
): Promise<unknown> {
  const headers: Record<string, string> = { ...extraHeaders };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  const res = await fetch(url, { headers, signal });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`${res.status} ${res.statusText}${text ? ` — ${text.slice(0, 200)}` : ""}`);
  }
  return res.json();
}

/** Most providers follow the OpenAI `{ data: [{id, ...}] }` shape. */
async function listOpenAI(
  url: string,
  apiKey: string,
  signal?: AbortSignal,
  extraHeaders: Record<string, string> = {},
): Promise<DiscoveredModel[]> {
  const json = (await getJson(url, apiKey, signal, extraHeaders)) as {
    data?: { id?: string; name?: string }[];
  };
  return (json.data ?? [])
    .filter((m): m is { id: string; name?: string } => typeof m?.id === "string" && m.id.length > 0)
    .map((m) => ({ id: m.id, label: m.name }));
}

const LISTERS: Record<ProviderId, Lister> = {
  groq: (key, signal) =>
    listOpenAI("https://api.groq.com/openai/v1/models", key, signal),

  openrouter: async (_key, signal) => {
    // OpenRouter's /models is public; we deliberately filter to ":free" tier.
    const json = (await getJson("https://openrouter.ai/api/v1/models", null, signal)) as {
      data?: { id?: string; name?: string }[];
    };
    return (json.data ?? [])
      .filter((m): m is { id: string; name?: string } => typeof m?.id === "string")
      .filter((m) => m.id.endsWith(":free"))
      .map((m) => ({ id: m.id, label: m.name }));
  },

  mistral: (key, signal) => listOpenAI("https://api.mistral.ai/v1/models", key, signal),

  cerebras: (key, signal) => listOpenAI("https://api.cerebras.ai/v1/models", key, signal),

  sambanova: (key, signal) => listOpenAI("https://api.sambanova.ai/v1/models", key, signal),

  github: (key, signal) =>
    listOpenAI("https://models.github.ai/catalog/models", key, signal).catch(async () => {
      // Fallback path used by older GitHub Models endpoints.
      const json = (await getJson(
        "https://models.github.ai/inference/models",
        key,
        signal,
      )) as { data?: { id?: string }[] };
      return (json.data ?? [])
        .filter((m): m is { id: string } => typeof m?.id === "string")
        .map((m) => ({ id: m.id }));
    }),

  zai: (key, signal) =>
    listOpenAI("https://api.z.ai/api/paas/v4/models", key, signal),

  cohere: async (key, signal) => {
    // Cohere v1 returns `{ models: [{name, endpoints, ...}] }`.
    const json = (await getJson(
      "https://api.cohere.com/v1/models?page_size=200",
      key,
      signal,
    )) as { models?: { name?: string; endpoints?: string[] }[] };
    return (json.models ?? [])
      .filter(
        (m): m is { name: string; endpoints?: string[] } =>
          typeof m?.name === "string" && (m.endpoints ?? []).includes("chat"),
      )
      .map((m) => ({ id: m.name }));
  },

  gemini: async (key, signal) => {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
      key,
    )}`;
    const json = (await getJson(url, null, signal)) as {
      models?: { name?: string; displayName?: string; supportedGenerationMethods?: string[] }[];
    };
    return (json.models ?? [])
      .filter(
        (m): m is { name: string; displayName?: string; supportedGenerationMethods?: string[] } =>
          typeof m?.name === "string" &&
          (m.supportedGenerationMethods ?? []).includes("generateContent"),
      )
      .map((m) => ({
        id: m.name.replace(/^models\//, ""),
        label: m.displayName,
      }));
  },

  cloudflare: async (key, signal, extra) => {
    if (!extra?.accountId) throw new Error("Cloudflare needs an account ID.");
    const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
      extra.accountId,
    )}/ai/models/search?per_page=100&task=Text%20Generation`;
    const json = (await getJson(url, key, signal)) as {
      result?: { name?: string; description?: string }[];
    };
    return (json.result ?? [])
      .filter((m): m is { name: string; description?: string } => typeof m?.name === "string")
      .map((m) => ({ id: m.name }));
  },

  nvidia: (key, signal) =>
    listOpenAI("https://integrate.api.nvidia.com/v1/models", key, signal),
};

export async function discoverModels(
  provider: ProviderId,
  apiKey: string,
  extra?: { accountId?: string },
  signal?: AbortSignal,
): Promise<DiscoveredModel[]> {
  return LISTERS[provider](apiKey, signal, extra);
}

/* -------------------------------------------------------------------------- */
/* Router                                                                     */
/* -------------------------------------------------------------------------- */

/** Discover models for a provider and write the result to localStorage. */
async function ensureDiscovered(
  provider: ProviderId,
  apiKey: string,
  extra?: { accountId?: string },
): Promise<DiscoveredModel[]> {
  const cached = loadModels()[provider]?.models ?? [];
  if (cached.length > 0) return cached;
  try {
    const list = await LISTERS[provider](apiKey, undefined, extra);
    const next = loadModels();
    next[provider] = { models: list, fetchedAt: Date.now() };
    saveModels(next);
    return list;
  } catch {
    return [];
  }
}

/**
 * Pick a model for a given provider. Always prefers a live-discovered ID;
 * the catalog default is only used if discovery returned nothing.
 */
function pickModel(p: ProviderInfo): string {
  const live = loadModels()[p.id]?.models ?? [];
  if (live.length > 0) return live[0].id;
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
    return [{ provider: req.provider, model: req.model || pickModel(info) }];
  }
  const plan: { provider: ProviderId; model: string }[] = [];
  for (const provider of Object.keys(PROVIDER_BY_ID) as ProviderId[]) {
    const info = PROVIDER_BY_ID[provider];
    if (!info.browserCallable) continue;
    const stored = keys[provider];
    if (!stored?.apiKey) continue;
    plan.push({ provider, model: pickModel(info) });
  }
  return plan;
}

/** True when the provider's response code/body looks like a model-id problem. */
function isModelNotFound(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /\b(404|400)\b/.test(msg) && /(model|not found|does not exist|deprecated|unavailable)/i.test(msg);
}

export async function runChat(req: ChatRequest, keys: KeyStore): Promise<ChatResult> {
  // Lazy-discover models for everyone we plan to call. If a key is fresh
  // and the user hasn't opened Settings, this is what makes "auto" mode
  // not blow up on stale catalog IDs.
  if (req.provider) {
    const stored = keys[req.provider];
    if (stored?.apiKey) {
      await ensureDiscovered(req.provider, stored.apiKey, { accountId: stored.accountId });
    }
  } else {
    await Promise.all(
      (Object.keys(PROVIDER_BY_ID) as ProviderId[])
        .filter((p) => PROVIDER_BY_ID[p].browserCallable && keys[p]?.apiKey)
        .map((p) =>
          ensureDiscovered(p, keys[p]!.apiKey, { accountId: keys[p]!.accountId }),
        ),
    );
  }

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

    let model = step.model;
    let attempt = 0;
    while (true) {
      try {
        const content = await ADAPTERS[step.provider](
          stored.apiKey,
          model,
          messages,
          req.signal,
          { accountId: stored.accountId },
        );
        return { content, provider: step.provider, model };
      } catch (e) {
        // User pressed Stop — don't retry, just propagate.
        if (req.signal?.aborted) throw new Error("Request cancelled");

        // If the model id is stale, force a fresh /models pull and retry
        // once with the first live id. This is what makes "model not found"
        // self-heal without the user touching Settings.
        if (isModelNotFound(e) && attempt === 0) {
          attempt += 1;
          try {
            const fresh = await LISTERS[step.provider](
              stored.apiKey,
              req.signal,
              { accountId: stored.accountId },
            );
            if (fresh.length > 0) {
              const all = loadModels();
              all[step.provider] = { models: fresh, fetchedAt: Date.now() };
              saveModels(all);
              const nextId = fresh.find((m) => m.id !== model)?.id ?? fresh[0].id;
              model = nextId;
              continue;
            }
          } catch {
            /* fall through to error path below */
          }
        }

        const msg = e instanceof Error ? e.message : String(e);
        errors.push(`${step.provider} (${model}): ${msg}`);
        break;
      }
    }
  }
  throw new Error(`All providers failed.\n${errors.join("\n")}`);
}
