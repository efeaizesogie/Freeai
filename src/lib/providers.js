// Static provider catalog — mirrors the FreeLLMAPI free-tier landing page.
// Used for the catalog screen and to enrich the model picker.

export const PROVIDERS = [
  {
    id: 'google',
    name: 'Google Gemini',
    budget: '~3M / mo · per model',
    notes: 'Gemini 2.5 Flash · Flash-Lite · 3.1 Pro/Flash previews. 20 RPD per model.',
    href: 'https://ai.google.dev',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    budget: '~6M / mo · per model',
    notes: '19 :free models — DeepSeek, Kimi, Qwen, Llama, Gemma, Nemotron, Tencent HY3.',
    href: 'https://openrouter.ai',
  },
  {
    id: 'cerebras',
    name: 'Cerebras',
    budget: '~30M / mo · shared',
    notes: 'Qwen3 235B · GPT-OSS 120B · Llama 3.1 8B. 1M TPD · 30 RPM. Fastest tokens around.',
    href: 'https://cerebras.ai',
  },
  {
    id: 'groq',
    name: 'Groq',
    budget: '~30M / mo · per model',
    notes: 'Llama 3.3 70B · Llama 4 Scout · GPT-OSS 120B/20B · Qwen3 32B. 1000 RPD.',
    href: 'https://groq.com',
  },
  {
    id: 'mistral',
    name: 'Mistral La Plateforme',
    budget: '~1B / mo · shared',
    notes: 'Mistral Large/Medium · Codestral · Devstral · Magistral. The biggest free pool.',
    href: 'https://mistral.ai',
  },
  {
    id: 'github',
    name: 'GitHub Models',
    budget: '~18M / mo · est.',
    notes: 'GPT-4.1 · GPT-4o. 50 RPD on the free Copilot tier.',
    href: 'https://github.com/marketplace/models',
  },
  {
    id: 'sambanova',
    name: 'SambaNova',
    budget: '~3M / mo · shared',
    notes: 'DeepSeek V3.1/V3.2 · Llama 4 Maverick · Llama 3.3 70B · Gemma 3 12B · GPT-OSS 120B.',
    href: 'https://cloud.sambanova.ai',
  },
  {
    id: 'cloudflare',
    name: 'Cloudflare Workers AI',
    budget: '~20M / mo · shared',
    notes: 'Kimi K2.5/K2.6 · Qwen3 30B · GLM-4.7 Flash · Llama 4 Scout · IBM Granite 4.0.',
    href: 'https://developers.cloudflare.com/workers-ai',
  },
  {
    id: 'zai',
    name: 'Z.ai (Zhipu)',
    budget: '~30M / mo · shared',
    notes: 'GLM-4.5 Flash · GLM-4.7 Flash. Both :free, perpetually, no card.',
    href: 'https://docs.z.ai',
  },
  {
    id: 'cohere',
    name: 'Cohere',
    budget: '~1-2M / mo · shared',
    notes: 'Command R+. Trial key: 1000 calls/month, 20 RPM.',
    href: 'https://cohere.com',
  },
  {
    id: 'nvidia',
    name: 'NVIDIA NIM',
    budget: 'credits · disabled by default',
    notes: 'Llama 3.1 70B. Credit-based, not recurring.',
    href: 'https://build.nvidia.com',
  },
];

// Heuristic: infer provider from a model id like "openrouter/deepseek/...", "groq/llama-3.3", "google/gemini-2.5-flash".
export function inferProvider(modelId = '') {
  const id = String(modelId).toLowerCase();
  if (id.startsWith('openrouter') || id.includes(':free')) return 'openrouter';
  if (id.startsWith('groq') || id.includes('llama-3.3') || id.includes('gpt-oss')) return 'groq';
  if (id.startsWith('cerebras')) return 'cerebras';
  if (id.startsWith('sambanova')) return 'sambanova';
  if (id.startsWith('mistral') || id.includes('codestral') || id.includes('devstral')) return 'mistral';
  if (id.startsWith('github') || id.includes('gpt-4.1') || id.includes('gpt-4o')) return 'github';
  if (id.startsWith('cloudflare') || id.includes('granite') || id.includes('kimi')) return 'cloudflare';
  if (id.startsWith('zai') || id.startsWith('zhipu') || id.includes('glm-')) return 'zai';
  if (id.startsWith('cohere') || id.includes('command')) return 'cohere';
  if (id.startsWith('nvidia') || id.includes('nim')) return 'nvidia';
  if (id.startsWith('google') || id.includes('gemini') || id.includes('gemma')) return 'google';
  return 'unknown';
}

export function providerLabel(id) {
  const p = PROVIDERS.find((p) => p.id === id);
  return p ? p.name : 'Other';
}
