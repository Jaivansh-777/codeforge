'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

export type Pane = 'code' | 'input' | 'output';

interface Props {
  editor: React.ReactNode;
  input: React.ReactNode;
  output: React.ReactNode;
  /** Which pane a phone shows. Larger screens show all three. */
  pane: Pane;
  onPane: (p: Pane) => void;
  outputDot?: boolean;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const PANES: { id: Pane; label: string }[] = [{ id: 'code', label: 'Code' }, { id: 'input', label: 'Input' }, { id: 'output', label: 'Output' }];

function Divider({ axis, value, set, label }: { axis: 'x' | 'y'; value: number; set: (n: number) => void; label: string }) {
  const drag = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.parentElement!.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    const el = e.currentTarget;
    const move = (ev: PointerEvent) => set(axis === 'x' ? ((ev.clientX - box.left) / box.width) * 100 : ((ev.clientY - box.top) / box.height) * 100);
    const up = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  };
  const key = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: -3, ArrowUp: -3, ArrowRight: 3, ArrowDown: 3 }[e.key];
    if (step) { e.preventDefault(); set(value + step); }
  };
  return (
    <div
      role="separator" tabIndex={0} aria-label={label} aria-orientation={axis === 'x' ? 'vertical' : 'horizontal'}
      aria-valuenow={Math.round(value)} aria-valuemin={20} aria-valuemax={80}
      onPointerDown={drag} onKeyDown={key}
      className={`hidden shrink-0 touch-none rounded-full bg-transparent transition-colors hover:bg-accent focus-visible:bg-accent lg:block ${axis === 'x' ? 'mx-0.5 w-2 cursor-col-resize' : 'my-0.5 h-2 cursor-row-resize'}`}
    />
  );
}

export default function Workspace({ editor, input, output, pane, onPane, outputDot }: Props) {
  const [split, setSplit] = useState({ x: 62, y: 68 });
  const loaded = useRef(false);

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem('cf:split') || 'null');
      if (typeof s?.x === 'number' && typeof s?.y === 'number') setSplit({ x: clamp(s.x, 30, 80), y: clamp(s.y, 20, 85) });
    } catch { /* keep the default */ }
    loaded.current = true;
  }, []);
  useEffect(() => { if (loaded.current) try { localStorage.setItem('cf:split', JSON.stringify(split)); } catch { /* private mode */ } }, [split]);

  const setX = useCallback((x: number) => setSplit(s => ({ ...s, x: clamp(x, 30, 80) })), []);
  const setY = useCallback((y: number) => setSplit(s => ({ ...s, y: clamp(y, 20, 85) })), []);
  const show = (p: Pane) => (pane === p ? 'block' : 'hidden');

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div role="group" aria-label="Choose a pane" className="flex shrink-0 border-b-2 border-line bg-panel lg:hidden">
        {PANES.map(p => (
          <button key={p.id} type="button" aria-pressed={pane === p.id} onClick={() => onPane(p.id)}
            className={`relative label h-12 flex-1 text-[15px] ${pane === p.id ? 'text-ink shadow-[inset_0_-5px_0_rgb(var(--accent))]' : 'text-mute'}`}>
            {p.label}
            {p.id === 'output' && outputDot && pane !== 'output' && <span className="ml-1.5 inline-block h-2 w-2 rounded-full bg-accent align-middle" aria-label="new output" />}
          </button>
        ))}
      </div>
      <div className="flex min-h-0 flex-1 lg:p-3" style={{ ['--x' as string]: `${split.x}%`, ['--y' as string]: `${split.y}%` }}>
        <div className={`${show('code')} pane min-w-0 flex-1 lg:block lg:flex-none lg:basis-[var(--x)]`}>{editor}</div>
        <Divider axis="x" value={split.x} set={setX} label="Resize editor and output" />
        <div className={`${pane === 'code' ? 'hidden' : 'flex'} min-h-0 min-w-0 flex-1 flex-col lg:flex`}>
          <div className={`${show('output')} pane min-h-0 flex-1 lg:block lg:flex-none lg:basis-[var(--y)]`}>{output}</div>
          <Divider axis="y" value={split.y} set={setY} label="Resize output and input" />
          <div className={`${show('input')} pane min-h-0 flex-1 lg:block`}>{input}</div>
        </div>
      </div>
    </div>
  );
}
