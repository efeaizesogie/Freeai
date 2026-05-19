import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PROVIDERS, PROVIDER_BY_ID } from "../data/providers";
import { runChat } from "../lib/llm";
import {
  loadChats,
  loadKeys,
  loadModels,
  loadPrefs,
  saveChats,
  savePrefs,
  newId,
  type ChatMessage,
  type ChatSession,
  type DiscoveredModel,
  type Prefs,
} from "../lib/storage";

const SCRATCH_TITLE = "New chat";

function makeSession(): ChatSession {
  return { id: newId(), title: SCRATCH_TITLE, createdAt: Date.now(), messages: [] };
}

export default function Chat() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs());
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const streamRef = useRef<HTMLDivElement | null>(null);
  const taRef = useRef<HTMLTextAreaElement | null>(null);

  // Hydrate from localStorage on first mount.
  useEffect(() => {
    const stored = loadChats();
    if (stored.length === 0) {
      const seed = makeSession();
      setSessions([seed]);
      setActiveId(seed.id);
    } else {
      setSessions(stored);
      setActiveId(stored[0].id);
    }
  }, []);

  // Persist on every change.
  useEffect(() => {
    if (sessions.length > 0) saveChats(sessions);
  }, [sessions]);

  useEffect(() => savePrefs(prefs), [prefs]);

  // Auto-scroll on new messages.
  useEffect(() => {
    const el = streamRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [sessions, activeId, pending]);

  const active = useMemo(
    () => sessions.find((s) => s.id === activeId) ?? sessions[0],
    [sessions, activeId],
  );

  const keys = loadKeys();
  const configuredCount = Object.values(keys).filter((k) => k?.apiKey).length;
  const discovered = loadModels();

  // Available models for the currently selected provider — prefer the live
  // list discovered from the provider's /models endpoint, fall back to the
  // baked-in catalog so the dropdown always has *something*.
  const modelOptions = useMemo<DiscoveredModel[]>(() => {
    if (prefs.provider === "auto") return [];
    const live = discovered[prefs.provider]?.models ?? [];
    if (live.length > 0) return live;
    return PROVIDER_BY_ID[prefs.provider].models.map((m) => ({ id: m.id, label: m.label }));
  }, [prefs.provider, discovered]);

  const liveCount = prefs.provider !== "auto" ? discovered[prefs.provider]?.models?.length ?? 0 : 0;

  // Keep prefs.model in sync when provider/discovery changes.
  useEffect(() => {
    if (prefs.provider === "auto") return;
    const valid = modelOptions.some((m) => m.id === prefs.model);
    if (!valid) {
      setPrefs((p) => ({ ...p, model: modelOptions[0]?.id ?? "" }));
    }
  }, [prefs.provider, prefs.model, modelOptions]);

  const updateActive = (patch: (s: ChatSession) => ChatSession) => {
    setSessions((prev) => prev.map((s) => (s.id === activeId ? patch(s) : s)));
  };

  const send = async () => {
    const text = draft.trim();
    if (!text || pending || !active) return;
    if (configuredCount === 0) {
      setError("Add at least one provider API key in Settings before chatting.");
      return;
    }
    setError(null);

    const userMsg: ChatMessage = { role: "user", content: text };
    updateActive((s) => ({
      ...s,
      title: s.messages.length === 0 ? text.slice(0, 60) : s.title,
      messages: [...s.messages, userMsg],
    }));
    setDraft("");
    setPending(true);

    const ac = new AbortController();
    abortRef.current = ac;

    try {
      const result = await runChat(
        {
          messages: [...active.messages, userMsg],
          systemPrompt: prefs.systemPrompt || undefined,
          provider: prefs.provider === "auto" ? undefined : prefs.provider,
          model: prefs.provider === "auto" ? undefined : prefs.model,
          signal: ac.signal,
        },
        keys,
      );
      updateActive((s) => ({
        ...s,
        messages: [
          ...s.messages,
          {
            role: "assistant",
            content: result.content,
            provider: result.provider,
            model: result.model,
          },
        ],
      }));
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      updateActive((s) => ({
        ...s,
        messages: [...s.messages, { role: "assistant", content: msg, error: msg }],
      }));
      setError(msg);
    } finally {
      setPending(false);
      abortRef.current = null;
      taRef.current?.focus();
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const startNew = () => {
    const seed = makeSession();
    setSessions((prev) => [seed, ...prev]);
    setActiveId(seed.id);
    setDraft("");
    setError(null);
  };

  const clearActive = () => {
    if (!active) return;
    if (!confirm("Clear messages in this chat?")) return;
    updateActive((s) => ({ ...s, title: SCRATCH_TITLE, messages: [] }));
  };

  const cancel = () => {
    abortRef.current?.abort();
  };

  if (!active) return null;

  return (
    <>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 12,
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <h1 style={{ margin: 0 }}>Chat</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn ghost" onClick={clearActive} disabled={active.messages.length === 0}>
            Clear
          </button>
          <button className="btn" onClick={startNew}>
            New chat
          </button>
        </div>
      </div>

      {configuredCount === 0 && (
        <div className="callout warn" style={{ marginBottom: 12 }}>
          You haven't connected any providers yet. <Link to="/settings">Add an API key</Link> to
          get started — Groq and Mistral both have generous free tiers and no credit card required.
        </div>
      )}

      <div className="chat-shell">
        <div className="chat-toolbar">
          <select
            aria-label="Provider"
            value={prefs.provider}
            onChange={(e) =>
              setPrefs((p) => ({ ...p, provider: e.target.value as Prefs["provider"] }))
            }
          >
            <option value="auto">Auto · fallback chain</option>
            {PROVIDERS.filter((p) => p.browserCallable).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          {prefs.provider !== "auto" && (
            <select
              aria-label="Model"
              value={prefs.model}
              onChange={(e) => setPrefs((p) => ({ ...p, model: e.target.value }))}
            >
              {modelOptions.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label ?? m.id}
                </option>
              ))}
            </select>
          )}

          <span className="sep" />
          {prefs.provider !== "auto" && liveCount === 0 && keys[prefs.provider]?.apiKey && (
            <span className="tag" style={{ color: "var(--warn)" }} title="Run 'Discover models' in Settings">
              catalog only
            </span>
          )}
          <span className="tag muted" title="Number of providers with a saved key">
            {configuredCount}/{PROVIDERS.length} keys
          </span>
        </div>

        <div className="chat-stream" ref={streamRef}>
          {active.messages.length === 0 ? (
            <div className="empty-chat">
              <h3>Ask anything</h3>
              <p>
                Try “Explain async/await in two sentences” or “Write a curl command to call the
                GitHub API.”
              </p>
              <p style={{ fontSize: 12 }}>
                <span className="kbd">Enter</span> to send · <span className="kbd">Shift+Enter</span>{" "}
                for newline
              </p>
            </div>
          ) : (
            active.messages.map((m, i) => (
              <div key={i} className={`msg ${m.role}${m.error ? " error" : ""}`}>
                <div className="avatar">{m.role === "user" ? "You" : "AI"}</div>
                <div>
                  <div className="bubble">{m.content}</div>
                  {m.role === "assistant" && (m.provider || m.model) && !m.error && (
                    <div className="meta">
                      via {m.provider ? PROVIDER_BY_ID[m.provider].name : "?"}
                      {m.model ? ` · ${m.model}` : ""}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {pending && (
            <div className="msg assistant">
              <div className="avatar">AI</div>
              <div className="bubble">
                <span className="thinking-dots" aria-label="Thinking">
                  <span />
                  <span />
                  <span />
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="composer">
          <textarea
            ref={taRef}
            placeholder={
              configuredCount === 0
                ? "Add an API key in Settings to start chatting…"
                : "Message FreeAI… (Enter to send, Shift+Enter for newline)"
            }
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
          />
          {pending ? (
            <button className="btn danger" onClick={cancel}>
              Stop
            </button>
          ) : (
            <button className="btn primary" onClick={send} disabled={!draft.trim()}>
              Send
            </button>
          )}
        </div>
      </div>

      {error && !pending && (
        <p style={{ color: "#fca5a5", marginTop: 10, whiteSpace: "pre-wrap", fontSize: 13 }}>
          {error}
        </p>
      )}
    </>
  );
}
