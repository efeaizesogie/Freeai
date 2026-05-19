import { useEffect, useState } from "react";
import { PROVIDERS } from "../data/providers";
import type { ProviderId } from "../data/providers";
import { discoverModels } from "../lib/llm";
import {
  loadKeys,
  loadModels,
  saveKeys,
  setDiscovered,
  type KeyStore,
  type ModelStore,
} from "../lib/storage";

export default function Settings() {
  const [keys, setKeys] = useState<KeyStore>({});
  const [models, setModels] = useState<ModelStore>({});
  const [reveal, setReveal] = useState<Record<string, boolean>>({});
  const [discovering, setDiscovering] = useState<Record<string, boolean>>({});
  const [savedAt, setSavedAt] = useState<number | null>(null);

  useEffect(() => {
    setKeys(loadKeys());
    setModels(loadModels());
  }, []);

  // Auto-discover models for any newly-added key. The user shouldn't have to
  // click a button for the chat dropdown to be accurate.
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      if (cancelled) return;
      for (const p of PROVIDERS) {
        const stored = keys[p.id];
        if (!stored?.apiKey) continue;
        if (models[p.id]?.models?.length) continue;
        if (discovering[p.id]) continue;
        if (p.id === "cloudflare" && !stored.accountId) continue;
        void refreshModels(p.id);
      }
    }, 600);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys]);

  const update = (id: ProviderId, patch: Partial<{ apiKey: string; accountId: string }>) => {
    setKeys((prev) => {
      const current = prev[id] ?? { apiKey: "" };
      const next: KeyStore = { ...prev, [id]: { ...current, ...patch } };
      // Strip empty entries so the UI doesn't show "connected" for blanks.
      if (!next[id]?.apiKey?.trim()) {
        delete next[id];
        // Also drop any cached models for an unset provider.
        setModels(setDiscovered(id, null));
      }
      saveKeys(next);
      return next;
    });
    setSavedAt(Date.now());
  };

  const refreshModels = async (id: ProviderId) => {
    const stored = keys[id];
    if (!stored?.apiKey) return;
    setDiscovering((d) => ({ ...d, [id]: true }));
    try {
      const list = await discoverModels(id, stored.apiKey, { accountId: stored.accountId });
      setModels(setDiscovered(id, { models: list, fetchedAt: Date.now() }));
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setModels(
        setDiscovered(id, {
          models: models[id]?.models ?? [],
          fetchedAt: Date.now(),
          error: msg,
        }),
      );
    } finally {
      setDiscovering((d) => ({ ...d, [id]: false }));
    }
  };

  const clearAll = () => {
    if (!confirm("Clear every saved API key from this browser?")) return;
    saveKeys({});
    setKeys({});
    setModels({});
    localStorage.removeItem("freeai.models.v1");
    setSavedAt(Date.now());
  };

  return (
    <>
      <h1 style={{ margin: "8px 0 6px" }}>Settings</h1>
      <p style={{ color: "var(--text-2)", marginTop: 0 }}>
        Paste your free-tier API keys below. They are saved to <code>localStorage</code> on this
        device only — FreeAI has no backend, so requests go directly from your browser to the
        provider.
      </p>

      <div className="callout warn">
        <strong>Heads up:</strong> any key in browser storage can be read by scripts running on
        this origin. Treat this app as a personal-use tool, like the FreeLLMAPI dashboard. Don't
        host it publicly with your real keys.
      </div>

      {PROVIDERS.map((p) => {
        const stored = keys[p.id];
        const fieldId = `key-${p.id}`;
        const accountId = `acct-${p.id}`;
        const isRevealed = reveal[p.id] ?? false;
        const discovery = models[p.id];
        const isDiscovering = discovering[p.id];
        return (
          <div
            key={p.id}
            className="provider-row"
            style={{ ["--accent-color" as string]: p.accent }}
          >
            <div className="head">
              <span className="accent-dot" />
              <h3>{p.name}</h3>
              {stored?.apiKey ? (
                <span className="tag ok">connected</span>
              ) : (
                <span className="tag muted">empty</span>
              )}
              {discovery?.models?.length ? (
                <span className="tag" title={`Discovered at ${new Date(discovery.fetchedAt).toLocaleString()}`}>
                  {discovery.models.length} live models
                </span>
              ) : null}
              <span className="spacer" />
              <a className="btn ghost" href={p.keyUrl} target="_blank" rel="noreferrer">
                Get a key →
              </a>
            </div>

            <div className="field" style={{ margin: 0 }}>
              <label htmlFor={fieldId}>API key</label>
              <div className="input-row">
                <input
                  id={fieldId}
                  type={isRevealed ? "text" : "password"}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={`Paste your ${p.name} key`}
                  value={stored?.apiKey ?? ""}
                  onChange={(e) => update(p.id, { apiKey: e.target.value })}
                />
                <button
                  type="button"
                  className="show-btn"
                  onClick={() => setReveal((r) => ({ ...r, [p.id]: !isRevealed }))}
                >
                  {isRevealed ? "Hide" : "Show"}
                </button>
              </div>
              <div className="hint">{p.blurb}</div>
            </div>

            {p.id === "cloudflare" && (
              <div className="field" style={{ margin: 0 }}>
                <label htmlFor={accountId}>Cloudflare account ID</label>
                <input
                  id={accountId}
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="e.g. 0123456789abcdef..."
                  value={stored?.accountId ?? ""}
                  onChange={(e) => update(p.id, { accountId: e.target.value })}
                />
              </div>
            )}

            {stored?.apiKey && (
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => refreshModels(p.id)}
                  disabled={isDiscovering}
                >
                  {isDiscovering ? "Discovering…" : discovery ? "Refresh models" : "Discover models"}
                </button>
                {discovery?.error && (
                  <span style={{ color: "#fca5a5", fontSize: 12 }}>
                    {discovery.error}
                  </span>
                )}
                {!discovery && (
                  <span style={{ color: "var(--text-3)", fontSize: 12 }}>
                    Click to populate the live model list (recommended — model IDs change often).
                  </span>
                )}
              </div>
            )}

            {!p.browserCallable && p.browserNote && (
              <div className="hint" style={{ color: "var(--warn)" }}>
                ⚠ {p.browserNote}
              </div>
            )}
          </div>
        );
      })}

      <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
        <button className="btn danger" onClick={clearAll}>
          Clear all keys
        </button>
        {savedAt && (
          <span style={{ alignSelf: "center", color: "var(--text-3)", fontSize: 13 }}>
            Saved · {new Date(savedAt).toLocaleTimeString()}
          </span>
        )}
      </div>
    </>
  );
}
