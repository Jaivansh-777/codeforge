'use client';
import { useScene } from '@/lib/useScene';

export default function PairScene() {
  const { canvas } = useScene(async c => (await import('@/lib/pairScene')).createPair(c));
  return <canvas ref={canvas} role="img" aria-label="Two computers joined by a cable, showing the same code while one person fixes it" className="soft-edge -mx-5 block h-[230px] w-[calc(100%+40px)] sm:mx-0 sm:h-[460px] sm:w-full lg:h-[520px]" />;
}
