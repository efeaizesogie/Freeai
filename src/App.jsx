import { useEffect, useMemo, useRef, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import ChatView from './components/ChatView.jsx';
import CatalogView from './components/CatalogView.jsx';
import SettingsView from './components/SettingsView.jsx';
import TopBar from './components/TopBar.jsx';
import { DEFAULT_BASE_URL, listModels } from './lib/api.js';
import { load, save } from './lib/storage.js';

function newConversation(model = '') {
  return {
    id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    title: 'New chat',
    model,
    messages: [],
    createdAt: Date.now(),
  };
}

export default function App() {
  // ---- Settings (persisted) ----
  const [baseUrl, setBaseUrl] = useState(() => load('baseUrl', DEFAULT_BASE_URL));
  const [apiKey, setApiKey] = useState(() => load('apiKey', ''));
  const [temperature, setTemperature] = useState(() => load('temperature', 0.7));

  // ---- Models ----
  const [models, setModels] = useState(() => load('models', []));
  const [modelsError, setModelsError] = useState('');
  const [loadingModels, setLoadingModels] = useState(false);
  const [selectedModel, setSelectedModel] = useState(() => load('selectedModel', ''));

  // ---- Conversations ----
  const [conversations, setConversations] = useState(() => load('conversations', []));
  const [activeId, setActiveId] = useState(() => load('activeId', ''));

  // ---- UI ----
  const [view, setView] = useState('chat'); // chat | catalog | settings
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isFirstRun = useRef(true);

  // Persist on change.
  useEffect(() => save('baseUrl', baseUrl), [baseUrl]);
  useEffect(() => save('apiKey', apiKey), [apiKey]);
  useEffect(() => save('temperature', temperature), [temperature]);
  useEffect(() => save('selectedModel', selectedModel), [selectedModel]);
  useEffect(() => save('conversations', conversations), [conversations]);
  useEffect(() => save('activeId', activeId), [activeId]);
  useEffect(() => save('models', models), [models]);

  // Ensure there is always at least one conversation to land in.
  useEffect(() => {
    if (conversations.length === 0) {
      const c = newConversation(selectedModel);
      setConversations([c]);
      setActiveId(c.id);
    } else if (!conversations.some((c) => c.id === activeId)) {
      setActiveId(conversations[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch the model list on mount and whenever base URL/key change.
  useEffect(() => {
    let cancelled = false;
    const ctrl = new AbortController();

    (async () => {
      setLoadingModels(true);
      setModelsError('');
      try {
        const list = await listModels({ baseUrl, apiKey, signal: ctrl.signal });
        if (cancelled) return;
        setModels(list);
        if (!selectedModel && list[0]?.id) setSelectedModel(list[0].id);
      } catch (err) {
        if (cancelled) return;
        setModelsError(err.message || 'Could not load models.');
      } finally {
        if (!cancelled) setLoadingModels(false);
      }
    })();

    return () => {
      cancelled = true;
      ctrl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseUrl, apiKey]);

  // Show the welcome catalog on the very first launch.
  useEffect(() => {
    const hasSeen = load('hasSeenIntro', false);
    if (!hasSeen && isFirstRun.current) {
      setView('catalog');
      save('hasSeenIntro', true);
    }
    isFirstRun.current = false;
  }, []);

  const active = useMemo(
    () => conversations.find((c) => c.id === activeId) || null,
    [conversations, activeId]
  );

  function handleNewChat() {
    const c = newConversation(selectedModel);
    setConversations((prev) => [c, ...prev]);
    setActiveId(c.id);
    setView('chat');
    setSidebarOpen(false);
  }

  function handleSelectConversation(id) {
    setActiveId(id);
    setView('chat');
    setSidebarOpen(false);
  }

  function handleDeleteConversation(id) {
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (next.length === 0) {
        const c = newConversation(selectedModel);
        setActiveId(c.id);
        return [c];
      }
      if (id === activeId) setActiveId(next[0].id);
      return next;
    });
  }

  function updateActive(updater) {
    setConversations((prev) =>
      prev.map((c) => (c.id === activeId ? updater(c) : c))
    );
  }

  return (
    <div className="app-shell">
      <TopBar
        onMenu={() => setSidebarOpen((v) => !v)}
        onNewChat={handleNewChat}
        view={view}
        onView={setView}
      />

      <div className={`layout ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <Sidebar
          conversations={conversations}
          activeId={activeId}
          onSelect={handleSelectConversation}
          onNew={handleNewChat}
          onDelete={handleDeleteConversation}
          onView={(v) => {
            setView(v);
            setSidebarOpen(false);
          }}
          view={view}
        />

        <main className="main">
          {view === 'chat' && (
            <ChatView
              conversation={active}
              updateConversation={updateActive}
              models={models}
              modelsError={modelsError}
              loadingModels={loadingModels}
              selectedModel={selectedModel}
              setSelectedModel={setSelectedModel}
              baseUrl={baseUrl}
              apiKey={apiKey}
              temperature={temperature}
            />
          )}
          {view === 'catalog' && <CatalogView models={models} />}
          {view === 'settings' && (
            <SettingsView
              baseUrl={baseUrl}
              setBaseUrl={setBaseUrl}
              apiKey={apiKey}
              setApiKey={setApiKey}
              temperature={temperature}
              setTemperature={setTemperature}
              modelCount={models.length}
              modelsError={modelsError}
              loadingModels={loadingModels}
            />
          )}
        </main>

        {/* Mobile-only scrim that closes the sidebar when tapped. */}
        <div
          className="scrim"
          onClick={() => setSidebarOpen(false)}
          aria-hidden={!sidebarOpen}
        />
      </div>
    </div>
  );
}
