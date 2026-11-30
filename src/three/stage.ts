// A 3D stage: renderer, camera that fits the model, turning, labels, picking, taking apart. Renders only when something
// changed and only while on screen. Under reduced motion nothing turns by itself and taking apart jumps.
//
// Taking apart follows the take-apart method (.claude/skills/take-apart, after Artem Novitckii's MIT-licensed
// /breakdown animation skill): the parts come off one layer at a time, outermost first, each layer starting before
// the last has landed; each part's label then appears in a numbered column beside the model, joined to the part by a
// leader line with one bend, and the labels never cover each other or the model.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Model } from './models.ts';

export const REDUCE = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const token = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

/** Can this browser draw 3D? Checked once. */
let gl: boolean | null = null;
export function webglAvailable(): boolean {
  if (gl !== null) return gl;
  try { const c = document.createElement('canvas'); gl = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { gl = false; }
  return gl;
}

// ---------------- the take-apart timeline (pure, so the tests can read it)
/** Starts slowly, speeds up, settles: the cubic in-out curve. */
export const inOut3 = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** How far layer k of n has come off when the whole take-apart is at t (0 together, 1 apart). Each layer's move
 *  takes two steps of the timeline and starts one step after the layer before, so one overlaps the next by half. */
export function layerProgress(t: number, k: number, n: number) {
  const step = 1 / (n + 1);
  return inOut3(clamp01((t - k * step) / (2 * step)));
}
/** How long one full take-apart plays, in seconds: longer for more layers, never more than 3.4. */
export const playSeconds = (layers: number) => Math.min(3.4, 0.7 + 0.32 * Math.max(1, layers));
/** The label column: at most six labels, each name at most 18 characters and each note at most 22. */
export const COLUMN = { maxLabels: 6, name: 18, note: 22, minStage: 560, width: 210, gap: 10, pad: 16 };

export interface Label {
  text: string;
  /** A short second line: the part's job, or a fact. */
  note?: string;
  /** CSS colour for the dot (a role token). */
  color?: string;
  /** A part's id (the label follows the part), or a point on the model in its own coordinates. */
  part?: string;
  at?: [number, number, number];
  below?: boolean;
  /** Shown once the part is off, even when it is not selected. */
  always?: boolean;
}

export interface StageOptions {
  model: Model;
  view: [number, number, number];
  labels?: Label[];
  /** The take-apart order: layers of part ids, outermost first (Device.layers). */
  layers?: string[][];
  /** How far each part travels when fully apart, as a share of its lift (default 1). */
  spread?: number;
  turn?: boolean;
  zoom?: boolean;
  /** Extra room around the model (1 = snug). */
  margin?: number;
  /** Labels in a numbered column with leader lines when there is room (default true). */
  column?: boolean;
  onPick?: (id: string) => void;
  /** Called while a take-apart plays, with how far it has come (0 to 1). */
  onMove?: (t: number) => void;
  /** A name for the canvas, for people who cannot see it. */
  name: string;
}

/** The studio (SPEC decision 16): PC Anatomy's lighting rig (its lib/stage-runtime.ts): filmic tone mapping, a room
 *  reflected in the metal, and key, rim and kick lights. Directional lights shine the same at any distance, so the
 *  same rig lights a phone in millimetres and PC Anatomy's laptop at 20 mm a unit. */
const rooms = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
/** The studio's reflected room, drawn once per renderer (the shelf's six thumbnails share one); the boards use it too. */
export function studioRoom(renderer: THREE.WebGLRenderer): THREE.Texture {
  let env = rooms.get(renderer);
  if (!env) {
    const pmrem = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment();
    env = pmrem.fromScene(room, 0.04).texture;
    room.dispose(); pmrem.dispose();
    rooms.set(renderer, env);
  }
  return env;
}
function light(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  scene.environment = studioRoom(renderer);
  scene.add(new THREE.HemisphereLight(0xccd9e2, 0x23211f, 0.3));
  for (const [c, i, x, y, z] of [[0xfff2e2, 2.2, -5, 7.5, 9], [0xb6d0e0, 1.6, -6, 3.5, -5], [0xa2bdcf, 0.55, 7, -4, 8]] as const) {
    const d = new THREE.DirectionalLight(c, i); d.position.set(x, y, z); scene.add(d);
  }
}

const stages = new Set<Stage>();
let looping = false;
function loop() {
  for (const s of stages) s.frame();
  if (stages.size) requestAnimationFrame(loop); else looping = false;
}
function themeChanged() {
  for (const s of stages) s.dirty = true;
}
if (typeof window !== 'undefined') {
  window.addEventListener('ga-theme', () => requestAnimationFrame(themeChanged));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', themeChanged);
}
const SVG = 'http://www.w3.org/2000/svg';
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface Shown { i: number; el: HTMLElement; sel: boolean; ax: number; ay: number; op: number; n: number }

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, 1, 1, 20000);
  readonly controls: OrbitControls;
  model: Model;
  dirty = true;
  /** Where the take-apart is now: 0 together, 1 apart. */
  t = 0;
  private anim: { from: number; to: number; start: number; ms: number } | null = null;
  private sel: string | null = null;
  private visible = true;
  private touched = false;
  private column = false;
  private labels: Label[];
  private labelEls: HTMLElement[];
  private lines: { line: SVGPolylineElement; dot: SVGCircleElement }[];
  private layer: HTMLElement;
  private svg: SVGSVGElement;
  private caption: HTMLElement;
  private view: THREE.Vector3;
  private margin: number;
  private spread: number;
  private layerOf = new Map<string, number>();
  private nLayers: number;
  private observers: { disconnect(): void }[] = [];
  private rec: { ctx: CanvasRenderingContext2D; s: number; title: string } | null = null;
  /** Flat-plane teardown layout: per-part delta from assembled home to flat workbench mat, plus user-dragged offsets. */
  private flatDelta = new Map<string, THREE.Vector3>();
  private userOffset = new Map<string, THREE.Vector3>();
  private resetOffsetFrom = new Map<string, THREE.Vector3>();
  private resettingOffsets = false;
  private arcLift = 0;
  private fitRadius = 100;
  private matGroup: THREE.Group | null = null;
  private matSurface: THREE.MeshBasicMaterial | null = null;
  private matBorder: THREE.LineBasicMaterial | null = null;
  private matGrid: THREE.LineBasicMaterial | null = null;
  private raycaster = new THREE.Raycaster();
  private drag: {
    id: string;
    pointerId: number;
    startX: number;
    startY: number;
    moved: boolean;
    plane: THREE.Plane;
    startHit: THREE.Vector3;
    startOff: THREE.Vector3;
  } | null = null;

  constructor(private host: HTMLElement, private o: StageOptions) {
    this.model = o.model;
    this.labels = o.labels ?? [];
    this.view = new THREE.Vector3(...o.view).normalize();
    if (this.model.parts.length > 0 && this.view.y < 0.72) {
      this.view.y = 0.78;
      this.view.normalize();
    }
    this.margin = o.margin ?? 0.95;
    this.spread = o.spread ?? 1;
    (o.layers ?? []).forEach((ids, k) => ids.forEach((id) => this.layerOf.set(id, k)));
    this.nLayers = Math.max(1, o.layers?.length ?? 1);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    const canvas = this.renderer.domElement;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', o.name);
    host.prepend(canvas);
    light(this.scene, this.renderer);
    this.scene.add(this.model.object);
    this.computeFlatLayout();
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = !REDUCE;
    this.controls.enableZoom = o.zoom ?? true;
    // Render on demand by default (0% CPU/GPU while idle); only auto-rotate when explicitly requested (close-ups / projector).
    this.controls.autoRotate = (o.turn ?? false) && !REDUCE;
    this.controls.autoRotateSpeed = 0.6;
    this.controls.addEventListener('start', () => { this.controls.autoRotate = false; this.touched = true; });
    this.controls.addEventListener('change', () => { this.dirty = true; });
    this.layer = document.createElement('div');
    this.layer.className = 'labels';
    this.layer.setAttribute('aria-hidden', 'true');
    this.svg = document.createElementNS(SVG, 'svg');
    this.svg.setAttribute('class', 'leaders');
    this.caption = document.createElement('p');
    this.caption.className = 'col-cap';
    this.caption.textContent = 'Order in this 3D model';
    this.layer.append(this.svg, this.caption);
    host.append(this.layer);
    this.labelEls = this.labels.map((l) => this.makeLabel(l));
    this.lines = this.labels.map((l) => {
      const line = document.createElementNS(SVG, 'polyline'), dot = document.createElementNS(SVG, 'circle');
      dot.setAttribute('r', '4.5');
      if (l.color) dot.style.setProperty('--c', l.color);
      this.svg.append(line, dot);
      return { line, dot };
    });

    // Click to select a part; dragging a part to move it is only allowed when taken apart (t >= 0.9).
    const canDragParts = () => !this.anim && this.t >= 0.9;
    let clickDown: [number, number] | null = null;
    const ndcOf = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    };
    const pickPart = (e: PointerEvent) => {
      if (!this.model.parts.length) return null;
      this.raycaster.setFromCamera(ndcOf(e), this.camera);
      const hit = this.raycaster.intersectObjects(this.model.parts, true).find((h) => (h.object as THREE.Mesh).isMesh);
      if (!hit) return null;
      let obj: THREE.Object3D | null | undefined = hit.object;
      while (obj && !obj.userData.id) obj = obj.parent;
      return obj ? { id: obj.userData.id as string, point: hit.point } : null;
    };
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !this.model.parts.length) return;
      if (!canDragParts()) {
        clickDown = [e.clientX, e.clientY];
        return;
      }
      clickDown = null;
      const hit = pickPart(e);
      if (!hit) return;
      const camDir = new THREE.Vector3();
      this.camera.getWorldDirection(camDir);
      // Slide across the flat horizontal plane unless viewing nearly edge-on, in which case drag parallel to the screen.
      const normal = Math.abs(camDir.y) > 0.22 ? new THREE.Vector3(0, 1, 0) : camDir.clone().negate();
      const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, hit.point);
      const startHit = new THREE.Vector3();
      this.raycaster.ray.intersectPlane(plane, startHit);
      const curOff = this.userOffset.get(hit.id) ?? new THREE.Vector3();
      this.userOffset.set(hit.id, curOff);
      this.drag = {
        id: hit.id, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY,
        moved: false, plane, startHit, startOff: curOff.clone(),
      };
      this.controls.enabled = false;
      this.controls.autoRotate = false;
      try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic CDP mouse events have no active pointer */ }
      canvas.style.cursor = 'grabbing';
    });
    canvas.addEventListener('pointermove', (e) => {
      if (this.drag) {
        if (!this.drag.moved && Math.hypot(e.clientX - this.drag.startX, e.clientY - this.drag.startY) > 4) {
          this.drag.moved = true;
          this.resettingOffsets = false;
          o.onPick?.(this.drag.id);
        }
        if (this.drag.moved) {
          this.raycaster.setFromCamera(ndcOf(e), this.camera);
          const nowHit = new THREE.Vector3();
          if (this.raycaster.ray.intersectPlane(this.drag.plane, nowHit)) {
            const delta = nowHit.sub(this.drag.startHit);
            const maxDrag = this.fitRadius * 3.5;
            if (delta.length() > maxDrag) delta.setLength(maxDrag);
            const next = this.drag.startOff.clone().add(delta);
            this.userOffset.set(this.drag.id, next);
            this.place(true);
            this.dirty = true;
          }
        }
        return;
      }
      if (this.model.parts.length && e.buttons === 0) {
        canvas.style.cursor = canDragParts() && pickPart(e) ? 'move' : '';
      }
    });
    const endDrag = (e: PointerEvent) => {
      if (clickDown) {
        const [sx, sy] = clickDown;
        clickDown = null;
        if (Math.hypot(e.clientX - sx, e.clientY - sy) <= 5 && o.onPick) {
          const hit = pickPart(e);
          if (hit) o.onPick(hit.id);
        }
        return;
      }
      if (!this.drag) return;
      const d = this.drag;
      this.drag = null;
      this.controls.enabled = true;
      canvas.style.cursor = '';
      try { if (canvas.hasPointerCapture(d.pointerId)) canvas.releasePointerCapture(d.pointerId); } catch { /* ignore */ }
      if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) <= 5) {
        o.onPick?.(d.id);
      }
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    const ro = new ResizeObserver(() => this.resize()); ro.observe(host); this.observers.push(ro);
    const io = new IntersectionObserver(([en]) => { this.visible = !!en?.isIntersecting; if (this.visible) this.dirty = true; }); io.observe(host); this.observers.push(io);
    themeChanged();
    this.resize();
    this.fit();
    stages.add(this);
    if (!looping) { looping = true; requestAnimationFrame(loop); }
  }

  /** Lay all logical parts onto a clean, spacious flat workbench plane (knolling mat) when taken apart,
   *  keeping sub-meshes of the same part id locked together and resting every part flush on the flat plane. */
  private computeFlatLayout() {
    this.flatDelta.clear();
    this.userOffset.clear();
    this.resetOffsetFrom.clear();
    this.resettingOffsets = false;
    if (this.matGroup) {
      this.scene.remove(this.matGroup);
      this.matGroup.traverse((o) => {
        const m = o as THREE.Mesh | THREE.Line;
        if (m.geometry) m.geometry.dispose();
      });
      this.matSurface?.dispose(); this.matBorder?.dispose(); this.matGrid?.dispose();
      this.matGroup = null; this.matSurface = null; this.matBorder = null; this.matGrid = null;
    }
    const parts = this.model.parts;
    if (!parts.length) return;

    // 1. Place every piece at its exact assembled home and measure each logical part group.
    for (const p of parts) p.position.copy(p.userData.home);
    this.model.object.updateMatrixWorld(true);
    const assembledBox = new THREE.Box3().setFromObject(this.model.object);
    const assembledSize = assembledBox.getSize(new THREE.Vector3());
    const groundY = assembledBox.min.y;

    const groups = new Map<string, { id: string; box: THREE.Box3; size: THREE.Vector3; center: THREE.Vector3; order: number }>();
    let idx = 0;
    for (const p of parts) {
      const id = p.userData.id as string;
      const b = new THREE.Box3().setFromObject(p);
      if (b.isEmpty()) continue;
      const existing = groups.get(id);
      if (existing) existing.box.union(b);
      else groups.set(id, { id, box: b, size: new THREE.Vector3(), center: new THREE.Vector3(), order: idx++ });
    }
    const list = [...groups.values()];
    if (!list.length) return;
    for (const g of list) { g.box.getSize(g.size); g.box.getCenter(g.center); }

    // Order by take-apart layer, placing tall enclosures (e.g. PC tower chassis/panels) in the back row (-Z)
    // so they never block smaller components sitting in front of them on the flat teardown mat.
    list.sort((a, b) => {
      const la = this.layerOf.get(a.id) ?? 999;
      const lb = this.layerOf.get(b.id) ?? 999;
      return la !== lb ? la - lb : a.order - b.order;
    });
    const hs = list.map((g) => g.size.y).sort((a, b) => a - b);
    const medH = hs[Math.floor(hs.length / 2)] ?? 0;
    if (medH > 0) {
      const tall = list.filter((g) => g.size.y > medH * 1.8);
      const low = list.filter((g) => g.size.y <= medH * 1.8);
      if (tall.length && low.length) {
        list.length = 0;
        list.push(...tall, ...low);
      }
    }

    // 2. Pack part groups into tidy rows on the flat horizontal plane with generous spacing between every part.
    const avgW = list.reduce((s, g) => s + g.size.x, 0) / list.length;
    const avgD = list.reduce((s, g) => s + g.size.z, 0) / list.length;
    const maxDim = Math.max(...list.map((g) => Math.max(g.size.x, g.size.z)));
    const gap = Math.max(Math.max(avgW, avgD) * 0.42, maxDim * 0.2);
    const cols = Math.max(2, Math.min(4, Math.ceil(Math.sqrt(list.length * 1.15))));

    const rows: typeof list[] = [];
    for (let i = 0; i < list.length; i += cols) rows.push(list.slice(i, i + cols));

    const rowDims = rows.map((row) => ({
      w: row.reduce((s, g) => s + g.size.x, 0) + gap * Math.max(0, row.length - 1),
      d: Math.max(...row.map((g) => g.size.z)),
    }));
    const totalD = rowDims.reduce((s, r) => s + r.d, 0) + gap * Math.max(0, rows.length - 1);
    const maxRowW = Math.max(...rowDims.map((r) => r.w));

    let curZ = -totalD / 2;
    rows.forEach((row, rIdx) => {
      const { w: rw, d: rd } = rowDims[rIdx]!;
      let curX = -rw / 2;
      const zCenter = curZ + rd / 2;
      for (const g of row) {
        const xCenter = curX + g.size.x / 2;
        this.flatDelta.set(g.id, new THREE.Vector3(
          xCenter - g.center.x,
          groundY - g.box.min.y,
          zCenter - g.center.z,
        ));
        this.userOffset.set(g.id, new THREE.Vector3());
        curX += g.size.x + gap;
      }
      curZ += rd + gap;
    });

    // Gentle upward arc during transit so parts lift out cleanly before settling onto the flat mat.
    this.arcLift = Math.max(assembledSize.y * 0.5, maxDim * 0.28);

    // 3. Build a clean Archboard-style flat teardown mat underneath the separated parts.
    const matW = maxRowW + gap * 1.6;
    const matD = totalD + gap * 1.6;
    const matY = groundY - Math.max(0.02, maxDim * 0.012);
    const matGroup = new THREE.Group();
    this.matSurface = new THREE.MeshBasicMaterial({ color: 0xece8de, transparent: true, opacity: 0, depthWrite: false });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(matW, matD), this.matSurface);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(0, matY, 0);
    plane.renderOrder = -2;
    matGroup.add(plane);

    const borderPts = [
      new THREE.Vector3(-matW / 2, matY + 0.002, -matD / 2),
      new THREE.Vector3(matW / 2, matY + 0.002, -matD / 2),
      new THREE.Vector3(matW / 2, matY + 0.002, matD / 2),
      new THREE.Vector3(-matW / 2, matY + 0.002, matD / 2),
    ];
    this.matBorder = new THREE.LineBasicMaterial({ color: 0x1e1b17, transparent: true, opacity: 0 });
    matGroup.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(borderPts), this.matBorder));

    // Subtle orthogonal mat grid lines.
    const step = Math.max(matW, matD) / 14;
    const gPts: THREE.Vector3[] = [];
    for (let x = -matW / 2 + step; x < matW / 2 - step * 0.2; x += step) {
      gPts.push(new THREE.Vector3(x, matY + 0.001, -matD / 2), new THREE.Vector3(x, matY + 0.001, matD / 2));
    }
    for (let z = -matD / 2 + step; z < matD / 2 - step * 0.2; z += step) {
      gPts.push(new THREE.Vector3(-matW / 2, matY + 0.001, z), new THREE.Vector3(matW / 2, matY + 0.001, z));
    }
    this.matGrid = new THREE.LineBasicMaterial({ color: 0x1e1b17, transparent: true, opacity: 0 });
    matGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(gPts), this.matGrid));
    matGroup.visible = false;
    this.matGroup = matGroup;
    this.scene.add(matGroup);
  }

  private makeLabel(l: Label) {
    const e = document.createElement('span');
    e.className = l.below ? 'lbl below' : 'lbl';
    if (l.color) e.style.setProperty('--c', l.color);
    e.innerHTML = '<i></i><b class="n"></b><span class="t"></span>';
    const t = e.querySelector('.t')!;
    t.append(l.text);
    if (l.note) { const s = document.createElement('small'); s.textContent = l.note; t.append(s); }
    this.layer.append(e);
    return e;
  }

  /** The column's width at the current size (0 when the labels float beside their parts). */
  private get colW() { return this.column ? Math.min(COLUMN.width, this.host.clientWidth * 0.34) : 0; }

  /** Point the camera at the whole model (covering both assembled and flat-plane teardown), beside the label column. */
  fit() {
    const parts = this.model.parts;
    const box = new THREE.Box3();
    if (parts.length) {
      parts.forEach((p) => p.position.copy(p.userData.home));
      this.model.object.updateMatrixWorld(true);
      box.union(new THREE.Box3().setFromObject(this.model.object));
      parts.forEach((p) => {
        const fd = this.flatDelta.get(p.userData.id as string);
        if (fd) p.position.copy(p.userData.home).add(fd);
        else p.position.copy(p.userData.home).addScaledVector(p.userData.lift, this.spread);
      });
      this.model.object.updateMatrixWorld(true);
      box.union(new THREE.Box3().setFromObject(this.model.object));
    } else {
      box.setFromObject(this.model.object);
    }
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    this.fitRadius = Math.max(1, sphere.radius);
    this.place(true);
    const w = this.host.clientWidth, h = this.host.clientHeight;
    const aspect = w && h ? (w - this.colW) / h : 1;
    const dist = (sphere.radius * this.margin) / Math.sin(THREE.MathUtils.degToRad(this.camera.fov / 2)) / Math.min(1, aspect);
    this.controls.target.copy(sphere.center);
    this.camera.position.copy(sphere.center).addScaledVector(this.view, dist);
    this.camera.near = dist / 100; this.camera.far = dist * 10;
    this.camera.updateProjectionMatrix();
    this.controls.minDistance = dist * 0.2; this.controls.maxDistance = dist * 2.8;
    this.dirty = true;
  }

  resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.column = this.o.column !== false && w >= COLUMN.minStage && this.labels.length > 0;
    this.layer.classList.toggle('col', this.column);
    // The model moves left by half the column, so the column has the right-hand side to itself.
    if (this.column) this.camera.setViewOffset(w, h, this.colW / 2, 0, w, h); else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
    if (!this.touched) this.fit();
    this.dirty = true;
  }

  /** Swap in another model (the same labels by part id). */
  setModel(model: Model) {
    this.scene.remove(this.model.object);
    this.model = model;
    this.scene.add(model.object);
    this.computeFlatLayout();
    if (this.sel) this.select(this.sel);
    this.fit();
  }

  /** Light up one part (a green glow, and its label turns green). */
  select(id: string | null) {
    this.sel = id;
    for (const p of this.model.parts) {
      const on = p.userData.id === id;
      p.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (!mat.emissive) return;
        if (!m.userData.own) { m.material = mat.clone(); m.userData.own = true; }
        const own = m.material as THREE.MeshStandardMaterial;
        own.emissive.set(on ? 0x3c8a47 : 0x000000);
        own.emissiveIntensity = on ? 0.55 : 0;
      });
    }
    this.dirty = true;
  }

  /** Take apart to t (0 together, 1 apart). `play` runs the layer-by-layer sequence; otherwise it jumps (the slider). */
  explode(t: number, play = false) {
    if (t < 0.9 && this.drag) {
      this.drag = null;
      this.controls.enabled = true;
      this.renderer.domElement.style.cursor = '';
    }
    // Putting the device back together smoothly returns any user-dragged parts to their exact assembled slots.
    if (t <= 0.001) {
      if (play && !REDUCE && this.t > 0.001) {
        this.resetOffsetFrom.clear();
        for (const [id, off] of this.userOffset) this.resetOffsetFrom.set(id, off.clone());
        this.resettingOffsets = true;
      } else {
        for (const off of this.userOffset.values()) off.set(0, 0, 0);
        this.resettingOffsets = false;
      }
    } else {
      this.resettingOffsets = false;
    }
    if (play && !REDUCE && Math.abs(t - this.t) > 0.001) {
      this.anim = { from: this.t, to: t, start: performance.now(), ms: playSeconds(this.nLayers) * 1000 * Math.abs(t - this.t) };
    } else { this.anim = null; this.t = t; }
    this.dirty = true;
  }
  /** Where the take-apart is heading. */
  get apart() { return this.anim?.to ?? this.t; }
  get playing() { return !!this.anim; }

  /** Where the take-apart was last positioned, so idle frames skip recomputing transforms. */
  private placedT = -1;

  /** Each part at its place for the current t: glides layer-by-layer onto its flat workbench slot + any user drag offset. */
  private place(force = false) {
    if (!force && this.placedT === this.t) return;
    this.placedT = this.t;
    if (this.matGroup && this.matSurface && this.matBorder && this.matGrid) {
      const m = clamp01((this.t - 0.04) / 0.35);
      this.matGroup.visible = m > 0.01;
      if (m > 0.01) {
        const paper = token('--sheet') || '#faf8f2';
        const edge = token('--edge') || '#1e1b17';
        this.matSurface.color.set(paper);
        this.matSurface.opacity = 0.65 * m;
        this.matBorder.color.set(edge);
        this.matBorder.opacity = 0.42 * m;
        this.matGrid.color.set(edge);
        this.matGrid.opacity = 0.1 * m;
      }
    }
    for (const p of this.model.parts) {
      const id = p.userData.id as string;
      const k = this.layerOf.get(id);
      const g = k === undefined ? this.t : layerProgress(this.t, k, this.nLayers);
      p.userData.prog = g;
      const fd = this.flatDelta.get(id);
      if (fd) {
        p.position.copy(p.userData.home).addScaledVector(fd, g);
        p.position.y += Math.sin(g * Math.PI) * this.arcLift;
      } else {
        p.position.copy(p.userData.home).addScaledVector(p.userData.lift, this.spread * g);
      }
      const uo = this.userOffset.get(id);
      if (uo) p.position.addScaledVector(uo, g);
    }
  }

  frame() {
    if (!this.visible || document.hidden) return;
    if (this.anim) {
      const u = (performance.now() - this.anim.start) / this.anim.ms;
      this.t = u >= 1 ? this.anim.to : this.anim.from + (this.anim.to - this.anim.from) * u;
      if (this.resettingOffsets) {
        const k = Math.max(0, 1 - inOut3(clamp01(u)));
        for (const [id, startOff] of this.resetOffsetFrom) {
          this.userOffset.get(id)?.copy(startOff).multiplyScalar(k);
        }
      }
      if (u >= 1) {
        this.anim = null;
        if (this.resettingOffsets) {
          for (const off of this.userOffset.values()) off.set(0, 0, 0);
          this.resettingOffsets = false;
        }
      }
      this.o.onMove?.(this.t);
      this.dirty = true;
    }
    this.place(this.dirty);
    if (this.controls.autoRotate || this.rec) this.dirty = true;
    if (this.dirty || this.controls.enableDamping) this.controls.update();
    if (!this.dirty) return;
    this.dirty = false;
    this.renderer.render(this.scene, this.camera);
    this.layoutLabels();
    if (this.rec) this.drawFrame();
  }

  private layoutLabels() {
    const w = this.host.clientWidth, h = this.host.clientHeight, v = new THREE.Vector3();
    const shown: Shown[] = [];
    this.labels.forEach((l, i) => {
      const el = this.labelEls[i]!;
      let op = 1, n = 0;
      if (l.part) {
        const p = this.model.parts.find((x) => x.userData.id === l.part);
        if (!p) { el.style.display = 'none'; return; }
        v.copy(p.userData.anchor).add(p.position).applyMatrix4(this.model.object.matrixWorld);
        const sel = l.part === this.sel, g = (p.userData.prog as number | undefined) ?? 1;
        // A label appears as its part lands; the selected part's label is always there.
        op = sel ? 1 : l.always ? clamp01((g - 0.55) / 0.4) : 0;
        n = (this.layerOf.get(l.part) ?? -1) + 1;
        el.classList.toggle('sel', sel);
      } else {
        v.set(...(l.at ?? [0, 0, 0])).applyMatrix4(this.model.object.matrixWorld);
      }
      v.project(this.camera);
      if (op < 0.02 || v.z > 1) { el.style.display = 'none'; return; }
      el.style.display = '';
      el.style.opacity = op < 1 ? op.toFixed(2) : '';
      const ax = ((v.x + 1) / 2) * w, ay = ((1 - v.y) / 2) * h;
      el.dataset.ax = ax.toFixed(1); el.dataset.ay = ay.toFixed(1);
      shown.push({ i, el, sel: !!l.part && l.part === this.sel, ax, ay, op, n });
    });
    this.lines.forEach(({ line, dot }, i) => { if (!shown.some((s) => s.i === i)) { line.style.display = 'none'; dot.style.display = 'none'; } });
    if (this.column) this.layoutColumn(shown, w, h); else this.layoutFloating(shown);
  }

  /** The /breakdown column: labels sorted by where their parts are on screen (so no two lines cross), pushed apart to
   *  a minimum gap, kept inside the stage, each joined to its part by a line with one bend. */
  private layoutColumn(shown: Shown[], w: number, h: number) {
    const cw = this.colW, x0 = w - cw, pad = COLUMN.pad, numbered = shown.some((s) => s.n > 0);
    this.caption.hidden = !numbered;
    const top = pad + (numbered ? this.caption.offsetHeight + 8 : 0);
    shown.sort((a, b) => a.ay - b.ay);
    let k = 0;
    for (const s of shown) { s.el.classList.remove('below'); s.el.style.width = `${cw - pad}px`; s.el.querySelector('.n')!.textContent = String(s.n || ++k); }
    const hs = shown.map((s) => s.el.offsetHeight);
    const ys = shown.map((s, j) => s.ay - hs[j]! / 2);
    for (let j = 0; j < ys.length; j++) ys[j] = Math.max(ys[j]!, j ? ys[j - 1]! + hs[j - 1]! + COLUMN.gap : top);
    const over = ys.length ? ys[ys.length - 1]! + hs[hs.length - 1]! - (h - pad) : 0;
    if (over > 0) for (let j = 0; j < ys.length; j++) ys[j] = ys[j]! - over;
    for (let j = 0; j < ys.length; j++) ys[j] = Math.max(ys[j]!, j ? ys[j - 1]! + hs[j - 1]! + 4 : top);
    shown.forEach((s, j) => {
      const y = ys[j]!, mid = y + hs[j]! / 2;
      s.el.style.left = `${x0}px`; s.el.style.top = `${y}px`;
      const { line, dot } = this.lines[s.i]!, bend = Math.max(s.ax + 24, x0 - 28);
      line.setAttribute('points', `${s.ax.toFixed(1)},${s.ay.toFixed(1)} ${bend.toFixed(1)},${mid.toFixed(1)} ${x0},${mid.toFixed(1)}`);
      dot.setAttribute('cx', s.ax.toFixed(1)); dot.setAttribute('cy', s.ay.toFixed(1));
      for (const e of [line, dot]) { e.style.display = ''; e.style.opacity = s.op < 1 ? s.op.toFixed(2) : ''; e.classList.toggle('sel', s.sel); }
    });
  }

  /** Narrow stages: each label floats over its part; one that would cover another is hidden, the selected one kept. */
  private layoutFloating(shown: Shown[]) {
    this.caption.hidden = true;
    for (const s of shown) {
      const l = this.labels[s.i]!;
      s.el.style.width = '';
      s.el.classList.toggle('below', !!l.below);
      s.el.style.left = `${s.ax}px`;
      s.el.style.top = `${s.ay + (l.below ? 14 : -14)}px`;
    }
    shown.sort((a, b) => Number(b.sel) - Number(a.sel));
    const kept: DOMRect[] = [];
    for (const s of shown) {
      const r = s.el.getBoundingClientRect();
      if (kept.some((k) => r.left < k.right + 4 && r.right > k.left - 4 && r.top < k.bottom + 2 && r.bottom > k.top - 2)) s.el.style.display = 'none';
      else kept.push(r);
    }
  }

  /** Record a short clip of the model coming apart, with its labels: together, then the take-apart, then a pause.
   *  Returns the video, or null where this browser cannot record. */
  async record(title: string): Promise<Blob | null> {
    if (typeof MediaRecorder === 'undefined' || this.rec) return null;
    const w = this.host.clientWidth, h = this.host.clientHeight, s = Math.min(2, 1920 / w);
    const c = document.createElement('canvas');
    c.width = Math.round((w * s) / 2) * 2; c.height = Math.round((h * s) / 2) * 2;
    const ctx = c.getContext('2d');
    if (!ctx || !c.captureStream) return null;
    const type = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
    const mr = new MediaRecorder(c.captureStream(30), type ? { mimeType: type, videoBitsPerSecond: 8_000_000 } : undefined);
    const chunks: Blob[] = [];
    mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const stopped = new Promise<void>((r) => { mr.onstop = () => r(); });
    this.rec = { ctx, s: c.width / w, title };
    this.explode(0);
    mr.start(250);
    await wait(700);
    this.explode(1, true);
    await wait((REDUCE ? 0 : playSeconds(this.nLayers) * 1000) + 1600);
    mr.stop();
    await stopped;
    this.rec = null;
    this.o.onMove?.(this.t);
    return new Blob(chunks, { type: (mr.mimeType || 'video/webm').split(';')[0] });
  }

  /** One frame of the clip: the stage's background, the model, the leader lines and the labels as they are on screen. */
  private drawFrame() {
    const { ctx, s, title } = this.rec!, hr = this.host.getBoundingClientRect();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = token('--stage') || '#f4f1ea';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.drawImage(this.renderer.domElement, 0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.setTransform(s, 0, 0, s, 0, 0);
    const edge = token('--edge') || '#1e1b17';
    this.lines.forEach(({ line, dot }) => {
      if (line.style.display === 'none' || !line.getAttribute('points')) return;
      ctx.globalAlpha = Number(line.style.opacity || 1);
      const pts = line.getAttribute('points')!.split(' ').map((p) => p.split(',').map(Number) as [number, number]);
      ctx.strokeStyle = edge; ctx.lineWidth = line.classList.contains('sel') ? 2.5 : 1.5;
      ctx.beginPath(); pts.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
      ctx.fillStyle = getComputedStyle(dot).fill; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(Number(dot.getAttribute('cx')), Number(dot.getAttribute('cy')), 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
    const box = (el: Element, fill: boolean) => {
      const cs = getComputedStyle(el), r = el.getBoundingClientRect(), x = r.left - hr.left, y = r.top - hr.top;
      if (fill && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') {
        ctx.fillStyle = cs.backgroundColor; ctx.strokeStyle = cs.borderTopColor; ctx.lineWidth = parseFloat(cs.borderTopWidth) || 0;
        ctx.beginPath(); ctx.roundRect(x, y, r.width, r.height, parseFloat(cs.borderTopLeftRadius) || 0); ctx.fill(); if (ctx.lineWidth) ctx.stroke();
      }
      return { cs, x, y, r };
    };
    const text = (el: Element, str: string) => {
      const { cs, x, y, r } = box(el, false);
      ctx.font = cs.font; ctx.fillStyle = cs.color; ctx.textBaseline = 'middle';
      const lh = parseFloat(cs.lineHeight) || r.height;
      ctx.fillText(str, x + (parseFloat(cs.paddingLeft) || 0), y + Math.min(r.height, lh) / 2);
    };
    for (const el of this.labelEls) {
      if (el.style.display === 'none') continue;
      ctx.globalAlpha = Number(el.style.opacity || 1);
      box(el, true);
      const dotEl = el.querySelector('i')!, n = el.querySelector('.n')!, t = el.querySelector('.t')!, small = t.querySelector('small');
      if (getComputedStyle(dotEl).display !== 'none') box(dotEl, true);
      if (n.textContent && getComputedStyle(n).display !== 'none') text(n, n.textContent);
      text(t, t.firstChild?.textContent ?? '');
      if (small && getComputedStyle(small).display !== 'none') text(small, small.textContent ?? '');
    }
    ctx.globalAlpha = 1;
    if (!this.caption.hidden && this.column) text(this.caption, this.caption.textContent ?? '');
    ctx.font = `800 22px ${token('--font-mono') || 'monospace'}`; ctx.fillStyle = token('--ink') || '#1e1b17'; ctx.textBaseline = 'top';
    ctx.fillText(title, 20, 18);
  }

  dispose() {
    stages.delete(this);
    this.observers.forEach((o) => o.disconnect());
    this.controls.dispose();
    if (this.matGroup) {
      this.matGroup.traverse((o) => {
        const m = o as THREE.Mesh | THREE.Line;
        if (m.geometry) m.geometry.dispose();
      });
      this.matSurface?.dispose(); this.matBorder?.dispose(); this.matGrid?.dispose();
    }
    // Free cloned highlight materials and scene references so navigating between 3D models never leaks RAM.
    this.model.object.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.userData.own) (m.material as THREE.Material).dispose();
    });
    this.scene.clear();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
    this.layer.remove();
  }
}

/** Render a model once to a picture (the shelf's thumbnails), with one shared GPU renderer. */
let shot: THREE.WebGLRenderer | null = null;
export function snapshot(model: Model, view: [number, number, number], w: number, h: number, apart = 0): string {
  if (!webglAvailable()) return '';
  shot ??= new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  shot.setPixelRatio(1.5); shot.setSize(w, h, false);
  const scene = new THREE.Scene();
  light(scene, shot);
  model.parts.forEach((p) => p.position.copy(p.userData.home).addScaledVector(p.userData.lift, apart));
  scene.add(model.object);
  const sphere = new THREE.Box3().setFromObject(model.object).getBoundingSphere(new THREE.Sphere());
  const cam = new THREE.PerspectiveCamera(30, w / h, 1, 20000);
  const dist = (sphere.radius * 1.02) / Math.sin(THREE.MathUtils.degToRad(15)) / Math.min(1, w / h);
  cam.position.copy(sphere.center).addScaledVector(new THREE.Vector3(...view).normalize(), dist);
  cam.near = dist / 100; cam.far = dist * 10; cam.lookAt(sphere.center); cam.updateProjectionMatrix();
  shot.render(scene, cam);
  const url = shot.domElement.toDataURL('image/png');
  scene.clear();
  return url;
}
