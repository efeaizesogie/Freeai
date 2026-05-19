export default function TopBar({ onMenu, onNewChat, view, onView }) {
  return (
    <header className="topbar">
      <button
        className="icon-btn topbar-menu"
        onClick={onMenu}
        aria-label="Toggle menu"
        type="button"
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path
            d="M4 6h16M4 12h16M4 18h16"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>

      <div className="topbar-brand">
        <span className="brand-mark" aria-hidden="true">F</span>
        <span className="brand-text">FreeAI</span>
        <span className="brand-tag">free models · one endpoint</span>
      </div>

      <nav className="topbar-tabs" role="tablist" aria-label="Sections">
        <button
          role="tab"
          aria-selected={view === 'chat'}
          className={`tab ${view === 'chat' ? 'active' : ''}`}
          onClick={() => onView('chat')}
          type="button"
        >
          Chat
        </button>
        <button
          role="tab"
          aria-selected={view === 'catalog'}
          className={`tab ${view === 'catalog' ? 'active' : ''}`}
          onClick={() => onView('catalog')}
          type="button"
        >
          Catalog
        </button>
        <button
          role="tab"
          aria-selected={view === 'settings'}
          className={`tab ${view === 'settings' ? 'active' : ''}`}
          onClick={() => onView('settings')}
          type="button"
        >
          Settings
        </button>
      </nav>

      <button className="btn primary topbar-new" onClick={onNewChat} type="button">
        + New
      </button>
    </header>
  );
}
