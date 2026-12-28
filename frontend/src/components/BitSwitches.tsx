'use client';
import { useState } from 'react';
import type { Spot, createSwitches } from '@/lib/switchScene';
import { useScene } from '@/lib/useScene';

export default function BitSwitches() {
  const [bits, setBits] = useState([0, 1, 0, 0, 0, 0, 0, 1]);
  const [spots, setSpots] = useState<Spot[]>([]);
  const { canvas, scene } = useScene<ReturnType<typeof createSwitches>>(async c => (await import('@/lib/switchScene')).createSwitches(c, setSpots));
  const flip = (i: number) => { const next = bits.map((b, k) => (k === i ? 1 - b : b)); setBits(next); scene.current?.set(next); };
  const n = parseInt(bits.join(''), 2);
  return (
    <div className="relative -mx-5 h-[230px] sm:mx-0 sm:h-[440px] lg:h-[520px]">
      <canvas ref={canvas} aria-hidden="true" className="soft-edge block h-full w-full" />
      <div role="group" aria-label="Eight bits">
        {bits.map((b, i) => (
          <button key={i} type="button" role="switch" aria-checked={!!b} aria-label={`Bit worth ${2 ** (7 - i)}`} onClick={() => flip(i)}
            className="absolute rounded-lg" style={spots[i] ?? { left: `${10 + i * 10}%`, bottom: 0, width: '9%', height: 48 }} />
        ))}
      </div>
      <p role="status" className="sr-only">Decimal {n}{n > 32 && n < 127 ? `, character ${String.fromCharCode(n)}` : ''}</p>
    </div>
  );
}
