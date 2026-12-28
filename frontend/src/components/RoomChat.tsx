'use client';
import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';

export interface ChatMessage { socketId: string; name: string; message: string; timestamp: number }

interface Props { messages: ChatMessage[]; onSend: (msg: string) => void; myId: string | null; disabled?: boolean }

const clock = (t: number) => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export default function RoomChat({ messages, onSend, myId, disabled }: Props) {
  const [text, setText] = useState('');
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => { if (list.current) list.current.scrollTop = list.current.scrollHeight; }, [messages]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={list} role="log" aria-label="Chat messages" tabIndex={0} className="min-h-0 flex-1 overflow-y-auto px-4 py-3 text-sm">
        {!messages.length && <p className="hand text-lg text-mute">Nobody has said anything yet.</p>}
        {messages.map((m, i) => {
          const sameAuthor = messages[i - 1]?.socketId === m.socketId && m.timestamp - messages[i - 1].timestamp < 120_000;
          return (
            <div key={`${m.timestamp}-${i}`} className={sameAuthor ? 'mt-0.5' : 'mt-3 first:mt-0'}>
              {!sameAuthor && <p className="text-xs text-mute"><b className="font-semibold text-ink">{m.socketId === myId ? 'You' : m.name}</b> {clock(m.timestamp)}</p>}
              <p className="whitespace-pre-wrap break-words leading-relaxed">{m.message}</p>
            </div>
          );
        })}
      </div>
      <form className="flex shrink-0 gap-2 border-t-2 border-dashed border-hair p-2" onSubmit={e => { e.preventDefault(); if (text.trim()) { onSend(text.trim()); setText(''); } }}>
        <input value={text} onChange={e => setText(e.target.value)} maxLength={500} disabled={disabled} aria-label="Message" placeholder="Message the room" className="field h-10 rounded-full px-4 min-w-0 flex-1 py-0 text-[16px] lg:text-sm" />
        <button type="submit" disabled={disabled || !text.trim()} className="btn btn-line w-10 px-0" aria-label="Send message"><Send size={16} /></button>
      </form>
    </div>
  );
}
