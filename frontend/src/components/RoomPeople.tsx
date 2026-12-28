'use client';
import { X } from 'lucide-react';
import { useState } from 'react';
import { LANGUAGES } from '@/lib/languages';

export interface Participant { socketId: string; name: string }

/** Initial on one of the language colours, fixed by name so everyone sees the same one. */
export function Avatar({ name, size = 28 }: { name: string; size?: number }) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <span data-lang={LANGUAGES[h % LANGUAGES.length].id} aria-hidden="true" className="grid shrink-0 place-items-center rounded-full border-2 border-line bg-accent font-bold text-on-accent" style={{ width: size, height: size, fontSize: size * 0.44 }}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

interface Props {
  participants: Participant[];
  hostId: string;
  myId: string | null;
  isHost: boolean;
  onKick: (id: string) => void;
}

export default function RoomPeople({ participants, hostId, myId, isHost, onKick }: Props) {
  const [asking, setAsking] = useState<string | null>(null);
  return (
    <ul className="max-h-56 shrink-0 overflow-y-auto px-2 pb-2">
      {participants.map(p => (
        <li key={p.socketId} className="flex min-h-11 items-center gap-2.5 px-2 text-sm">
          <Avatar name={p.name} />
          {asking === p.socketId ? (
            <>
              <span className="min-w-0 flex-1 truncate">Remove {p.name}?</span>
              <button type="button" className="btn btn-line h-8 px-2 text-bad" onClick={() => { onKick(p.socketId); setAsking(null); }}>Remove</button>
              <button type="button" className="btn btn-quiet h-8 px-2" onClick={() => setAsking(null)}>Keep</button>
            </>
          ) : (
            <>
              <span className="min-w-0 flex-1 truncate">{p.name}{p.socketId === myId && <span className="text-mute"> (you)</span>}</span>
              {p.socketId === hostId && <span className="label text-xs text-bad">Host</span>}
              {isHost && p.socketId !== myId && (
                <button type="button" className="btn btn-quiet h-8 w-8 px-0" onClick={() => setAsking(p.socketId)} aria-label={`Remove ${p.name}`} title={`Remove ${p.name}`}><X size={15} /></button>
              )}
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
