'use client';
import { useRef, useState } from 'react';
import type { KeyboardScene } from '@/lib/keyboardScene';
import { useScene } from '@/lib/useScene';

export default function FlyingKeyboard({ onPrint, onLanguage }: { onPrint: (text: string) => void; onLanguage: (id: string) => void }) {
  const [text, setText] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const send = () => { const t = text.trim(); if (t) onPrint(t); else input.current?.focus(); };
  const act = useRef({ key: (_: string) => {}, language: onLanguage });
  act.current = {
    language: onLanguage,
    key: k => { if (k === 'Enter') send(); else if (k === 'Backspace') setText(t => t.slice(0, -1)); else setText(t => (t + k).slice(0, 40)); },
  };
  const { canvas, scene } = useScene<KeyboardScene>(async c => (await import('@/lib/keyboardScene')).createKeyboard(c, { key: k => act.current.key(k), language: id => act.current.language(id) }));

  return (
    <section aria-label="Keyboard" className="mx-auto max-w-[1440px] px-3 sm:px-8">
      <div className="overflow-hidden rounded-[28px] bg-stage pt-12 sm:rounded-[40px] sm:pt-16">
      <div className="px-5 text-center sm:px-8">
        <h2 className="display text-[clamp(2.8rem,5.4vw,5.2rem)]">Tap the keys.</h2>
        <p className="mx-auto mt-4 max-w-[46ch] text-lg leading-relaxed text-mute">Write a line and hit Print, and the machine up top prints it. The coloured keys and the toys switch the language.</p>
        <form className="mx-auto mt-8 max-w-[620px]" onSubmit={e => { e.preventDefault(); send(); }}>
          <input ref={input} aria-label="Line to print" value={text} maxLength={40} autoComplete="off" placeholder="type or tap"
            onChange={e => setText(e.target.value)} onKeyDown={e => scene.current?.press(e.key)}
            className="w-full border-b-[3px] border-ink bg-transparent pb-2 text-center font-mono text-2xl font-bold !outline-none placeholder:font-normal placeholder:text-mute focus:border-accent sm:text-4xl" />
          <button type="submit" className="sr-only">Print this line</button>
        </form>
      </div>
      <canvas ref={canvas} aria-hidden="true" className="mt-2 block h-[400px] w-full touch-manipulation sm:h-[560px] lg:h-[min(64dvh,600px)]" />
      </div>
    </section>
  );
}
