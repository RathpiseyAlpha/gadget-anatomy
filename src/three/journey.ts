// The journey board: the things of a journey drawn as the real things (SPEC decision 20: props from three/props.ts,
// furniture from free-licence models), lit like the studio with soft shadows. Places are plates (or, for a network
// scene, a room at real size); each thing stands on a pad in its job's colour; the route is a dashed line and a packet
// travels the current step. Archboard's room and view controls stay (decision 19): a grid floor, 3D or Flat, Rotate
// view. Under reduced motion the packet stands still at the end of its step.
import * as THREE from 'three';
import type { Journey } from '../content/journeys.ts';
import type { Room, Scenery } from '../content/props.ts';
import { ROLES } from '../content/roles.ts';
import { isLoaded, loadModels } from './assets.ts';
import { INK } from './models.ts';
import { buildProp, buildScenery, floorMaterial, modelsFor } from './props.ts';
import { REDUCE, studioRoom } from './stage.ts';

const token = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#cccccc';

export interface BoardOptions {
  /** A room at real size (centimetres) instead of plates. */
  room?: Room;
  scenery?: Scenery[];
  /** The plates are land in the sea. */
  ground?: 'sea';
}

/** A hop the packet takes: the path it follows and the line drawn for it. */
export interface Hop { curve: THREE.Curve<THREE.Vector3>; line: THREE.Vector3[] }

export class JourneyBoard {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -20000, 20000);
  protected fitBox = new THREE.Box3();
  /** Board units per "packet size": 1 on a symbolic board, more in a room (centimetres). */
  protected u = 1;
  private grid!: THREE.GridHelper;
  private walls: { mesh: THREE.Object3D; normal: THREE.Vector3; on: THREE.Object3D[] }[] = [];
  private tools: HTMLElement;
  private flat = false;
  private turns = 0;
  private sun: THREE.DirectionalLight;
  protected themed: [{ color: THREE.Color }, string][] = [];
  protected nodeMeshes = new Map<string, THREE.Object3D>();
  protected pads = new Map<string, THREE.MeshBasicMaterial>();
  protected top = new Map<string, THREE.Vector3>();
  protected base = new Map<string, THREE.Vector3>();
  protected ports = new Map<string, THREE.Vector3[]>();
  protected air = new Map<string, THREE.Vector3>();
  protected labelEls = new Map<string, HTMLElement>();
  private placeEls: { el: HTMLElement; at: THREE.Vector3; corners?: THREE.Vector3[] }[] = [];
  protected packet!: THREE.Mesh;
  protected ring!: THREE.Mesh;
  protected route!: THREE.Line;
  protected active!: THREE.Line;
  private hopNow: Hop | null = null;
  private segStart = 0;
  private center = new THREE.Vector3();
  protected built = false;
  /** How strongly the job pads show when their thing is not at work: lighter in a room, where they are larger. */
  private get padOff() { return this.opts.room ? 0.13 : 0.22; }
  private queued: (() => void) | null = null;
  private disposed = false;

  private layer: HTMLElement;
  private raf = 0;
  private observers: { disconnect(): void }[] = [];
  private onTheme = () => { this.paint(); this.dirty = true; };
  dirty = true;

  constructor(protected host: HTMLElement, protected j: Journey, protected opts: BoardOptions = {}) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // Shadows are drawn again only when something that casts them changes (built, view turned, a layer shown).
    this.renderer.shadowMap.autoUpdate = false;
    const c = this.renderer.domElement;
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', `A map of "${j.title}": ${j.places.join(', ')}.`);
    host.prepend(c);
    this.layer = document.createElement('div'); this.layer.className = 'labels'; this.layer.setAttribute('aria-hidden', 'true'); host.append(this.layer);
    // Archboard's view controls: 3D or Flat (straight down), and Rotate view (a quarter turn each press).
    this.tools = document.createElement('div'); this.tools.className = 'board-tools';
    this.tools.innerHTML = '<div class="seg" role="group" aria-label="View"><button type="button" data-view="3d" aria-pressed="true">3D</button><button type="button" data-view="flat" aria-pressed="false">Flat</button></div>'
      + '<button class="btn" type="button" data-rotate>Rotate view</button>';
    host.append(this.tools);
    this.tools.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button'); if (!b) return;
      if (b.dataset.view) this.setFlat(b.dataset.view === 'flat'); else if (b.hasAttribute('data-rotate')) this.rotate();
    });
    // The studio's light (decision 16): its reflected room, a soft sky, a key light that casts the shadows, a rim.
    this.scene.environment = studioRoom(this.renderer);
    this.scene.environmentIntensity = 0.8;
    this.scene.add(new THREE.HemisphereLight(0xdfe8ee, 0x3a352e, 0.55));
    this.sun = new THREE.DirectionalLight(0xfff2e2, 2.1); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.6;
    this.scene.add(this.sun, this.sun.target);
    const rim = new THREE.DirectionalLight(0xb6d0e0, 0.7); rim.position.set(600, 400, -500); this.scene.add(rim);
    window.addEventListener('ga-theme', this.onTheme);
    window.addEventListener('keydown', this.onKey);
    const ro = new ResizeObserver(() => this.resize()); ro.observe(host); this.observers.push(ro);
    const loop = () => { this.frame(); this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
    // The furniture files are loaded first; then the board is built.
    const models = modelsFor(j.nodes.map((n) => n.prop), (opts.scenery ?? []).map((s) => s.kind));
    loadModels(models).then(() => {
      if (this.disposed) return;
      this.build();
      this.built = true;
      host.dataset.boardReady = 'true';
      (host as HTMLElement & { board?: JourneyBoard }).board = this;
      // For the browser check: a model file that did not load, and how many things were drawn.
      host.dataset.boardMissing = models.filter((m) => !isLoaded(m)).join(' ');
      host.dataset.boardThings = String(this.nodeMeshes.size);
      const q = this.queued; this.queued = null; q?.();
    });
  }

  /** Run this now if the board is built, or as soon as it is (only the last request is kept). */
  protected when(fn: () => void) { if (this.built) fn(); else this.queued = fn; }

  private build() {
    const { j, opts } = this, room = opts.room;
    const mat = (v: string, rough = 0.85) => { const m = new THREE.MeshStandardMaterial({ roughness: rough }); this.themed.push([m, v]); return m; };
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, edges = true) => {
      const g = new THREE.BoxGeometry(w, h, d), mesh = new THREE.Mesh(g, m); mesh.position.set(x, y, z); mesh.receiveShadow = true;
      if (edges) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 25), INK));
      return mesh;
    };
    if (room) {
      // A room: a floor at real size, four walls (the two nearest the viewer are hidden by look()).
      const w = room.x1 - room.x0, d = room.z1 - room.z0, cx = (room.x0 + room.x1) / 2, cz = (room.z0 + room.z1) / 2, t = 8;
      this.scene.add(box(w, 6, d, floorMaterial(room.floor, w, d), cx, -3, cz, false));
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.9 });
      for (const [nx, nz] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as const) {
        const along = nx === 0, mesh = box(along ? w + 2 * t : t, room.wall, along ? t : d, wallMat, nx ? (nx < 0 ? room.x0 - t / 2 : room.x1 + t / 2) : cx, room.wall / 2 - 6, nz ? (nz < 0 ? room.z0 - t / 2 : room.z1 + t / 2) : cz, false);
        mesh.castShadow = true; this.scene.add(mesh); this.walls.push({ mesh, normal: new THREE.Vector3(nx, 0, nz), on: [] });
      }
      const el = document.createElement('span'); el.className = 'place-tag'; el.textContent = j.places[0]!; this.layer.append(el);
      this.placeEls.push({ el, at: new THREE.Vector3(room.x0 + 10, 0, room.z1 - 10), corners: [[room.x0 + 10, room.z1 - 10], [room.x1 - 10, room.z1 - 10], [room.x0 + 10, room.z0 + 10], [room.x1 - 10, room.z0 + 10]].map(([x, z]) => new THREE.Vector3(x, 0, z)) });
      for (const s of opts.scenery ?? []) {
        const g = buildScenery(s.kind); g.position.set(s.x, 0, s.z); g.rotation.y = ((s.turn ?? 0) * Math.PI) / 2; this.scene.add(g);
        // A whiteboard or a window hangs on the nearest wall, and is hidden with it.
        if (s.kind === 'whiteboard' || s.kind === 'window') {
          const gap = (w: (typeof this.walls)[number]) => (w.normal.x ? Math.abs(s.x - (w.normal.x < 0 ? room.x0 : room.x1)) : Math.abs(s.z - (w.normal.z < 0 ? room.z0 : room.z1)));
          this.walls.reduce((m, w) => (gap(w) < gap(m) ? w : m)).on.push(g);
        }
      }
    } else {
      // Plates: one per place, around its things, side by side along x. In the sea they are land.
      const land = opts.ground === 'sea' ? new THREE.MeshStandardMaterial({ color: 0x9bb07a, roughness: 0.95 }) : null;
      j.places.forEach((name, i) => {
        const ns = j.nodes.filter((n) => n.place === i);
        const x0 = Math.min(...ns.map((n) => n.x)) - 44, x1 = Math.max(...ns.map((n) => n.x)) + 44;
        const z0 = Math.min(...ns.map((n) => n.z)) - 48, z1 = Math.max(...ns.map((n) => n.z)) + 48;
        this.scene.add(box(x1 - x0, 4, z1 - z0, land ?? mat(i % 2 ? '--sunken' : '--sheet'), (x0 + x1) / 2, -2, (z0 + z1) / 2, !land));
        const el = document.createElement('span'); el.className = 'place-tag'; el.textContent = name; this.layer.append(el);
        this.placeEls.push({ el, at: new THREE.Vector3(x0 + 4, 0, z1 - 4) });
      });
    }
    // Things: each built at its real size; in a room kept at that size (or enlarged), on a plate scaled to its board size.
    for (const n of j.nodes) {
      const b = buildProp(n.prop), g = b.group;
      const size = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
      const s = room ? (n.enlarge ?? 1) : b.board / Math.max(size.x, size.y, size.z);
      const y = n.y ?? 0;
      g.scale.setScalar(s); g.rotation.y = ((n.turn ?? 0) * Math.PI) / 2; g.position.set(n.x, y, n.z);
      this.scene.add(g); g.updateMatrixWorld(true);
      this.nodeMeshes.set(n.id, g);
      const bb = new THREE.Box3().setFromObject(g);
      this.top.set(n.id, new THREE.Vector3(n.x, bb.max.y, n.z));
      this.base.set(n.id, new THREE.Vector3(n.x, y, n.z));
      this.ports.set(n.id, b.ports.map((p) => g.localToWorld(p.clone())));
      this.air.set(n.id, g.localToWorld(b.air.clone()));
      // Its job's colour, as a soft pad under it (not under things on a wall).
      if (y <= 100) {
        const pm = new THREE.MeshBasicMaterial({ transparent: true, opacity: this.padOff, depthWrite: false, toneMapped: false });
        this.themed.push([pm, ROLES[n.role].token]); this.pads.set(n.id, pm);
        const pw = bb.max.x - bb.min.x, pd = bb.max.z - bb.min.z, m = Math.max(4, Math.min(pw, pd) * 0.12);
        const pad = new THREE.Mesh(new THREE.ShapeGeometry(roundRect(pw + m * 2, pd + m * 2, Math.min(pw, pd) * 0.18 + m)), pm);
        pad.rotation.x = -Math.PI / 2; pad.position.set((bb.min.x + bb.max.x) / 2, y + 0.4, (bb.min.z + bb.max.z) / 2); pad.renderOrder = 1;
        this.scene.add(pad);
      }
      const el = document.createElement('span'); el.className = 'lbl'; el.style.setProperty('--c', `var(${ROLES[n.role].token})`);
      el.innerHTML = '<i></i>'; el.append(n.label); this.layer.append(el); this.labelEls.set(n.id, el);
    }
    this.fitBox.setFromObject(this.scene);
    const fs = this.fitBox.getSize(new THREE.Vector3());
    this.u = Math.max(1, Math.max(fs.x, fs.z) / 550);
    this.center.copy(this.fitBox.getBoundingSphere(new THREE.Sphere()).center);
    if (opts.ground === 'sea') {
      // The sea: a seabed under the land, and water over it you can see through.
      const span = Math.max(fs.x, fs.z) + 400;
      const bed = new THREE.Mesh(new THREE.PlaneGeometry(span, span), new THREE.MeshStandardMaterial({ color: 0x6f7f86, roughness: 1 }));
      bed.rotation.x = -Math.PI / 2; bed.position.set(this.center.x, -7, this.center.z); bed.receiveShadow = true; this.scene.add(bed);
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(span, span), new THREE.MeshStandardMaterial({ color: 0x2f7fb0, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.55, depthWrite: false }));
      sea.rotation.x = -Math.PI / 2; sea.position.set(this.center.x, -1.2, this.center.z); sea.renderOrder = 2; this.scene.add(sea);
    }
    // The whole route, faint; the current step, bold; the packet and a ring where work happens.
    const pts: THREE.Vector3[] = [];
    for (const s of j.steps) { for (const id of [s.from, s.to]) { const p = this.ground(id); if (!pts.length || !pts[pts.length - 1]!.equals(p)) pts.push(p); } }
    this.route = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: 0x9e4316, dashSize: 6 * this.u, gapSize: 6 * this.u, transparent: true, opacity: 0.45 }));
    this.route.computeLineDistances(); this.scene.add(this.route);
    this.active = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xe0703a }));
    this.scene.add(this.active);
    this.packet = new THREE.Mesh(new THREE.SphereGeometry(7 * this.u, 24, 16), new THREE.MeshStandardMaterial({ color: 0xe0703a, emissive: 0xe0703a, emissiveIntensity: 0.6 }));
    this.scene.add(this.packet);
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(26 * this.u, 2.2 * this.u, 8, 48), new THREE.MeshBasicMaterial({ color: 0xe0703a }));
    this.ring.rotation.x = Math.PI / 2; this.scene.add(this.ring);
    // The key light's shadow covers the whole board.
    const r = this.fitBox.getBoundingSphere(new THREE.Sphere()).radius * 1.15, sc = this.sun.shadow.camera;
    sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 1; sc.far = r * 4; sc.updateProjectionMatrix();
    this.sun.position.copy(this.center).add(new THREE.Vector3(-0.45, 1, 0.6).normalize().multiplyScalar(r * 2)); this.sun.target.position.copy(this.center);
    // The room: a grid floor under everything, as in Archboard. It is left out of the fit, so the board keeps its size.
    this.grid = new THREE.GridHelper(2400 * this.u, 60, 0xffffff, 0xffffff);
    this.grid.position.set(this.center.x, (opts.ground === 'sea' ? -8 : -6.5) * this.u, this.center.z); this.scene.add(this.grid);
    this.paint();
    this.onBuilt();
    this.look();
    this.resize();
  }

  /** For boards that add to the picture once its things are in place (the network scene's links). */
  protected onBuilt() {}

  /** Where a thing stands, just above its floor: the ring and the route are drawn there. */
  protected ground(id: string) { const t = this.base.get(id)!; return new THREE.Vector3(t.x, t.y + 3 * this.u, t.z); }

  /** The path the packet takes between two things: in the air, from above one to above the other. */
  protected hop(from: string, to: string): Hop {
    const a = this.top.get(from)!.clone().setY(this.top.get(from)!.y + 10 * this.u), b = this.top.get(to)!.clone().setY(this.top.get(to)!.y + 10 * this.u);
    return { curve: new THREE.LineCurve3(a, b), line: [this.ground(from), this.ground(to)] };
  }

  private paint() {
    for (const [m, v] of this.themed) m.color.set(token(v));
    INK.color.set(token('--edge'));
    if (this.grid) {
      // The grid's own colours are white; the material tints them to the theme's line colour.
      const gm = this.grid.material as THREE.LineBasicMaterial;
      gm.color.set(token('--line')); gm.transparent = true; gm.opacity = 0.7;
    }
  }

  /** Put the camera where the view says: a front-top view from the side, or straight down; turned a quarter at a time. */
  private look() {
    const up = new THREE.Vector3(0, 1, 0), a = (this.turns * Math.PI) / 2;
    const dir = (this.flat ? new THREE.Vector3(0, 1, 0.0001) : new THREE.Vector3(0.32, 1.05, 1)).normalize().applyAxisAngle(up, a);
    this.camera.up.copy(this.flat ? new THREE.Vector3(0, 0, -1).applyAxisAngle(up, a) : up);
    this.camera.position.copy(this.center).add(dir.clone().multiplyScalar(3000 * this.u));
    this.camera.lookAt(this.center);
    this.camera.updateMatrixWorld();
    // The walls between the viewer and the room are hidden, so the room is always open to the viewer.
    const side = new THREE.Vector3(dir.x, 0, dir.z);
    for (const w of this.walls) { w.mesh.visible = this.flat || w.normal.dot(side) < 0; for (const o of w.on) o.visible = w.mesh.visible; }
    this.renderer.shadowMap.needsUpdate = true;
    this.host.dataset.boardView = this.flat ? 'flat' : '3d'; this.host.dataset.boardTurns = String(this.turns % 4);
    this.dirty = true;
  }

  setFlat(flat: boolean) {
    this.flat = flat; this.look(); this.resize();
    this.tools.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.view === 'flat') === flat)));
  }

  rotate() { this.turns += 1; this.look(); this.resize(); }

  private onKey = (e: KeyboardEvent) => {
    if (e.key.toLowerCase() !== 'r' || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return;
    this.rotate();
  };

  resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    if (!this.built && this.fitBox.isEmpty()) return;
    // Fit the board's projected box (with room for labels) into the canvas.
    const box = this.fitBox, corners: THREE.Vector3[] = [];
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y + 30 * this.u]) for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z));
    this.camera.updateMatrixWorld();
    const inv = this.camera.matrixWorldInverse, pts = corners.map((c) => c.clone().applyMatrix4(inv));
    const minX = Math.min(...pts.map((p) => p.x)), maxX = Math.max(...pts.map((p) => p.x)), minY = Math.min(...pts.map((p) => p.y)), maxY = Math.max(...pts.map((p) => p.y));
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, a = w / h, pad = 1.1;
    let hw = ((maxX - minX) / 2) * pad, hh = ((maxY - minY) / 2) * pad;
    if (hw / hh > a) hh = hw / a; else hw = hh * a;
    // Keep a strip at the top clear for the view buttons, so no label sits under them.
    const reserve = Math.min(0.3, (this.tools.offsetHeight + 12) / h);
    hh = hh / (1 - reserve); hw = Math.max(hw, hh * a); hh = hw / a;
    // The content is centred in the part of the frame below the strip.
    const ccy = cy + reserve * hh;
    this.camera.left = cx - hw; this.camera.right = cx + hw; this.camera.top = ccy + hh; this.camera.bottom = ccy - hh;
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  /** Show one step: its things lit, its line drawn, the packet on its way. */
  step(i: number) {
    this.when(() => {
      const s = this.j.steps[i]!;
      this.showHop(this.hop(s.from, s.to));
      this.lit(new Set([s.from, s.to]));
      this.ring.position.copy(this.ground(s.to));
    });
  }

  protected showHop(h: Hop) {
    this.hopNow = h;
    this.active.geometry.dispose();
    this.active.geometry = new THREE.BufferGeometry().setFromPoints(h.line);
    this.segStart = performance.now();
    this.dirty = true;
  }

  /** Light these things: their labels, and their pads glow brighter. */
  protected lit(on: Set<string>) {
    for (const [id, el] of this.labelEls) el.classList.toggle('sel', on.has(id));
    for (const [id, m] of this.pads) m.opacity = on.has(id) ? 0.7 : this.padOff;
    this.dirty = true;
  }

  private frame() {
    if (this.built && this.hopNow) {
      const t = REDUCE ? 1 : Math.min(1, (performance.now() - this.segStart) / 1200);
      this.packet.position.copy(this.hopNow.curve.getPointAt(t));
      if (!REDUCE && t >= 1) this.ring.scale.setScalar(1 + 0.12 * Math.sin((performance.now() - this.segStart) / 260));
      if ((t < 1 || !REDUCE) && this.packet.visible) this.dirty = true;
    }
    if (!this.dirty) return;
    this.dirty = false;
    this.renderer.render(this.scene, this.camera);
    if (!this.built) return;
    this.host.dataset.boardCalls = String(this.renderer.info.render.calls);
    const w = this.host.clientWidth, h = this.host.clientHeight, v = new THREE.Vector3();
    const place = (el: HTMLElement, p: THREE.Vector3, dy: number) => {
      v.copy(p).project(this.camera);
      el.style.left = `${((v.x + 1) / 2) * w}px`; el.style.top = `${((1 - v.y) / 2) * h + dy}px`;
    };
    for (const [id, el] of this.labelEls) { el.style.display = ''; el.classList.remove('below'); place(el, this.top.get(id)!, -12); }
    for (const { el, at, corners } of this.placeEls) {
      // A room's name sits at the floor corner nearest the viewer (lowest on the screen), whichever way the view is turned.
      const p = corners ? corners.reduce((m, c) => (c.clone().project(this.camera).y < m.clone().project(this.camera).y ? c : m)) : at;
      el.style.display = ''; place(el, p, 18);
    }
    // A label that would cover another is hidden: the step's own things first, then the places, then the rest.
    const order = [...[...this.labelEls.values()].filter((e) => e.classList.contains('sel')), ...this.placeEls.map((p) => p.el), ...[...this.labelEls.values()].filter((e) => !e.classList.contains('sel'))];
    const kept: DOMRect[] = [];
    const hits = (r: DOMRect) => kept.some((k) => r.left < k.right + 4 && r.right > k.left - 4 && r.top < k.bottom + 2 && r.bottom > k.top - 2);
    const idOf = new Map([...this.labelEls].map(([id, el]) => [el, id]));
    for (const el of order) {
      let r = el.getBoundingClientRect();
      if (hits(r) && el.classList.contains('sel')) {
        // The step's own label never disappears: it moves below its thing instead.
        const id = idOf.get(el)!;
        el.classList.add('below'); place(el, this.base.get(id)!, 12); r = el.getBoundingClientRect();
      }
      if (hits(r)) el.style.display = 'none'; else kept.push(r);
    }
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('ga-theme', this.onTheme);
    window.removeEventListener('keydown', this.onKey);
    this.observers.forEach((o) => o.disconnect());
    this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove(); this.layer.remove(); this.tools.remove();
  }
}

function roundRect(w: number, d: number, r: number): THREE.Shape {
  const s = new THREE.Shape(), x = -w / 2, y = -d / 2; r = Math.min(r, w / 2, d / 2);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
