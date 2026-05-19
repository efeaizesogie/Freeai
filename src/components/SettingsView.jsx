import { useState } from 'react';
import { DEFAULT_BASE_URL } from '../lib/api.js';

export default function SettingsView({
  baseUrl,
  setBaseUrl,
  apiKey,
  setApiKey,
  temperature,
  setTemperature,
  modelCount,
  modelsError,
  loadingModels,
}) {
  const [showKey, setShowKey] = useState(false);

  return (
    <section className="settings">
      <header className="settings-hero">
        <h1>Settings</h1>
        <p>
          FreeAI talks to any OpenAI-compatible endpoint. By default it points at a
          local FreeLLMAPI proxy. Everything below is stored only in this browser.
        </p>
      </header>

      <div className="card">
        <label className="field">
          <span className="field-label">API base URL</span>
          <input
            type="url"
            inputMode="url"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder={DEFAULT_BASE_URL}
          />
          <span className="field-hint">
            Default <code>{DEFAULT_BASE_URL}</code>. Must end in <code>/v1</code>.
          </span>
        </label>

        <label className="field">
          <span className="field-label">API key (optional)</span>
          <div className="field-row">
            <input
              type={showKey ? 'text' : 'password'}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="leave blank for a local proxy"
            />
            <button
              type="button"
              className="btn ghost"
              onClick={() => setShowKey((v) => !v)}
            >
              {showKey ? 'Hide' : 'Show'}
            </button>
          </div>
          <span className="field-hint">
            Sent as <code>Authorization: Bearer …</code>. Skip this for a self-hosted
            FreeLLMAPI proxy on localhost.
          </span>
        </label>

        <label className="field">
          <span className="field-label">
            Temperature <span className="muted">({temperature.toFixed(2)})</span>
          </span>
          <input
            type="range"
            min={0}
            max={1.5}
            step={0.05}
            value={temperature}
            onChange={(e) => setTemperature(parseFloat(e.target.value))}
          />
          <span className="field-hint">
            Higher = more creative, lower = more deterministic.
          </span>
        </label>
      </div>

      <div className="card">
        <h2 className="card-heading">Connection</h2>
        <ul className="kv">
          <li>
            <span>Status</span>
            <strong className={modelsError ? 'error-text' : ''}>
              {loadingModels ? 'Connecting…' : modelsError ? 'Unreachable' : 'Connected'}
            </strong>
          </li>
          <li>
            <span>Models discovered</span>
            <strong>{modelCount}</strong>
          </li>
          {modelsError && (
            <li>
              <span>Last error</span>
              <strong className="error-text">{modelsError}</strong>
            </li>
          )}
        </ul>
        <p className="muted small">
          Tip: if your proxy is on a different host, you may need to allow CORS for
          this origin or run FreeAI from the same origin as the proxy.
        </p>
      </div>

      <div className="card">
        <h2 className="card-heading">Reset</h2>
        <p className="muted small">
          Clear all locally stored settings, conversations, and the cached model list.
        </p>
        <button
          type="button"
          className="btn danger"
          onClick={() => {
            if (confirm('Erase all FreeAI data in this browser?')) {
              Object.keys(localStorage)
                .filter((k) => k.startsWith('freeai:'))
                .forEach((k) => localStorage.removeItem(k));
              location.reload();
            }
          }}
        >
          Erase local data
        </button>
      </div>
    </section>
  );
}
