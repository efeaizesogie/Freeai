import { useEffect, useRef } from 'react';

export default function MessageList({ messages }) {
  const endRef = useRef(null);

  // Auto-scroll to the bottom on every new chunk.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  return (
    <div className="messages" role="log" aria-live="polite">
      {messages.map((m) => (
        <Message key={m.id} message={m} />
      ))}
      <div ref={endRef} />
    </div>
  );
}

function Message({ message }) {
  const isUser = message.role === 'user';
  return (
    <article className={`msg ${isUser ? 'user' : 'assistant'} ${message.error ? 'msg-error' : ''}`}>
      <div className="msg-avatar" aria-hidden="true">
        {isUser ? 'You' : 'AI'}
      </div>
      <div className="msg-body">
        <div className="msg-content">
          {message.content || (message.streaming ? <Caret /> : '')}
          {message.streaming && message.content && <Caret inline />}
        </div>
      </div>
    </article>
  );
}

function Caret({ inline = false }) {
  return <span className={`caret ${inline ? 'inline' : ''}`} aria-hidden="true" />;
}
