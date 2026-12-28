'use client';
import { ArrowUpRight, Loader2, Play } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { highlight } from '@/lib/highlight';
import { LANGUAGES, STAIRCASE_OUTPUT, getLanguage, starterCode } from '@/lib/languages';
import type { Machine } from '@/lib/machine';
import { setHandoff } from '@/lib/session';
import { executeCodeStreaming } from '@/lib/streaming';

const TONE: Record<string, [string, string]> = {
  python: ['#2242cc', '#fffdf6'], javascript: ['#f7e690', '#1d1814'], cpp: ['#d43614', '#fffdf6'], c: ['#1d1814', '#f7e690'],
  java: ['#f2a04e', '#1d1814'], php: ['#5c1f0f', '#f7e690'], assembly: ['#fffdf6', '#1d1814'],
};

export interface HeroHandle { load(id: string): void; print(text: string): void; run(language: string, code: string): void }

/** A working editor wired to a 3D printer that prints the program's real output. */
const PrintingHero = forwardRef<HeroHandle>(function PrintingHero(_, ref) {
  const router = useRouter();
  const canvas = useRef<HTMLCanvasElement>(null);
  const machine = useRef<Machine | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState(starterCode('python'));
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [output, setOutput] = useState(STAIRCASE_OUTPUT);
  const [flat, setFlat] = useState(false);
  const lang = getLanguage(language);

  const run = (l = language, c = code) => {
    if (busy) return;
    setBusy(true); setNote('Running');
    machine.current?.setLamp('running');
    const slow = setTimeout(() => setNote('Waking the server. This can take up to a minute.'), 3000);
    const finish = (text: string, failed: boolean, status: string) => {
      clearTimeout(slow); stop.current = null;
      setBusy(false); setNote(status); setOutput(text);
      machine.current?.setLamp(failed ? 'failed' : 'done');
      machine.current?.print(text, failed);
    };
    let out = '', err = '';
    const { cleanup } = executeCodeStreaming({ language: l, code: c }, {
      onStart: () => { clearTimeout(slow); setNote('Running'); },
      onStdout: d => { out += d; },
      onStderr: d => { err += d; },
      onComplete: () => finish(`${out}${out && err ? '\n' : ''}${err}`, !!err, err ? 'Your program hit an error' : 'Printed'),
      onError: m => finish(m, true, 'That run didn’t finish. Try again.'),
    });
    stop.current = () => { clearTimeout(slow); cleanup(); };
  };
  const runRef = useRef(run);
  runRef.current = run;

  useEffect(() => {
    let gone = false;
    let demo: ReturnType<typeof setTimeout> | undefined;
    import('@/lib/machine').then(({ createMachine }) => {
      if (gone || !canvas.current) return;
      const m = createMachine(canvas.current, () => runRef.current());
      machine.current = m;
      m.setScreen('main.py', starterCode('python'));
      demo = setTimeout(() => m.print(STAIRCASE_OUTPUT, false), 1100);
    }).catch(() => setFlat(true));
    return () => { gone = true; clearTimeout(demo); stop.current?.(); machine.current?.dispose(); machine.current = null; };
  }, []);

  useEffect(() => { machine.current?.setScreen(lang.file, code); }, [code, lang.file]);
  useEffect(() => { machine.current?.setLanguage(lang.ext, ...TONE[language]); }, [language, lang.ext]);

  const pick = (id: string) => { if (busy) return; setLanguage(id); setCode(starterCode(id)); setNote(''); };

  useImperativeHandle(ref, () => ({
    load: pick,
    print(text) {
      if (busy) return;
      const line = `print(${JSON.stringify(text)})\n`;
      setLanguage('python'); setCode(line);
      run('python', line);
    },
    run(l, c) {
      if (busy) return;
      setLanguage(l); setCode(c);
      run(l, c);
    },
  }));

  return (
    <section className="mx-auto grid max-w-[1440px] items-center gap-x-6 px-5 sm:px-8 lg:min-h-[calc(100dvh-84px)] lg:grid-cols-[repeat(2,minmax(0,1fr))] lg:grid-rows-[auto_auto] lg:content-center">
      <div className="pt-4 lg:self-end lg:pt-0">
        <h1 className="display text-[clamp(3.2rem,min(6.4vw,12.5vh),6.4rem)]">Write code.<br />It prints.</h1>
        <p className="mt-4 max-w-[44ch] text-lg leading-relaxed text-mute">An online compiler for seven languages. Press Run and the machine prints what your program says. Nothing to install, no account.</p>
      </div>

      <div className="relative -mx-5 h-[400px] sm:-mx-8 sm:h-[520px] lg:col-start-2 lg:ml-0 lg:row-span-2 lg:row-start-1 lg:h-[min(86dvh,820px)]">
        {flat
          ? <pre className="absolute inset-6 overflow-auto rounded-2xl border-2 border-line bg-panel p-6 font-mono text-2xl">{output}</pre>
          : <canvas ref={canvas} aria-hidden="true" className="soft-edge block h-full w-full touch-pan-y" />}
        <div className="sr-only" role="log" aria-label="Printed output">{output}</div>
      </div>

      <div className="min-w-0 pb-12 lg:mt-7 lg:self-start lg:pb-0">
        <div role="group" aria-label="Pick a language" className="flex flex-wrap gap-1.5">
          {LANGUAGES.map(l => (
            <button key={l.id} type="button" aria-pressed={l.id === language} onClick={() => pick(l.id)}
              className={`label h-10 rounded-full border-2 px-3.5 text-sm transition-colors ${l.id === language ? 'border-ink bg-ink text-panel' : 'border-transparent text-ink hover:border-ink'}`}>{l.name}</button>
          ))}
        </div>
        <div className="mt-3 overflow-hidden rounded-2xl border-2 border-line bg-panel focus-within:shadow-[0_0_0_3px_rgb(34_66_204/0.3)]">
          <div className="h-[212px] overflow-auto lg:h-[clamp(118px,calc(100dvh-560px),212px)] font-mono text-[14px] leading-[24px] [font-variant-ligatures:none] sm:text-[15px]">
            <div className="relative min-h-full w-max min-w-full">
              <pre aria-hidden="true" className="pointer-events-none px-5 py-4">{highlight(code, language)}{'\n'}</pre>
              <textarea aria-label={`${lang.name} code, editable`} value={code} spellCheck={false} autoCapitalize="off" autoCorrect="off" wrap="off"
                onChange={e => { setCode(e.target.value); machine.current?.type(); }}
                onKeyDown={e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); } }}
                className="absolute inset-0 h-full w-full resize-none overflow-hidden whitespace-pre bg-transparent px-5 py-4 text-transparent caret-ink !outline-none" />
            </div>
          </div>
          <div className="flex min-h-[68px] flex-wrap items-center gap-x-4 gap-y-2 border-t-2 border-dashed border-hair px-4 py-3">
            <button type="button" className="btn btn-primary h-11 min-w-[104px] px-5 text-base" onClick={() => run()} disabled={busy}>
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Play size={15} fill="currentColor" />}Run
            </button>
            <p role="status" className="min-w-0 flex-1 text-[15px] text-mute">{note}</p>
            <button type="button" className="btn btn-quiet h-11 px-3" onClick={() => { setHandoff({ language, code }); router.push('/compiler'); }}>Full editor<ArrowUpRight size={16} /></button>
          </div>
        </div>
      </div>
    </section>
  );
});

export default PrintingHero;
