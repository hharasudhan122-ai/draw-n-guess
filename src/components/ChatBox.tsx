import { useEffect, useRef, useState } from 'react';
import type { ChatMessage } from '@/types/game';

interface Props {
  messages: ChatMessage[];
  myPlayerId: string;
  isDrawer: boolean;
  disabled: boolean;
  myGuessed?: boolean;
  onSend: (text: string) => void;
}

export function ChatBox({ messages, myPlayerId, isDrawer, disabled, myGuessed, onSend }: Props) {
  const [text, setText] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  function submit() {
    const t = text.trim();
    if (!t || isDrawer || disabled) return;
    onSend(t);
    setText('');
  }

  const placeholder = isDrawer
    ? ''
    : myGuessed
    ? '✅ You guessed it!'
    : disabled
    ? '⏱️ Round ended…'
    : '💬 Type your guess…';

  return (
    <div className="chatbox">
      <div className="chat-header">💬 Chat &amp; Guesses</div>

      <div className="chat-messages" ref={listRef}>
        {messages.length === 0 && (
          <p className="chat-empty">Guesses will appear here…</p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`chat-msg
              ${m.isCorrect  ? 'chat-msg--correct' : ''}
              ${m.playerId === myPlayerId ? 'chat-msg--mine' : ''}
            `}
          >
            <span className="chat-name">{m.playerName}</span>
            <span className="chat-text">{m.text}</span>
          </div>
        ))}
      </div>

      {isDrawer ? (
        <div className="chat-drawer-notice">🎨 You're drawing — no peeking at guesses!</div>
      ) : (
        <div className="chat-input-row">
          <input
            className="chat-input"
            placeholder={placeholder}
            value={text}
            disabled={disabled || myGuessed}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && submit()}
            maxLength={60}
            autoComplete="off"
          />
          <button
            className="chat-send"
            onClick={submit}
            disabled={disabled || myGuessed || !text.trim()}
          >↩</button>
        </div>
      )}

      <style>{`
        .chatbox {
          display: flex;
          flex-direction: column;
          background: white;
          border: 2.5px solid var(--ink);
          border-radius: var(--radius-md);
          box-shadow: var(--shadow-card);
          overflow: hidden;
          min-height: 260px;
          height: 100%;
        }
        .chat-header {
          background: var(--sky);
          color: white;
          font-weight: 900;
          font-size: 13px;
          padding: 8px 14px;
          border-bottom: 2px solid var(--ink);
          letter-spacing: 0.03em;
        }
        .chat-messages {
          flex: 1;
          overflow-y: auto;
          padding: var(--space-3);
          display: flex;
          flex-direction: column;
          gap: 6px;
          scrollbar-width: thin;
          scrollbar-color: var(--grape-light) transparent;
        }
        .chat-empty {
          color: #AAA;
          font-size: 13px;
          text-align: center;
          margin-top: var(--space-4);
          font-weight: 600;
        }
        .chat-msg {
          display: flex;
          gap: var(--space-2);
          font-size: 13px;
          line-height: 1.4;
          background: #F8F4FF;
          border-radius: 999px;
          padding: 5px 12px;
          border: 1.5px solid transparent;
        }
        .chat-name {
          color: var(--grape-mid);
          font-weight: 800;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .chat-text { color: var(--ink); font-weight: 600; word-break: break-word; }
        .chat-msg--correct {
          background: #ECFDF5;
          border-color: var(--lime-dark);
          animation: pop-in 0.25s ease;
        }
        .chat-msg--correct .chat-name { color: var(--lime-dark); }
        .chat-msg--correct .chat-text { color: var(--lime-dark); font-weight: 900; }
        .chat-msg--mine { background: #FFF0FA; border-color: var(--bubblegum); }
        .chat-msg--mine .chat-name { color: var(--bubblegum); }
        @keyframes pop-in {
          0%  { transform: scale(0.9); opacity: 0.6; }
          100%{ transform: scale(1);   opacity: 1;   }
        }
        .chat-drawer-notice {
          padding: var(--space-3);
          font-size: 13px;
          font-weight: 700;
          color: var(--grape-mid);
          text-align: center;
          border-top: 2px solid var(--ink);
          background: var(--grape-light);
        }
        .chat-input-row {
          display: flex;
          border-top: 2px solid var(--ink);
        }
        .chat-input {
          flex: 1;
          background: var(--sun-light);
          border: none;
          color: var(--ink);
          padding: var(--space-3) var(--space-3);
          font-family: var(--font-body);
          font-size: 14px;
          font-weight: 700;
          outline: none;
        }
        .chat-input::placeholder { color: #AAA; font-weight: 600; }
        .chat-input:disabled { background: #F5F5F5; cursor: not-allowed; }
        .chat-send {
          background: var(--bubblegum);
          border: none;
          border-left: 2px solid var(--ink);
          color: white;
          padding: var(--space-3) var(--space-4);
          font-size: 18px;
          font-weight: 900;
          transition: background 0.1s;
        }
        .chat-send:hover:not(:disabled) { background: var(--grape-mid); }
        .chat-send:disabled { opacity: 0.4; cursor: not-allowed; }
      `}</style>
    </div>
  );
}
