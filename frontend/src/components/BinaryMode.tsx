'use client';
import { useState } from 'react';
import { describeBinary } from '@/lib/binary';
import CopyButton from './CopyButton';

export default function BinaryMode() {
  const [text, setText] = useState('01001000 01101001');
  const bad = /[^01\s]/.test(text);
  const r = bad ? null : describeBinary(text);
  const rows: [string, string][] = r ? [
    ['Decimal', r.decimal], ['Hexadecimal', r.hex], ['Octal', r.octal],
    ['Text', r.ascii ?? (r.length % 8 ? 'Needs groups of 8 bits' : 'Not printable text')],
  ] : [];

  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <div className="relative mx-auto my-8 max-w-3xl px-5 py-8 sm:my-12 sm:rounded-3xl sm:border-2 sm:border-line sm:bg-panel sm:px-10 sm:py-12">
        <span className="tape -top-3.5 left-1/2 hidden -translate-x-1/2 -rotate-2 sm:block" aria-hidden="true" />
        <h1 className="display text-5xl sm:text-7xl">Binary converter</h1>
        <label htmlFor="bits" className="mt-8 label block text-[15px]">Binary number</label>
        <textarea id="bits" rows={3} value={text} onChange={e => setText(e.target.value)} spellCheck={false} inputMode="numeric"
          aria-invalid={bad} aria-describedby="bits-help" className="field mt-2 resize-y font-mono text-lg" placeholder="01001000 01101001" />
        <p id="bits-help" className={`mt-2 text-sm ${bad ? 'text-bad' : 'text-mute'}`}>
          {bad ? 'Only 0 and 1 work here. Remove the other characters.' : r ? `${r.length} bits, ${r.bytes} ${r.bytes === 1 ? 'byte' : 'bytes'}. Spaces are ignored.` : 'Type some 0s and 1s to see the result.'}
        </p>
        <dl className="mt-8 border-t-2 border-dashed border-hair">
          {rows.map(([k, val]) => (
            <div key={k} className="flex items-center gap-4 border-b-2 border-dashed border-hair py-3">
              <dt className="label w-28 shrink-0 text-sm">{k}</dt>
              <dd className="min-w-0 flex-1 break-all font-mono text-xl font-bold">{val}</dd>
              <CopyButton label={`Copy ${k.toLowerCase()}`} text={() => val} />
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
