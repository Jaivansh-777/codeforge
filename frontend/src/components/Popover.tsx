'use client';
import { useEffect, useRef, useState } from 'react';

interface Props {
  label: string;
  trigger: React.ReactNode;
  triggerClass?: string;
  align?: 'left' | 'right';
  width?: number;
  disabled?: boolean;
  role?: 'menu' | 'dialog';
  children: (close: () => void) => React.ReactNode;
}

/** Click-to-open panel. Arrow keys move between items, Escape closes and returns focus. */
export default function Popover({ label, trigger, triggerClass = 'btn btn-quiet', align = 'left', width = 240, disabled, role = 'menu', children }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  const items = () => Array.from(root.current?.querySelectorAll<HTMLElement>('[data-item]:not(:disabled)') ?? []);
  const close = () => { setOpen(false); button.current?.focus(); };

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    const list = items();
    (list.find(i => i.getAttribute('aria-checked') === 'true') ?? list[0])?.focus();
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
    if (e.key === 'Tab' && role === 'menu') { setOpen(false); return; }
    const list = items();
    const at = list.indexOf(document.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: list.length - 1 }[e.key];
    if (to === undefined || !list.length) return;
    e.preventDefault();
    list[(to + list.length) % list.length].focus();
  };

  return (
    <div ref={root} className="relative" onKeyDown={onKeyDown}>
      <button ref={button} type="button" disabled={disabled} className={triggerClass} aria-haspopup={role} aria-expanded={open} aria-label={label} title={label} onClick={() => setOpen(o => !o)}>
        {trigger}
      </button>
      {open && (
        <div role={role} aria-label={label} className="menu max-w-[calc(100vw-24px)]" style={{ width, [align]: 0 }}>
          {children(close)}
        </div>
      )}
    </div>
  );
}
