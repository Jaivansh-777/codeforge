import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { addFloor, inkFor, watchTheme } from './stage';

export type Lamp = 'idle' | 'running' | 'done' | 'failed';
export interface Machine {
  setScreen(file: string, code: string): void;
  setLanguage(ext: string, bg: string, fg: string): void;
  type(): void;
  setLamp(l: Lamp): void;
  print(text: string, failed: boolean): void;
  dispose(): void;
}

const INK = '#1d1814', BUTTER = '#f5d655', PAPER = '#fffdf6', TOMATO = '#e8421c', COBALT = '#2242cc';
const PAPER_W = 2.7, PAPER_H = 3.1, SLOT_Y = 3.36, SLOT_Z = -0.12;
const LAMP: Record<Lamp, string> = { idle: '#8a7a4a', running: '#ffb020', done: '#2fbf62', failed: '#ff3b1f' };

function wrapLines(text: string, width: number, max: number) {
  const out: string[] = [];
  for (const raw of text.replace(/\t/g, '    ').replace(/\s+$/, '').split('\n')) {
    let rest = raw;
    do { out.push(rest.slice(0, width)); rest = rest.slice(width); } while (rest);
  }
  return out.length > max ? [...out.slice(0, max - 1), '...'] : out;
}

/** The landing page printer. Draws only while something moves, so it stays cheap when idle. */
export function createMachine(canvas: HTMLCanvasElement, onRun: () => void): Machine {
  const css = getComputedStyle(document.documentElement);
  const mono = `${css.getPropertyValue('--font-mono') || ''}, monospace`.replace(/^\s*,\s*/, '');
  const display = `${css.getPropertyValue('--font-display') || ''}, Impact, sans-serif`.replace(/^\s*,\s*/, '');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 80);

  const sun = new THREE.DirectionalLight('#fff3dc', 2.6);
  sun.position.set(-3.5, 11, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 5;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -5, near: 1, far: 30 });
  scene.add(sun);
  const setFloor = addFloor(scene, 8.4, 7.4);

  const rig = new THREE.Group();
  scene.add(rig);
  const mat = (color: string, roughness = 0.5) => new THREE.MeshStandardMaterial({ color, roughness });
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = rig) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const texture = (w: number, h: number) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return { t, g: c.getContext('2d')!, w, h };
  };

  const butter = mat(BUTTER, 0.42), ink = mat(INK, 0.55), cream = mat(PAPER, 0.5), tomato = mat(TOMATO, 0.35);
  add(new RoundedBoxGeometry(5, 0.9, 3.6, 5, 0.2), butter, 0, 0.55, 0);
  add(new RoundedBoxGeometry(4.2, 2.5, 2.2, 5, 0.24), butter, 0, 2.12, -0.55);
  for (const x of [-1.9, 1.9]) for (const z of [-1.3, 1.3]) add(new THREE.CylinderGeometry(0.22, 0.26, 0.2, 20), ink, x, 0.1, z);
  add(new RoundedBoxGeometry(3.24, 1.94, 0.24, 4, 0.12), ink, -0.28, 2.14, 0.52);
  for (let i = 0; i < 5; i++) add(new RoundedBoxGeometry(0.36, 0.06, 0.06, 2, 0.03), ink, 1.7, 1.5 + i * 0.15, 0.55);

  const lampMat = new THREE.MeshStandardMaterial({ color: LAMP.idle, emissive: LAMP.idle, emissiveIntensity: 0.4, roughness: 0.25 });
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 24).rotateX(Math.PI / 2), ink, 1.7, 2.75, 0.56);
  add(new THREE.SphereGeometry(0.14, 24, 16), lampMat, 1.7, 2.75, 0.6);

  // Platen with a knob on each end, like a typewriter.
  const platen = new THREE.Group();
  platen.position.set(0, 3.34, -0.5);
  rig.add(platen);
  add(new THREE.CylinderGeometry(0.27, 0.27, 3.9, 28).rotateZ(Math.PI / 2), ink, 0, 0, 0, platen);
  for (const x of [-2.2, 2.2]) {
    const g = new THREE.CylinderGeometry(0.36, 0.36, 0.32, 12).toNonIndexed().rotateZ(Math.PI / 2);
    g.computeVertexNormals();
    add(g, tomato, x, 0, 0, platen);
  }
  add(new RoundedBoxGeometry(3.2, 0.12, 0.2, 3, 0.05), ink, 0, SLOT_Y, SLOT_Z + 0.13);

  const COLS = 9, ROWS = 3;
  const keys: THREE.Mesh[] = [];
  const keyGeo = new RoundedBoxGeometry(0.27, 0.2, 0.25, 3, 0.05);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++)
    keys.push(add(keyGeo, (r * COLS + c) % 11 === 4 ? tomato : cream, -2.08 + c * 0.335 + r * 0.05, 1.06, 0.86 + r * 0.31));
  const press = keys.map(() => 0);

  add(new THREE.CylinderGeometry(0.58, 0.62, 0.14, 40), ink, 1.62, 1.04, 1.16);
  const button = new THREE.Group();
  button.position.set(1.62, 1.2, 1.16);
  rig.add(button);
  add(new THREE.CylinderGeometry(0.45, 0.47, 0.28, 40), tomato, 0, 0, 0, button);
  const tri = new THREE.Shape([new THREE.Vector2(-0.13, -0.19), new THREE.Vector2(0.21, 0), new THREE.Vector2(-0.13, 0.19)]);
  const play = add(new THREE.ShapeGeometry(tri).rotateX(-Math.PI / 2), cream, 0, 0.145, 0, button);
  play.castShadow = false;

  const screen = texture(1024, 576);
  const screenMesh = add(new THREE.PlaneGeometry(2.96, 1.665), new THREE.MeshBasicMaterial({ map: screen.t, toneMapped: false }), -0.28, 2.14, 0.645);
  screenMesh.castShadow = false;
  const badge = texture(512, 160);
  const decal = (t: THREE.Texture) => new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
  add(new THREE.PlaneGeometry(1.5, 0.47), decal(badge.t), -1.45, 0.55, 1.805).castShadow = false;
  const lang = texture(256, 256);
  const langMesh = add(new THREE.PlaneGeometry(0.72, 0.72), decal(lang.t), 1.75, 0.55, 1.806);
  langMesh.castShadow = false;
  langMesh.rotation.z = 0.2;

  // Paper: rows below the slot collapse into the body until they are fed out.
  const SEG = 48;
  function makePaper(tex: THREE.Texture) {
    const geo = new THREE.PlaneGeometry(PAPER_W, PAPER_H, 6, SEG);
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide }));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.visible = false;
    rig.add(mesh);
    return mesh;
  }
  const papers = [0, 1].map(() => { const tx = texture(864, 992); return { ...tx, mesh: makePaper(tx.t), out: 0 }; });
  let active = 0;
  const bend = (p: (typeof papers)[number], time: number) => {
    const pos = p.mesh.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const fromTop = Math.floor(i / 7) / SEG * PAPER_H;
      const h = Math.max(p.out - fromTop, -0.25);
      const lift = Math.max(h, 0);
      pos.setY(i, h);
      pos.setZ(i, -0.035 * lift * lift + Math.sin(time * 1.7 + lift) * 0.012 * lift);
    }
    pos.needsUpdate = true;
    p.mesh.geometry.computeVertexNormals();
  };

  let file = 'main.py', code = '', lamp: Lamp = 'idle', blink = true;
  function drawScreen() {
    const { g, w, h, t } = screen;
    g.fillStyle = '#15110e'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f7e690'; g.globalAlpha = 0.6; g.font = `600 30px ${mono}`; g.fillText(file, 44, 58); g.globalAlpha = 1;
    const lines = code.replace(/\s+$/, '').split('\n');
    const shown = lines.slice(-8);
    g.font = `600 46px ${mono}`;
    shown.forEach((l, i) => {
      const y = 128 + i * 56;
      g.fillStyle = '#f7e690'; g.fillText(l.slice(0, 34), 44, y);
      if (i === shown.length - 1 && blink) { g.fillStyle = '#ff6a45'; g.fillRect(48 + g.measureText(l.slice(0, 34)).width, y - 40, 25, 50); }
    });
    t.needsUpdate = true;
  }
  function drawBadge() {
    const { g, w, h, t } = badge;
    g.clearRect(0, 0, w, h); g.fillStyle = INK; g.font = `400 112px ${display}`; g.textBaseline = 'middle'; g.fillText('CODEFORGE', 8, h / 2 + 6, w - 16); t.needsUpdate = true;
  }
  let langArgs: [string, string, string] = ['PY', COBALT, PAPER];
  function drawLang() {
    const { g, t } = lang; const [ext, bg, fg] = langArgs;
    g.clearRect(0, 0, 256, 256);
    g.fillStyle = PAPER; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
    g.fillStyle = bg; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.fill();
    g.fillStyle = fg; g.font = `400 ${ext.length > 3 ? 78 : 100}px ${display}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ext.toUpperCase(), 128, 136);
    t.needsUpdate = true;
  }

  // Motion state
  let raf = 0, last = 0, busyUntil = 0, visible = true, dead = false;
  let target = 0, stepAt = 0, stepSize = 0.4, buttonDown = 0, intro = still ? 1 : 0;
  let falling: { p: (typeof papers)[number]; t: number } | null = null;
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  const wake = (ms = 600) => { busyUntil = Math.max(busyUntil, performance.now() + ms); if (!raf && visible && !dead) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  function frame(now: number) {
    raf = 0;
    const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05); last = now;
    const time = now / 1000;
    if (intro < 1) { intro = Math.min(1, intro + dt / 0.9); wake(); }
    const e = 1 - Math.pow(1 - intro, 3);
    const bounce = Math.sin(e * Math.PI * 2.5) * (1 - e) * 0.12;
    rig.position.y = (1 - e) * 5;
    rig.scale.set(1 + bounce, 1 - bounce, 1 + bounce);

    look.x += (look.tx - look.x) * Math.min(1, dt * 6); look.y += (look.ty - look.y) * Math.min(1, dt * 6);
    if (Math.abs(look.tx - look.x) + Math.abs(look.ty - look.y) > 0.002) wake(100);
    rig.rotation.set(look.y * 0.05, -0.36 + look.x * 0.16, 0);

    press.forEach((v, i) => { if (v > 0) { press[i] = Math.max(0, v - dt * 7); wake(100); } keys[i].position.y = 1.06 - Math.sin(Math.min(1, press[i]) * Math.PI / 2) * 0.09; });
    if (buttonDown > 0) { buttonDown = Math.max(0, buttonDown - dt * 3.2); wake(100); }
    button.position.y = 1.2 - Math.min(1, buttonDown * 1.6) * 0.13;

    if (lamp === 'running') {
      wake(200);
      lampMat.emissiveIntensity = 0.8 + Math.sin(time * 14) * 0.7;
      if (!still) { rig.position.x = Math.sin(time * 61) * 0.012; rig.rotation.z = Math.sin(time * 47) * 0.003; if (Math.random() < 0.3) press[Math.floor(Math.random() * press.length)] = 1; }
    } else rig.position.x = 0;

    const p = papers[active];
    if (p.mesh.visible) {
      if (p.out < target) {
        wake(900);
        if (still) p.out = target;
        else {
          // One line at a time: a quick feed, then a short pause.
          stepAt += dt;
          const steps = Math.floor(stepAt / 0.13), part = Math.min(1, (stepAt % 0.13) / 0.07);
          const next = Math.min(target, (steps + part) * stepSize);
          platen.rotation.x -= (next - p.out) / 0.27;
          p.out = next;
          rig.position.y += part < 1 ? 0.012 : 0;
        }
      }
      bend(p, still ? 0 : time);
    }
    if (falling) {
      const f = falling; f.t += dt; wake(100);
      const m = f.p.mesh;
      m.position.set(f.t * 2.4, SLOT_Y + f.t * 3.4 - f.t * f.t * 5.5, SLOT_Z + f.t * 1.6);
      m.rotation.set(f.t * 0.9, f.t * 0.6, -f.t * 1.7);
      const mt = m.material as THREE.MeshStandardMaterial; mt.transparent = true; mt.opacity = Math.max(0, 1.5 - f.t * 1.4);
      if (f.t > 1.1) { m.visible = false; falling = null; }
    }
    renderer.render(scene, camera);
    if (now < busyUntil && visible && !dead && !raf) raf = requestAnimationFrame(frame);
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.tan(THREE.MathUtils.degToRad(13));
    const dist = Math.max(3.55 / half, 3.15 / (half * camera.aspect)) + 1.4;
    camera.position.set(0, 3.1 + dist * 0.2, dist * 0.98);
    camera.lookAt(0, 3.02, 0);
    camera.updateProjectionMatrix();
    wake(100);
  }

  const ray = new THREE.Raycaster(), pt = new THREE.Vector2();
  const overButton = (e: PointerEvent | MouseEvent) => {
    const r = canvas.getBoundingClientRect();
    pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(pt, camera);
    return ray.intersectObject(button, true).length > 0;
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    if (!still) { look.tx = e.clientX / innerWidth * 2 - 1; look.ty = e.clientY / innerHeight * 2 - 1; wake(100); }
    canvas.style.cursor = e.target === canvas && overButton(e) ? 'pointer' : '';
  };
  const onClick = (e: MouseEvent) => { if (overButton(e)) onRun(); };
  addEventListener('pointermove', onMove, { passive: true });
  canvas.addEventListener('click', onClick);
  const ro = new ResizeObserver(resize); ro.observe(canvas);
  const io = new IntersectionObserver(([x]) => { visible = x.isIntersecting; if (visible) wake(200); }); io.observe(canvas);
  const cursor = setInterval(() => { if (!visible || document.hidden || still) return; blink = !blink; drawScreen(); wake(1); }, 560);

  drawBadge(); drawLang(); drawScreen(); resize(); wake();
  const unwatch = watchTheme(dark => { setFloor(dark); ink.color.set(inkFor(dark)); wake(); });
  Promise.all([document.fonts.load(`400 40px ${display}`), document.fonts.load(`600 40px ${mono}`)]).then(() => { if (!dead) { drawBadge(); drawLang(); drawScreen(); wake(); } }).catch(() => {});

  return {
    setScreen(f, c) { file = f; code = c; blink = true; drawScreen(); wake(); },
    setLanguage(ext, bg, fg) { langArgs = [ext, bg, fg]; drawLang(); wake(); },
    type() { press[Math.floor(Math.random() * press.length)] = 1; wake(); },
    setLamp(l) { if (l === 'running') buttonDown = 1; lamp = l; lampMat.color.set(LAMP[l]); lampMat.emissive.set(LAMP[l]); lampMat.emissiveIntensity = l === 'idle' ? 0.3 : 1; wake(); },
    print(text, failed) {
      const old = papers[active];
      if (old.mesh.visible) { if (falling) falling.p.mesh.visible = false; if (still) old.mesh.visible = false; else falling = { p: old, t: 0 }; }
      active = 1 - active;
      const p = papers[active]; const { g, w, h, t } = p;
      const probe = wrapLines(text, 999, 99);
      const big = probe.length <= 6 && Math.max(...probe.map(l => l.length)) <= 12;
      const mid = !big && probe.length <= 8 && Math.max(...probe.map(l => l.length)) <= 20;
      const size = big ? 104 : mid ? 62 : 44, row = big ? 112 : mid ? 78 : 58;
      g.font = `${big ? 800 : 600} ${size}px ${mono}`;
      const cols = Math.floor((w - 110) / g.measureText('0').width);
      const lines = wrapLines(text || '(printed nothing)', cols, big ? 6 : mid ? 10 : 14);
      g.fillStyle = PAPER; g.fillRect(0, 0, w, h);
      g.fillStyle = failed ? '#b02e10' : INK;
      g.textBaseline = 'alphabetic';
      lines.forEach((l, i) => g.fillText(l, 58, 78 + size * 0.8 + i * row));
      t.needsUpdate = true;
      const px = PAPER_H / h;
      stepSize = row * px;
      target = Math.min(PAPER_H, Math.max(1.3, (78 + lines.length * row + 90) * px));
      stepAt = 0; p.out = 0;
      const m = p.mesh; m.position.set(0, SLOT_Y, SLOT_Z); m.rotation.set(0, 0, 0);
      const mt = m.material as THREE.MeshStandardMaterial; mt.opacity = 1; mt.transparent = false;
      m.visible = true;
      wake(1000);
    },
    dispose() {
      dead = true; unwatch(); cancelAnimationFrame(raf); clearInterval(cursor); ro.disconnect(); io.disconnect();
      removeEventListener('pointermove', onMove); canvas.removeEventListener('click', onClick);
      scene.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); for (const m of [o.material].flat() as THREE.MeshStandardMaterial[]) { m.map?.dispose(); m.dispose(); } } });
      env.dispose(); pmrem.dispose(); renderer.dispose();
    },
  };
}
