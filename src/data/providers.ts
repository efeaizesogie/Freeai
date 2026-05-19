// Catalog of free-tier LLM providers and their models.
// Inspired by FreeLLMAPI (github.com/tashfeenahmed/freellmapi).
// All quotas/RPM/RPD figures are approximate and subject to each provider's TOS.

export type ProviderId =
  | "groq"
  | "openrouter"
  | "mistral"
  | "gemini"
  | "cerebras"
  | "sambanova"
  | "github"
  | "cloudflare"
  | "cohere"
  | "zai"
  | "nvidia";

export interface ModelInfo {
  /** Model id used when calling the provider's API. */
  id: string;
  /** Human-friendly label. */
  label: string;
  /** Optional context-window in tokens. */
  context?: number;
  /** Optional notes (e.g. "fast", "reasoning"). */
  tag?: string;
}

export interface ProviderInfo {
  id: ProviderId;
  name: string;
  /** One-line description shown on the catalog. */
  blurb: string;
  /** Aggregate monthly token budget label (display only). */
  budget: string;
  /** Where to sign up for an API key. */
  keyUrl: string;
  /** Brand accent colour for the catalog card. */
  accent: string;
  /** Models this provider exposes via FreeAI. */
  models: ModelInfo[];
  /** True when the provider can be called from the browser without a CORS proxy. */
  browserCallable: boolean;
  /** Reason shown in UI when browserCallable is false. */
  browserNote?: string;
}

export const PROVIDERS: ProviderInfo[] = [
  {
    id: "groq",
    name: "Groq",
    blurb: "Llama 3.3 70B, Llama 4 Scout, GPT-OSS 120B/20B, Qwen3 32B. 1000 RPD per model.",
    budget: "~30M tokens/mo per model",
    keyUrl: "https://console.groq.com/keys",
    accent: "#f55036",
    browserCallable: true,
    models: [
      { id: "llama-3.3-70b-versatile", label: "Llama 3.3 70B", context: 131072, tag: "general" },
      { id: "llama-3.1-8b-instant", label: "Llama 3.1 8B Instant", context: 131072, tag: "fast" },
      { id: "meta-llama/llama-4-scout-17b-16e-instruct", label: "Llama 4 Scout 17B", context: 131072 },
      { id: "openai/gpt-oss-120b", label: "GPT-OSS 120B", context: 131072 },
      { id: "openai/gpt-oss-20b", label: "GPT-OSS 20B", context: 131072 },
      { id: "qwen/qwen3-32b", label: "Qwen3 32B", context: 131072 },
    ],
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    blurb: "19 :free models — DeepSeek, Kimi, Qwen, Llama, Gemma, Nemotron, Tencent and more.",
    budget: "~6M tokens/mo per model",
    keyUrl: "https://openrouter.ai/keys",
    accent: "#9d6bff",
    browserCallable: true,
    models: [
      { id: "deepseek/deepseek-chat-v3.1:free", label: "DeepSeek V3.1", tag: "general" },
      { id: "deepseek/deepseek-r1:free", label: "DeepSeek R1", tag: "reasoning" },
      { id: "moonshotai/kimi-k2:free", label: "Kimi K2" },
      { id: "qwen/qwen3-235b-a22b:free", label: "Qwen3 235B", tag: "large" },
      { id: "qwen/qwen-2.5-72b-instruct:free", label: "Qwen 2.5 72B" },
      { id: "meta-llama/llama-3.3-70b-instruct:free", label: "Llama 3.3 70B" },
      { id: "google/gemma-3-27b-it:free", label: "Gemma 3 27B" },
      { id: "nvidia/llama-3.1-nemotron-70b-instruct:free", label: "Nemotron 70B" },
      { id: "tencent/hunyuan-a13b-instruct:free", label: "Tencent HY-A13B" },
      { id: "mistralai/mistral-small-3.2-24b-instruct:free", label: "Mistral Small 3.2 24B" },
    ],
  },
  {
    id: "mistral",
    name: "Mistral La Plateforme",
    blurb: "Mistral Large/Medium, Codestral, Devstral, Magistral. Largest free pool of any provider.",
    budget: "~1B tokens/mo shared",
    keyUrl: "https://console.mistral.ai/api-keys",
    accent: "#ff8a4c",
    browserCallable: true,
    models: [
      { id: "mistral-large-latest", label: "Mistral Large", tag: "flagship" },
      { id: "mistral-medium-latest", label: "Mistral Medium" },
      { id: "mistral-small-latest", label: "Mistral Small", tag: "fast" },
      { id: "codestral-latest", label: "Codestral", tag: "code" },
      { id: "open-mistral-nemo", label: "Mistral Nemo" },
      { id: "magistral-medium-latest", label: "Magistral Medium", tag: "reasoning" },
    ],
  },
  {
    id: "gemini",
    name: "Google Gemini",
    blurb: "Gemini 2.5 Flash, Flash-Lite and 3.x previews. 20 RPD per model.",
    budget: "~3M tokens/mo per model",
    keyUrl: "https://aistudio.google.com/app/apikey",
    accent: "#4285f4",
    browserCallable: true,
    models: [
      { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash", tag: "default" },
      { id: "gemini-2.5-flash-lite", label: "Gemini 2.5 Flash-Lite", tag: "fast" },
      { id: "gemini-2.0-flash", label: "Gemini 2.0 Flash" },
      { id: "gemini-2.0-flash-lite", label: "Gemini 2.0 Flash-Lite" },
    ],
  },
  {
    id: "cerebras",
    name: "Cerebras",
    blurb: "Qwen3 235B, GPT-OSS 120B, Llama 3.1 8B. 1M TPD shared. The fastest tokens you'll ever see.",
    budget: "~30M tokens/mo shared",
    keyUrl: "https://cloud.cerebras.ai",
    accent: "#ff5e3a",
    browserCallable: true,
    models: [
      { id: "llama3.1-8b", label: "Llama 3.1 8B", tag: "fast" },
      { id: "llama-3.3-70b", label: "Llama 3.3 70B" },
      { id: "qwen-3-235b-a22b-instruct-2507", label: "Qwen3 235B", tag: "large" },
      { id: "gpt-oss-120b", label: "GPT-OSS 120B" },
    ],
  },
  {
    id: "sambanova",
    name: "SambaNova",
    blurb: "DeepSeek V3.1/V3.2, Llama 4 Maverick, Llama 3.3 70B, Gemma 3 12B, GPT-OSS 120B.",
    budget: "~3M tokens/mo shared",
    keyUrl: "https://cloud.sambanova.ai/apis",
    accent: "#ee5253",
    browserCallable: true,
    models: [
      { id: "DeepSeek-V3.1", label: "DeepSeek V3.1" },
      { id: "Meta-Llama-3.3-70B-Instruct", label: "Llama 3.3 70B" },
      { id: "Llama-4-Maverick-17B-128E-Instruct", label: "Llama 4 Maverick 17B" },
      { id: "Gemma-3-12B-Instruct", label: "Gemma 3 12B" },
      { id: "gpt-oss-120b", label: "GPT-OSS 120B" },
    ],
  },
  {
    id: "github",
    name: "GitHub Models",
    blurb: "GPT-4.1, GPT-4o and more via Azure inference. 50 RPD on the free Copilot tier.",
    budget: "~18M tokens/mo (est)",
    keyUrl: "https://github.com/settings/tokens",
    accent: "#8b949e",
    browserCallable: true,
    models: [
      { id: "openai/gpt-4.1", label: "GPT-4.1" },
      { id: "openai/gpt-4.1-mini", label: "GPT-4.1 Mini", tag: "fast" },
      { id: "openai/gpt-4o", label: "GPT-4o" },
      { id: "openai/gpt-4o-mini", label: "GPT-4o Mini" },
    ],
  },
  {
    id: "cloudflare",
    name: "Cloudflare Workers AI",
    blurb: "Kimi K2, Qwen3 30B, GLM-4.7, Llama 4 Scout, IBM Granite 4. 10K Neurons/day.",
    budget: "~20M tokens/mo shared",
    keyUrl: "https://dash.cloudflare.com/profile/api-tokens",
    accent: "#f48120",
    browserCallable: false,
    browserNote: "Cloudflare Workers AI requires an account ID in the URL — set both in Settings.",
    models: [
      { id: "@cf/meta/llama-3.3-70b-instruct-fp8-fast", label: "Llama 3.3 70B (fast)" },
      { id: "@cf/meta/llama-4-scout-17b-16e-instruct", label: "Llama 4 Scout 17B" },
      { id: "@cf/qwen/qwen3-coder-30b-a3b-instruct", label: "Qwen3 30B Coder" },
      { id: "@cf/openai/gpt-oss-120b", label: "GPT-OSS 120B" },
      { id: "@cf/ibm-granite/granite-4.0-h-small", label: "Granite 4.0" },
    ],
  },
  {
    id: "zai",
    name: "Z.ai (Zhipu)",
    blurb: "GLM-4.5 Flash, GLM-4.7 Flash. Both :free, perpetually, no card needed.",
    budget: "~30M tokens/mo shared",
    keyUrl: "https://docs.z.ai/guides/develop/python/introduction",
    accent: "#06b6d4",
    browserCallable: true,
    models: [
      { id: "glm-4.5-flash", label: "GLM-4.5 Flash" },
      { id: "glm-4-flash", label: "GLM-4 Flash", tag: "fast" },
    ],
  },
  {
    id: "cohere",
    name: "Cohere",
    blurb: "Command R+ trial keys: 1000 calls/month, 20 RPM.",
    budget: "~1-2M tokens/mo shared",
    keyUrl: "https://dashboard.cohere.com/api-keys",
    accent: "#39594d",
    browserCallable: true,
    models: [
      { id: "command-r-plus", label: "Command R+", tag: "flagship" },
      { id: "command-r", label: "Command R" },
      { id: "command-a-03-2025", label: "Command-A" },
    ],
  },
  {
    id: "nvidia",
    name: "NVIDIA NIM",
    blurb: "Llama 3.1 70B and friends. Disabled by default — credit-based, not recurring.",
    budget: "credits-based",
    keyUrl: "https://build.nvidia.com",
    accent: "#76b900",
    browserCallable: false,
    browserNote: "NVIDIA NIM endpoints often block CORS — use a proxy for production.",
    models: [
      { id: "meta/llama-3.1-70b-instruct", label: "Llama 3.1 70B" },
      { id: "meta/llama-3.1-8b-instruct", label: "Llama 3.1 8B" },
    ],
  },
];

export const PROVIDER_BY_ID: Record<ProviderId, ProviderInfo> = Object.fromEntries(
  PROVIDERS.map((p) => [p.id, p]),
) as Record<ProviderId, ProviderInfo>;

/** Total displayed-model count across the catalog. */
export const TOTAL_MODEL_COUNT = PROVIDERS.reduce((n, p) => n + p.models.length, 0);
