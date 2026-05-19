import { useEffect, useMemo, useRef, useState } from 'react';
import ModelPicker from './ModelPicker.jsx';
import MessageList from './MessageList.jsx';
import MessageInput from './MessageInput.jsx';
import { streamChat } from '../lib/api.js';

export default function ChatView({
  conversation,
  updateConversation,
  models,
  modelsError,
  loadingModels,
  selectedModel,
  setSelectedModel,
  baseUrl,
  apiKey,
  temperature,
}) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const abortRef = useRef(null);

  // Lock the conversation to the model that was active when the first message was sent;
  // afterwards we display that model and let the user switch for new chats.
  const conversationModel = conversation?.model || selectedModel;

  useEffect(() => {
    if (conversation && !conversation.model && selectedModel) {
      updateConversation((c) => ({ ...c, model: selectedModel }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation?.id, selectedModel]);

  const messages = useMemo(() => conversation?.messages || [], [conversation]);

  function handleStop() {
    abortRef.current?.abort();
    abortRef.current = null;
    setSending(false);
  }

  async function handleSend(text) {
    if (!text.trim() || sending) return;
    if (!conversationModel) {
      setError('Pick a model before sending.');
      return;
    }
    setError('');

    const userMsg = { role: 'user', content: text.trim(), id: `m_${Date.now()}` };
    const assistantId = `m_${Date.now() + 1}`;
    const assistantMsg = { role: 'assistant', content: '', id: assistantId, streaming: true };

    updateConversation((c) => ({
      ...c,
      model: conversationModel,
      title: c.messages.length === 0 ? deriveTitle(text) : c.title,
      messages: [...c.messages, userMsg, assistantMsg],
    }));

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setSending(true);

    try {
      await streamChat({
        baseUrl,
        apiKey,
        model: conversationModel,
        messages: [...messages, userMsg].map(({ role, content }) => ({ role, content })),
        signal: ctrl.signal,
        temperature,
        onDelta: (delta) => {
          updateConversation((c) => ({
            ...c,
            messages: c.messages.map((m) =>
              m.id === assistantId ? { ...m, content: m.content + delta } : m
            ),
          }));
        },
      });
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message || 'Something went wrong.');
        updateConversation((c) => ({
          ...c,
          messages: c.messages.map((m) =>
            m.id === assistantId
              ? { ...m, content: m.content || `_Request failed: ${err.message}_`, error: true }
              : m
          ),
        }));
      }
    } finally {
      updateConversation((c) => ({
        ...c,
        messages: c.messages.map((m) =>
          m.id === assistantId ? { ...m, streaming: false } : m
        ),
      }));
      setSending(false);
      abortRef.current = null;
    }
  }

  return (
    <section className="chat" aria-label="Chat">
      <div className="chat-toolbar">
        <ModelPicker
          models={models}
          value={selectedModel}
          onChange={setSelectedModel}
          loading={loadingModels}
          error={modelsError}
          disabledReason={
            messages.length > 0
              ? `Locked to ${conversationModel} for this chat — start a new chat to switch.`
              : ''
          }
        />
      </div>

      {messages.length === 0 ? (
        <EmptyState modelsError={modelsError} loadingModels={loadingModels} />
      ) : (
        <MessageList messages={messages} />
      )}

      {error && <div className="banner error">{error}</div>}

      <MessageInput
        onSend={handleSend}
        onStop={handleStop}
        sending={sending}
        disabled={!selectedModel}
      />
    </section>
  );
}

function EmptyState({ modelsError, loadingModels }) {
  return (
    <div className="empty">
      <div className="empty-card">
        <h2>Chat with free LLMs</h2>
        <p>
          One endpoint, many providers. Pick a model above and start typing.
          Your settings and history stay in this browser.
        </p>
        {loadingModels && <p className="muted">Loading available models…</p>}
        {modelsError && (
          <p className="muted error-text">
            Could not reach the proxy: {modelsError}
            <br />
            Open <strong>Settings</strong> to point FreeAI at your FreeLLMAPI server
            (default <code>http://localhost:3001/v1</code>).
          </p>
        )}
        <ul className="suggestions">
          <li>“Explain how SSE differs from WebSockets in two short paragraphs.”</li>
          <li>“Refactor this Python function to be tail-recursive.”</li>
          <li>“Brainstorm five names for a mobile-first AI chat client.”</li>
        </ul>
      </div>
    </div>
  );
}

function deriveTitle(text) {
  const trimmed = text.trim().replace(/\s+/g, ' ');
  if (trimmed.length <= 40) return trimmed;
  return trimmed.slice(0, 40).trimEnd() + '…';
}
