import { useEffect, useState } from "react";
import { PROVIDERS } from "../data/providers";
import type { ProviderId } from "../data/providers";
import { loadKeys, saveKeys, type KeyStore } from "../lib/storage";

export default function Settings() {
  const [keys, setKeys] = useState<KeyStore>({});
  const [reveal, setReveal] = useState<Record<string, boolean>>({});
  const [savedAt, setSavedAt] = useState<number | null>(null);

  useEffect(() => {
    setKeys(loadKeys());
  }, []);

  const update = (id: ProviderId, patch: Partial<{ apiKey: string; accountId: string }>) => {
    setKeys((prev) => {
      const current = prev[id] ?? { apiKey: "" };
      const next: KeyStore = { ...prev, [id]: { ...current, ...patch } };
      // Strip empty entries so the UI doesn't show "connected" for blanks.
      if (!next[id]?.apiKey?.trim()) {
        delete next[id];
      }
      saveKeys(next);
      return next;
    });
    setSavedAt(Date.now());
  };

  const clearAll = () => {
    if (!confirm("Clear every saved API key from this browser?")) return;
    saveKeys({});
    setKeys({});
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
