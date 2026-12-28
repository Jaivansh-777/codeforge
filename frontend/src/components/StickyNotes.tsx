'use client';
import { SAMPLES, type Sample } from '@/lib/samples';
import { getLanguage } from '@/lib/languages';

/** Each note's paper, lean and the way its tape was stuck on. */
const NOTES = [
  { paper: '#ffe066', lean: '-rotate-3', tape: 'left-[28%] -rotate-6' },
  { paper: '#ffa9c0', lean: 'rotate-2 lg:translate-y-5', tape: 'left-[36%] rotate-3' },
  { paper: '#9fdcf5', lean: '-rotate-1 lg:-translate-y-1', tape: 'left-[24%] rotate-6' },
  { paper: '#b9e986', lean: 'rotate-3 lg:translate-y-4', tape: 'left-[34%] -rotate-3' },
];

/** Programs written on taped-up sticky notes. Tapping one sends it to the printer. */
export default function StickyNotes({ onRun }: { onRun: (s: Sample) => void }) {
  return (
    <section aria-labelledby="samples" className="overflow-hidden pb-12 pt-6 sm:pb-20">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8">
        <h2 id="samples" className="display text-[clamp(2.2rem,3.6vw,3.4rem)]">Not sure what to run? Take one.</h2>
      </div>
      <ul className="mx-auto flex max-w-[1440px] snap-x gap-7 overflow-x-auto px-7 pb-10 pt-12 [scrollbar-width:none] sm:px-10 lg:grid lg:grid-cols-4 lg:gap-9 lg:overflow-visible">
        {SAMPLES.map((s, i) => (
          <li key={s.name} className="w-[252px] shrink-0 snap-center lg:w-auto">
            <button type="button" onClick={() => onRun(s)} aria-label={`Run ${s.name} in ${getLanguage(s.language).name}`}
              className={`group relative block w-full text-left transition-transform duration-300 hover:-translate-y-2 hover:rotate-0 ${NOTES[i].lean}`}>
              <span className="note block" style={{ '--note': NOTES[i].paper } as React.CSSProperties}>
                <span className="block font-hand text-[30px] font-bold leading-none">{s.name}</span>
                <span className="mt-1 block font-hand text-lg leading-tight">in {getLanguage(s.language).name}</span>
                <span className="mb-4 mt-4 block h-[182px] whitespace-pre font-mono text-[17px] font-bold leading-[26px] [font-variant-ligatures:none]">{s.output}</span>
                <span className="block font-hand text-xl font-bold underline decoration-2 underline-offset-4 group-hover:decoration-4">Run this one</span>
              </span>
              <span aria-hidden="true" className={`note-tape ${NOTES[i].tape}`} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
