import * as THREE from 'three';
import { C, type Stage } from './stage';

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const tube = (pts: THREE.Vector3[], r: number, seg = 80) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 14);
const ball = (r: number) => new THREE.SphereGeometry(r, 28, 20);

/** Small models for four of the languages, each about two units tall and centred on its origin. */
export function buildToys(s: Stage) {
  const ink = s.mat(C.ink, 0.3), white = s.mat(C.paper, 0.4);
  const group = () => { const g = new THREE.Group(); s.rig.add(g); return g; };
  const eyes = (g: THREE.Object3D, x: number, y: number, z: number, r = 0.1) => {
    for (const k of [-1, 1]) { s.add(ball(r), white, x * k, y, z, g); s.add(ball(r * 0.55), ink, x * k, y, z + r * 0.62, g); }
  };

  const snake = group();
  {
    const blue = s.mat(C.cobalt, 0.35), pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 26; i++) { const a = i / 26 * Math.PI * 4.6, r = 0.92 - i * 0.017; pts.push(v(Math.cos(a) * r, -0.85 + i * 0.034, Math.sin(a) * r)); }
    pts.push(v(0.1, 0.35, 0.3), v(0, 0.75, 0.35), v(0, 0.98, 0.5));
    s.add(tube(pts, 0.23, 200), blue, 0, 0, 0, snake);
    s.add(ball(0.23), blue, pts[0].x, pts[0].y, pts[0].z, snake).scale.set(1, 1, 1.9);
    s.add(ball(0.36), s.mat(C.butter, 0.35), 0, 1.05, 0.62, snake).scale.set(1, 0.8, 1.2);
    eyes(snake, 0.2, 1.24, 0.8, 0.11);
    s.add(s.box(0.07, 0.03, 0.4, 0.01), s.mat(C.tomato), 0, 0.96, 1.14, snake);
  }

  const mug = group();
  {
    const red = s.mat(C.tomato, 0.3);
    const cup = [[0, -0.8], [0.6, -0.8], [0.72, -0.7], [0.8, 0.6], [0.76, 0.66], [0.7, 0.6], [0.66, 0.4], [0, 0.4]].map(([x, y]) => new THREE.Vector2(x, y));
    s.add(new THREE.LatheGeometry(cup, 40), red, 0, 0, 0, mug);
    s.add(new THREE.CircleGeometry(0.67, 32).rotateX(-Math.PI / 2), s.mat('#4a2412', 0.2), 0, 0.42, 0, mug);
    s.add(new THREE.TorusGeometry(0.36, 0.11, 14, 32), red, 0.84, -0.05, 0, mug);
    for (const x of [-0.25, 0.2]) s.add(tube([v(x, 0.75, 0), v(x + 0.13, 0.98, 0), v(x - 0.1, 1.2, 0), v(x + 0.06, 1.45, 0)], 0.06, 24), white, 0, 0, 0, mug);
  }

  const elephant = group();
  {
    const grey = s.mat('#8c9bea', 0.45);
    s.add(ball(0.78), grey, 0, 0, -0.35, elephant).scale.set(1, 0.92, 1.15);
    s.add(ball(0.56), grey, 0, 0.42, 0.55, elephant);
    for (const k of [-1, 1]) {
      const ear = s.add(ball(0.5), grey, 0.62 * k, 0.5, 0.4, elephant); ear.scale.set(0.95, 1, 0.22); ear.rotation.y = -0.45 * k;
      const inner = s.add(ball(0.36), s.mat(C.amber), 0.63 * k, 0.5, 0.47, elephant); inner.scale.set(0.95, 1, 0.18); inner.rotation.y = -0.45 * k;
      for (const z of [-0.85, 0.1]) s.add(new THREE.CylinderGeometry(0.22, 0.24, 0.6, 20), grey, 0.4 * k, -0.72, z, elephant);
    }
    s.add(tube([v(0, 0.35, 1), v(0, 0.05, 1.25), v(0, -0.3, 1.3), v(0, -0.45, 1.55), v(0, -0.25, 1.75)], 0.14, 40), grey, 0, 0, 0, elephant);
    eyes(elephant, 0.22, 0.6, 1.0, 0.09);
  }

  const chip = group();
  {
    s.add(s.box(1.7, 0.4, 1.7, 0.1), ink, 0, 0, 0, chip);
    const metal = s.mat(C.amber, 0.25);
    for (let i = 0; i < 5; i++) for (const k of [-1, 1]) {
      s.add(s.box(0.34, 0.1, 0.16, 0.03), metal, 0.98 * k, -0.08, -0.6 + i * 0.3, chip);
      s.add(s.box(0.16, 0.1, 0.34, 0.03), metal, -0.6 + i * 0.3, -0.08, 0.98 * k, chip);
    }
    const l = s.label(1.3, 0.7, 260, 140);
    l.mesh.rotation.x = -Math.PI / 2; l.mesh.position.y = 0.21; chip.add(l.mesh);
    s.onFonts(() => { l.g.clearRect(0, 0, l.w, l.h); l.g.fillStyle = C.butter; l.g.font = `400 110px ${s.display}`; l.g.textAlign = 'center'; l.g.textBaseline = 'middle'; l.g.fillText('ASM', l.w / 2, l.h / 2 + 6); l.done(); });
  }
  return { python: snake, java: mug, php: elephant, assembly: chip } as Record<string, THREE.Group>;
}
