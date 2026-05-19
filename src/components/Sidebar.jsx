export default function Sidebar({
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
  onView,
  view,
}) {
  return (
    <aside className="sidebar" aria-label="Conversations">
      <button className="btn primary block" onClick={onNew} type="button">
        + New chat
      </button>

      <div className="sidebar-section">
        <div className="sidebar-heading">History</div>
        <ul className="conv-list">
          {conversations.length === 0 && (
            <li className="conv-empty">No conversations yet.</li>
          )}
          {conversations.map((c) => (
            <li
              key={c.id}
              className={`conv-item ${c.id === activeId && view === 'chat' ? 'active' : ''}`}
            >
              <button
                className="conv-title"
                onClick={() => onSelect(c.id)}
                title={c.title || 'Untitled chat'}
                type="button"
              >
                <span className="conv-name">{c.title || 'Untitled chat'}</span>
                <span className="conv-meta">
                  {c.model || 'no model'} · {c.messages.length} msg
                </span>
              </button>
              <button
                className="icon-btn ghost conv-del"
                onClick={() => onDelete(c.id)}
                aria-label="Delete conversation"
                type="button"
              >
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                  <path
                    d="M6 7h12M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m-7 0v12a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V7"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    fill="none"
                  />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="sidebar-footer">
        <button
          className={`pill ${view === 'catalog' ? 'active' : ''}`}
          onClick={() => onView('catalog')}
          type="button"
        >
          Provider catalog
        </button>
        <button
          className={`pill ${view === 'settings' ? 'active' : ''}`}
          onClick={() => onView('settings')}
          type="button"
        >
          Settings
        </button>
      </div>
    </aside>
  );
}
