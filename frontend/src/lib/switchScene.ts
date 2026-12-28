import * as THREE from 'three';
import { C, createStage } from './stage';

export interface Spot { left: number; top: number; width: number; height: number }

/** Eight lever switches and a readout. Clicks come from real buttons laid over each lever. */
export function createSwitches(canvas: HTMLCanvasElement, onLayout: (spots: Spot[]) => void) {
  let bits = [0, 1, 0, 0, 0, 0, 0, 1], small = false;
  const s = createStage(canvas, {
    rise: 0.34, floor: true,
    fit: a => { small = a < 1.35; return { w: small ? 9.8 : 10.6, h: 5.2, cy: 1.35 }; },
    resized: () => onLayout(levers.map((_, i) => {
      const x = -3.85 + i * 1.1;
      const a = s.project(new THREE.Vector3(x - 0.52, 1.45, 1)), b = s.project(new THREE.Vector3(x + 0.52, 0.2, 2));
      return { left: a.x, top: a.y, width: b.x - a.x, height: b.y - a.y };
    })),
    frame(dt) {
      levers.forEach((l, i) => {
        const want = bits[i] ? -0.55 : 0.55, now = l.rotation.x;
        if (Math.abs(want - now) > 0.002) { l.rotation.x = s.still ? want : now + (want - now) * Math.min(1, dt * 16); s.wake(100); }
        bulbs[i].emissiveIntensity = bits[i] ? 1.1 : 0;
        bulbs[i].color.set(bits[i] ? '#ffb020' : '#e9e0c4');
      });
    },
  });
  const ink = s.mat(C.ink), cream = s.mat(C.paper), red = s.mat(C.tomato, 0.35), blue = s.mat(C.cobalt, 0.4);
  s.add(s.box(9.4, 0.8, 3, 0.25), blue, 0, 0.42, 0.9);
  s.add(s.box(6.6, 2.3, 0.8, 0.25), blue, 0, 1.9, -0.7);
  s.add(s.box(6, 1.7, 0.16, 0.08), ink, 0, 1.98, -0.32);
  const read = s.label(5.7, 1.45, 1140, 290);
  read.mesh.position.set(0, 1.98, -0.235); s.rig.add(read.mesh);

  const bulbs: THREE.MeshStandardMaterial[] = [], levers: THREE.Group[] = [];
  bits.forEach((_, i) => {
    const x = -3.85 + i * 1.1;
    const m = new THREE.MeshStandardMaterial({ color: '#e9e0c4', emissive: '#ff9a10', emissiveIntensity: 0, roughness: 0.25 });
    bulbs.push(m);
    s.add(new THREE.SphereGeometry(0.17, 22, 16), m, x, 0.86, 2.02);
    s.add(s.box(0.62, 0.1, 1.2, 0.04), cream, x, 0.84, 0.98);
    s.add(s.box(0.2, 0.06, 0.8, 0.02), ink, x, 0.88, 1.05);
    const g = new THREE.Group(); g.position.set(x, 0.8, 1.05); g.rotation.x = bits[i] ? -0.55 : 0.55; s.rig.add(g); levers.push(g);
    s.add(new THREE.CylinderGeometry(0.08, 0.1, 0.62, 16), cream, 0, 0.34, 0, g);
    s.add(new THREE.SphereGeometry(0.21, 24, 18), red, 0, 0.72, 0, g);
    const l = s.label(0.9, 0.42, 180, 84);
    l.mesh.position.set(x, 0.44, 2.405); s.rig.add(l.mesh);
    s.onFonts(() => { l.g.clearRect(0, 0, 180, 84); l.g.fillStyle = C.paper; l.g.font = `400 68px ${s.display}`; l.g.textAlign = 'center'; l.g.textBaseline = 'middle'; l.g.fillText(String(2 ** (7 - i)), 90, 46); l.done(); });
  });
  const draw = () => {
    const n = parseInt(bits.join(''), 2), c = read.g;
    const ch = n > 32 && n < 127 ? String.fromCharCode(n) : '';
    c.fillStyle = '#15110e'; c.fillRect(0, 0, read.w, read.h);
    c.fillStyle = '#f7e690'; c.textBaseline = 'middle'; c.font = `800 210px ${s.mono}`;
    c.textAlign = 'left'; c.fillText(String(n), 50, 156);
    c.textAlign = 'right'; c.fillStyle = '#ff8a6b'; c.fillText(ch, read.w - 60, 156);
    read.done();
  };
  s.onFonts(draw);
  return { set(b: number[]) { bits = b; draw(); s.wake(); }, dispose: s.dispose };
}
