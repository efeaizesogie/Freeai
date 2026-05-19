# FreeAI

A mobile-friendly React.js chat client that talks to every credible **free-tier LLM provider**
through a single UI. Bring your own keys; FreeAI just points requests at whichever provider has
budget left.

Inspired by [FreeLLMAPI](https://github.com/tashfeenahmed/freellmapi). Where FreeLLMAPI is a
self-hosted Node proxy with an admin dashboard, this repo is the **front-end-only equivalent**:
a static React/Vite app you can run locally or deploy to any static host (GitHub Pages, Vercel,
Netlify, Cloudflare Pages, etc.).

> ⚠ **Personal-use only.** API keys live in your browser's `localStorage`. Don't host this app
> publicly with your real keys; any script on the origin can read them. Each provider's terms
> of service apply.

---

## Features

- **One UI for 60+ free models** across 11 providers — Groq, OpenRouter, Mistral, Google
  Gemini, Cerebras, SambaNova, GitHub Models, Cloudflare Workers AI, Z.ai, Cohere, NVIDIA NIM.
- **Auto-routing fallback chain.** Pick a specific model, or set provider to *Auto* and FreeAI
  walks the catalog of providers you've configured until one succeeds — same idea as
  FreeLLMAPI's `model: "auto"` mode.
- **Mobile responsive.** Hamburger nav on small screens, full-bleed chat composer, sticky
  header, hand-tuned breakpoints.
- **Local-first.** No backend. Keys, chats, and prefs are stored only in `localStorage`.
- **Dark mode by default.**

## Quick start

```bash
npm install
npm run dev          # http://localhost:5173
```

Open the dev server, head to **Settings**, paste a free API key from any provider (Groq and
Mistral are both no-card and very generous), then jump to **Chat**.

For a static build:

```bash
npm run build
npm run preview
```

The output in `dist/` is fully static and can be deployed anywhere.

## Provider notes

| Provider | Browser-callable | Notes |
| --- | --- | --- |
| Groq | ✅ | Fastest tokens; 1000 RPD per model |
| OpenRouter | ✅ | 19 `:free` models pooled |
| Mistral | ✅ | Largest free pool of any provider |
| Google Gemini | ✅ | Uses `?key=` query param, not Bearer auth |
| Cerebras | ✅ | OpenAI-compatible |
| SambaNova | ✅ | OpenAI-compatible |
| GitHub Models | ✅ | Use a fine-grained PAT |
| Z.ai | ✅ | OpenAI-compatible |
| Cohere | ✅ | Custom v2 chat schema |
| Cloudflare Workers AI | ⚠ proxy required | Needs `account_id` in URL — set both in Settings |
| NVIDIA NIM | ⚠ proxy required | CORS-restricted; works behind a proxy |

CORS is decided by each provider — if a provider blocks browsers, requests will fail with a
network error and FreeAI will skip to the next provider in the fallback chain.

## Architecture

```
src/
├── App.tsx              ← shell + routing + mobile nav
├── main.tsx             ← BrowserRouter entry point
├── styles.css           ← design tokens + responsive styles
├── data/providers.ts    ← catalog (60+ models, 11 providers)
├── lib/
│   ├── llm.ts           ← provider adapters + auto-fallback router
│   └── storage.ts       ← localStorage helpers (keys, chats, prefs)
└── pages/
    ├── Home.tsx         ← landing page + provider catalog
    ├── Settings.tsx     ← API key management
    └── Chat.tsx         ← chat UI with provider/model selector
```

## License

MIT. See [FreeLLMAPI](https://github.com/tashfeenahmed/freellmapi) for the original
backend-proxy version that inspired this app.
