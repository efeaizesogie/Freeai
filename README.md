# FreeAI

A mobile-responsive **React** chat client for free LLMs. It speaks the OpenAI
HTTP API, so it works out of the box with
[FreeLLMAPI](https://github.com/tashfeenahmed/freellmapi) — a self-hosted proxy
that stitches together ~60 free-tier models from 11 providers (Google, Groq,
Cerebras, SambaNova, Mistral, OpenRouter, GitHub Models, Cohere, Cloudflare,
Z.ai, NVIDIA NIM) behind a single endpoint.

## Features

- 📱 **Mobile-first UI** — slide-in sidebar, safe-area aware, fluid breakpoints at 600 / 900 / 1200 px.
- 🔌 **OpenAI-compatible** — works with any `/v1/chat/completions` + `/v1/models` endpoint, not just FreeLLMAPI.
- 🧠 **Auto-discovers models** — fetches `/v1/models` and groups them by provider in the picker.
- ⚡ **Streaming responses** — Server-Sent Events parsed in the browser, with a Stop button to cancel.
- 💾 **Local-only** — base URL, API key, and conversations live in `localStorage`, never leave the browser.
- 🗂️ **Provider catalog** — the FreeLLMAPI free-tier table baked in, with live model counts per provider.

## Quick start

```bash
# In one terminal: run the FreeLLMAPI proxy on http://localhost:3001
git clone https://github.com/tashfeenahmed/freellmapi.git
cd freellmapi && npm install && npm run dev

# In another: run this client
git clone https://github.com/efeaizesogie/Freeai.git
cd Freeai && npm install && npm run dev
# open http://localhost:5173
```

The client defaults to `http://localhost:3001/v1`. To point it elsewhere, open
**Settings** and update the base URL (and optionally an API key, sent as
`Authorization: Bearer …`).

## Project layout

```
src/
  App.jsx                 top-level state, persistence, view switching
  main.jsx                React entrypoint
  components/
    TopBar.jsx            brand, hamburger, tab nav, "New" CTA
    Sidebar.jsx           conversation history + provider/settings shortcuts
    ChatView.jsx          model picker, message list, input, streaming
    ModelPicker.jsx       <select> grouped by inferred provider
    MessageList.jsx       autoscrolling message log with streaming caret
    MessageInput.jsx      auto-growing textarea, Enter-to-send, Stop button
    CatalogView.jsx       provider catalog mirrored from FreeLLMAPI
    SettingsView.jsx      base URL, API key, temperature, reset
  lib/
    api.js                listModels + streamChat (SSE parser)
    providers.js          static provider catalog + inferProvider() heuristic
    storage.js            namespaced localStorage helper
  styles/global.css       single mobile-first stylesheet
```

## Notes

- This client does not store keys server-side; everything is in your browser.
- For non-localhost proxies, your server must allow CORS for this origin.
- Built for personal use only — each upstream provider's ToS still applies.

Built with React 18 + Vite. MIT licensed.
