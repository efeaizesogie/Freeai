// Thin OpenAI-compatible client for FreeLLMAPI (or any compatible proxy).
//
// The proxy default is http://localhost:3001/v1 — the user can override it in Settings.
// Auth is optional: when the user provides one we send it as `Authorization: Bearer …`.

export const DEFAULT_BASE_URL = 'http://localhost:3001/v1';

function joinUrl(baseUrl, path) {
  const base = String(baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

function authHeaders(apiKey) {
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey && apiKey.trim().length > 0) {
    headers.Authorization = `Bearer ${apiKey.trim()}`;
  }
  return headers;
}

/**
 * GET /v1/models — returns an array of model entries: [{ id, ... }, ...].
 * Returns [] on any failure (the UI handles empty state gracefully).
 */
export async function listModels({ baseUrl, apiKey, signal } = {}) {
  const url = joinUrl(baseUrl, '/models');
  const res = await fetch(url, {
    method: 'GET',
    headers: authHeaders(apiKey),
    signal,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Failed to load models (${res.status}): ${text || res.statusText}`);
  }
  const json = await res.json();
  // OpenAI shape: { data: [...] }. Some proxies just return an array.
  const list = Array.isArray(json) ? json : Array.isArray(json?.data) ? json.data : [];
  return list
    .map((m) => (typeof m === 'string' ? { id: m } : m))
    .filter((m) => m && typeof m.id === 'string');
}

/**
 * POST /v1/chat/completions with stream:true. Calls onDelta(textChunk) as text arrives.
 * Returns the full assistant text once the stream ends.
 */
export async function streamChat({
  baseUrl,
  apiKey,
  model,
  messages,
  signal,
  onDelta,
  temperature,
}) {
  const url = joinUrl(baseUrl, '/chat/completions');
  const body = {
    model,
    messages,
    stream: true,
    ...(typeof temperature === 'number' ? { temperature } : {}),
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: authHeaders(apiKey),
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => '');
    throw new Error(`Chat request failed (${res.status}): ${text || res.statusText}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let full = '';

  // Parse text/event-stream: each event ends with a blank line, lines start with "data: ".
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let sepIndex;
    while ((sepIndex = buffer.indexOf('\n\n')) !== -1) {
      const rawEvent = buffer.slice(0, sepIndex);
      buffer = buffer.slice(sepIndex + 2);
      for (const line of rawEvent.split('\n')) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        try {
          const evt = JSON.parse(payload);
          const delta = evt?.choices?.[0]?.delta?.content;
          if (typeof delta === 'string' && delta.length > 0) {
            full += delta;
            onDelta?.(delta);
          }
        } catch {
          // Ignore malformed chunks — providers occasionally emit keep-alive pings.
        }
      }
    }
  }

  return full;
}
