// The journey board shows each step over a 3D map. Wave-shaped strokes mark wireless links,
// and packet arrows travel along the active route.
import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { boardNavigationHint, createBoardControls } from './board-navigation.ts';
import type { Journey, LinkMedium } from '../content/journeys.ts';
import type { PropKind, Room, Scenery } from '../content/props.ts';
import { ROLES } from '../content/roles.ts';
import { isLoaded, loadModels } from './assets.ts';
import { INK } from './models.ts';
import { armouredCableSample, buildProp, buildScenery, floorMaterial, modelsFor } from './props.ts';
import { addObjectLabelToggle, BoardInspection, type InspectionTarget } from './inspection.ts';
import { REDUCE, studioRoom } from './stage.ts';
import { PacketMarkers, radioWaveCurve, trafficLine } from './traffic.ts';

const token = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#cccccc';

export interface BoardOptions {
  /** A room at real size (centimetres) instead of plates. */
  room?: Room;
  scenery?: Scenery[];
  /** The plates are land in the sea. */
  ground?: 'sea';
}

/** The path and medium for the current step. */
export interface Hop {
  curve: THREE.Curve<THREE.Vector3>;
  kind?: LinkMedium;
  self?: boolean;
  reverse?: boolean;
}

// Representative dimensions for mixed-scale routes. These are teaching models.
const MAP_REFERENCE: Partial<Record<PropKind, { cm: number; size: string }>> = {
  ship: { cm: 10010, size: 'About 100 m long · Bow sheaves guide the recovery line' },
  mast: { cm: 3000, size: 'Example 30 m mast · Panel antennas near the top' },
  office: { cm: 2400, size: 'Example 24 m building' },
  exchange: { cm: 1600, size: 'Example 16 m exchange site' },
  datacentre: { cm: 4200, size: 'Example 42 m campus footprint' },
  landing: { cm: 2000, size: 'Example 20 m landing site' },
  repeater: { cm: 100, size: 'Example 1 m repeater assembly' },
  grapnel: { cm: 120, size: 'Example 1.2 m grapnel assembly' },
  'cable-drum': { cm: 160, size: 'Example 1.6 m cable reel' },
  'sea-cable': { cm: 3.4, size: '34 mm outer diameter · Jacket, steel, copper and fibre · Fibres enlarged' },
  break: { cm: 3.4, size: '34 mm outer diameter · Jacket, steel, copper and fibre · Fibres enlarged' },
};
const MILLIMETRE_PROPS = new Set<PropKind>([
  'keyboard', 'screen', 'camera', 'chip', 'soc', 'gpu', 'ram', 'flash', 'wifi-card', 'coil', 'rfid-tag',
]);

const ZONE_TOKENS = ['--zone-a', '--zone-b', '--zone-c', '--zone-d'] as const;
const PACKET_COUNT = 3;

/** Orthogonal 90-degree route along X and Z grid axes with smooth rounded corners (Archboard style). */
export function orthoCurve(a: THREE.Vector3, b: THREE.Vector3, yLift: number, radius: number): THREE.CurvePath<THREE.Vector3> {
  const dx = Math.abs(b.x - a.x), dz = Math.abs(b.z - a.z);
  const pts: THREE.Vector3[] = [a.clone()];
  const aUp = a.clone().setY(yLift), bUp = b.clone().setY(yLift);
  if (Math.abs(a.y - yLift) > 0.2) pts.push(aUp);
  if (dx > 1 && dz > 1) {
    const mx = (a.x + b.x) / 2;
    pts.push(new THREE.Vector3(mx, yLift, a.z), new THREE.Vector3(mx, yLift, b.z));
  }
  if (Math.abs(b.y - yLift) > 0.2) pts.push(bUp);
  pts.push(b.clone());
  return roundedPath(pts, radius);
}

/** Straight 3D runs joined by smooth quadratic corner fillets. */
export function roundedPath(points: THREE.Vector3[], r: number): THREE.CurvePath<THREE.Vector3> {
  const pts = points.filter((p, i) => !i || p.distanceTo(points[i - 1]!) > 0.05);
  const path = new THREE.CurvePath<THREE.Vector3>();
  if (pts.length < 2) { path.add(new THREE.LineCurve3(points[0]!.clone(), points[0]!.clone().add(new THREE.Vector3(0.01, 0, 0)))); return path; }
  let from = pts[0]!.clone();
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i]!, a = pts[i - 1]!, b = pts[i + 1]!;
    const ra = Math.min(r, p.distanceTo(a) * 0.45, p.distanceTo(b) * 0.45);
    const inP = p.clone().add(a.clone().sub(p).normalize().multiplyScalar(ra));
    const outP = p.clone().add(b.clone().sub(p).normalize().multiplyScalar(ra));
    if (from.distanceTo(inP) > 0.02) path.add(new THREE.LineCurve3(from, inP));
    path.add(new THREE.QuadraticBezierCurve3(inP, p.clone(), outP));
    from = outP;
  }
  const last = pts[pts.length - 1]!.clone();
  if (from.distanceTo(last) > 0.02) path.add(new THREE.LineCurve3(from, last));
  return path;
}

export class JourneyBoard {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -20000, 20000);
  readonly controls: OrbitControls;
  protected fitBox = new THREE.Box3();
  /** Board units per "packet size": 1 on a symbolic board, more in a room (centimetres). */
  protected u = 1;
  private grid!: THREE.GridHelper;
  private walls: { mesh: THREE.Object3D; normal: THREE.Vector3; on: THREE.Object3D[] }[] = [];
  private tools: HTMLElement;
  private hintEl: HTMLElement;
  private flat = false;
  private turns = 0;
  private sun: THREE.DirectionalLight;
  protected themed: [{ color: THREE.Color }, string][] = [];
  protected nodeMeshes = new Map<string, THREE.Object3D>();
  protected pads = new Map<string, THREE.MeshBasicMaterial>();
  protected padRings = new Map<string, THREE.LineLoop>();
  protected top = new Map<string, THREE.Vector3>();
  protected base = new Map<string, THREE.Vector3>();
  protected ports = new Map<string, THREE.Vector3[]>();
  protected air = new Map<string, THREE.Vector3>();
  protected labelEls = new Map<string, HTMLElement>();
  private placeEls: { el: HTMLElement; at: THREE.Vector3; corners?: THREE.Vector3[] }[] = [];
  private packets?: PacketMarkers;
  protected route = new THREE.Group();
  private activeLine?: ReturnType<typeof trafficLine>;
  private hopNow: Hop | null = null;
  private routeSamples: THREE.Vector3[] = [];
  private segStart = 0;
  private center = new THREE.Vector3();
  private inspection?: BoardInspection;
  private inspected?: InspectionTarget;
  private inspectionScene?: THREE.Scene;
  private overviewView?: { position: THREE.Vector3; target: THREE.Vector3; zoom: number; flat: boolean; turns: number; frustum: [number, number, number, number] };
  private detailBounds = new THREE.Box3();
  protected built = false;
  private get padOff() { return this.opts.room ? 0.14 : 0.24; }
  private queued: (() => void) | null = null;
  private disposed = false;

  private layer: HTMLElement;
  private raf = 0;
  private lastAnim = 0;
  private observers: { disconnect(): void }[] = [];
  private onTheme = () => { this.paint(); this.dirty = true; };
  dirty = true;

  constructor(protected host: HTMLElement, protected j: Journey, protected opts: BoardOptions = {}) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    const c = this.renderer.domElement;
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', `A map of "${j.title}": ${j.places.join(', ')}.`);
    host.prepend(c);
    // Interactive 3D perspective orbit, pan, and zoom for every room and scenario board.
    this.controls = createBoardControls(this.camera, c);
    this.controls.minZoom = 0.25;
    this.controls.maxZoom = 16;
    this.controls.minPolarAngle = 0.12;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.06;
    this.controls.addEventListener('change', () => {
      this.updateWalls();
      this.dirty = true;
    });
    this.layer = document.createElement('div'); this.layer.className = 'labels'; this.layer.setAttribute('aria-hidden', 'true'); host.append(this.layer);
    this.hintEl = document.createElement('p');
    this.hintEl.className = 'hint board-hint';
    this.hintEl.textContent = boardNavigationHint();
    host.append(this.hintEl);
    c.addEventListener('pointerdown', () => { this.hintEl.hidden = true; }, { once: true });
    // Archboard's view controls: 3D (45° isometric) or Flat (straight down), and Rotate view (quarter turn / R key).
    this.tools = document.createElement('div'); this.tools.className = 'board-tools';
    this.tools.innerHTML = '<div class="seg" role="group" aria-label="View"><button type="button" data-view="3d" aria-pressed="true">3D</button><button type="button" data-view="flat" aria-pressed="false">Flat</button></div>'
      + '<button class="btn" type="button" data-rotate aria-label="Rotate view">Rotate</button>';
    addObjectLabelToggle(host, this.tools, () => { this.dirty = true; });
    host.append(this.tools);
    this.tools.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button'); if (!b) return;
      if (b.dataset.view) this.setFlat(b.dataset.view === 'flat'); else if (b.hasAttribute('data-rotate')) this.rotate();
    });
    // Studio lighting with soft shadows.
    this.scene.environment = studioRoom(this.renderer);
    this.scene.environmentIntensity = 0.85;
    this.scene.add(new THREE.HemisphereLight(0xe4edf3, 0x3b362e, 0.58));
    this.sun = new THREE.DirectionalLight(0xfff4e6, 2.15); this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.6;
    this.scene.add(this.sun, this.sun.target);
    const rim = new THREE.DirectionalLight(0xb6d2e4, 0.72); rim.position.set(600, 400, -500); this.scene.add(rim);
    window.addEventListener('ga-theme', this.onTheme);
    window.addEventListener('keydown', this.onKey);
    const ro = new ResizeObserver(() => this.resize()); ro.observe(host); this.observers.push(ro);
    const loop = () => { this.frame(); this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
    const models = modelsFor(j.nodes.map((n) => n.prop), (opts.scenery ?? []).map((s) => s.kind));
    loadModels(models).then(() => {
      if (this.disposed) return;
      this.build();
      this.built = true;
      host.dataset.boardReady = 'true';
      (host as HTMLElement & { board?: JourneyBoard }).board = this;
      host.dataset.boardMissing = models.filter((m) => !isLoaded(m)).join(' ');
      host.dataset.boardThings = String(this.nodeMeshes.size);
      const q = this.queued; this.queued = null; q?.();
    });
  }

  protected when(fn: () => void) { if (this.built) fn(); else this.queued = fn; }

  private build() {
    const { j, opts } = this, room = opts.room;
    const mat = (v: string, rough = 0.86) => { const m = new THREE.MeshStandardMaterial({ roughness: rough }); this.themed.push([m, v]); return m; };
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, edges = true) => {
      const g = new THREE.BoxGeometry(w, h, d), mesh = new THREE.Mesh(g, m); mesh.position.set(x, y, z); mesh.receiveShadow = true;
      if (edges) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 25), INK));
      return mesh;
    };
    let deskTopY: number | undefined;
    if (room) {
      const w = room.x1 - room.x0, d = room.z1 - room.z0, cx = (room.x0 + room.x1) / 2, cz = (room.z0 + room.z1) / 2, t = 8;
      this.scene.add(box(w, 6, d, floorMaterial(room.floor, w, d), cx, -3, cz, true));
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xece8e0, roughness: 0.9 });
      for (const [nx, nz] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as const) {
        const along = nx === 0;
        const mesh = box(along ? w + 2 * t : t, room.wall, along ? t : d, wallMat, nx ? (nx < 0 ? room.x0 - t / 2 : room.x1 + t / 2) : cx, room.wall / 2 - 6, nz ? (nz < 0 ? room.z0 - t / 2 : room.z1 + t / 2) : cz, false);
        mesh.castShadow = true; this.scene.add(mesh); this.walls.push({ mesh, normal: new THREE.Vector3(nx, 0, nz), on: [] });
      }
      const el = document.createElement('span'); el.className = 'place-tag'; el.textContent = j.places[0]!; this.layer.append(el);
      this.placeEls.push({
        el, at: new THREE.Vector3(room.x0 + 10, 0, room.z1 - 10),
        corners: [[room.x0 + 10, room.z1 - 10], [room.x1 - 10, room.z1 - 10], [room.x0 + 10, room.z0 + 10], [room.x1 - 10, room.z0 + 10]].map(([x, z]) => new THREE.Vector3(x, 0, z)),
      });
      for (const s of opts.scenery ?? []) {
        const g = buildScenery(s.kind); g.position.set(s.x, 0, s.z); g.rotation.y = ((s.turn ?? 0) * Math.PI) / 2; this.scene.add(g);
        if (j.id === 'pan' && s.kind === 'desk' && g.children[0]?.children.length) {
          deskTopY = new THREE.Box3().setFromObject(g.children[0]).max.y;
        }
        if (s.kind === 'whiteboard' || s.kind === 'window') {
          const gap = (wl: (typeof this.walls)[number]) => (wl.normal.x ? Math.abs(s.x - (wl.normal.x < 0 ? room.x0 : room.x1)) : Math.abs(s.z - (wl.normal.z < 0 ? room.z0 : room.z1)));
          this.walls.reduce((m, wl) => (gap(wl) < gap(m) ? wl : m)).on.push(g);
        }
      }
    } else {
      // Archboard-style raised zone plates with crisp ink edges and soft tinted fills.
      const land = opts.ground === 'sea' ? new THREE.MeshStandardMaterial({ color: 0x99b17b, roughness: 0.92 }) : null;
      j.places.forEach((name, i) => {
        const ns = j.nodes.filter((n) => n.place === i);
        const x0 = Math.min(...ns.map((n) => n.x)) - 46, x1 = Math.max(...ns.map((n) => n.x)) + 46;
        const z0 = Math.min(...ns.map((n) => n.z)) - 50, z1 = Math.max(...ns.map((n) => n.z)) + 50;
        const zoneMat = land ?? mat(ZONE_TOKENS[i % ZONE_TOKENS.length]!, 0.88);
        const plate = box(x1 - x0, 7, z1 - z0, zoneMat, (x0 + x1) / 2, -3.5, (z0 + z1) / 2, true);
        plate.castShadow = true;
        this.scene.add(plate);
        const el = document.createElement('span'); el.className = 'place-tag'; el.textContent = name; this.layer.append(el);
        this.placeEls.push({
          el, at: new THREE.Vector3(x0 + 8, 0, z1 - 6),
          corners: [[x0 + 8, z1 - 6], [x1 - 8, z1 - 6], [x0 + 8, z0 + 6], [x1 - 8, z0 + 6]].map(([x, z]) => new THREE.Vector3(x, 0, z)),
        });
      });
    }
    const mixed = !room && j.nodes.some((n) => MAP_REFERENCE[n.prop]);
    const props = j.nodes.map((node) => {
      const built = buildProp(node.prop);
      const size = new THREE.Box3().setFromObject(built.group).getSize(new THREE.Vector3());
      const span = Math.max(size.x, size.y, size.z);
      const cm = MAP_REFERENCE[node.prop]?.cm ?? span * (MILLIMETRE_PROPS.has(node.prop) ? 0.1 : 1);
      return { node, built, span, cm };
    });
    const maxCm = Math.max(...props.map((p) => p.cm));
    const inspections: InspectionTarget[] = [];
    // Props standing on Archboard-style role-tinted pads with crisp edge rings.
    for (const { node: n, built: b, span, cm } of props) {
      const g = b.group;
      // Square-root compression preserves order. The floor leaves a pickable symbol at map scale.
      const displaySpan = mixed ? Math.max(15, 100 * Math.sqrt(cm / maxCm)) : b.board;
      const s = room ? 1 : displaySpan / span;
      const y = deskTopY ?? n.y ?? 0;
      g.scale.setScalar(s); g.rotation.y = ((n.turn ?? 0) * Math.PI) / 2; g.position.set(n.x, y, n.z);
      this.scene.add(g); g.updateMatrixWorld(true);
      this.nodeMeshes.set(n.id, g);
      const bb = new THREE.Box3().setFromObject(g);
      if (room || mixed) {
        const sampledCable = n.prop === 'sea-cable' || n.prop === 'break';
        const ref = MAP_REFERENCE[n.prop];
        inspections.push({
          id: n.id, label: n.label, object: g,
          size: ref?.size ?? (n.prop === 'phone' ? '146.7 mm long' : undefined),
          cmPerUnit: room || sampledCable ? 1 : cm / displaySpan,
          detail: sampledCable ? armouredCableSample() : undefined,
        });
        const antenna = g.getObjectByName('antenna-panel');
        if (antenna) {
          const detail = antenna.clone(true);
          antenna.matrixWorld.decompose(detail.position, detail.quaternion, detail.scale);
          inspections.push({ id: 'antenna-panel', label: 'Panel antenna', object: antenna, detail,
            size: 'About 2.4 m long', cmPerUnit: cm / displaySpan });
        }
      }
      this.top.set(n.id, new THREE.Vector3(n.x, bb.max.y, n.z));
      this.base.set(n.id, new THREE.Vector3(n.x, y, n.z));
      this.ports.set(n.id, b.ports.map((p) => g.localToWorld(p.clone())));
      this.air.set(n.id, g.localToWorld(b.air.clone()));
      if (y <= 100) {
        const pm = new THREE.MeshBasicMaterial({ transparent: true, opacity: this.padOff, depthWrite: false, toneMapped: false });
        this.themed.push([pm, ROLES[n.role].token]); this.pads.set(n.id, pm);
        const pw = bb.max.x - bb.min.x, pd = bb.max.z - bb.min.z;
        const m = room ? Math.min(4, Math.min(pw, pd) * 0.2) : Math.max(5, Math.min(pw, pd) * 0.14);
        const shape = roundRect(pw + m * 2, pd + m * 2, Math.min(pw, pd) * 0.18 + m);
        const pad = new THREE.Mesh(new THREE.ShapeGeometry(shape), pm);
        pad.rotation.x = -Math.PI / 2; pad.position.set((bb.min.x + bb.max.x) / 2, y + 0.45, (bb.min.z + bb.max.z) / 2); pad.renderOrder = 1;
        this.scene.add(pad);
        // Crisp Archboard outline around the pad, brighter when the node is active.
        const pts2 = shape.getSpacedPoints(36).map((p) => new THREE.Vector3(p.x, 0, -p.y));
        const loop = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts2), new THREE.LineBasicMaterial({ color: 0x1e1b17, transparent: true, opacity: 0.25 }));
        loop.position.set((bb.min.x + bb.max.x) / 2, y + 0.65, (bb.min.z + bb.max.z) / 2);
        this.scene.add(loop);
        this.padRings.set(n.id, loop);
      }
      const el = document.createElement('span'); el.className = 'lbl'; el.style.setProperty('--c', `var(${ROLES[n.role].token})`);
      el.innerHTML = '<i></i>'; el.append(n.label); this.layer.append(el); this.labelEls.set(n.id, el);
    }
    if (inspections.length) {
      this.inspection = new BoardInspection(this.host, this.tools, this.renderer.domElement, this.camera, inspections,
        room ? 'Room proportions · Select an object to zoom' : 'Map uses compressed sizes and distances',
        (target) => this.inspect(target));
      if (mixed) {
        this.inspectionScene = new THREE.Scene();
        this.inspectionScene.environment = this.scene.environment;
        this.inspectionScene.environmentIntensity = this.scene.environmentIntensity;
        this.inspectionScene.add(new THREE.HemisphereLight(0xe4edf3, 0x726b5c, 1.4));
        for (const at of [[-4, 7, 6], [5, 3, -3]] as const) {
          const light = new THREE.DirectionalLight(0xfff4e6, 1.6);
          light.position.set(at[0], at[1], at[2]);
          this.inspectionScene.add(light);
        }
      }
    }
    this.fitBox.setFromObject(this.scene);
    const fs = this.fitBox.getSize(new THREE.Vector3());
    this.u = Math.max(1, Math.max(fs.x, fs.z) / 550);
    this.center.copy(this.fitBox.getBoundingSphere(new THREE.Sphere()).center);
    if (opts.ground === 'sea') {
      const span = Math.max(fs.x, fs.z) + 460;
      const bed = new THREE.Mesh(new THREE.PlaneGeometry(span, span), new THREE.MeshStandardMaterial({ color: 0x697c85, roughness: 1 }));
      bed.rotation.x = -Math.PI / 2; bed.position.set(this.center.x, -8, this.center.z); bed.receiveShadow = true; this.scene.add(bed);
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(span, span), new THREE.MeshStandardMaterial({ color: 0x2b82b8, roughness: 0.14, metalness: 0.1, transparent: true, opacity: 0.52, depthWrite: false }));
      sea.rotation.x = -Math.PI / 2; sea.position.set(this.center.x, -1.5, this.center.z); sea.renderOrder = 2; this.scene.add(sea);
    }

    // Faint overview lines show the full trip behind the active hop.
    this.scene.add(this.route);
    if (!opts.room && j.steps.length) {
      const drawn = new Set<string>();
      for (const s of j.steps) {
        if (s.from === s.to) continue;
        const key = [s.from, s.to].sort().join('::');
        if (drawn.has(key)) continue;
        drawn.add(key);
        const h = this.hop(s.from, s.to, s.kind);
        const wireless = s.kind === 'radio' || s.kind === 'field';
        this.route.add(trafficLine(h.curve, wireless ? 0x5996b7 : 0xb47f60, {
          width: 1.35, opacity: 0.44,
        }));
      }
    }

    this.packets = new PacketMarkers(PACKET_COUNT, 0xe58b56);
    this.packets.visible = false;
    this.scene.add(this.packets);

    // Key light shadow bounds.
    const r = this.fitBox.getBoundingSphere(new THREE.Sphere()).radius * 1.18, sc = this.sun.shadow.camera;
    sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 1; sc.far = r * 4; sc.updateProjectionMatrix();
    this.sun.position.copy(this.center).add(new THREE.Vector3(-0.4, 1, 0.6).normalize().multiplyScalar(r * 2));
    this.sun.target.position.copy(this.center);

    // Archboard diagonal drafting grid aligned to world X/Z (renders at crisp 45° diagonals in isometric view).
    this.grid = new THREE.GridHelper(2800 * this.u, 72, 0xffffff, 0xffffff);
    this.grid.position.set(this.center.x, (opts.ground === 'sea' ? -8.5 : -7.4) * this.u, this.center.z);
    this.scene.add(this.grid);

    this.paint();
    this.onBuilt();
    this.look();
    this.resize();
  }

  protected onBuilt() {}

  protected ground(id: string) {
    const t = this.base.get(id)!;
    return new THREE.Vector3(t.x, t.y + 3 * this.u, t.z);
  }

  /** Compute the 3D path between two nodes: orthogonal grid-axis conduit for wired/bus/fibre, elevated arc for radio/field. */
  protected hop(from: string, to: string, kind: LinkMedium = 'bus'): Hop {
    if (from === to) {
      const c = this.top.get(from)!.clone().add(new THREE.Vector3(0, 10 * this.u, 0));
      return { curve: new THREE.LineCurve3(c, c.clone().add(new THREE.Vector3(0.01, 0, 0))), kind, self: true };
    }
    if (kind === 'radio' || kind === 'field') {
      const a = this.air.get(from) ?? this.top.get(from)!, b = this.air.get(to) ?? this.top.get(to)!;
      const mid = a.clone().add(b).multiplyScalar(0.5);
      mid.y = Math.max(a.y, b.y) + (kind === 'field' ? 22 : 38) * this.u;
      const curve = radioWaveCurve(new THREE.QuadraticBezierCurve3(a, mid, b));
      return { curve, kind };
    }
    const a = this.ground(from), b = this.ground(to);
    const liftY = Math.max(a.y, b.y) + 2.5 * this.u;
    const curve = orthoCurve(a, b, liftY, 14 * this.u);
    return { curve, kind };
  }

  private paint() {
    for (const [m, v] of this.themed) m.color.set(token(v));
    INK.color.set(token('--edge'));
    const edgeCol = new THREE.Color(token('--edge'));
    for (const loop of this.padRings.values()) (loop.material as THREE.LineBasicMaterial).color.copy(edgeCol);
    if (this.grid) {
      const gm = this.grid.material as THREE.LineBasicMaterial;
      gm.color.set(token('--grid')); gm.transparent = true; gm.opacity = 0.85;
    }
  }

  /** Hide the two room walls nearest the camera so orbiting 360° around a room always keeps the inside cutaway open. */
  private updateWalls() {
    if (!this.walls.length) return;
    const dir = this.camera.position.clone().sub(this.controls.target);
    const side = new THREE.Vector3(dir.x, 0, dir.z);
    for (const w of this.walls) {
      w.mesh.visible = this.flat || w.normal.dot(side) < 0;
      for (const o of w.on) o.visible = w.mesh.visible;
    }
  }

  private inspect(target: InspectionTarget | undefined) {
    if (!this.built || target === this.inspected) return;
    const camera = this.camera;
    if (!this.inspected && target) {
      this.overviewView = {
        position: camera.position.clone(), target: this.controls.target.clone(), zoom: camera.zoom,
        flat: this.flat, turns: this.turns,
        frustum: [camera.left, camera.right, camera.top, camera.bottom],
      };
    }
    this.inspected = target;
    this.inspection?.setTarget(target);
    if (!target && this.overviewView) {
      const saved = this.overviewView;
      this.overviewView = undefined;
      this.flat = saved.flat;
      this.turns = saved.turns;
      this.look();
      camera.position.copy(saved.position);
      this.controls.target.copy(saved.target);
      [camera.left, camera.right, camera.top, camera.bottom] = saved.frustum;
      camera.zoom = saved.zoom;
      this.controls.update();
      camera.updateProjectionMatrix();
      this.dirty = true;
      return;
    }
    if (!target) return;
    const object = target.detail ?? target.object;
    this.detailBounds.setFromObject(object);
    if (this.inspectionScene) {
      const previous = this.inspectionScene.getObjectByName('inspected-object');
      previous?.removeFromParent();
      const copy = object.clone(true);
      copy.name = 'inspected-object';
      this.inspectionScene.add(copy);
    }
    this.look();
    this.resize();
  }

  /** True 45-degree isometric camera (matching Archboard's Drafting look), or straight-down Flat view. */
  private look() {
    const up = new THREE.Vector3(0, 1, 0), a = (this.turns * Math.PI) / 2;
    const dir = (this.flat ? new THREE.Vector3(0, 1, 0.002) : new THREE.Vector3(1, 0.92, 1)).normalize().applyAxisAngle(up, a);
    this.camera.up.copy(up);
    this.camera.zoom = 1;
    const center = this.inspected ? this.detailBounds.getCenter(new THREE.Vector3()) : this.center;
    this.controls.target.copy(center);
    this.controls.minPolarAngle = this.flat ? 0 : 0.12;
    this.controls.enableRotate = !this.flat;
    this.camera.position.copy(center).addScaledVector(dir, 3000 * this.u);
    this.camera.lookAt(center);
    this.controls.update();
    this.camera.updateMatrixWorld();
    this.updateWalls();
    this.renderer.shadowMap.needsUpdate = true;
    this.tools.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((b) => {
      b.setAttribute('aria-pressed', String((b.dataset.view === 'flat') === this.flat));
    });
    this.host.dataset.boardView = this.flat ? 'flat' : '3d';
    this.host.dataset.boardTurns = String(this.turns % 4);
    this.dirty = true;
  }

  setFlat(flat: boolean) {
    this.flat = flat; this.look(); this.resize();
  }

  rotate() { this.turns += 1; this.look(); this.resize(); }

  private onKey = (e: KeyboardEvent) => {
    if (e.key.toLowerCase() !== 'r' || e.ctrlKey || e.metaKey || e.altKey || (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement)) return;
    this.rotate();
  };

  resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    if (!this.built && this.fitBox.isEmpty()) return;
    const box = this.inspected ? this.detailBounds : this.fitBox, corners: THREE.Vector3[] = [];
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y + (this.inspected ? 0 : 32 * this.u)]) for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z));
    this.camera.updateMatrixWorld();
    const inv = this.camera.matrixWorldInverse, pts = corners.map((c) => c.clone().applyMatrix4(inv));
    const minX = Math.min(...pts.map((p) => p.x)), maxX = Math.max(...pts.map((p) => p.x)), minY = Math.min(...pts.map((p) => p.y)), maxY = Math.max(...pts.map((p) => p.y));
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, a = w / h, pad = 1.09;
    let hw = ((maxX - minX) / 2) * pad, hh = ((maxY - minY) / 2) * pad;
    if (hw / hh > a) hh = hw / a; else hw = hh * a;
    const top = Math.min(h * 0.42, this.tools.offsetHeight + 16);
    const bottom = this.inspected ? Math.min(h * 0.2, this.inspection?.readoutHeight ?? 0) : 0;
    hh = hh / (1 - (top + bottom) / h); hw = Math.max(hw, hh * a); hh = hw / a;
    const ccy = cy + (top - bottom) / h * hh;
    this.camera.left = cx - hw; this.camera.right = cx + hw; this.camera.top = ccy + hh; this.camera.bottom = ccy - hh;
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  /** Show the current route and highlight the devices taking part. */
  step(i: number) {
    this.when(() => {
      const s = this.j.steps[i]!;
      this.showHop(this.hop(s.from, s.to, s.kind ?? 'bus'));
      this.lit(new Set([s.from, s.to]));
    });
  }

  protected clearTraffic() {
    this.hopNow = null;
    this.routeSamples = [];
    if (this.activeLine) {
      this.activeLine.removeFromParent();
      this.activeLine.geometry.dispose();
      this.activeLine.material.dispose();
      this.activeLine = undefined;
    }
    if (this.packets) this.packets.visible = false;
    this.dirty = true;
  }

  protected showHop(hop: Hop) {
    this.clearTraffic();
    if (hop.self || !this.packets) return;
    this.hopNow = hop;
    this.routeSamples = hop.curve.getSpacedPoints(16);
    const wireless = hop.kind === 'radio' || hop.kind === 'field';
    this.packets.wirelessFraction = wireless ? 1 : 0;
    const color = hop.kind === 'fibre' ? 0xd6aa36 : wireless ? 0x429fcd : 0xe58b56;
    this.activeLine = trafficLine(hop.curve, color, { width: 3.4, opacity: 1 });
    this.activeLine.renderOrder = 2;
    this.scene.add(this.activeLine);
    this.packets.material.uniforms.tint!.value.setHex(color);
    this.packets.visible = true;
    this.segStart = performance.now();
  }

  /** Highlight the devices taking part in the current step. */
  protected lit(on: Set<string>) {
    for (const [id, el] of this.labelEls) el.classList.toggle('sel', on.has(id));
    for (const [id, m] of this.pads) m.opacity = on.has(id) ? 0.72 : this.padOff;
    for (const [id, loop] of this.padRings) (loop.material as THREE.LineBasicMaterial).opacity = on.has(id) ? 0.92 : 0.22;
    this.dirty = true;
  }

  private frame() {
    if (document.hidden) return;
    if (this.built && this.controls.enableDamping) this.controls.update();
    const now = performance.now();
    if (!this.inspected && this.hopNow && this.packets && (this.dirty || (!REDUCE && now - this.lastAnim >= 32))) {
      this.lastAnim = now;
      const pixelsPerUnit = this.host.clientHeight * this.camera.zoom / (this.camera.top - this.camera.bottom);
      this.packets.follow(this.hopNow.curve, (now - this.segStart) / 2350, REDUCE, pixelsPerUnit, this.hopNow.reverse);
      this.dirty = true;
    }
    if (!this.dirty) return;
    this.dirty = false;
    const detail = this.inspected && this.inspectionScene;
    this.renderer.render(detail || this.scene, this.camera);
    if (!this.built) return;
    this.inspection?.updateRuler(this.host.clientWidth * this.camera.zoom /
      ((this.camera.right - this.camera.left) * (this.inspected?.cmPerUnit ?? 1)));
    this.layer.hidden = Boolean(this.inspected);
    if (this.inspected) return;
    this.host.dataset.boardCalls = String(this.renderer.info.render.calls);
    const w = this.host.clientWidth, h = this.host.clientHeight, v = new THREE.Vector3();
    const place = (el: HTMLElement, p: THREE.Vector3, dy: number, maxY = Infinity) => {
      v.copy(p).project(this.camera);
      el.style.left = `${((v.x + 1) / 2) * w}px`;
      el.style.top = `${Math.min(((1 - v.y) / 2) * h + dy, maxY)}px`;
    };
    const labels = this.host.dataset.objectLabels === 'hidden' ? [] : [...this.labelEls];
    for (const [id, el] of labels) { el.style.display = ''; el.classList.remove('below'); place(el, this.top.get(id)!, -12); }
    for (const { el, at, corners } of this.placeEls) {
      const p = corners ? corners.reduce((m, c) => (c.clone().project(this.camera).y < m.clone().project(this.camera).y ? c : m)) : at;
      el.style.display = '';
      place(el, p, 20, this.inspection ? h - this.inspection.readoutHeight : Infinity);
    }
    const names = labels.map(([, el]) => el);
    const order = [
      ...names.filter((e) => e.classList.contains('sel')),
      ...this.placeEls.map((p) => p.el),
      ...names.filter((e) => !e.classList.contains('sel')),
    ];
    const kept: DOMRect[] = [];
    const hits = (r: DOMRect) => kept.some((k) => r.left < k.right + 4 && r.right > k.left - 4 && r.top < k.bottom + 2 && r.bottom > k.top - 2);
    const idOf = new Map(labels.map(([id, el]) => [el, id]));
    // Read every label's box in one go, before any is hidden: reading after each write forced one page layout per
    // label on every frame. The labels are absolutely placed, so hiding one never moves another.
    const rects = order.map((el) => el.getBoundingClientRect());
    const boardRect = this.host.getBoundingClientRect();
    // Reserve the active path between devices so unrelated labels cannot cover traffic on a small map.
    const routeRects = this.routeSamples.slice(1, -1).map((p) => {
      v.copy(p).project(this.camera);
      return new DOMRect(boardRect.left + (v.x + 1) * w / 2 - 10, boardRect.top + (1 - v.y) * h / 2 - 10, 20, 20);
    });
    for (const [i, el] of order.entries()) {
      let r = rects[i]!;
      if (hits(r) && el.classList.contains('sel')) {
        const id = idOf.get(el)!;
        el.classList.add('below'); place(el, this.base.get(id)!, 14); r = el.getBoundingClientRect();
      }
      const coversTraffic = !el.classList.contains('sel') && routeRects.some((area) =>
        r.left < area.right && r.right > area.left && r.top < area.bottom && r.bottom > area.top);
      if (hits(r) || coversTraffic) el.style.display = 'none'; else kept.push(r);
    }
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('ga-theme', this.onTheme);
    window.removeEventListener('keydown', this.onKey);
    this.observers.forEach((o) => o.disconnect());
    this.controls.dispose();
    this.clearTraffic();
    this.packets?.dispose();
    this.route.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        (obj.material as THREE.Material).dispose();
      }
    });
    this.inspection?.dispose();
    this.inspectionScene?.clear();
    this.scene.clear();
    this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove(); this.layer.remove(); this.tools.remove(); this.hintEl.remove();
  }
}

function roundRect(w: number, d: number, r: number): THREE.Shape {
  const s = new THREE.Shape(), x = -w / 2, y = -d / 2; r = Math.min(r, w / 2, d / 2);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
