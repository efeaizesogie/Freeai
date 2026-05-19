import { Link } from "react-router-dom";
import { PROVIDERS, TOTAL_MODEL_COUNT } from "../data/providers";
import { loadKeys } from "../lib/storage";

export default function Home() {
  const keys = loadKeys();

  return (
    <>
      <section className="hero">
        <div className="eyebrow">
          <span style={{ width: 6, height: 6, borderRadius: 999, background: "#22c55e" }} />
          {Object.keys(keys).length > 0
            ? `${Object.keys(keys).length} provider${
                Object.keys(keys).length === 1 ? "" : "s"
              } configured`
            : "Bring your own keys · everything runs locally"}
        </div>
        <h1>
          One UI. <span className="grad">Every free LLM.</span>
        </h1>
        <p>
          A self-hosted, mobile-friendly chat client that routes across every credible free-tier
          LLM provider. Add your keys once, then chat with 60+ models without juggling SDKs or
          dashboards.
        </p>
        <div className="cta">
          <Link to="/chat" className="btn primary">
            Start chatting
          </Link>
          <Link to="/settings" className="btn">
            Add API keys
          </Link>
        </div>
      </section>

      <section className="stats">
        <div className="stat">
          <div className="num">~1B</div>
          <div className="lbl">free tokens / month aggregate</div>
        </div>
        <div className="stat">
          <div className="num">{TOTAL_MODEL_COUNT}+</div>
          <div className="lbl">models across the catalog</div>
        </div>
        <div className="stat">
          <div className="num">{PROVIDERS.length}</div>
          <div className="lbl">free-tier providers</div>
        </div>
      </section>

      <h2 className="section-title">The catalog</h2>
      <div className="grid">
        {PROVIDERS.map((p) => {
          const configured = !!keys[p.id]?.apiKey;
          return (
            <article
              key={p.id}
              className="provider-card"
              style={{ ["--accent-color" as string]: p.accent }}
            >
              <div className="row">
                <h3>{p.name}</h3>
                {configured ? (
                  <span className="tag ok">connected</span>
                ) : (
                  <span className="tag muted">not set</span>
                )}
              </div>
              <p>{p.blurb}</p>
              <div className="meta">
                <span className="tag">{p.budget}</span>
                <span className="tag">{p.models.length} models</span>
                {!p.browserCallable && <span className="tag">needs proxy</span>}
              </div>
            </article>
          );
        })}
      </div>

      <h2 className="section-title">Three minutes to first token</h2>
      <div className="grid">
        <div className="card">
          <h3 style={{ marginTop: 0 }}>1 · Sign up</h3>
          <p style={{ color: "var(--text-2)", margin: 0 }}>
            Grab a free API key from any provider in the catalog. None require a credit card.
          </p>
        </div>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>2 · Paste keys</h3>
          <p style={{ color: "var(--text-2)", margin: 0 }}>
            Open <Link to="/settings">Settings</Link> and paste each key. They live in your browser's
            localStorage — never sent anywhere except the provider you're calling.
          </p>
        </div>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>3 · Chat</h3>
          <p style={{ color: "var(--text-2)", margin: 0 }}>
            Hit <Link to="/chat">Chat</Link>, pick a model (or leave it on auto for fallback
            routing), and start prompting.
          </p>
        </div>
      </div>
    </>
  );
}
