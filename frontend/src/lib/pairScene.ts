import * as THREE from 'three';
import { C, createStage } from './stage';

const HEAD = 'def average(marks):\n    return sum(marks) / ';
const TAIL = '\n\nprint(average([72, 88]))';
const FIX = 'len(marks)';

/** Two computers on one cable. One person fixes the bug and both screens follow. */
export function createPair(canvas: HTMLCanvasElement) {
  let clock = 0, shown = '', pulse = 1;
  const s = createStage(canvas, {
    rise: 0.24, live: true, floor: true, onPanel: true,
    fit: () => ({ w: 8.1, h: 4, cy: 1.5 }),
    frame(dt, time) {
      clock = s.still ? 4 : (clock + dt) % 9;
      // 0-1.4 s bug, then 0 is deleted, then the fix is typed, then both show the result.
      const typed = clock < 1.4 ? '0' : FIX.slice(0, Math.max(0, Math.floor((clock - 1.8) / 0.13)));
      const done = clock > 4;
      const state = `${typed}|${done}`;
      if (state !== shown) {
        shown = state; pulse = 0;
        for (const u of units) { u.draw(typed, done); u.lamp.color.set(done ? '#2fbf62' : clock < 1.4 ? '#ff3b1f' : '#ffb020'); u.lamp.emissive.copy(u.lamp.color); }
        if (!done) units[1].keys[Math.floor(clock * 37) % units[1].keys.length].userData.down = 1;
      }
      pulse = Math.min(1, pulse + dt * 3.5);
      curve.getPoint(1 - pulse, bead.position);
      bead.visible = pulse < 1;
      units.forEach((u, i) => {
        u.g.position.y = done && !s.still ? Math.abs(Math.sin((time + i * 0.18) * 6)) * 0.14 * Math.max(0, 1 - (clock - 4) / 1.4) : 0;
        for (const k of u.keys) { k.userData.down = Math.max(0, (k.userData.down ?? 0) - dt * 6); k.position.y = 0.5 - k.userData.down * 0.07; }
      });
    },
  });
  const ink = s.mat(C.ink), cream = s.mat(C.paper);

  const make = (name: string, color: string, x: number, ry: number) => {
    const g = new THREE.Group(); g.position.x = x; g.rotation.y = ry; s.rig.add(g);
    const body = s.mat(color, 0.4);
    s.add(s.box(3.3, 0.44, 2.5, 0.14), body, 0, 0.24, 0.2, g);
    s.add(s.box(0.9, 0.5, 0.7, 0.1), ink, 0, 0.6, -0.4, g);
    s.add(s.box(3.4, 2.4, 0.9, 0.2), body, 0, 1.95, -0.4, g);
    s.add(s.box(3, 1.82, 0.16, 0.08), ink, 0, 2.06, 0.03, g);
    const lamp = new THREE.MeshStandardMaterial({ color: '#ff3b1f', emissive: '#ff3b1f', emissiveIntensity: 0.9 });
    s.add(new THREE.SphereGeometry(0.07, 16, 12), lamp, 1.42, 0.92, 0.06, g);
    const keys: THREE.Mesh[] = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) keys.push(s.add(s.box(0.27, 0.16, 0.24, 0.04), cream, -1.2 + c * 0.3, 0.5, 0.55 + r * 0.28, g));
    const l = s.label(2.8, 1.62, 1024, 592);
    l.mesh.position.set(0, 2.06, 0.115); g.add(l.mesh);
    const tag = s.label(1, 0.24, 256, 62);
    tag.mesh.position.set(-1.05, 0.93, 0.056); g.add(tag.mesh);
    let args: [string, boolean] = ['0', false];
    const draw = (typed: string, done: boolean) => {
      args = [typed, done];
      const c = l.g;
      c.fillStyle = '#15110e'; c.fillRect(0, 0, l.w, l.h); c.textBaseline = 'alphabetic';
      c.font = `600 45px ${s.mono}`;
      `${HEAD}${typed}${TAIL}`.split('\n').forEach((line, i) => {
        c.fillStyle = '#f7e690'; c.fillText(line, 44, 92 + i * 66);
        if (i === 1) {
          const at = 44 + c.measureText(HEAD.split('\n')[1]).width;
          if (typed === '0') { c.fillStyle = '#ff3b1f'; c.fillRect(at - 5, 114, 38, 56); c.fillStyle = C.paper; c.fillText('0', at, 158); }
          else if (!done) { c.fillStyle = '#ff6a45'; c.fillRect(at + c.measureText(typed).width + 4, 116, 8, 54); }
        }
      });
      c.font = `400 104px ${s.display}`; c.fillStyle = done ? '#7be29a' : '#ff8a6b';
      c.fillText(done ? '80.0' : typed === '0' ? 'ERROR' : '', 44, 520);
      l.done();
    };
    s.onFonts(() => {
      draw(...args);
      tag.g.clearRect(0, 0, tag.w, tag.h); tag.g.fillStyle = color === C.butter ? C.ink : C.paper; tag.g.font = `400 52px ${s.display}`; tag.g.textBaseline = 'middle'; tag.g.fillText(name.toUpperCase(), 2, 35); tag.done();
    });
    return { g, keys, lamp, draw };
  };
  const units = [make('Meera', C.butter, -2.45, 0.3), make('Dev', C.tomato, 2.45, -0.3)];
  const curve = new THREE.CatmullRomCurve3([[-1.2, 0.3, -0.6], [-0.7, 0.08, 0.6], [0, 0.08, 1.2], [0.7, 0.08, 0.6], [1.2, 0.3, -0.6]].map(p => new THREE.Vector3(...(p as [number, number, number]))));
  s.add(new THREE.TubeGeometry(curve, 60, 0.07, 12), ink);
  const bead = s.add(new THREE.SphereGeometry(0.15, 20, 14), s.mat(C.paper, 0.25));
  return { dispose: s.dispose };
}
