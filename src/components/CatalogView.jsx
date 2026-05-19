import { useMemo } from 'react';
import { PROVIDERS, inferProvider } from '../lib/providers.js';

export default function CatalogView({ models }) {
  // Count how many models from /v1/models map to each provider.
  const counts = useMemo(() => {
    const c = new Map();
    for (const m of models) {
      const p = inferProvider(m.id);
      c.set(p, (c.get(p) || 0) + 1);
    }
    return c;
  }, [models]);

  return (
    <section className="catalog">
      <header className="catalog-hero">
        <h1>One key, one billion free tokens — every month.</h1>
        <p>
          FreeAI is a mobile-friendly chat client for{' '}
          <a href="https://github.com/tashfeenahmed/freellmapi" target="_blank" rel="noreferrer">
            FreeLLMAPI
          </a>
          : a self-hosted, OpenAI-compatible proxy that routes across every credible
          free-tier LLM provider. Bring your own keys; the proxy points each request
          at whichever provider still has budget left.
        </p>
        <div className="catalog-stats">
          <Stat label="Aggregate budget" value="~1B" sub="tokens / month" />
          <Stat label="Free models" value={`${models.length || '60+'}`} sub="discovered live" />
          <Stat label="Providers" value={`${PROVIDERS.length}`} sub="OpenAI-compatible" />
        </div>
      </header>

      <h2 className="catalog-heading">Every free tier worth using</h2>
      <p className="catalog-sub">
        Only providers with recurring free quotas, no credit card required, and a
        self-serve API.
      </p>

      <div className="provider-grid">
        {PROVIDERS.map((p) => (
          <a
            key={p.id}
            className="provider-card"
            href={p.href}
            target="_blank"
            rel="noreferrer"
          >
            <div className="provider-head">
              <h3>{p.name}</h3>
              <span className="provider-badge">{p.budget}</span>
            </div>
            <p>{p.notes}</p>
            <div className="provider-foot">
              <span className="dot" /> {counts.get(p.id) || 0} model
              {counts.get(p.id) === 1 ? '' : 's'} live
            </div>
          </a>
        ))}
      </div>

      <h2 className="catalog-heading">Three minutes to first token</h2>
      <ol className="quickstart">
        <li>
          <strong>Clone & install.</strong> Node 20+ required.
          <pre>
            <code>{`git clone https://github.com/tashfeenahmed/freellmapi.git
cd freellmapi
npm install && npm run dev`}</code>
          </pre>
        </li>
        <li>
          <strong>Drop in your keys.</strong> Sign up free at each provider, paste
          keys into the FreeLLMAPI dashboard. No credit card needed.
        </li>
        <li>
          <strong>Point FreeAI at the proxy.</strong> Open <em>Settings</em> and set
          the base URL to <code>http://localhost:3001/v1</code>.
        </li>
      </ol>

      <p className="footnote">
        Built for personal use only. Each provider's ToS applies — don't expose
        the proxy publicly.
      </p>
    </section>
  );
}

function Stat({ label, value, sub }) {
  return (
    <div className="stat">
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-sub">{sub}</div>
    </div>
  );
}
