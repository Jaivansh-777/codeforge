'use client';
import { useScene } from '@/lib/useScene';

export default function PairScene() {
  const { canvas } = useScene(async c => (await import('@/lib/pairScene')).createPair(c));
  return <canvas ref={canvas} role="img" aria-label="Two computers joined by a cable, showing the same code while one person fixes it" className="block h-[230px] w-full sm:h-[420px] lg:h-[400px]" />;
}
