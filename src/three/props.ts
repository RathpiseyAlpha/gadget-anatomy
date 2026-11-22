// The things on the journey and network boards, drawn to look real (SPEC decision 20). Furniture comes from free-licence
// models (three/assets.ts); electronics, parts, buildings and the sea are built here from typical real sizes in
// centimetres (approximate, design/SOURCES.md), with PBR materials lit by the studio. Each thing's front faces +z and it
// stands on y = 0. No logos and no brand names on anything.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { PropKind, SceneryKind } from '../content/props.ts';
import { model, type ModelName } from './assets.ts';
import { buildDevice } from './models.ts';

export interface Built {
  group: THREE.Group;
  /** Where a label sits: the height of the top, in the thing's own units. */
  top: number;
  /** Where cables plug in (local). */
  ports: THREE.Vector3[];
  /** Where radio leaves (local): the aerial. */
  air: THREE.Vector3;
  /** On a symbolic board (journeys, outdoor scenes) the thing is scaled so its largest side is this many board units. */
  board: number;
}

// ---- materials and geometry, shared by every copy
const mats = new Map<string, THREE.MeshStandardMaterial>();
function mat(color: number, rough = 0.55, metal = 0, emissive = 0): THREE.MeshStandardMaterial {
  const k = `${color}/${rough}/${metal}/${emissive}`;
  let m = mats.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }); if (emissive) { m.emissive.set(emissive); m.emissiveIntensity = 1.4; } mats.set(k, m); }
  return m;
}
const C = {
  black: () => mat(0x1b1c1f, 0.5), dark: () => mat(0x2d3036, 0.5), grey: () => mat(0x80848b, 0.45), light: () => mat(0xd9dadc, 0.5),
  white: () => mat(0xefede8, 0.42), alu: () => mat(0xc4c7cb, 0.3, 0.85), steel: () => mat(0x50555c, 0.4, 0.75), glass: () => mat(0x0a0b0d, 0.12, 0.3),
  green: () => mat(0x1f5c3c, 0.6), gold: () => mat(0xd4a64a, 0.25, 1), copper: () => mat(0xc47a3c, 0.3, 0.95), silicon: () => mat(0x3a4250, 0.15, 0.8),
  led: () => mat(0x103a18, 0.4, 0, 0x37d060), ledBlue: () => mat(0x0c1c3a, 0.4, 0, 0x4a9cf0), ledAmber: () => mat(0x3a2408, 0.4, 0, 0xf0a030),
  concrete: () => mat(0xb9b4aa, 0.9), brick: () => mat(0x9a5a44, 0.85), sand: () => mat(0xd9c69a, 0.95), wood: () => mat(0xb48a5a, 0.7),
  cat6: () => mat(0x2f6fd6, 0.55), fibre: () => mat(0xe8c13a, 0.5), hull: () => mat(0x23344f, 0.6), red: () => mat(0x9c2b22, 0.6),
};

const geos = new Map<string, THREE.BufferGeometry>();
function rbox(w: number, h: number, d: number, r = 0): THREE.BufferGeometry {
  const k = `b${w},${h},${d},${r}`;
  let g = geos.get(k);
  if (!g) { const rr = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001); g = rr > 0.01 ? new RoundedBoxGeometry(w, h, d, 2, rr) : new THREE.BoxGeometry(w, h, d); geos.set(k, g); }
  return g;
}
function cylg(r1: number, r2: number, h: number, seg = 24): THREE.BufferGeometry {
  const k = `c${r1},${r2},${h},${seg}`;
  let g = geos.get(k);
  if (!g) { g = new THREE.CylinderGeometry(r1, r2, h, seg); geos.set(k, g); }
  return g;
}

// ---- screens and printed faces: canvas textures, drawn once
const texs = new Map<string, THREE.CanvasTexture>();
function tex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): THREE.CanvasTexture {
  let t = texs.get(key);
  if (!t) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d')!, w, h);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texs.set(key, t);
  }
  return t;
}
const screens = new Map<string, THREE.MeshStandardMaterial>();
/** A lit screen: dark glass that shows a picture. */
function screen(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  let m = screens.get(key);
  if (!m) { m = new THREE.MeshStandardMaterial({ color: 0x050505, emissive: 0xffffff, emissiveMap: tex(key, w, h, draw), emissiveIntensity: 0.85, roughness: 0.2, metalness: 0.1 }); screens.set(key, m); }
  return m;
}
const printed = new Map<string, THREE.MeshStandardMaterial>();
/** A printed or moulded face (keys, drive bays, windows): the picture is the surface's colour. */
function face(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, rough = 0.55, metal = 0) {
  let m = printed.get(key);
  if (!m) { m = new THREE.MeshStandardMaterial({ map: tex(key, w, h, draw), roughness: rough, metalness: metal }); printed.set(key, m); }
  return m;
}

const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); };

const DESKTOP = (g: CanvasRenderingContext2D, w: number, h: number) => {
  const sky = g.createLinearGradient(0, 0, w, h); sky.addColorStop(0, '#2c6aa8'); sky.addColorStop(1, '#3fa7a0'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  rr(g, w * 0.08, h * 0.1, w * 0.5, h * 0.58, 4, '#f4f4f2'); g.fillStyle = '#d8dde4'; g.fillRect(w * 0.08, h * 0.1, w * 0.5, h * 0.08);
  g.fillStyle = '#9aa6b4'; for (let i = 0; i < 6; i++) g.fillRect(w * 0.12, h * (0.24 + i * 0.07), w * (0.3 + (i % 3) * 0.05), h * 0.025);
  rr(g, w * 0.5, h * 0.3, w * 0.42, h * 0.5, 4, '#ffffff'); g.fillStyle = '#c7d7ea'; g.fillRect(w * 0.5, h * 0.3, w * 0.42, h * 0.07);
  g.fillStyle = '#e1e7ee'; for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) g.fillRect(w * (0.53 + c * 0.095), h * (0.42 + r * 0.065), w * 0.085, h * 0.05);
  g.fillStyle = 'rgba(20,24,30,0.85)'; g.fillRect(0, h * 0.92, w, h * 0.08);
};
const TVPIC = (g: CanvasRenderingContext2D, w: number, h: number) => {
  const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#7ec4f0'); sky.addColorStop(0.6, '#f3d9a8'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = '#4b6b52'; g.beginPath(); g.moveTo(0, h * 0.75); g.lineTo(w * 0.3, h * 0.45); g.lineTo(w * 0.55, h * 0.7); g.lineTo(w * 0.8, h * 0.4); g.lineTo(w, h * 0.65); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  g.fillStyle = '#2f4a38'; g.fillRect(0, h * 0.85, w, h * 0.15);
};
const KEYS = (cols: number, rows: number) => (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = '#16171a'; g.fillRect(0, 0, w, h);
  const kw = w / cols, kh = h / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const wide = r === rows - 1 && c > cols * 0.3 && c < cols * 0.65;
    if (wide && c > Math.ceil(cols * 0.3) + 0) continue;
    rr(g, c * kw + kw * 0.08, r * kh + kh * 0.1, wide ? kw * Math.round(cols * 0.35) : kw * 0.84, kh * 0.8, 2, '#2e3036');
  }
};
const RACKFRONT = (kind: 'server' | 'storage') => (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = '#16181b'; g.fillRect(0, 0, w, h);
  const units = 20, u = h / units;
  for (let k = 0; k < units; k++) {
    const y = k * u;
    if (k === 0 || k === units - 1) { g.fillStyle = '#202328'; g.fillRect(4, y + 2, w - 8, u - 4); continue; }
    g.fillStyle = '#2a2d33'; g.fillRect(6, y + 1.5, w - 12, u - 3);
    if (kind === 'storage') { for (let c = 0; c < 12; c++) { g.fillStyle = '#3a3e45'; g.fillRect(14 + c * ((w - 28) / 12), y + 3, (w - 28) / 12 - 3, u - 6); g.fillStyle = c % 5 ? '#2fd160' : '#f0a030'; g.fillRect(16 + c * ((w - 28) / 12), y + u - 6, 3, 2); } }
    else { for (let c = 0; c < 8; c++) { g.fillStyle = '#3a3e45'; g.fillRect(40 + c * ((w - 90) / 8), y + 3, (w - 90) / 8 - 3, u - 6); } g.fillStyle = '#2fd160'; g.fillRect(14, y + u / 2 - 2, 5, 4); g.fillStyle = '#4a9cf0'; g.fillRect(24, y + u / 2 - 2, 5, 4); g.fillStyle = '#555a62'; for (let v = 0; v < 6; v++) g.fillRect(w - 44 + v * 6, y + 4, 3, u - 8); }
  }
};
const PORTS = (n: number, rows: number) => (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = '#25272c'; g.fillRect(0, 0, w, h);
  const per = n / rows, pw = (w * 0.7) / per;
  for (let r = 0; r < rows; r++) for (let c = 0; c < per; c++) {
    const x = w * 0.06 + c * pw + Math.floor(c / 6) * 3, y = h * (0.15 + r * 0.42);
    g.fillStyle = '#08090a'; g.fillRect(x, y, pw * 0.8, h * 0.34); g.fillStyle = (c + r) % 3 ? '#2fd160' : '#f0a030'; g.fillRect(x + 1, y - 3, 3, 2);
  }
  g.fillStyle = '#4a9cf0'; g.fillRect(w * 0.9, h * 0.4, 6, 4);
};
const WINDOWS = (floors: number, cols: number, glass: string, wall: string) => (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = wall; g.fillRect(0, 0, w, h);
  const fh = h / floors, cw = w / cols;
  for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
    const grd = g.createLinearGradient(0, f * fh, 0, f * fh + fh); grd.addColorStop(0, glass); grd.addColorStop(1, '#1d2a38');
    g.fillStyle = grd; g.fillRect(c * cw + cw * 0.12, f * fh + fh * 0.2, cw * 0.76, fh * 0.6);
  }
};
const LOUVRE = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = '#c9ccd0'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 8) { g.fillStyle = '#b3b7bc'; g.fillRect(x, 0, 3, h); }
  g.fillStyle = '#7d848c'; g.fillRect(w * 0.08, h * 0.35, w * 0.05, h * 0.65);
};

// ---- the toolkit: boxes and cylinders standing on y (their bottom)
type V = [number, number, number];
function kit(g: THREE.Group) {
  const put = <T extends THREE.Object3D>(o: T, parent: THREE.Object3D = g) => { parent.add(o); return o; };
  return {
    box(w: number, h: number, d: number, m: THREE.Material, [x, y, z]: V, r = 0, parent: THREE.Object3D = g) {
      const mesh = new THREE.Mesh(rbox(w, h, d, r), m); mesh.position.set(x, y + h / 2, z); return put(mesh, parent);
    },
    cyl(r: number, h: number, m: THREE.Material, [x, y, z]: V, seg = 24, parent: THREE.Object3D = g, r2 = r) {
      const mesh = new THREE.Mesh(cylg(r, r2, h, seg), m); mesh.position.set(x, y + h / 2, z); return put(mesh, parent);
    },
    /** A flat picture facing +z (or up, with `up`). */
    plane(w: number, h: number, m: THREE.Material, [x, y, z]: V, up = false, parent: THREE.Object3D = g) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.position.set(x, y, z); if (up) mesh.rotation.x = -Math.PI / 2; return put(mesh, parent);
    },
    tube(pts: V[], r: number, m: THREE.Material, parent: THREE.Object3D = g, closed = false) {
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed, 'centripetal');
      return put(new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(16, pts.length * 8), r, 10, closed), m), parent);
    },
    sub([x, y, z]: V, ry = 0, rx = 0) { const s = new THREE.Group(); s.position.set(x, y, z); s.rotation.set(rx, ry, 0); g.add(s); return s; },
    model(name: ModelName, [x, y, z]: V, ry = 0) { const m = model(name); m.position.set(x, y, z); m.rotation.y = ry; return put(m); },
  };
}
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const topOf = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o).max.y;

/** Join a model's many small meshes into one mesh per material (thousands of draw calls become a few dozen). */
function bake(root: THREE.Object3D): THREE.Group {
  root.updateMatrixWorld(true);
  const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>(), out = new THREE.Group();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !o.visible) return;
    if (Array.isArray(m.material)) { const c = m.clone(); c.applyMatrix4(m.matrixWorld); out.add(c); return; }
    let geo = m.geometry.clone().applyMatrix4(m.matrixWorld);
    if (geo.index) geo = geo.toNonIndexed();
    const n = geo.attributes.position!.count, keep = new THREE.BufferGeometry();
    keep.setAttribute('position', geo.attributes.position!);
    keep.setAttribute('normal', geo.attributes.normal ?? new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    keep.setAttribute('uv', geo.attributes.uv ?? new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    if (!geo.attributes.normal) keep.computeVertexNormals();
    const list = byMat.get(m.material) ?? []; list.push(keep); byMat.set(m.material, list);
  });
  for (const [mat, list] of byMat) { const merged = mergeGeometries(list, false); if (merged) out.add(new THREE.Mesh(merged, mat)); }
  return out;
}

/** One of the shelf's own devices, put together, at its real size in centimetres (: its longest side). */
function device(id: 'legion' | 'iphone', size: number, flat: boolean, board: number, faceUp = false): Built {
  const g = new THREE.Group(), m = buildDevice(id).object;
  if (flat) m.rotation.x = faceUp ? Math.PI / 2 : -Math.PI / 2;
  const holder = new THREE.Group(); holder.add(m);
  const inner = bake(holder); g.add(inner);
  let box = new THREE.Box3().setFromObject(inner), d = box.getSize(new THREE.Vector3());
  inner.scale.setScalar(size / Math.max(d.x, d.z, flat ? 0 : d.y));
  box = new THREE.Box3().setFromObject(inner); const c = box.getCenter(new THREE.Vector3());
  inner.position.set(-c.x, -box.min.y, -c.z);
  box = new THREE.Box3().setFromObject(g); d = box.getSize(new THREE.Vector3());
  return { group: g, top: d.y, ports: [v(box.max.x, d.y * 0.2, 0)], air: v(0, d.y, box.min.z * 0.6), board };
}

// ---- the things
type Builder = () => Built;

/** A monitor on its stand, keyboard and mouse, standing on a desk top at height 0 (local). */
function workstation(g: THREE.Group, y: number) {
  const k = kit(g);
  k.box(22, 1.4, 17, C.dark(), [0, y, -12], 3);
  k.box(4.5, 14, 3, C.dark(), [0, y + 1.4, -16], 1);
  const panel = k.sub([0, y + 9, -14], 0, -0.08);
  k.box(55, 33, 2.2, C.black(), [0, 0, 0], 0.8, panel);
  k.plane(53, 30.2, screen('desktop', 320, 180, DESKTOP), [0, 17.4, 1.12], false, panel);
  k.box(44, 1.8, 14, C.dark(), [0, y, 9], 0.6);
  k.plane(42, 12.5, face('keys', 256, 80, KEYS(18, 6)), [0, y + 1.85, 9], true);
  k.box(6, 3, 10, C.dark(), [32, y, 9], 2.5);
}

const PROPS: Record<PropKind, Builder> = {
  pc() {
    // A lab PC station: a wooden table, a mid-tower PC beside its leg, a 24-inch monitor, keyboard, mouse, a school chair.
    const g = new THREE.Group(), k = kit(g);
    const table = k.model('table', [0, 0, 0]);
    const y = table.children.length ? topOf(table) : 76;
    if (!table.children.length) k.box(113, 76, 70, C.wood(), [0, 0, 0], 1);
    workstation(g, y);
    k.box(20, 44, 42, C.black(), [44, 0, -6], 1.2);
    k.box(18, 40, 0.6, C.dark(), [44, 2, 15.1]);
    k.plane(1.6, 1.6, C.ledBlue(), [49, 38, 15.5]);
    k.model('school-chair', [0, 0, 56], Math.PI);
    return { group: g, top: y + 44, ports: [v(40, 26, -27.5)], air: v(0, y + 40, -14), board: 62 };
  },
  laptop() {
    // The gaming laptop from the shelf (PC Anatomy's Legion 5, MIT, SPEC decision 15), open, scaled to about 36 cm wide.
    return device('legion', 36, false, 42);
  },
  phone() {
    // The iPhone 13 Pro from the shelf, lying on its back, screen up (14.67 cm long, Apple's figure).
    return device('iphone', 14.67, true, 40, true);
  },
  tv() {
    // A 55-inch television on two feet.
    const g = new THREE.Group(), k = kit(g);
    for (const x of [-48, 48]) k.box(4, 6, 22, C.dark(), [x, 0, 0], 1);
    k.box(123, 71, 2.8, C.black(), [0, 6, -2], 0.6);
    k.plane(121, 68.5, screen('tv', 320, 180, TVPIC), [0, 41.5, -0.58]);
    return { group: g, top: 77, ports: [v(-30, 20, -3.5)], air: v(40, 70, -3), board: 56 };
  },
  printer() {
    const g = new THREE.Group(), k = kit(g);
    k.box(42, 22, 36, C.light(), [0, 0, 0], 1.5);
    k.box(42, 3, 30, C.white(), [0, 22, -2], 1.2);
    k.box(30, 1, 14, C.grey(), [0, 9, 18], 0.4);
    k.box(24, 0.4, 20, C.white(), [0, 23.5, -2]);
    k.plane(7, 4, screen('lcd', 64, 40, (c, w, h) => { c.fillStyle = '#2b6cb0'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.fillRect(6, 8, w - 12, 5); c.fillRect(6, 20, w * 0.5, 5); }), [12, 20, 18.05]);
    return { group: g, top: 25, ports: [v(-14, 6, -18.2)], air: v(0, 24, 0), board: 38 };
  },
  router() {
    // A home Wi-Fi router: black case, four aerials, lights on the front, network ports at the back.
    const g = new THREE.Group(), k = kit(g);
    k.box(26, 4, 17, C.black(), [0, 0, 0], 1.6);
    for (let i = 0; i < 6; i++) k.box(1.2, 0.5, 0.4, i < 4 ? C.led() : C.ledBlue(), [-7 + i * 2.8, 1.6, 8.5]);
    for (const [x, t] of [[-11, -0.12], [-4, -0.04], [4, 0.04], [11, 0.12]] as const) { const a = k.sub([x, 3, -7], 0, -0.18); a.rotation.z = t; k.cyl(0.7, 16, C.black(), [0, 0, 0], 12, a, 0.9); }
    k.plane(22, 2.4, face('rports', 192, 24, PORTS(5, 1)), [0, 2, -8.55]).rotation.y = Math.PI;
    return { group: g, top: 19, ports: [-8, -4, 0, 4].map((x) => v(x, 2, -8.6)), air: v(0, 18, -8), board: 36 };
  },
  ont() {
    // The provider's fibre box on the wall: a white box with lights; the yellow fibre comes in from below.
    const g = new THREE.Group(), k = kit(g);
    k.box(16, 20, 4, C.white(), [0, 0, 0], 1);
    for (let i = 0; i < 4; i++) k.plane(1, 0.6, C.led(), [-4.5 + i * 3, 15, 2.05]);
    k.tube([[3, 0, 0], [3, -6, 1], [5, -20, 2]], 0.3, C.fibre());
    return { group: g, top: 20, ports: [v(-3, 0, 0)], air: v(0, 20, 0), board: 26 };
  },
  'net-cabinet'() {
    // A wall-mounted network cabinet, its door open: a patch panel the room's cables end on, short patch cords, the switch.
    const g = new THREE.Group(), k = kit(g), W = 60, H = 50, D = 45;
    for (const x of [-W / 2 + 0.6, W / 2 - 0.6]) k.box(1.2, H, D, C.dark(), [x, 0, 0]);
    k.box(W, 1.2, D, C.dark(), [0, 0, 0]); k.box(W, 1.2, D, C.dark(), [0, H - 1.2, 0]); k.box(W, H, 1.2, C.dark(), [0, 0, -D / 2 + 0.6]);
    for (const x of [-24.1, 24.1]) k.box(1.6, H - 4, 1.2, C.steel(), [x, 2, D / 2 - 8]);
    const panel = (y: number, key: string, n: number) => { k.box(48.3, 4.4, 4, C.dark(), [0, y, D / 2 - 10]); k.plane(46, 4.2, face(key, 384, 36, PORTS(n, 2)), [0, y + 2.2, D / 2 - 7.95]); };
    panel(36, 'patch', 24); panel(22, 'switch', 24);
    for (let i = 0; i < 8; i++) { const x = -19 + i * 2.6; k.tube([[x, 37, D / 2 - 7.5], [x + 0.5, 31, D / 2 - 3], [x + 1, 27, D / 2 - 7.5]], 0.32, C.cat6()); }
    k.box(48, 4.4, 30, C.steel(), [0, 22, D / 2 - 40]);
    return { group: g, top: H, ports: Array.from({ length: 12 }, (_, i) => v(-22 + i * 4, 0, -6)), air: v(0, H, 0), board: 38 };
  },
  'core-router'() {
    // A provider's big router: a tall chassis of line cards in an open two-post rack, cables on the front.
    const g = new THREE.Group(), k = kit(g);
    for (const x of [-27, 27]) k.box(4, 120, 6, C.steel(), [x, 0, 0]);
    k.box(48, 62, 45, C.dark(), [0, 30, -12], 0.8);
    for (let i = 0; i < 8; i++) { k.box(4.8, 50, 1, C.grey(), [-19.6 + i * 5.6, 36, 10.8], 0.3); k.plane(1, 1, i % 3 ? C.led() : C.ledAmber(), [-19.6 + i * 5.6, 82, 11.4]); }
    k.box(48, 8, 45, C.black(), [0, 92, -12], 0.5);
    for (let i = 0; i < 6; i++) k.tube([[-16 + i * 6, 60, 11.6], [-16 + i * 6, 40, 16], [-30 + i * 2, 4, 14]], 0.5, i % 2 ? C.fibre() : C.cat6());
    return { group: g, top: 120, ports: [v(-20, 4, 10), v(20, 4, 10), v(0, 4, 10)], air: v(0, 120, 0), board: 46 };
  },
  rack() {
    // A 42U server cabinet (about 60 × 200 × 100 cm), front open on rows of servers with their status lights.
    const g = new THREE.Group(), k = kit(g);
    k.box(60, 200, 100, C.black(), [0, 0, 0], 1);
    k.plane(52, 188, face('rack', 256, 900, RACKFRONT('server'), 0.5, 0.3), [0, 100, 50.1]);
    for (const x of [-28, 28]) k.box(2, 196, 1, C.steel(), [x, 2, 50.2]);
    return { group: g, top: 200, ports: [v(-15, 200, -30), v(15, 200, -30), v(0, 200, 0)], air: v(0, 200, 0), board: 62 };
  },
  storage() {
    // A storage cabinet: shelves of drives (each with its light), the same size of cabinet.
    const g = new THREE.Group(), k = kit(g);
    k.box(60, 200, 100, C.black(), [0, 0, 0], 1);
    k.plane(52, 188, face('store', 256, 900, RACKFRONT('storage'), 0.5, 0.3), [0, 100, 50.1]);
    return { group: g, top: 200, ports: [v(-15, 200, -30), v(15, 200, -30)], air: v(0, 200, 0), board: 62 };
  },
  'tower-server'() {
    // A floor-standing server: a tall black tower with a cage of drive bays at the front.
    const g = new THREE.Group(), k = kit(g);
    k.box(22, 46, 64, C.black(), [0, 0, 0], 1);
    k.plane(18, 22, face('bays', 128, 160, (c, w, h) => { c.fillStyle = '#1e2024'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { c.fillStyle = '#383c43'; c.fillRect(6, 6 + i * 19, w - 12, 15); c.fillStyle = '#2fd160'; c.fillRect(w - 18, 11 + i * 19, 4, 3); } }), [0, 30, 32.05]);
    k.plane(1.4, 1.4, C.ledBlue(), [7, 43, 32.1]);
    return { group: g, top: 46, ports: [v(-5, 30, -32.2), v(5, 30, -32.2)], air: v(0, 46, 0), board: 40 };
  },
  earbuds() {
    // A charging case, lid open, two earbuds in it.
    const g = new THREE.Group(), k = kit(g);
    k.box(6.2, 2.6, 4.8, C.white(), [0, 0, 0], 1.2);
    const lid = k.sub([0, 2.6, -2.4], 0, -1.9); k.box(6.2, 1.2, 4.8, C.white(), [0, 0, 2.4], 1.2, lid);
    for (const x of [-1.5, 1.5]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 12), C.white()); b.position.set(x, 2.9, 0.4); g.add(b); k.cyl(0.38, 1.8, C.white(), [x, 1.6, 0.4], 10); }
    return { group: g, top: 7, ports: [v(0, 0.5, 2.4)], air: v(0, 3.5, 0), board: 22 };
  },
  watch() {
    // A smartwatch lying flat, its strap open on both sides.
    const g = new THREE.Group(), k = kit(g);
    k.box(4.1, 1.1, 4.6, C.dark(), [0, 0.3, 0], 1);
    k.plane(3.5, 4, screen('watch', 64, 72, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.strokeStyle = '#37d060'; c.lineWidth = 5; c.beginPath(); c.arc(w / 2, h / 2, 22, -1.2, 3.4); c.stroke(); c.fillStyle = '#fff'; c.fillRect(20, 30, 24, 8); }), [0, 1.42, 0], true);
    for (const s of [-1, 1]) k.box(2.2, 0.3, 8, C.black(), [0, 0, s * 6.2], 0.12);
    return { group: g, top: 1.5, ports: [v(0, 0.5, 0)], air: v(0, 1.4, 0), board: 22 };
  },
  speaker() {
    // A small Bluetooth speaker: a fabric cylinder standing up, buttons on the top.
    const g = new THREE.Group(), k = kit(g);
    k.cyl(4.2, 18, mat(0x3d4652, 0.95), [0, 0, 0], 32);
    k.cyl(4.25, 1.2, C.dark(), [0, 18, 0], 32); k.cyl(4.25, 1.2, C.dark(), [0, 0, 0], 32);
    for (let i = 0; i < 3; i++) k.cyl(0.6, 0.3, C.grey(), [-1.6 + i * 1.6, 19.2, 0.4], 12);
    return { group: g, top: 19.5, ports: [v(0, 2, 4.2)], air: v(0, 19, 0), board: 26 };
  },
  'card-reader'() {
    // A shop's card reader on the counter: keypad, small screen, the contactless mark where you tap.
    const g = new THREE.Group(), k = kit(g);
    const body = k.sub([0, 0, 0], 0, -0.22);
    k.box(8, 3.5, 17, C.dark(), [0, 0, 0], 1.2, body);
    k.plane(6.6, 5.2, screen('pos', 96, 76, (c, w, h) => { c.fillStyle = '#f2f5f7'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1c7ed6'; c.lineWidth = 4; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(w * 0.38, h / 2, 10 + i * 9, -0.8, 0.8); c.stroke(); } }), [0, 3.52, -4.5], true, body);
    k.plane(6.4, 7, face('keypad', 96, 104, (c, w, h) => { c.fillStyle = '#26282d'; c.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) rr(c, 8 + q * 28, 6 + r * 25, 22, 19, 4, r === 3 && q !== 1 ? (q ? '#2f9e44' : '#e03131') : '#cfd3d8'); }), [0, 3.52, 3.4], true, body);
    return { group: g, top: 6, ports: [v(0, 1, -8.6)], air: v(0, 5, -4), board: 40 };
  },
  'rfid-reader'() {
    // A library's self-service desk reader: a flat pad you put books on, and a small screen behind it.
    const g = new THREE.Group(), k = kit(g);
    k.box(42, 3, 32, C.light(), [0, 0, 4], 1.4);
    k.plane(30, 22, face('rfpad', 128, 96, (c, w, h) => { c.fillStyle = '#e9ecef'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1c7ed6'; c.lineWidth = 3; c.strokeRect(10, 10, w - 20, h - 20); c.beginPath(); c.arc(w / 2, h / 2, 14, 0, 6.3); c.stroke(); }), [0, 3.02, 4], true);
    const s = k.sub([0, 3, -13], 0, -0.35); k.box(26, 18, 1.6, C.dark(), [0, 0, 0], 0.8, s); k.plane(24, 15.5, screen('libscr', 128, 84, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#2b8a3e'; c.fillRect(10, 12, w - 20, 14); c.fillStyle = '#ced4da'; for (let i = 0; i < 3; i++) c.fillRect(10, 36 + i * 13, w - 40, 6); }), [0, 9, 0.82], false, s);
    return { group: g, top: 20, ports: [v(0, 2, -12)], air: v(0, 4, 4), board: 40 };
  },
  'test-gear'() {
    // Fibre test equipment on a bench: a rugged case with a screen showing the echo of a test pulse.
    const g = new THREE.Group(), k = kit(g);
    k.box(32, 12, 22, mat(0x404853, 0.7), [0, 0, 0], 2);
    k.box(34, 3, 24, mat(0xe0a42a, 0.7), [0, 0, 0], 1.4);
    const s = k.sub([0, 12, -2], 0, -0.6); k.box(24, 15, 1.6, C.dark(), [0, 0, 0], 0.8, s);
    k.plane(22, 13, screen('otdr', 160, 96, (c, w, h) => { c.fillStyle = '#0b1220'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1f3350'; for (let x = 0; x < w; x += 20) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } c.strokeStyle = '#f5d33a'; c.lineWidth = 2; c.beginPath(); c.moveTo(4, 18); c.lineTo(100, 40); c.lineTo(104, 14); c.lineTo(108, 86); c.lineTo(w, 88); c.stroke(); }), [0, 7.5, 0.82], false, s);
    k.tube([[14, 4, 11], [22, 2, 18], [30, 0.5, 22]], 0.35, C.fibre());
    return { group: g, top: 26, ports: [v(16, 4, 11)], air: v(0, 20, 0), board: 34 };
  },
  // ---- parts inside devices (sizes in millimetres; they are only drawn on symbolic boards)
  keyboard() {
    const g = new THREE.Group(), k = kit(g);
    k.box(280, 4, 110, C.dark(), [0, 0, 0], 2);
    k.plane(272, 104, face('pkeys', 384, 150, KEYS(15, 6)), [0, 4.05, 0], true);
    k.box(30, 0.6, 50, mat(0xc98d2a, 0.5), [60, 0, 75]);
    return { group: g, top: 5, ports: [v(60, 0.5, 100)], air: v(0, 4, 0), board: 54 };
  },
  screen() {
    // A laptop's display panel standing up, its cable along the bottom.
    const g = new THREE.Group(), k = kit(g);
    const p = k.sub([0, 6, 0], 0, -0.12);
    k.box(340, 210, 4, C.black(), [0, 0, 0], 2, p);
    k.plane(326, 196, screen('desktop', 320, 180, DESKTOP), [0, 105, 2.05], false, p);
    k.box(80, 6, 24, C.dark(), [0, 0, -6], 2);
    k.box(30, 1, 60, mat(0xc98d2a, 0.5), [100, 0, -40]);
    return { group: g, top: 220, ports: [v(100, 0.5, -70)], air: v(0, 210, 0), board: 44 };
  },
  camera() {
    // A camera module: a square block with its lens, and a ribbon cable.
    const g = new THREE.Group(), k = kit(g);
    k.box(12, 6, 12, C.dark(), [0, 0, 0], 0.8);
    k.cyl(4.2, 3, C.black(), [0, 6, 0], 32); k.cyl(3, 0.2, C.glass(), [0, 9, 0], 32);
    k.box(5, 0.3, 16, mat(0xc98d2a, 0.5), [0, 0.5, 14]);
    return { group: g, top: 9.2, ports: [v(0, 0.5, 22)], air: v(0, 9, 0), board: 38 };
  },
  chip() {
    // A small chip (a black package with pins) on a piece of circuit board.
    const g = new THREE.Group(), k = kit(g);
    k.box(22, 1.2, 22, C.green(), [0, 0, 0]);
    k.box(10, 1.2, 10, C.black(), [0, 1.2, 0], 0.2);
    for (let i = 0; i < 6; i++) for (const [x, z, w, d] of [[-5.4, -3.6 + i * 1.45, 1.2, 0.6], [5.4, -3.6 + i * 1.45, 1.2, 0.6], [-3.6 + i * 1.45, -5.4, 0.6, 1.2], [-3.6 + i * 1.45, 5.4, 0.6, 1.2]] as const) k.box(w, 0.3, d, C.gold(), [x, 1.2, z]);
    k.cyl(0.6, 0.05, C.grey(), [-3.3, 2.4, -3.3], 12);
    return { group: g, top: 2.5, ports: [v(0, 0.6, 11)], air: v(0, 2.4, 0), board: 40 };
  },
  soc() {
    // A processor: a shiny silicon die on its green package, tiny capacitors around it.
    const g = new THREE.Group(), k = kit(g);
    k.box(24, 1.4, 24, mat(0x2b5a3a, 0.5), [0, 0, 0], 0.3);
    k.box(12, 0.8, 13, C.silicon(), [0, 1.4, 0], 0.15);
    for (let i = 0; i < 10; i++) k.box(1, 0.6, 0.5, mat(0xb08a5a, 0.4, 0.4), [-9 + (i % 5) * 4.4, 1.4, i < 5 ? -10 : 10]);
    return { group: g, top: 2.3, ports: [v(0, 0.7, 12)], air: v(0, 2.2, 0), board: 42 };
  },
  gpu() {
    // A graphics chip with its memory chips around it on the board.
    const g = new THREE.Group(), k = kit(g);
    k.box(40, 1.2, 30, C.green(), [0, 0, 0]);
    k.box(18, 1.2, 18, mat(0x2b5a3a, 0.5), [0, 1.2, 0], 0.3); k.box(10, 0.7, 10, C.silicon(), [0, 2.4, 0], 0.15);
    for (const [x, z] of [[-15, -8], [-15, 8], [15, -8], [15, 8]] as const) k.box(7, 1.1, 9, C.black(), [x, 1.2, z], 0.2);
    return { group: g, top: 3.2, ports: [v(0, 0.6, 15)], air: v(0, 3, 0), board: 46 };
  },
  ram() {
    // A laptop memory stick (SO-DIMM, about 70 × 30 mm): chips, a label, gold contacts along one edge.
    const g = new THREE.Group(), k = kit(g);
    k.box(69.6, 1, 30, C.green(), [0, 0, 0]);
    for (let i = 0; i < 4; i++) k.box(11, 1.1, 9, C.black(), [-24 + i * 16, 1, -4], 0.2);
    k.box(66, 0.05, 3.2, C.gold(), [0, 1, 13.4]);
    k.box(44, 0.06, 6, C.white(), [0, 2.1, -4]);
    return { group: g, top: 2.2, ports: [v(0, 0.5, 15)], air: v(0, 2, 0), board: 58 };
  },
  flash() {
    // A storage chip (flash memory) on its board, with a small controller beside it.
    const g = new THREE.Group(), k = kit(g);
    k.box(30, 1, 22, C.green(), [0, 0, 0]);
    k.box(14, 1.4, 16, mat(0x2a2b2e, 0.35, 0.2), [-5, 1, 0], 0.3);
    k.box(7, 1, 7, C.black(), [9, 1, -3], 0.2);
    return { group: g, top: 2.5, ports: [v(0, 0.5, 11)], air: v(0, 2.4, 0), board: 40 };
  },
  'wifi-card'() {
    // An M.2 Wi-Fi card (22 × 30 mm): a metal shield over the chips, two aerial connectors with thin cables.
    const g = new THREE.Group(), k = kit(g);
    k.box(22, 0.8, 30, mat(0x1d4f7a, 0.55), [0, 0, 0]);
    k.box(16, 1.4, 14, C.alu(), [0, 0.8, 2], 0.3);
    k.box(18, 0.05, 3, C.gold(), [0, 0.8, 13.6]);
    for (const x of [-6, 6]) { k.cyl(1, 1, C.gold(), [x, 0.8, -10], 16); k.tube([[x, 1.8, -10], [x * 1.4, 3, -16], [x * 2.6, 1.2, -26]], 0.5, C.black()); }
    return { group: g, top: 3, ports: [v(0, 0.4, 15)], air: v(0, 3, -16), board: 44 };
  },
  coil() {
    // A flat aerial for NFC or RFID: copper wound in a rectangle, on a black ferrite sheet.
    const g = new THREE.Group(), k = kit(g);
    k.box(42, 0.6, 32, mat(0x2a2a2a, 0.8), [0, 0, 0], 0.5);
    k.box(40, 0.2, 30, mat(0xc78b2a, 0.5), [0, 0.6, 0]);
    for (let t = 0; t < 6; t++) {
      const hw = 17 - t * 1.6, hd = 12.5 - t * 1.6, y = 0.9;
      k.tube([[-hw, y, -hd], [hw, y, -hd], [hw, y, hd], [-hw, y, hd]], 0.35, C.copper(), g, true);
    }
    return { group: g, top: 1.4, ports: [v(0, 0.8, 16)], air: v(0, 1.2, 0), board: 46 };
  },
  'rfid-tag'() {
    // A library book with its RFID tag: a paper-thin aerial and a tiny chip, stuck on the cover.
    const g = new THREE.Group(), k = kit(g);
    k.box(150, 30, 220, mat(0x2f5d8a, 0.7), [0, 0, 0], 3);
    k.box(140, 27, 212, mat(0xf4efe2, 0.9), [4, 1.5, 0]);
    k.plane(96, 40, face('inlay', 256, 108, (c, w, h) => { c.fillStyle = '#f7f7f4'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a8aeb5'; c.lineWidth = 5; c.beginPath(); for (let x = 12; x < w - 12; x += 16) { c.moveTo(x, 18); c.lineTo(x, h - 18); c.lineTo(x + 8, h - 18); c.lineTo(x + 8, 18); } c.stroke(); c.fillStyle = '#222'; c.fillRect(w / 2 - 6, h / 2 - 6, 12, 12); }, 0.4, 0.3), [0, 30.1, 30], true);
    return { group: g, top: 31, ports: [v(0, 15, 110)], air: v(0, 30, 30), board: 46 };
  },
  // ---- buildings (sizes approximate; only drawn on symbolic boards)
  mast() {
    // A phone mast: a steel lattice tower, three panel aerials at the top, an equipment cabinet at its foot.
    const g = new THREE.Group(), k = kit(g), H = 300;
    const legs: V[] = [[-22, 0, -22], [22, 0, -22], [22, 0, 22], [-22, 0, 22]];
    const at = (p: V, y: number): V => [p[0] * (1 - (0.7 * y) / H), y, p[2] * (1 - (0.7 * y) / H)];
    for (const p of legs) k.tube([at(p, 0), at(p, H)], 1.6, C.steel());
    for (let y = 0; y < H; y += 50) for (let i = 0; i < 4; i++) { const a = legs[i]!, b = legs[(i + 1) % 4]!; k.tube([at(a, y), at(b, y + 50)], 0.8, C.steel()); }
    for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3, s = k.sub([Math.sin(a) * 12, H - 50, Math.cos(a) * 12], a); k.box(12, 45, 5, C.white(), [0, 0, 0], 1.5, s); }
    k.box(40, 50, 30, mat(0xd8d6cf, 0.7), [50, 0, 10], 1.5);
    return { group: g, top: H, ports: [v(50, 10, 26)], air: v(0, H - 25, 0), board: 86 };
  },
  office() {
    // An office building: four floors of windows, a flat roof with its machines.
    const g = new THREE.Group(), k = kit(g);
    k.box(70, 60, 44, C.concrete(), [0, 0, 0], 0.5);
    k.plane(66, 56, face('offwin', 256, 200, WINDOWS(4, 8, '#8fb8d8', '#bdb8ae')), [0, 30, 22.05]);
    const side = k.plane(40, 56, face('offwin2', 160, 200, WINDOWS(4, 5, '#8fb8d8', '#bdb8ae')), [35.05, 30, 0]); side.rotation.y = Math.PI / 2;
    k.box(14, 6, 10, C.grey(), [-18, 60, -8], 0.5); k.box(10, 4, 8, C.grey(), [10, 60, 6], 0.5);
    k.box(16, 10, 6, C.dark(), [0, 0, 25], 0.5);
    return { group: g, top: 66, ports: [v(30, 4, 22.5), v(-30, 4, 22.5)], air: v(0, 66, 0), board: 72 };
  },
  exchange() {
    // A provider's exchange: a low brick building with few windows, aerials and a dish on the roof.
    const g = new THREE.Group(), k = kit(g);
    k.box(60, 30, 40, C.brick(), [0, 0, 0], 0.4);
    k.plane(56, 26, face('exwin', 256, 120, WINDOWS(2, 6, '#7d95a8', '#9a5a44')), [0, 15, 20.05]);
    k.box(62, 2, 42, C.concrete(), [0, 30, 0], 0.4);
    for (const x of [-20, -10]) k.cyl(0.8, 22, C.steel(), [x, 32, -10], 8);
    const dish = new THREE.Mesh(new THREE.SphereGeometry(7, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.6), C.white()); dish.position.set(16, 40, 4); dish.rotation.x = -1.1; g.add(dish); k.cyl(0.8, 8, C.steel(), [16, 32, 4], 8);
    return { group: g, top: 54, ports: [v(30, 4, 0), v(-30, 4, 0), v(0, 4, 20.5)], air: v(-15, 54, -10), board: 66 };
  },
  datacentre() {
    // A data centre: a long windowless building of metal cladding, cooling units in a row on the roof.
    const g = new THREE.Group(), k = kit(g);
    k.box(100, 24, 56, mat(0xc9ccd0, 0.6, 0.2), [0, 0, 0], 0.4);
    k.plane(98, 23, face('louvre', 320, 76, LOUVRE, 0.6, 0.2), [0, 12, 28.05]);
    for (let i = 0; i < 4; i++) k.model('aircon', [-33 + i * 22, 24, -6]);
    k.box(30, 14, 12, C.white(), [-35, 0, 40], 0.6);
    return { group: g, top: 40, ports: [v(-50, 4, 0), v(50, 4, 0), v(0, 4, 28.5)], air: v(0, 30, 0), board: 80 };
  },
  landing() {
    // A cable landing station: a plain building near the beach, and the manhole where the sea cable comes ashore.
    const g = new THREE.Group(), k = kit(g);
    k.box(80, 1, 50, C.sand(), [0, 0, 0], 0.3);
    k.box(34, 16, 24, C.white(), [-16, 1, -6], 0.4);
    k.plane(30, 12, face('lswin', 160, 64, WINDOWS(1, 4, '#8fb8d8', '#efede8')), [-16, 9, 6.05]);
    k.box(10, 1.2, 10, C.concrete(), [22, 1, 8], 0.3);
    return { group: g, top: 18, ports: [v(22, 2, 8), v(-16, 2, 6)], air: v(-16, 18, 0), board: 64 };
  },
  // ---- the sea
  ship() {
    // A cable ship: a dark hull, the white bridge at the front, a big round sheave at the bow to lift the cable.
    const g = new THREE.Group(), k = kit(g);
    const hull = new THREE.Shape(); hull.moveTo(-50, -9); hull.lineTo(40, -9); hull.quadraticCurveTo(58, -6, 60, 0); hull.quadraticCurveTo(58, 6, 40, 9); hull.lineTo(-50, 9); hull.lineTo(-50, -9);
    const hg = new THREE.ExtrudeGeometry(hull, { depth: 10, bevelEnabled: false }); hg.rotateX(-Math.PI / 2);
    const h = new THREE.Mesh(hg, C.hull()); h.position.y = 0; g.add(h);
    const deck = new THREE.Mesh(new THREE.ExtrudeGeometry(hull, { depth: 0.6, bevelEnabled: false }).rotateX(-Math.PI / 2), C.red()); deck.position.y = 10; g.add(deck);
    k.box(22, 14, 16, C.white(), [28, 10, 0], 1); k.box(18, 4, 15, C.white(), [28, 24, 0], 0.8);
    k.cyl(7, 3, C.dark(), [-20, 10.6, 0], 28); k.cyl(7, 3, C.dark(), [-2, 10.6, 0], 28);
    const sheave = new THREE.Mesh(new THREE.TorusGeometry(4.5, 1.2, 10, 24), C.steel()); sheave.position.set(60, 13, 0); g.add(sheave);
    k.box(4, 12, 1, C.steel(), [-46, 10, -6]); k.box(4, 12, 1, C.steel(), [-46, 10, 6]); k.box(4, 1, 13, C.steel(), [-46, 22, 0]);
    return { group: g, top: 28, ports: [v(60, 6, 0), v(-50, 6, 0)], air: v(28, 28, 0), board: 74 };
  },
  'sea-cable'() {
    // A piece of undersea cable on the sand, its cut end showing the layers: plastic, steel wires, copper, the glass threads.
    const g = new THREE.Group(), k = kit(g);
    k.box(100, 1, 40, C.sand(), [0, 0, 0], 0.3);
    k.tube([[-48, 4, 8], [-10, 4, -4], [30, 4, 6], [40, 4, 4]], 3, C.black());
    const end = k.sub([40, 4, 4], Math.PI / 2 + 0.1, 0);
    const ring = (r: number, m: THREE.Material, l: number) => { const c = new THREE.Mesh(cylg(r, r, l, 28), m); c.rotation.x = Math.PI / 2; c.position.z = l / 2; end.add(c); };
    ring(2.6, C.steel(), 1.5); ring(1.6, C.copper(), 3); ring(0.8, C.fibre(), 4.5);
    return { group: g, top: 8, ports: [v(-48, 4, 8), v(44, 4, 4)], air: v(0, 6, 0), board: 52 };
  },
  repeater() {
    // An undersea repeater: a long pressure-proof steel housing, the cable entering at both ends.
    const g = new THREE.Group(), k = kit(g);
    k.box(110, 1, 34, C.sand(), [0, 0, 0], 0.3);
    const r = new THREE.Mesh(cylg(6, 6, 52, 28), mat(0x6b7178, 0.35, 0.8)); r.rotation.z = Math.PI / 2; r.position.set(0, 7, 0); g.add(r);
    for (const s of [-1, 1]) { const c = new THREE.Mesh(cylg(2, 6, 10, 20), mat(0x6b7178, 0.35, 0.8)); c.rotation.z = (-s * Math.PI) / 2; c.position.set(s * 31, 7, 0); g.add(c); k.tube([[s * 36, 7, 0], [s * 46, 3, 2], [s * 54, 3, 0]], 2, C.black()); }
    return { group: g, top: 13, ports: [v(-54, 3, 0), v(54, 3, 0)], air: v(0, 13, 0), board: 54 };
  },
  grapnel() {
    // A grapnel: a heavy steel hook with curved prongs, on a line from the ship.
    const g = new THREE.Group(), k = kit(g);
    k.box(60, 1, 40, C.sand(), [0, 0, 0], 0.3);
    k.cyl(1.6, 26, C.steel(), [0, 6, 0], 12);
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, p = new THREE.Mesh(new THREE.TorusGeometry(6, 1.2, 8, 16, Math.PI * 0.8), C.steel()); p.position.set(Math.sin(a) * 6, 10, Math.cos(a) * 6); p.rotation.set(0, a - Math.PI / 2, Math.PI * 1.05); g.add(p); }
    k.tube([[0, 32, 0], [4, 44, -3], [12, 56, -8]], 0.6, mat(0xc9a86a, 0.8));
    return { group: g, top: 56, ports: [v(12, 56, -8)], air: v(0, 32, 0), board: 40 };
  },
  'cable-drum'() {
    // Spare cable on a big drum.
    const g = new THREE.Group(), k = kit(g);
    const s = k.sub([0, 22, 0], 0, 0); s.rotation.z = Math.PI / 2;
    for (const x of [-14, 14]) { const f = new THREE.Mesh(cylg(22, 22, 2.4, 40), C.wood()); f.position.y = x; s.add(f); }
    const core = new THREE.Mesh(cylg(17, 17, 26, 40), C.black()); s.add(core);
    for (let i = 0; i < 8; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(17.5, 1.6, 8, 40), C.black()); t.rotation.x = Math.PI / 2; t.position.y = -11 + i * 3.1; s.add(t); }
    return { group: g, top: 44, ports: [v(0, 4, 18)], air: v(0, 44, 0), board: 44 };
  },
  break() {
    // The break: two cable ends torn apart on the seabed, the glass threads showing.
    const g = new THREE.Group(), k = kit(g);
    k.box(90, 1, 40, C.sand(), [0, 0, 0], 0.3);
    k.tube([[-42, 4, 6], [-20, 4, -2], [-6, 4.5, 0]], 3, C.black());
    k.tube([[6, 4.5, 3], [22, 4, 6], [42, 4, -4]], 3, C.black());
    for (let i = 0; i < 5; i++) { k.tube([[-5, 4.5, -0.6 + i * 0.3], [-2, 5 + i * 0.4, -1 + i * 0.5]], 0.25, C.fibre()); k.tube([[5, 4.5, 2.4 + i * 0.3], [2, 5.2 + i * 0.3, 2 + i * 0.6]], 0.25, C.fibre()); }
    return { group: g, top: 9, ports: [v(-42, 4, 6), v(42, 4, -4)], air: v(0, 6, 0), board: 48 };
  },
};

/** Build one thing. Every mesh casts and takes shadows. */
export function buildProp(kind: PropKind): Built {
  const b = PROPS[kind]();
  b.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; } });
  return b;
}

/** Furniture (centimetres). */
export function buildScenery(kind: SceneryKind): THREE.Group {
  const g = new THREE.Group(), k = kit(g);
  switch (kind) {
    case 'desk': k.model('table', [0, 0, 0]); k.model('school-chair', [0, 0, 50], Math.PI); break;
    case 'chair': k.model('school-chair', [0, 0, 0], Math.PI); break;
    case 'side-table': k.model('side-table', [0, 0, 0]); break;
    case 'coffee-table': k.model('coffee-table', [0, 0, 0]); break;
    case 'sofa': k.model('sofa', [0, 0, 0]); break;
    case 'tv-cabinet': k.model('tv-cabinet', [0, 0, 0]); break;
    case 'teacher-desk': k.model('office-desk', [0, 0, 0]); break;
    case 'projector-screen': k.model('projector-screen', [0, 0, 0]); break;
    case 'plant': k.model('plant', [0, 0, 0]); break;
    case 'whiteboard':
      k.box(180, 100, 2, mat(0xf7f8f8, 0.25), [0, 90, 1], 0.6);
      for (const [w, h, y] of [[184, 3, 88.5], [184, 3, 190]] as const) k.box(w, h, 3, C.alu(), [0, y, 1.5]);
      k.box(60, 2, 6, C.alu(), [0, 88, 4]);
      break;
    case 'shelf': {
      // An open bookshelf: back, sides, five boards, books standing on four of them.
      k.box(80, 180, 2, C.wood(), [0, 0, -14]);
      for (const x of [-39, 39]) k.box(2, 180, 30, C.wood(), [x, 0, 0]);
      for (let s = 0; s < 5; s++) k.box(76, 2, 28, C.wood(), [0, s * 43 + (s === 4 ? -6 : 0), 0]);
      const cols = [0xa83232, 0x2f5d8a, 0x3a7d44, 0xd9a43a, 0x5b4a8a, 0x2b2b2b];
      for (let s = 0; s < 4; s++) for (let i = 0; i < 9; i++) k.box(6.5, 22 + ((i * 7) % 6), 20, mat(cols[(i + s) % cols.length]!, 0.8), [-32 + i * 8, 2 + s * 43, 0]);
      break;
    }
    case 'window': {
      k.box(120, 110, 4, C.white(), [0, 90, 0], 0.4);
      k.plane(112, 102, new THREE.MeshStandardMaterial({ color: 0xbfdcf0, emissive: 0x9fc6e6, emissiveIntensity: 0.35, roughness: 0.05, metalness: 0.2 }), [0, 145, 2.1]);
      k.box(2, 102, 1, C.white(), [0, 94, 2.2]);
      break;
    }
  }
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}

/** The free-licence model files a board needs for these things. */
export function modelsFor(props: Iterable<PropKind>, scenery: Iterable<SceneryKind>): ModelName[] {
  const out = new Set<ModelName>();
  for (const p of props) { if (p === 'pc') { out.add('table'); out.add('school-chair'); } if (p === 'datacentre') out.add('aircon'); }
  const S: Partial<Record<SceneryKind, ModelName[]>> = { desk: ['table', 'school-chair'], chair: ['school-chair'], 'side-table': ['side-table'], 'coffee-table': ['coffee-table'], sofa: ['sofa'], 'tv-cabinet': ['tv-cabinet'], 'teacher-desk': ['office-desk'], 'projector-screen': ['projector-screen'], plant: ['plant'] };
  for (const s of scenery) for (const m of S[s] ?? []) out.add(m);
  return [...out];
}

/** A room's floor texture. */
export function floorMaterial(kind: 'tiles' | 'wood', w: number, d: number): THREE.MeshStandardMaterial {
  const t = tex(`floor-${kind}`, 256, 256, (c, W, H) => {
    if (kind === 'tiles') { c.fillStyle = '#d4d2cc'; c.fillRect(0, 0, W, H); c.strokeStyle = '#bdbab2'; c.lineWidth = 3; c.strokeRect(0, 0, W, H); c.fillStyle = 'rgba(0,0,0,0.03)'; c.fillRect(0, 0, W / 2, H / 2); c.fillRect(W / 2, H / 2, W / 2, H / 2); }
    else { for (let i = 0; i < 8; i++) { c.fillStyle = ['#b08356', '#a97b4f', '#b98c5d', '#a3764b'][i % 4]!; c.fillRect(0, i * (H / 8), W, H / 8); c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(0, i * (H / 8), W, 2); c.fillRect(((i * 97) % W), i * (H / 8), 2, H / 8); } }
  }).clone();
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / (kind === 'tiles' ? 60 : 160), d / (kind === 'tiles' ? 60 : 160)); t.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map: t, roughness: kind === 'tiles' ? 0.6 : 0.55 });
}
