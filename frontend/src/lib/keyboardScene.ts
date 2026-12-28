import * as THREE from 'three';
import { C, createStage } from './stage';
import { buildToys } from './toys';

export interface KeyboardScene { press(key: string): void; dispose(): void }
interface Key { id: string; text: string; g: THREE.Group; home: THREE.Vector3; from: THREE.Vector3; down: number; delay: number }

const LANGS: [string, string, string, string][] = [
  ['python', 'PY', '#6d8bff', C.ink], ['javascript', 'JS', C.butter, C.ink], ['cpp', 'C++', C.tomato, C.paper], ['c', 'C', C.ink, C.butter],
  ['java', 'JAVA', C.amber, C.ink], ['php', 'PHP', C.rust, C.butter], ['assembly', 'ASM', C.paper, C.ink],
];
const ROWS: [string, number][][] = [
  LANGS.map(l => [`lang:${l[0]}`, 11.5 / 7]),
  'QWERTYUIOP'.split('').map(k => [k.toLowerCase(), 1] as [string, number]).concat([['Backspace', 1.5]]),
  [['a', 1.25], ...'SDFGHJKL'.split('').map(k => [k.toLowerCase(), 1] as [string, number]), ['Enter', 2.25]],
  [['z', 1.5], ...'XCVBNM,.!?'.split('').map(k => [k.toLowerCase(), 1] as [string, number])],
  [['#', 1.25], ['*', 1.25], [' ', 6.5], ['+', 1.25], ['=', 1.25]],
];

/** A floating keyboard. Its keys fly into place, and every one can be tapped. */
export function createKeyboard(canvas: HTMLCanvasElement, on: { key(k: string): void; language(id: string): void }): KeyboardScene {
  const keys: Key[] = [];
  let t = 0, wide = true;
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  const spin: Record<string, number> = {};

  const s = createStage(canvas, {
    rise: 0.02, live: true,
    fit: a => { wide = a > 1.35; return wide ? { w: 19, h: 8, cy: -0.1 } : { w: 12.6, h: 12, cy: 0 }; },
    resized: () => place(),
    frame(dt, time) {
      t += dt;
      look.x += (look.tx - look.x) * Math.min(1, dt * 5); look.y += (look.ty - look.y) * Math.min(1, dt * 5);
      const bob = s.still ? 0 : time;
      board.position.y = Math.sin(bob * 1.1) * 0.16;
      board.rotation.set(0.86 + Math.sin(bob * 0.8) * 0.03 + look.y * 0.12, look.x * 0.2, Math.sin(bob * 0.6) * 0.02);
      for (const k of keys) {
        const p = s.still ? 1 : Math.min(1, Math.max(0, (t - k.delay) / 0.9));
        const e = 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2);
        k.g.position.lerpVectors(k.from, k.home, e);
        k.g.scale.setScalar(Math.max(0.001, Math.min(1, p * 2.5)));
        k.g.rotation.set((1 - e) * 4, (1 - e) * 3, (1 - e) * 5);
        k.down = Math.max(0, k.down - dt * 5);
        k.g.position.y -= Math.sin(Math.min(1, k.down) * Math.PI / 2) * 0.24;
      }
      toyList.forEach(([id, g], i) => {
        spin[id] = Math.max(0, (spin[id] ?? 0) - dt * 1.4);
        const q = spin[id];
        g.position.y = g.userData.y + Math.sin(bob * 1.2 + i * 1.7) * 0.22;
        g.rotation.y = g.userData.ry + Math.sin(bob * 0.7 + i) * 0.25 + q * q * Math.PI * 2;
      });
    },
  });

  const board = new THREE.Group();
  s.rig.add(board);
  s.add(s.box(12.1, 0.75, 6.1, 0.3), s.mat(C.cobalt, 0.4), 0, -0.3, 0, board);
  s.add(s.box(11.75, 0.1, 5.75, 0.04), s.mat('#1c3299', 0.6), 0, 0.06, 0, board);

  const cream = s.mat(C.paper, 0.5), red = s.mat(C.tomato, 0.4);
  ROWS.forEach((row, r) => {
    let x = -5.75;
    row.forEach(([id, w]) => {
      const lang = LANGS.find(l => `lang:${l[0]}` === id);
      const g = new THREE.Group();
      board.add(g);
      s.add(s.box(w - 0.12, 0.5, 0.98, 0.13), lang ? s.mat(lang[2], 0.4) : id === 'Enter' ? red : cream, 0, 0, 0, g);
      const text = lang ? lang[1] : id === 'Backspace' ? 'DEL' : id === 'Enter' ? 'PRINT' : id === ' ' ? '' : id.toUpperCase();
      const lw = Math.min(w - 0.2, 1.9);
      const l = s.label(lw, 0.9, Math.round(lw * 128), 115);
      l.mesh.rotation.x = -Math.PI / 2; l.mesh.position.y = 0.256; g.add(l.mesh);
      s.onFonts(() => {
        l.g.clearRect(0, 0, l.w, l.h); l.g.fillStyle = lang ? lang[3] : id === 'Enter' ? C.paper : C.ink;
        l.g.font = `400 ${lang ? 74 : 66}px ${s.display}`; l.g.textAlign = 'center'; l.g.textBaseline = 'middle'; l.g.fillText(text, l.w / 2, l.h / 2 + 4, l.w - 8); l.done();
      });
      const home = new THREE.Vector3(x + w / 2, 0.36, -2.24 + r * 1.12);
      const n = keys.length, a = n * 2.4;
      keys.push({ id, text, g, home, from: new THREE.Vector3(Math.cos(a) * 8, 1.5 + (n % 5) * 0.8, Math.sin(a) * 4), down: 0, delay: 0.15 + (n % 13) * 0.05 + r * 0.05 });
      x += w;
    });
  });

  const toys = buildToys(s);
  const toyList = Object.entries(toys);
  const place = () => {
    const spots: Record<string, [number, number, number, number, number]> = wide
      ? { python: [-7.8, 1.8, 0, 0.4, 1.05], java: [7.8, 1.8, 0, -0.4, 1.05], php: [8.1, -2.1, 0, -0.5, 1], assembly: [-8.1, -2.1, 0, 0.4, 0.9] }
      : { python: [-3.6, 4.4, 0, 0.4, 1.15], java: [3.6, 4.4, 0, -0.4, 1.15], php: [3.6, -4.4, 0, -0.5, 1.15], assembly: [-3.6, -4.4, 0, 0.4, 1.05] };
    for (const [id, g] of toyList) { const [x, y, z, ry, sc] = spots[id]; g.position.set(x, y, z); g.userData = { y, ry }; g.scale.setScalar(sc); g.rotation.x = id === 'assembly' ? 0.9 : 0.25; }
  };
  place();

  const targets = [...keys.map(k => k.g), ...toyList.map(x => x[1])];
  const hit = (e: MouseEvent) => s.pick(e, targets);
  const down = (e: PointerEvent) => { const k = keys.find(x => x.g === hit(e)); if (k) { k.down = 1; s.wake(); } };
  const click = (e: MouseEvent) => {
    const g = hit(e);
    const k = keys.find(x => x.g === g);
    const toy = toyList.find(x => x[1] === g);
    if (k) { k.down = 1; if (k.id.startsWith('lang:')) on.language(k.id.slice(5)); else on.key(k.id); }
    if (toy) { spin[toy[0]] = 1; on.language(toy[0]); }
    s.wake();
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const r = canvas.getBoundingClientRect();
    if (!s.still) { look.tx = (e.clientX - r.left) / r.width * 2 - 1; look.ty = (e.clientY - r.top) / r.height * 2 - 1; }
    canvas.style.cursor = hit(e) ? 'pointer' : '';
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('click', click);
  canvas.addEventListener('pointermove', move);
  return {
    press(key) { const k = keys.find(x => x.id === key.toLowerCase() || x.id === key); if (k) { k.down = 1; s.wake(); } },
    dispose() { canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('click', click); canvas.removeEventListener('pointermove', move); s.dispose(); },
  };
}
