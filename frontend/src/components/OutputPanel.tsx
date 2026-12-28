'use client';
import { useEffect, useState } from 'react';
import type { ExecutionStats } from '@/lib/types';
import CopyButton from './CopyButton';

export type RunPhase = 'idle' | 'connecting' | 'running' | 'done' | 'failed';

interface Props {
  phase: RunPhase;
  output: string;
  error: string;
  stats: ExecutionStats | null;
  /** Why the run never happened: a connection or server problem, not the user's code. */
  failure?: string;
  onRetry?: () => void;
  onCancel?: () => void;
  idleHint?: React.ReactNode;
}

function useElapsed(active: boolean) {
  const [ms, setMs] = useState(0);
  useEffect(() => {
    if (!active) return;
    const start = Date.now();
    setMs(0);
    const t = setInterval(() => setMs(Date.now() - start), 100);
    return () => clearInterval(t);
  }, [active]);
  return ms;
}

const seconds = (ms: number) => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);

export default function OutputPanel({ phase, output, error, stats, failure, onRetry, onCancel, idleHint }: Props) {
  const busy = phase === 'connecting' || phase === 'running';
  const elapsed = useElapsed(busy);
  const ok = stats?.exitCode === 0 && !stats.timedOut;

  let status = '';
  let tone = 'text-mute';
  if (phase === 'connecting') status = 'Connecting';
  else if (phase === 'running') status = `Running, ${(elapsed / 1000).toFixed(1)} s`;
  else if (phase === 'failed') { status = 'Interrupted'; tone = 'text-bad'; }
  else if (phase === 'done' && stats) {
    status = stats.timedOut ? 'Stopped, took too long' : ok ? `Finished in ${seconds(stats.executionTimeMs)}` : `Failed, exit code ${stats.exitCode ?? 'unknown'}`;
    tone = ok ? 'text-good' : stats.timedOut ? 'text-warn' : 'text-bad';
  }

  return (
    <section className="flex h-full min-h-0 flex-col bg-panel" aria-label="Program output">
      <header className="pane-head">
        <h2 className="label text-[15px]">Output</h2>
        <p className="min-w-0 flex-1 truncate px-2 py-2">{status && <span key={phase} className={`label tabular-nums ${tone} ${busy ? 'text-[13px]' : 'stamp'}`}>{status}</span>}</p>
        <span className="sr-only" role="status">{phase === 'running' ? 'Running' : status}</span>
        {(output || error) && !busy && <CopyButton label="Copy output" text={() => [output, error].filter(Boolean).join('\n')} />}
      </header>
      <div className="h-0.5 shrink-0 overflow-hidden">{busy && <div className="run-bar h-full w-1/3 bg-accent" />}</div>

      <div className="min-h-0 flex-1 overflow-auto px-4 py-3 text-sm" tabIndex={0} aria-label="Output text">
        {phase === 'idle' && <div className="hand max-w-[30ch] text-lg text-mute">{idleHint ?? <>Press <b className="font-semibold text-ink">Run</b> and whatever your program prints will show up here.</>}</div>}

        {phase === 'connecting' && (
          <div className="max-w-[40ch] text-mute">
            {elapsed < 4000 ? 'Reaching the code runner.' : 'Still trying. If the server was asleep, it can take up to a minute to wake.'}
            {onCancel && <button type="button" className="btn btn-line mt-3 flex" onClick={onCancel}>Cancel</button>}
          </div>
        )}

        {phase === 'failed' && (
          <div className="max-w-[44ch]">
            <p className="display text-2xl">The run didn’t finish</p>
            <p className="mt-2 text-mute">{failure} Your code is safe in the editor.</p>
            {onRetry && <button type="button" className="btn btn-line mt-3" onClick={onRetry}>Try again</button>}
          </div>
        )}

        {output && <pre className="whitespace-pre-wrap break-words font-mono text-[13.5px] leading-relaxed">{output}</pre>}
        {error && (
          <div className={output ? 'mt-4 border-t-2 border-dashed border-hair pt-3' : ''}>
            <p className={`label mb-1 text-[13px] ${ok ? 'text-warn' : 'text-bad'}`}>{ok ? 'Messages' : 'Error'}</p>
            <pre className={`whitespace-pre-wrap break-words font-mono text-[13.5px] leading-relaxed ${ok ? 'text-warn' : 'text-bad'}`}>{error}</pre>
          </div>
        )}
        {phase === 'done' && stats?.timedOut && <p className="mt-3 max-w-[44ch] text-mute">Look for a loop that never ends, or a read that is waiting for a line missing from Input.</p>}
        {phase === 'done' && !output && !error && <p className="text-mute">The program ended without printing anything.</p>}
      </div>
    </section>
  );
}
