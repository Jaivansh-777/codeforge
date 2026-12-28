'use client';
import { useEffect, useRef, useState } from 'react';

/** Loads a 3D scene shortly before its canvas scrolls into view. */
export function useScene<T extends { dispose(): void }>(load: (canvas: HTMLCanvasElement) => Promise<T>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<T | null>(null);
  const [failed, setFailed] = useState(false);
  const loader = useRef(load);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let gone = false;
    const io = new IntersectionObserver(([x]) => {
      if (!x.isIntersecting) return;
      io.disconnect();
      loader.current(el).then(s => { if (gone) s.dispose(); else scene.current = s; }).catch(() => { if (!gone) setFailed(true); });
    }, { rootMargin: '250px' });
    io.observe(el);
    return () => { gone = true; io.disconnect(); scene.current?.dispose(); scene.current = null; };
  }, []);
  return { canvas, scene, failed };
}
