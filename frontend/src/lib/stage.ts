import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const C = { ink: '#1d1814', butter: '#f5d655', paper: '#fffdf6', tomato: '#e8421c', cobalt: '#2f52e0', amber: '#f2a04e', rust: '#7a2b16' };

/** Black parts would vanish on the black page, so they turn graphite there. */
export const inkFor = (dark: boolean) => (dark ? '#47474f' : C.ink);

/** Calls back now and on every theme change. Returns a stop function. */
export function watchTheme(fn: (dark: boolean) => void) {
  const root = document.documentElement, run = () => fn(root.dataset.theme !== 'light');
  const mo = new MutationObserver(run);
  mo.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  run();
  return () => mo.disconnect();
}

/** Floor that catches shadows. On black it gets a pool of light, or there is nothing to cast onto. */
export function addFloor(scene: THREE.Scene, w: number, d: number) {
  const flat = new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2);
  const shade = new THREE.ShadowMaterial({ opacity: 0.18 });
  const floor = new THREE.Mesh(flat, shade);
  floor.receiveShadow = true;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!, grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, a] of [[0, 0.3], [0.35, 0.2], [0.7, 0.06], [1, 0]]) grad.addColorStop(at, `rgba(255,255,255,${a})`);
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false }));
  glow.position.y = -0.02;
  glow.renderOrder = -1;
  scene.add(glow, floor);
  return (dark: boolean) => { glow.visible = dark; shade.opacity = dark ? 0.75 : 0.18; };
}

export interface Stage {
  rig: THREE.Group;
  still: boolean;
  mono: string;
  display: string;
  mat(color: string, roughness?: number): THREE.MeshStandardMaterial;
  add(geo: THREE.BufferGeometry, m: THREE.Material, x?: number, y?: number, z?: number, parent?: THREE.Object3D): THREE.Mesh;
  box(w: number, h: number, d: number, r?: number): THREE.BufferGeometry;
  label(w: number, h: number, pxW: number, pxH: number): { mesh: THREE.Mesh; g: CanvasRenderingContext2D; w: number; h: number; done(): void };
  /** Screen position in canvas pixels. */
  project(v: THREE.Vector3): { x: number; y: number };
  pick(e: { clientX: number; clientY: number }, among: THREE.Object3D[]): THREE.Object3D | null;
  wake(ms?: number): void;
  onFonts(fn: () => void): void;
  dispose(): void;
}

interface Options {
  /** World size that must fit in view, and its centre. Called on every resize with the aspect ratio. */
  fit(aspect: number): { w: number; h: number; cy: number };
  /** Camera height as a share of its distance. */
  rise: number;
  floor?: boolean;
  /** The canvas sits on a coloured panel, so it looks the same in both themes. */
  onPanel?: boolean;
  /** True when the scene keeps moving by itself while on screen. */
  live?: boolean;
  frame(dt: number, time: number): void;
  resized?(): void;
}

/** Shared renderer setup. Nothing is drawn while the canvas is off screen. */
export function createStage(canvas: HTMLCanvasElement, o: Options): Stage {
  const css = getComputedStyle(document.documentElement);
  const font = (name: string, fallback: string) => { const v = css.getPropertyValue(name).trim(); return v ? `${v}, ${fallback}` : fallback; };
  const mono = font('--font-mono', 'monospace'), display = font('--font-display', 'Impact, sans-serif');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 120);
  const sun = new THREE.DirectionalLight('#fff3dc', 2.5);
  sun.position.set(-6, 13, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 40 });
  scene.add(sun);
  const rig = new THREE.Group();
  scene.add(rig);

  let raf = 0, last = 0, until = 0, visible = false, dead = false;
  const loop = (now: number) => {
    raf = 0;
    const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05); last = now;
    o.frame(dt, now / 1000);
    renderer.render(scene, camera);
    if (!raf && visible && !dead && ((o.live && !still) || now < until)) raf = requestAnimationFrame(loop);
  };
  const wake = (ms = 500) => {
    until = Math.max(until, performance.now() + ms);
    if (!raf && visible && !dead) { last = performance.now(); raf = requestAnimationFrame(loop); }
  };
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const f = o.fit(camera.aspect), half = Math.tan(THREE.MathUtils.degToRad(13));
    const d = Math.max(f.h / 2 / half, f.w / 2 / (half * camera.aspect)) + 1.5;
    camera.position.set(0, f.cy + d * o.rise, d);
    camera.lookAt(0, f.cy, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    o.resized?.();
    wake();
  };
  const ro = new ResizeObserver(resize);
  const io = new IntersectionObserver(([x]) => { visible = x.isIntersecting; if (visible) wake(); });
  const ray = new THREE.Raycaster(), pt = new THREE.Vector2();
  // Observers fire after this function returns, so the caller can finish building first.
  ro.observe(canvas); io.observe(canvas);

  const inks: THREE.MeshStandardMaterial[] = [];
  const stage: Stage = {
    rig, still, mono, display, wake,
    mat(color, roughness = 0.45) {
      const m = new THREE.MeshStandardMaterial({ color, roughness });
      if (color === C.ink) { inks.push(m); m.color.set(inkFor(!o.onPanel && document.documentElement.dataset.theme !== 'light')); }
      return m;
    },
    add(geo, m, x = 0, y = 0, z = 0, parent = rig) {
      const mesh = new THREE.Mesh(geo, m);
      mesh.position.set(x, y, z);
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    },
    box: (w, h, d, r = 0.15) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01)),
    label(w, h, pxW, pxH) {
      const c = document.createElement('canvas');
      c.width = pxW; c.height = pxH;
      const map = new THREE.CanvasTexture(c);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      return { mesh, g: c.getContext('2d')!, w: pxW, h: pxH, done: () => { map.needsUpdate = true; } };
    },
    project(v) {
      const p = v.clone().project(camera);
      return { x: (p.x + 1) / 2 * canvas.clientWidth, y: (1 - p.y) / 2 * canvas.clientHeight };
    },
    pick(e, among) {
      const r = canvas.getBoundingClientRect();
      pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
      ray.setFromCamera(pt, camera);
      let hit: THREE.Object3D | null = ray.intersectObjects(among, true)[0]?.object ?? null;
      while (hit && !among.includes(hit)) hit = hit.parent;
      return hit;
    },
    onFonts(fn) {
      fn();
      Promise.all([document.fonts.load(`400 40px ${display}`), document.fonts.load(`600 40px ${mono}`)]).then(() => { if (!dead) { fn(); wake(); } }).catch(() => {});
    },
    dispose() {
      dead = true; unwatch(); cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      scene.traverse(x => { if (x instanceof THREE.Mesh) { x.geometry.dispose(); for (const m of [x.material].flat() as THREE.MeshStandardMaterial[]) { m.map?.dispose(); m.dispose(); } } });
      env.dispose(); pmrem.dispose(); renderer.dispose();
    },
  };
  const setFloor = o.floor ? addFloor(scene, 10.5, 6.5) : null;
  const unwatch = watchTheme(theme => { const dark = theme && !o.onPanel; setFloor?.(dark); for (const m of inks) m.color.set(inkFor(dark)); wake(); });
  return stage;
}
