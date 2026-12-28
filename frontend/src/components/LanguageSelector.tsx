'use client';
import { Check, ChevronDown } from 'lucide-react';
import { LANGUAGES } from '@/lib/languages';
import Popover from './Popover';

function Chip({ id, text }: { id: string; text: string }) {
  return (
    <span data-lang={id} className="label grid h-8 w-8 shrink-0 -rotate-6 place-items-center rounded-full border-2 border-line bg-accent text-[12px] text-on-accent">
      {text}
    </span>
  );
}

interface Props {
  selected: string;
  onSelect: (id: string) => void;
  disabled?: boolean;
  withBinary?: boolean;
  /** Chip only on phones, for crowded headers. */
  short?: boolean;
}

export default function LanguageSelector({ selected, onSelect, disabled, withBinary, short }: Props) {
  const current = LANGUAGES.find(l => l.id === selected);
  const name = current?.name ?? 'Binary converter';
  const row = (id: string, chip: string, text: string, close: () => void) => (
    <button key={id} type="button" role="menuitemradio" aria-checked={id === selected} data-item className="menu-item" onClick={() => { onSelect(id); close(); }}>
      <Chip id={id} text={chip} />
      <span className="flex-1">{text}</span>
      {id === selected && <Check size={16} />}
    </button>
  );
  return (
    <Popover
      label={`Language: ${name}`}
      disabled={disabled}
      triggerClass="btn btn-line h-11 pl-1 pr-3"
      trigger={<><Chip id={selected} text={current?.ext ?? '01'} /><span className={short ? 'hidden sm:inline' : ''}>{name}</span><ChevronDown size={15} /></>}
    >
      {close => (
        <>
          {LANGUAGES.map(l => row(l.id, l.ext, l.name, close))}
          {withBinary && <><div className="my-1.5 border-t-2 border-dashed border-hair" />{row('binary', '01', 'Binary converter', close)}</>}
        </>
      )}
    </Popover>
  );
}
