import Link from 'next/link';
import { BRAND } from '@/lib/brand';

/** Tilted two-line chip, split at the capital: Code / Forge. */
export default function Logo({ tone = 'tomato' }: { tone?: 'tomato' | 'ink' }) {
  const [a, b] = BRAND.split(/(?<=[a-z])(?=[A-Z])/);
  return (
    <Link href="/" aria-label={`${BRAND} home`} className="group inline-block shrink-0 rounded-[10px]">
      <span className={`display block -rotate-6 rounded-[10px] px-2 pb-1 pt-1.5 text-[17px] !leading-[0.88] transition-transform duration-500 group-hover:rotate-3 ${tone === 'ink' ? 't-ink' : 'bg-accent text-on-accent'}`} style={{ transitionTimingFunction: 'var(--spring)' }}>
        <span className="block">{a}</span>{b && <span className="block">{b}</span>}
      </span>
    </Link>
  );
}
