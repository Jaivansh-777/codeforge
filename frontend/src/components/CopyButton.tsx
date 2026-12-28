'use client';
import { Check, Copy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';

/** Confirms in place: the icon turns into a tick for a moment. */
export default function CopyButton({ text, label, showLabel, className = 'btn btn-quiet px-2' }: { text: () => string; label: string; showLabel?: boolean; className?: string }) {
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text());
      setDone(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setDone(false), 1600);
    } catch {
      toast.error('Your browser blocked copying. Select the text and copy it instead.');
    }
  };
  return (
    <button type="button" onClick={copy} className={className} aria-label={label} title={label}>
      {done ? <Check size={16} /> : <Copy size={16} />}
      {showLabel && <span className="hidden sm:inline">{done ? 'Copied' : label}</span>}
      <span className="sr-only" aria-live="polite">{done ? 'Copied' : ''}</span>
    </button>
  );
}
