'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Download, FileText, Loader2, MoreHorizontal, Play, RotateCcw, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import AppToaster from '@/components/AppToaster';
import BinaryMode from '@/components/BinaryMode';
import CopyButton from '@/components/CopyButton';
import Editor from '@/components/Editor';
import ErrorBoundary from '@/components/ErrorBoundary';
import InputPanel from '@/components/InputPanel';
import LanguageSelector from '@/components/LanguageSelector';
import Logo from '@/components/Logo';
import OutputPanel, { type RunPhase } from '@/components/OutputPanel';
import Popover from '@/components/Popover';
import ThemeToggle from '@/components/ThemeToggle';
import Workspace, { type Pane } from '@/components/Workspace';
import { LANGUAGES, getLanguage, starterCode, type Example } from '@/lib/languages';
import { newRoomId, takeHandoff } from '@/lib/session';
import { executeCodeStreaming } from '@/lib/streaming';
import type { ExecutionStats } from '@/lib/types';

const codeKey = (lang: string) => `cf:code:${lang}`;
const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* storage full or blocked */ } };

function CompilerContent() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState(starterCode('python'));
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [failure, setFailure] = useState('');
  const [stats, setStats] = useState<ExecutionStats | null>(null);
  const [phase, setPhase] = useState<RunPhase>('idle');
  const [pane, setPane] = useState<Pane>('code');
  const [cursor, setCursor] = useState({ line: 1, column: 1 });
  const run = useRef<{ cleanup: () => void } | null>(null);
  const autorun = useRef(false);

  const busy = phase === 'connecting' || phase === 'running';
  const binary = language === 'binary';
  const lang = getLanguage(language);

  const clearRun = useCallback(() => {
    run.current?.cleanup();
    run.current = null;
    setOutput(''); setError(''); setFailure(''); setStats(null); setPhase('idle');
  }, []);

  // Restore the last session, unless the landing page sent code across.
  useEffect(() => {
    const handoff = takeHandoff();
    const wanted = handoff?.language ?? new URLSearchParams(window.location.search).get('lang') ?? read('cf:lang') ?? 'python';
    const id = wanted === 'binary' || LANGUAGES.some(l => l.id === wanted) ? wanted : 'python';
    setLanguage(id);
    // Drop a ?lang= link once it is out of date, or a reload would undo this choice.
    if (window.location.search) window.history.replaceState(null, '', window.location.pathname);
    if (id !== 'binary') setCode(handoff?.code ?? read(codeKey(id)) ?? starterCode(id));
    autorun.current = !!handoff?.run;
    setReady(true);
    return () => run.current?.cleanup();
  }, []);

  useEffect(() => {
    if (!ready) return;
    write('cf:lang', language);
    if (language === 'binary') return;
    const t = setTimeout(() => write(codeKey(language), code), 250);
    return () => clearTimeout(t);
  }, [ready, language, code]);

  const selectLanguage = (id: string) => {
    if (id === language) return;
    if (!binary) write(codeKey(language), code);
    clearRun();
    setLanguage(id);
    if (id !== 'binary') setCode(read(codeKey(id)) ?? starterCode(id));
    setPane('code');
  };

  const handleRun = useCallback(() => {
    if (busy || binary) return;
    if (!code.trim()) { toast.error('There is no code to run yet.'); return; }
    run.current?.cleanup();
    setOutput(''); setError(''); setFailure(''); setStats(null);
    setPhase('connecting');
    setPane('output');
    run.current = executeCodeStreaming({ language, code, input }, {
      onStart: () => setPhase('running'),
      onStdout: d => setOutput(o => o + d),
      onStderr: d => setError(e => e + d),
      onComplete: r => {
        setOutput(o => r.output || o);
        setError(e => r.error || e);
        setStats(r.stats);
        setPhase('done');
      },
      onError: message => { setFailure(message); setPhase('failed'); },
    });
  }, [busy, binary, code, language, input]);

  useEffect(() => {
    if (ready && autorun.current) { autorun.current = false; handleRun(); }
  }, [ready, handleRun]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !e.defaultPrevented) { e.preventDefault(); handleRun(); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [handleRun]);

  // Replacing someone's code is always undoable.
  const replaceCode = (next: string, nextInput: string, message: string) => {
    const before = { code, input };
    if (before.code === next && before.input === nextInput) return;
    clearRun();
    setCode(next);
    setInput(nextInput);
    toast(t => (
      <span className="flex items-center gap-4">
        {message}
        <button type="button" className="font-semibold underline underline-offset-4" onClick={() => { setCode(before.code); setInput(before.input); toast.dismiss(t.id); }}>Undo</button>
      </span>
    ), { duration: 7000 });
  };
  const loadExample = (ex: Example) => replaceCode(ex.code, ex.input ?? '', `${ex.name} loaded.`);

  const download = () => {
    const url = URL.createObjectURL(new Blob([code], { type: 'text/plain' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: lang.file });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden">
      <AppToaster />
      <header className="relative z-20 flex h-16 shrink-0 items-center gap-2 border-b-2 border-line bg-panel px-3 sm:gap-3 sm:px-4">
        <Logo />
        <LanguageSelector selected={language} onSelect={selectLanguage} withBinary />
        {!binary && (
          <div className="hidden items-center md:flex">
            <Popover label="Examples" trigger={<><FileText size={16} />Examples</>}>
              {close => lang.examples.map(ex => (
                <button key={ex.name} type="button" role="menuitem" data-item className="menu-item" onClick={() => { loadExample(ex); close(); }}>{ex.name}</button>
              ))}
            </Popover>
          </div>
        )}
        <div className="flex-1" />
        {!binary && (
          <div className="hidden items-center md:flex">
            <CopyButton label="Copy code" text={() => code} />
            <button type="button" className="btn btn-quiet px-2" onClick={download} aria-label={`Download ${lang.file}`} title={`Download ${lang.file}`}><Download size={16} /></button>
            <button type="button" className="btn btn-quiet px-2" onClick={() => replaceCode(starterCode(language), '', 'Starter code restored.')} aria-label="Reset to starter code" title="Reset to starter code"><RotateCcw size={16} /></button>
          </div>
        )}
        <div className="hidden md:block"><ThemeToggle /></div>
        <button type="button" className="btn btn-line hidden md:inline-flex" onClick={() => router.push(`/room/${newRoomId()}`)}><Users size={16} />Start a room</button>
        <div className="md:hidden">
          <Popover label="More actions" align="right" triggerClass="btn btn-quiet w-10 px-0" trigger={<MoreHorizontal size={18} />}>
            {close => (
              <>
                {!binary && lang.examples.map(ex => (
                  <button key={ex.name} type="button" role="menuitem" data-item className="menu-item" onClick={() => { loadExample(ex); close(); }}><FileText size={16} />Example: {ex.name}</button>
                ))}
                {!binary && <button type="button" role="menuitem" data-item className="menu-item" onClick={() => { download(); close(); }}><Download size={16} />Download {lang.file}</button>}
                <button type="button" role="menuitem" data-item className="menu-item" onClick={() => router.push(`/room/${newRoomId()}`)}><Users size={16} />Start a room</button>
                <div className="mt-1.5 flex items-center justify-between border-t-2 border-dashed border-hair pl-2.5 pt-1.5 text-sm">Theme<ThemeToggle /></div>
              </>
            )}
          </Popover>
        </div>
        {!binary && (
          <button type="button" className="btn btn-primary min-w-[88px] px-4" onClick={handleRun} disabled={busy || !ready} title="Run (Ctrl+Enter)">
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Play size={15} fill="currentColor" />}
            {busy ? 'Running' : 'Run'}

          </button>
        )}
      </header>

      <main className="flex min-h-0 flex-1 flex-col">
        <h1 className="sr-only">{binary ? 'Binary converter' : `${lang.name} compiler`}</h1>
        {binary ? <BinaryMode /> : (
          <Workspace
            pane={pane} onPane={setPane} outputDot={phase === 'done' || phase === 'failed'}
            editor={
              <section className="flex h-full flex-col bg-panel" aria-label="Code">
                <header className="pane-head !hidden lg:!flex">
                  <h2 className="t-butter -rotate-1 rounded-md px-2.5 py-1 font-mono text-[13px] font-semibold">{lang.file}</h2>
                  <p className="pr-2 text-xs tabular-nums text-mute">Line {cursor.line}, column {cursor.column}</p>
                </header>
                <div className="min-h-0 flex-1">
                  {ready && <Editor language={language} code={code} onChange={setCode} onRun={handleRun} onCursor={(line, column) => setCursor({ line, column })} />}
                </div>
              </section>
            }
            input={<InputPanel value={input} onChange={setInput} />}
            output={<OutputPanel phase={phase} output={output} error={error} stats={stats} failure={failure} onRetry={handleRun} onCancel={clearRun} />}
          />
        )}
      </main>
    </div>
  );
}

export default function CompilerPage() {
  return <ErrorBoundary><CompilerContent /></ErrorBoundary>;
}
