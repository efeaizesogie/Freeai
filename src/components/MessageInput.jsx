import { useEffect, useRef, useState } from 'react';

export default function MessageInput({ onSend, onStop, sending, disabled }) {
  const [text, setText] = useState('');
  const taRef = useRef(null);

  // Auto-grow the textarea up to a sensible cap.
  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 220) + 'px';
  }, [text]);

  function submit() {
    const value = text.trim();
    if (!value || sending) return;
    onSend(value);
    setText('');
  }

  function handleKeyDown(e) {
    // Enter to send, Shift+Enter for newline. On touch keyboards we stick to the button.
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <form
      className="composer"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <textarea
        ref={taRef}
        className="composer-input"
        placeholder={disabled ? 'Pick a model first…' : 'Send a message — Enter to send, Shift+Enter for newline'}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        rows={1}
        disabled={disabled}
      />
      {sending ? (
        <button type="button" className="btn danger composer-send" onClick={onStop}>
          Stop
        </button>
      ) : (
        <button
          type="submit"
          className="btn primary composer-send"
          disabled={!text.trim() || disabled}
        >
          Send
        </button>
      )}
    </form>
  );
}
