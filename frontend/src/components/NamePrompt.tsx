'use client';
import { useState } from 'react';
import Logo from './Logo';

interface Props { roomId: string; onJoin: (name: string) => void; onCancel: () => void; joining: boolean; slow: boolean; error: string }

export default function NamePrompt({ roomId, onJoin, onCancel, joining, slow, error }: Props) {
  const [name, setName] = useState(() => { try { return (typeof window !== 'undefined' && localStorage.getItem('cf:name')) || ''; } catch { return ''; } });
  return (
    <main className="join t-tomato rays flex min-h-[100dvh] flex-col px-5 py-5 sm:px-8" style={{ ['--ray' as string]: '212 54 20', ['--rx' as string]: '50%', ['--ry' as string]: '55%' }}>
      <div><Logo tone="ink" /></div>
      <h1 className="sr-only">Join room {roomId}</h1>
      <form data-theme="light" className="relative m-auto w-full max-w-[560px] -rotate-1 rounded-[28px] bg-cobalt p-3 text-paper shadow-[0_0_0_5px_rgb(253_252_247),0_26px_34px_-12px_rgb(29_24_20/0.6)]" onSubmit={e => {
        e.preventDefault();
        const n = name.trim();
        if (!n || joining) return;
        try { localStorage.setItem('cf:name', n); } catch { /* not remembered */ }
        onJoin(n);
      }}>
        <label htmlFor="name" className="block py-5 text-center">
          <span className="display block text-[clamp(4.2rem,17vw,7.5rem)]">Hello</span>
          <span className="label block text-xl">my name is</span>
        </label>
        <div className="rounded-[18px] bg-paper px-5 pb-6 pt-4 text-ink">
          <input id="name" suppressHydrationWarning value={name} onChange={e => setName(e.target.value)} maxLength={30} autoFocus autoComplete="nickname" readOnly={joining}
            aria-invalid={!!error} aria-describedby="join-note" className="hand h-24 w-full border-b-[3px] border-dashed border-ink bg-transparent text-center text-5xl font-bold text-cobalt caret-cobalt !outline-none focus:border-cobalt focus:border-solid sm:text-6xl" />
          <p id="join-note" role={error ? 'alert' : 'status'} className={`mt-3 min-h-12 text-center text-[15px] ${error ? 'font-semibold text-bad' : 'text-mute'}`}>
            {error || (joining ? (slow ? 'Still connecting. A sleeping server can take up to a minute to wake.' : 'Connecting to the room.') : <>Room <b className="font-mono text-ink">{roomId}</b>. The first person in is the host.</>)}
          </p>
          <div className="mt-2 flex gap-3">
            <button type="submit" disabled={joining || !name.trim()} className="btn btn-primary btn-lg flex-1">{joining ? 'Joining' : 'Join room'}</button>
            {joining && <button type="button" className="btn btn-line btn-lg" onClick={onCancel}>Cancel</button>}
          </div>
        </div>
      </form>
    </main>
  );
}
