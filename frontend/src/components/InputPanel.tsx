'use client';

export default function InputPanel({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <section className="flex h-full min-h-0 flex-col bg-panel" aria-label="Program input">
      <header className="pane-head">
        <label htmlFor="stdin" className="label text-[15px]">Input</label>
        {value && <button type="button" className="btn btn-quiet h-8 px-3" onClick={() => onChange('')}>Clear</button>}
      </header>
      <textarea
        id="stdin"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder="Type what your program should read, one value per line"
        spellCheck={false}
        className="min-h-0 flex-1 resize-none bg-transparent px-4 py-3 font-mono text-[16px] leading-relaxed outline-none placeholder:font-sans placeholder:text-sm placeholder:text-mute lg:text-[13.5px]"
      />
    </section>
  );
}
