export interface Handoff { language: string; code: string; run?: boolean }
const KEY = 'cf:handoff';

/** Carries code from the landing page editor into the compiler, once. */
export function setHandoff(h: Handoff) {
  try { sessionStorage.setItem(KEY, JSON.stringify(h)); } catch { /* the compiler opens with its starter instead */ }
}
let taken: { at: number; value: Handoff } | null = null;
export function takeHandoff(): Handoff | null {
  // React runs effects twice in development, so answer the repeat call the same way.
  if (taken && Date.now() - taken.at < 500) return taken.value;
  taken = null;
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    sessionStorage.removeItem(KEY);
    taken = { at: Date.now(), value: JSON.parse(raw) };
    return taken.value;
  } catch { return null; }
}

export function newRoomId() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
}
