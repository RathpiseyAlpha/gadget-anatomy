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
function mat(color: number, rough = 0.55, metal = 0, emissive = 0, emissiveIntensity = 1.4): THREE.MeshStandardMaterial {
  const k = `${color}/${rough}/${metal}/${emissive}/${emissiveIntensity}`;
  let m = mats.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
    if (emissive) { m.emissive.set(emissive); m.emissiveIntensity = emissiveIntensity; }
    mats.set(k, m);
  }
  return m;
}
const C = {
  black: () => mat(0x1b1d21, 0.48, 0.08),
  dark: () => mat(0x2c3037, 0.5, 0.1),
  slate: () => mat(0x3f4550, 0.5, 0.15),
  grey: () => mat(0x838890, 0.45, 0.2),
  light: () => mat(0xdedcd7, 0.48),
  white: () => mat(0xf2efe9, 0.42),
  alu: () => mat(0xc7cbd0, 0.28, 0.86),
  steel: () => mat(0x5a6068, 0.36, 0.78),
  chrome: () => mat(0xdce2e8, 0.18, 0.94),
  glass: () => mat(0x0c1118, 0.1, 0.35),
  tintGlass: () => {
    const k = 'tint-glass';
    let m = mats.get(k);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color: 0x16202b, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.42 });
      mats.set(k, m);
    }
    return m;
  },
  green: () => mat(0x1d5d3b, 0.58, 0.08),
  pcbDark: () => mat(0x153a28, 0.52, 0.12),
  gold: () => mat(0xd8aa48, 0.24, 0.96),
  copper: () => mat(0xc6783a, 0.28, 0.94),
  silicon: () => mat(0x3b485b, 0.14, 0.85),
  kapton: () => mat(0xc78928, 0.42, 0.15),
  led: () => mat(0x12421d, 0.35, 0, 0x3be068, 1.5),
  ledBlue: () => mat(0x0d2244, 0.35, 0, 0x4aa8ff, 1.5),
  ledCyan: () => mat(0x0b3544, 0.35, 0, 0x36d6f5, 1.4),
  ledAmber: () => mat(0x422608, 0.35, 0, 0xf5a631, 1.5),
  ledRed: () => mat(0x4a1010, 0.35, 0, 0xf0483e, 1.4),
  concrete: () => mat(0xbeb8ae, 0.88),
  brick: () => mat(0x9d5b44, 0.84),
  sand: () => mat(0xdac79c, 0.94),
  rock: () => mat(0x6d6962, 0.92),
  wood: () => mat(0xb48a5a, 0.68),
  cat6: () => mat(0x2f6fd6, 0.5),
  fibre: () => mat(0xf0c638, 0.42, 0.05, 0xe8b824, 0.35),
  hull: () => mat(0x213552, 0.52, 0.12),
  red: () => mat(0xa83226, 0.55),
  yellow: () => mat(0xe3ad2b, 0.5),
  waterEdge: () => mat(0x3a94bd, 0.2, 0.15),
};

const geos = new Map<string, THREE.BufferGeometry>();
function rbox(w: number, h: number, d: number, r = 0): THREE.BufferGeometry {
  const k = `b${w},${h},${d},${r}`;
  let g = geos.get(k);
  if (!g) {
    const rr = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
    g = rr > 0.01 ? new RoundedBoxGeometry(w, h, d, 2, rr) : new THREE.BoxGeometry(w, h, d);
    geos.set(k, g);
  }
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
function screen(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  let m = screens.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: 0x050505, emissive: 0xffffff, emissiveMap: tex(key, w, h, draw), emissiveIntensity: 0.9, roughness: 0.18, metalness: 0.1 });
    screens.set(key, m);
  }
  return m;
}
const printed = new Map<string, THREE.MeshStandardMaterial>();
function face(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, rough = 0.55, metal = 0) {
  let m = printed.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ map: tex(key, w, h, draw), roughness: rough, metalness: metal });
    printed.set(key, m);
  }
  return m;
}

const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) => {
  g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill();
};

const DESKTOP = (g: CanvasRenderingContext2D, w: number, h: number) => {
  const sky = g.createLinearGradient(0, 0, w, h); sky.addColorStop(0, '#225992'); sky.addColorStop(1, '#31968f');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  rr(g, w * 0.06, h * 0.08, w * 0.54, h * 0.64, 5, '#f6f5f1');
  g.fillStyle = '#dde2e8'; g.fillRect(w * 0.06, h * 0.08, w * 0.54, h * 0.09);
  for (const [i, col] of ['#e05a4f', '#eab543', '#49b562'].entries()) { g.fillStyle = col; g.beginPath(); g.arc(w * (0.095 + i * 0.028), h * 0.125, 3, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#1e1b17'; g.font = 'bold 28px monospace'; g.fillText('A', w * 0.11, h * 0.34);
  g.fillStyle = '#3c8a47'; g.fillRect(w * 0.17, h * 0.22, 3, 24);
  g.fillStyle = '#9aa6b4';
  for (let i = 0; i < 4; i++) g.fillRect(w * 0.11, h * (0.42 + i * 0.065), w * (0.34 + (i % 2) * 0.08), h * 0.024);
  rr(g, w * 0.52, h * 0.26, w * 0.42, h * 0.54, 5, '#ffffff');
  g.fillStyle = '#c5d7eb'; g.fillRect(w * 0.52, h * 0.26, w * 0.42, h * 0.08);
  g.fillStyle = '#e1e7ee';
  for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) g.fillRect(w * (0.55 + c * 0.095), h * (0.39 + r * 0.07), w * 0.082, h * 0.05);
  g.fillStyle = 'rgba(18,22,28,0.88)'; g.fillRect(0, h * 0.91, w, h * 0.09);
  for (let i = 0; i < 5; i++) rr(g, w * (0.36 + i * 0.058), h * 0.928, w * 0.04, h * 0.055, 3, i === 0 ? '#b3da92' : '#7b8b9e');
};
const TVPIC = (g: CanvasRenderingContext2D, w: number, h: number) => {
  const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#59a6e8'); sky.addColorStop(0.55, '#f4d299'); sky.addColorStop(1, '#e89d6b');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(w * 0.72, h * 0.28, h * 0.11, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#4e6c5a'; g.beginPath(); g.moveTo(0, h * 0.76); g.lineTo(w * 0.26, h * 0.44); g.lineTo(w * 0.52, h * 0.68); g.lineTo(w * 0.78, h * 0.38); g.lineTo(w, h * 0.64); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  g.fillStyle = '#2a4538'; g.beginPath(); g.moveTo(0, h * 0.84); g.lineTo(w * 0.4, h * 0.68); g.lineTo(w * 0.7, h * 0.78); g.lineTo(w, h * 0.66); g.lineTo(w, h); g.lineTo(0, h); g.fill();
};
const KEYS = (cols: number, rows: number, highlightA = false) => (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = '#15171b'; g.fillRect(0, 0, w, h);
  const kw = w / cols, kh = h / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const wide = r === rows - 1 && c > cols * 0.3 && c < cols * 0.65;
    if (wide && c > Math.ceil(cols * 0.3)) continue;
    const isA = highlightA && r === 3 && c === 1;
    rr(g, c * kw + kw * 0.08, r * kh + kh * 0.1, wide ? kw * Math.round(cols * 0.35) : kw * 0.84, kh * 0.8, 2, isA ? '#b3da92' : '#2e323a');
    if (isA) { g.fillStyle = '#1e1b17'; g.font = `bold ${Math.round(kh * 0.55)}px monospace`; g.fillText('A', c * kw + kw * 0.28, r * kh + kh * 0.68); }
  }
};
const RACKFRONT = (kind: 'server' | 'storage') => (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = '#14171b'; g.fillRect(0, 0, w, h);
  const units = 20, u = h / units;
  for (let k = 0; k < units; k++) {
    const y = k * u;
    if (k === 0 || k === units - 1) { g.fillStyle = '#20242a'; g.fillRect(4, y + 2, w - 8, u - 4); continue; }
    g.fillStyle = '#282c33'; g.fillRect(6, y + 1.5, w - 12, u - 3);
    if (kind === 'storage') {
      for (let c = 0; c < 12; c++) {
        const bx = 14 + c * ((w - 28) / 12);
        g.fillStyle = '#383d46'; g.fillRect(bx, y + 3, (w - 28) / 12 - 3, u - 6);
        g.fillStyle = c % 5 ? '#35de68' : '#f5a631'; g.fillRect(bx + 2, y + u - 6, 3, 2);
      }
    } else {
      for (let c = 0; c < 8; c++) g.fillStyle = '#3a3f48', g.fillRect(40 + c * ((w - 90) / 8), y + 3, (w - 90) / 8 - 3, u - 6);
      g.fillStyle = '#35de68'; g.fillRect(14, y + u / 2 - 2, 5, 4);
      g.fillStyle = '#4aa8ff'; g.fillRect(24, y + u / 2 - 2, 5, 4);
      g.fillStyle = '#555c66'; for (let v = 0; v < 6; v++) g.fillRect(w - 44 + v * 6, y + 4, 3, u - 8);
    }
  }
};
const PORTS = (n: number, rows: number, wanFirst = false) => (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = '#23262c'; g.fillRect(0, 0, w, h);
  const per = n / rows, pw = (w * 0.74) / per;
  for (let r = 0; r < rows; r++) for (let c = 0; c < per; c++) {
    const x = w * 0.06 + c * pw + Math.floor(c / 6) * 3, y = h * (0.18 + r * 0.42);
    if (wanFirst && r === 0 && c === 0) { g.fillStyle = '#e8c13a'; g.fillRect(x - 2, y - 2, pw * 0.82 + 4, h * 0.38 + 4); }
    else if (wanFirst) { g.fillStyle = '#2f6fd6'; g.fillRect(x - 1, y - 1, pw * 0.82 + 2, h * 0.38 + 2); }
    g.fillStyle = '#08090b'; g.fillRect(x, y, pw * 0.82, h * 0.36);
    g.fillStyle = (c + r) % 3 ? '#35de68' : '#f5a631'; g.fillRect(x + 1, y - 3, 3, 2);
  }
  g.fillStyle = '#4aa8ff'; g.fillRect(w * 0.9, h * 0.4, 6, 4);
};
const WINDOWS = (floors: number, cols: number, glass: string, wall: string) => (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = wall; g.fillRect(0, 0, w, h);
  const fh = h / floors, cw = w / cols;
  for (let f = 0; f < floors; f++) {
    g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, f * fh, w, 3);
    for (let c = 0; c < cols; c++) {
      const grd = g.createLinearGradient(0, f * fh, 0, f * fh + fh); grd.addColorStop(0, glass); grd.addColorStop(1, '#1b2b3a');
      g.fillStyle = grd; g.fillRect(c * cw + cw * 0.12, f * fh + fh * 0.18, cw * 0.76, fh * 0.62);
      g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(c * cw + cw * 0.15, f * fh + fh * 0.21, cw * 0.22, fh * 0.56);
    }
  }
};
const LOUVRE = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = '#cfd2d6'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 8) { g.fillStyle = '#b4b9bf'; g.fillRect(x, 0, 3, h); }
  g.fillStyle = '#33465c'; g.fillRect(w * 0.04, h * 0.14, w * 0.92, h * 0.16);
  g.fillStyle = '#6f7782'; g.fillRect(w * 0.08, h * 0.4, w * 0.06, h * 0.6);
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
    if (Array.isArray(m.material) || (o as THREE.InstancedMesh).isInstancedMesh) {
      const c = m.clone();
      m.matrixWorld.decompose(c.position, c.quaternion, c.scale);
      out.add(c);
      return;
    }
    let geo = m.geometry.clone().applyMatrix4(m.matrixWorld);
    if (geo.index) geo = geo.toNonIndexed();
    const n = geo.attributes.position!.count, keep = new THREE.BufferGeometry();
    keep.setAttribute('position', geo.attributes.position!);
    keep.setAttribute('normal', geo.attributes.normal ?? new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    keep.setAttribute('uv', geo.attributes.uv ?? new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    if (!geo.attributes.normal) keep.computeVertexNormals();
    const list = byMat.get(m.material) ?? []; list.push(keep); byMat.set(m.material, list);
  });
  for (const [m, list] of byMat) { const merged = mergeGeometries(list, false); if (merged) out.add(new THREE.Mesh(merged, m)); }
  return out;
}

/** The parts that show on the outside of a device lying closed on a desk. Everything else is hidden inside the shell,
 *  and the Legion's board, cooling and battery alone are about 800,000 triangles: drawn in the home scene they slowed
 *  every frame for nothing. */
const OUTSIDE: Record<'legion' | 'iphone', ReadonlySet<string>> = {
  legion: new Set(['legion-cover', 'legion-deck', 'legion-trackpad', 'legiondisplay', 'legion-hinges']),
  iphone: new Set(['phone-screen', 'phone-back', 'phone-camera', 'phone-sim']),
};

/** One of the shelf's own devices, put together, at its real size in centimetres (: its longest side). */
function device(id: 'legion' | 'iphone', size: number, flat: boolean, board: number): Built {
  const g = new THREE.Group(), model = buildDevice(id), m = model.object;
  for (const p of model.parts) if (!OUTSIDE[id].has(p.userData.id as string)) p.removeFromParent();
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

/** A monitor on its stand, desk mat, keyboard and ergonomic mouse, standing on a desk top at height y (local). */
function workstation(g: THREE.Group, y: number) {
  const k = kit(g);
  // Desk mat
  k.box(74, 0.35, 32, mat(0x28303b, 0.9), [4, y, 8], 0.4);
  // Monitor stand (sculpted foot + angled neck)
  k.box(24, 1.2, 16, C.steel(), [0, y, -13], 1.2);
  k.box(4.8, 15, 2.8, C.dark(), [0, y + 1.2, -17], 0.8);
  const panel = k.sub([0, y + 9.5, -14.5], 0, -0.08);
  k.box(56, 33.5, 2.0, C.black(), [0, 0, 0], 0.7, panel);
  k.box(54.8, 1.4, 0.5, C.dark(), [0, 0.4, 1.05], 0.2, panel);
  k.plane(53.6, 30.2, screen('desktop', 320, 180, DESKTOP), [0, 17.6, 1.04], false, panel);
  k.cyl(0.4, 0.2, C.ledBlue(), [0, 32.8, 1.04], 10, panel);
  // Keyboard angled slightly
  const kb = k.sub([0, y + 0.35, 9], 0, 0.06);
  k.box(43, 1.8, 14, C.dark(), [0, 0, 0], 0.6, kb);
  k.plane(41, 12.2, face('keys', 256, 80, KEYS(18, 6)), [0, 1.84, 0], true, kb);
  // Sculpted mouse with scroll wheel
  k.box(6.4, 2.8, 10.5, C.dark(), [30, y + 0.35, 9], 2.4);
  k.box(0.9, 1.1, 2.2, C.alu(), [30, y + 2.4, 6.4], 0.4);
}

/** A miniature glass-windowed ATX desktop tower standing beside the lab desk. */
function miniTower(g: THREE.Group, x: number, z: number) {
  const k = kit(g);
  const t = k.sub([x, 0, z]);
  // Feet
  for (const fx of [-7.5, 7.5]) for (const fz of [-16, 16]) k.box(3, 1.6, 4, C.dark(), [fx, 0, fz], 0.4, t);
  // Main steel frame (open on left side -x so glass window shows internals)
  k.box(21, 44, 43, C.black(), [0, 1.6, 0], 1.1, t);
  // Front mesh panel + 3 subtle intake fan rings
  k.box(19, 41, 1.2, C.dark(), [0, 3, 21.3], 0.4, t);
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.45, 8, 24), i === 1 ? C.ledCyan() : C.ledBlue());
    ring.position.set(0, 12 + i * 11.5, 22.0); t.add(ring);
  }
  // Top power button + USB ports + dust filter
  k.box(14, 0.5, 28, C.slate(), [0, 45.5, -2], 0.2, t);
  k.cyl(0.8, 0.4, C.ledCyan(), [-5, 45.6, 17], 12, t);
  // Side glass window showing glowing GPU & cooler silhouette
  k.plane(35, 36, C.tintGlass(), [-10.58, 24, 0], false, t).rotation.y = -Math.PI / 2;
  k.box(0.5, 1.6, 22, C.ledCyan(), [-10.45, 22, -2], 0.2, t);
  k.box(0.5, 8, 8, C.ledBlue(), [-10.45, 32, -8], 0.3, t);
}

const PROPS: Record<PropKind, Builder> = {
  pc() {
    const g = new THREE.Group(), k = kit(g);
    const table = k.model('table', [0, 0, 0]);
    const y = table.children.length ? topOf(table) : 76;
    if (!table.children.length) k.box(113, 76, 70, C.wood(), [0, 0, 0], 1);
    workstation(g, y);
    miniTower(g, 44, -6);
    k.model('school-chair', [0, 0, 56], Math.PI);
    return { group: g, top: y + 44, ports: [v(44, 26, -27.8)], air: v(0, y + 40, -14), board: 64 };
  },
  laptop() {
    return device('legion', 36, false, 44);
  },
  phone() {
    return device('iphone', 14.67, true, 40);
  },
  tv() {
    const g = new THREE.Group(), k = kit(g);
    for (const x of [-44, 44]) {
      k.box(2.8, 6.5, 20, C.steel(), [x, 0, 0], 0.8);
      k.box(3.4, 1.2, 24, C.dark(), [x, 0, 0], 0.5);
    }
    k.box(124, 72, 2.6, C.black(), [0, 6.2, -2], 0.6);
    k.box(122.4, 2.2, 1.2, C.dark(), [0, 6.4, -0.4], 0.3);
    k.plane(121.2, 68.2, screen('tv', 320, 180, TVPIC), [0, 42.2, -0.66]);
    k.plane(1.4, 0.6, C.led(), [0, 7.2, 0.25]);
    return { group: g, top: 78.5, ports: [v(-30, 20, -3.5)], air: v(40, 70, -3), board: 56 };
  },
  printer() {
    const g = new THREE.Group(), k = kit(g);
    k.box(44, 21, 36, C.light(), [0, 0, 0], 1.6);
    k.box(44, 3.2, 31, C.white(), [0, 21, -1.5], 1.2);
    // Input paper feeder behind lid + crisp white paper stack
    const tray = k.sub([0, 22, -14], 0, -0.25);
    k.box(26, 14, 1.4, C.dark(), [0, 0, 0], 0.4, tray);
    k.box(22, 13, 0.6, C.white(), [0, 1.5, 1.0], 0.1, tray);
    // Front paper catch tray + emerging printed sheet
    k.box(30, 1.2, 15, C.grey(), [0, 8, 18], 0.4);
    k.box(22, 0.3, 14, C.white(), [0, 9.4, 18.5]);
    // Angled control panel with colour LCD
    const ctrl = k.sub([12, 17, 17.5], 0, -0.5);
    k.box(14, 6.5, 1.4, C.dark(), [0, 0, 0], 0.5, ctrl);
    k.plane(8.2, 4.6, screen('lcd', 96, 56, (c, w, h) => { c.fillStyle = '#1f5ea8'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.fillRect(8, 10, w - 16, 6); c.fillStyle = '#b3da92'; c.fillRect(8, 24, w * 0.55, 6); c.fillStyle = '#d5e4f5'; c.fillRect(8, 36, w * 0.4, 5); }), [0, 3.2, 0.74], false, ctrl);
    return { group: g, top: 34, ports: [v(-14, 6, -18.2)], air: v(0, 26, 0), board: 40 };
  },
  router() {
    const g = new THREE.Group(), k = kit(g);
    // Sculpted chamfered router body with top vent louvers
    k.box(28, 3.4, 18, C.black(), [0, 0.8, 0], 1.4);
    k.box(26, 1.4, 16, C.dark(), [0, 4.0, 0], 0.7);
    for (let i = 0; i < 7; i++) k.box(16, 0.3, 0.6, C.black(), [0, 5.4, -4.5 + i * 1.5]);
    // Rubber feet
    for (const fx of [-11, 11]) for (const fz of [-6, 6]) k.cyl(1.1, 0.8, C.dark(), [fx, 0, fz], 12);
    // Front LED bar
    k.box(22, 1.2, 0.5, C.glass(), [0, 2.1, 8.95]);
    for (let i = 0; i < 6; i++) k.box(1.4, 0.55, 0.35, i === 0 ? C.ledBlue() : i < 5 ? C.led() : C.ledCyan(), [-7.5 + i * 3, 2.4, 9.15]);
    // Four articulated flat-blade antennas with hinged joints
    for (const [x, t] of [[-12, -0.14], [-4.5, -0.05], [4.5, 0.05], [12, 0.14]] as const) {
      k.cyl(1.1, 1.8, C.slate(), [x, 2.2, -8.5], 12);
      const a = k.sub([x, 3.2, -8.5], 0, -0.16); a.rotation.z = t;
      k.box(1.6, 17, 0.75, C.black(), [0, 0, 0], 0.35, a);
    }
    k.plane(23, 2.5, face('rports', 192, 24, PORTS(5, 1, true)), [0, 2.4, -9.06]).rotation.y = Math.PI;
    return { group: g, top: 20.5, ports: [-8, -4, 0, 4].map((x) => v(x, 2.4, -9.2)), air: v(0, 19.5, -9), board: 38 };
  },
  ont() {
    const g = new THREE.Group(), k = kit(g);
    k.box(18, 22, 4.4, C.white(), [0, 0, 0], 1.2);
    k.box(16, 1.4, 0.4, C.light(), [0, 15.6, 2.15]);
    for (let i = 0; i < 4; i++) k.plane(1.2, 0.7, i === 1 ? C.ledBlue() : C.led(), [-5 + i * 3.3, 16.3, 2.38]);
    // Green SC/APC optical connector boot + yellow fibre entry
    k.box(1.8, 2.6, 1.8, mat(0x288a42, 0.4), [3.5, -2.2, 0], 0.3);
    k.tube([[3.5, -2.2, 0], [3.5, -9, 1], [5.5, -22, 2]], 0.38, C.fibre());
    return { group: g, top: 22, ports: [v(-3.5, 0, 0)], air: v(0, 22, 0), board: 28 };
  },
  'net-cabinet'() {
    const g = new THREE.Group(), k = kit(g), W = 62, H = 54, D = 46;
    for (const x of [-W / 2 + 0.8, W / 2 - 0.8]) k.box(1.6, H, D, C.dark(), [x, 0, 0]);
    k.box(W, 1.6, D, C.dark(), [0, 0, 0]); k.box(W, 1.6, D, C.dark(), [0, H - 1.6, 0]); k.box(W, H, 1.6, C.dark(), [0, 0, -D / 2 + 0.8]);
    for (const x of [-24.6, 24.6]) k.box(1.8, H - 4, 1.4, C.steel(), [x, 2, D / 2 - 8]);
    const panel = (y: number, key: string, n: number) => {
      k.box(48.6, 4.6, 4.4, C.black(), [0, y, D / 2 - 10], 0.2);
      k.plane(46.2, 4.2, face(key, 384, 36, PORTS(n, 2)), [0, y + 2.3, D / 2 - 7.75]);
    };
    panel(40, 'patch', 24);
    panel(24, 'switch', 24);
    // Cable management bar between patch panel and switch
    k.box(48.6, 2.4, 3, C.slate(), [0, 33, D / 2 - 9]);
    // 10 blue Cat6 patch cords + 2 yellow fibre uplinks
    for (let i = 0; i < 10; i++) {
      const x = -20 + i * 3.4;
      k.tube([[x, 41, D / 2 - 7.4], [x + 0.4, 34, D / 2 - 2.2], [x + 0.8, 28, D / 2 - 7.4]], 0.36, C.cat6());
    }
    for (let i = 0; i < 2; i++) {
      const x = 16 + i * 3.2;
      k.tube([[x, 26, D / 2 - 7.4], [x + 2, 16, D / 2 - 3], [x - 4, 10, D / 2 - 9]], 0.3, C.fibre());
    }
    k.box(48, 4.6, 30, C.steel(), [0, 24, D / 2 - 40]);
    // Lower PDU power strip
    k.box(48.6, 4.0, 10, C.dark(), [0, 8, D / 2 - 14]);
    k.plane(1.8, 1.8, C.ledRed(), [20, 10, D / 2 - 8.9]);
    return { group: g, top: H, ports: Array.from({ length: 12 }, (_, i) => v(-22 + i * 4, 0, -6)), air: v(0, H, 0), board: 42 };
  },
  'core-router'() {
    const g = new THREE.Group(), k = kit(g);
    // Two-post telco rack with weighted base feet
    for (const x of [-28, 28]) {
      k.box(4.5, 126, 6, C.steel(), [x, 0, 0]);
      k.box(8, 3, 44, C.dark(), [x, 0, -6], 0.5);
    }
    k.box(60, 4, 6, C.steel(), [0, 122, 0]);
    // Modular carrier chassis
    k.box(50, 68, 48, C.dark(), [0, 26, -12], 0.8);
    // 8 vertical line cards with metallic ejector handles & glowing optical ports
    for (let i = 0; i < 8; i++) {
      const x = -20.5 + i * 5.85;
      k.box(4.9, 54, 1.4, C.alu(), [x, 33, 12.2], 0.3);
      k.box(4.4, 2.2, 2.2, C.slate(), [x, 85, 13.0], 0.3);
      k.box(4.4, 2.2, 2.2, C.slate(), [x, 33, 13.0], 0.3);
      k.plane(1.2, 1.2, i % 3 ? C.led() : C.ledAmber(), [x, 82, 13.0]);
      k.plane(1.2, 1.2, C.ledCyan(), [x, 79, 13.0]);
    }
    // Fan tray & top supervisor module
    k.box(50, 10, 48, C.black(), [0, 94, -12], 0.6);
    for (let i = 0; i < 4; i++) k.plane(1.6, 1.2, C.led(), [-16 + i * 10, 99, 12.1]);
    // Combed optical fibre & Ethernet trunk bundles
    for (let i = 0; i < 8; i++) {
      k.tube([[-18 + i * 5.2, 62, 13.2], [-18 + i * 5.2, 42, 18.5], [-31 + (i % 3) * 1.5, 6, 14]], 0.52, i % 2 ? C.fibre() : C.cat6());
    }
    return { group: g, top: 126, ports: [v(-20, 4, 10), v(20, 4, 10), v(0, 4, 10)], air: v(0, 126, 0), board: 50 };
  },
  rack() {
    const g = new THREE.Group(), k = kit(g);
    k.box(62, 202, 102, C.black(), [0, 0, 0], 1.2);
    // Side mounting rails & top cable waterfall
    for (const x of [-29, 29]) k.box(2.2, 198, 1.6, C.steel(), [x, 2, 51.2]);
    k.box(54, 4, 16, C.slate(), [0, 202, -26], 0.6);
    k.plane(54, 190, face('rack', 256, 900, RACKFRONT('server'), 0.45, 0.3), [0, 101, 51.1]);
    // 3D protruding server blade bezels & glowing status bars
    for (let u = 0; u < 10; u++) {
      const y = 14 + u * 18.5;
      k.box(52, 1.8, 1.6, C.slate(), [0, y, 51.6], 0.2);
      k.plane(2.4, 1.0, u % 4 === 2 ? C.ledCyan() : C.led(), [-21, y + 4.5, 51.4]);
      k.plane(2.4, 1.0, C.ledBlue(), [-16, y + 4.5, 51.4]);
    }
    return { group: g, top: 206, ports: [v(-15, 202, -30), v(15, 202, -30), v(0, 202, 0)], air: v(0, 206, 0), board: 64 };
  },
  storage() {
    const g = new THREE.Group(), k = kit(g);
    k.box(62, 202, 102, C.black(), [0, 0, 0], 1.2);
    for (const x of [-29, 29]) k.box(2.2, 198, 1.6, C.steel(), [x, 2, 51.2]);
    k.plane(54, 190, face('store', 256, 900, RACKFRONT('storage'), 0.45, 0.3), [0, 101, 51.1]);
    // Protruding hot-swap storage enclosure handles
    for (let u = 0; u < 8; u++) {
      const y = 16 + u * 22;
      k.box(52, 2.2, 2.0, C.steel(), [0, y, 51.8], 0.3);
      for (let d = 0; d < 6; d++) k.plane(1.6, 0.9, d % 4 ? C.led() : C.ledAmber(), [-20 + d * 8, y + 7, 51.4]);
    }
    return { group: g, top: 204, ports: [v(-15, 202, -30), v(15, 202, -30)], air: v(0, 204, 0), board: 64 };
  },
  'tower-server'() {
    const g = new THREE.Group(), k = kit(g);
    k.box(24, 48, 66, C.black(), [0, 0, 0], 1.2);
    k.box(21, 44, 1.2, C.dark(), [0, 2, 33.1], 0.4);
    // 8 3D hot-swap drive caddies with latches & status LEDs
    for (let i = 0; i < 8; i++) {
      const y = 16 + i * 3.4;
      k.box(17.5, 2.6, 1.4, C.slate(), [0, y, 33.7], 0.25);
      k.box(2.6, 1.8, 0.8, C.alu(), [-6.5, y + 0.4, 34.5], 0.15);
      k.plane(1.1, 0.7, i % 5 === 0 ? C.ledAmber() : C.led(), [7.2, y + 1.3, 34.48]);
    }
    k.plane(2.0, 1.4, C.ledBlue(), [7.5, 44.5, 33.8]);
    k.box(16, 10, 0.8, C.black(), [0, 3.5, 33.5]);
    return { group: g, top: 48, ports: [v(-5, 30, -33.2), v(5, 30, -33.2)], air: v(0, 48, 0), board: 44 };
  },
  earbuds() {
    const g = new THREE.Group(), k = kit(g);
    k.box(6.4, 2.8, 4.9, C.white(), [0, 0, 0], 1.2);
    k.box(2.2, 0.5, 0.4, C.alu(), [0, 2.1, -2.45]);
    k.cyl(0.28, 0.1, C.led(), [0, 1.5, 2.48], 10);
    const lid = k.sub([0, 2.8, -2.4], 0, -1.85);
    k.box(6.4, 1.3, 4.9, C.white(), [0, 0, 2.45], 1.2, lid);
    for (const x of [-1.55, 1.55]) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 12), C.white()); b.position.set(x, 3.0, 0.35); g.add(b);
      k.cyl(0.4, 1.9, C.white(), [x, 1.6, 0.35], 12);
      k.cyl(0.42, 0.28, C.chrome(), [x, 1.55, 0.35], 12);
      k.box(0.55, 0.25, 0.35, C.black(), [x, 3.5, 0.9]);
    }
    return { group: g, top: 7.4, ports: [v(0, 0.5, 2.45)], air: v(0, 3.8, 0), board: 24 };
  },
  watch() {
    const g = new THREE.Group(), k = kit(g);
    k.box(4.3, 1.2, 4.8, C.alu(), [0, 0.3, 0], 1.0);
    k.cyl(0.45, 0.5, C.chrome(), [2.35, 0.75, -0.7], 14).rotation.z = Math.PI / 2;
    k.box(0.35, 0.5, 1.2, C.steel(), [2.2, 0.65, 0.8], 0.1);
    k.plane(3.6, 4.1, screen('watch', 80, 92, (c, w, h) => {
      c.fillStyle = '#06070a'; c.fillRect(0, 0, w, h);
      for (const [r, col, end] of [[28, '#ff4d6d', 4.3], [21, '#3be068', 3.4], [14, '#36d6f5', 5.0]] as const) {
        c.strokeStyle = col; c.lineWidth = 4.5; c.beginPath(); c.arc(w / 2, h / 2, r, -1.5, end); c.stroke();
      }
      c.fillStyle = '#fff'; c.font = 'bold 14px monospace'; c.textAlign = 'center'; c.fillText('10:09', w / 2, h / 2 + 5);
    }), [0, 1.52, 0], true);
    for (const s of [-1, 1]) k.box(2.4, 0.35, 8.2, C.slate(), [0, 0, s * 6.4], 0.14);
    k.box(2.6, 0.45, 0.8, C.alu(), [0, 0.1, 8.6], 0.1);
    return { group: g, top: 1.7, ports: [v(0, 0.5, 0)], air: v(0, 1.6, 0), board: 24 };
  },
  speaker() {
    const g = new THREE.Group(), k = kit(g);
    k.cyl(4.4, 18.2, mat(0x394452, 0.92), [0, 0.8, 0], 32);
    k.cyl(4.45, 1.0, C.dark(), [0, 0, 0], 32);
    k.cyl(4.45, 1.1, C.dark(), [0, 19.0, 0], 32);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.22, 8, 32), C.ledCyan());
    ring.rotation.x = Math.PI / 2; ring.position.set(0, 20.15, 0); g.add(ring);
    for (let i = 0; i < 3; i++) k.cyl(0.55, 0.28, C.alu(), [-1.7 + i * 1.7, 20.1, 0.3], 12);
    return { group: g, top: 20.6, ports: [v(0, 2, 4.4)], air: v(0, 20, 0), board: 28 };
  },
  'card-reader'() {
    const g = new THREE.Group(), k = kit(g);
    // Counter swivel pedestal
    k.cyl(3.8, 1.2, C.dark(), [0, 0, -2], 20);
    k.cyl(1.4, 4.5, C.steel(), [0, 1.2, -2], 16);
    const body = k.sub([0, 4.6, 0], 0, -0.35);
    k.box(9.2, 3.8, 18.5, C.dark(), [0, 0, 0], 1.3, body);
    // Receipt paper hood + paper slip at top
    k.box(7.8, 2.2, 4.2, C.slate(), [0, 3.2, -7.2], 0.9, body);
    k.box(5.8, 0.15, 3.2, C.white(), [0, 5.2, -9.2], 0.05, body);
    // Contactless screen
    k.plane(7.2, 5.6, screen('pos', 120, 96, (c, w, h) => {
      c.fillStyle = '#f3f7fa'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#23703f'; c.fillRect(0, 0, w, 18);
      c.strokeStyle = '#1c7ed6'; c.lineWidth = 4;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(w * 0.42, h * 0.6, 11 + i * 10, -0.75, 0.75); c.stroke(); }
    }), [0, 3.84, -3.6], true, body);
    // 3D tactile keypad keys
    for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) {
      const m = r === 3 ? (q === 0 ? C.red() : q === 2 ? C.led() : C.yellow()) : C.light();
      k.box(1.9, 0.45, 1.4, m, [-2.3 + q * 2.3, 3.7, 1.0 + r * 2.0], 0.15, body);
    }
    return { group: g, top: 12, ports: [v(0, 1, -8.6)], air: v(0, 9, -3), board: 44 };
  },
  'rfid-reader'() {
    const g = new THREE.Group(), k = kit(g);
    k.box(44, 3.4, 34, C.light(), [0, 0, 4], 1.4);
    k.plane(32, 24, face('rfpad', 160, 120, (c, w, h) => {
      c.fillStyle = '#edf1f4'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#1c7ed6'; c.lineWidth = 4; c.strokeRect(10, 10, w - 20, h - 20);
      c.strokeStyle = '#36b5d8'; c.lineWidth = 3;
      for (const r of [14, 24, 34]) { c.beginPath(); c.arc(w / 2, h / 2, r, 0, Math.PI * 2); c.stroke(); }
    }), [0, 3.44, 4], true);
    const padRing = new THREE.Mesh(new THREE.TorusGeometry(9, 0.4, 8, 32), C.ledCyan());
    padRing.rotation.x = Math.PI / 2; padRing.position.set(0, 3.6, 4); g.add(padRing);
    // Angled checkout monitor behind pad
    k.box(5, 8, 4, C.dark(), [0, 3, -13], 0.6);
    const s = k.sub([0, 6, -14], 0, -0.3);
    k.box(28, 19, 1.8, C.dark(), [0, 0, 0], 0.8, s);
    k.plane(25.6, 16.4, screen('libscr', 160, 104, (c, w, h) => {
      c.fillStyle = '#faf8f4'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#2b8a3e'; c.fillRect(0, 0, w, 24);
      c.fillStyle = '#d3f0d8'; c.fillRect(10, 34, w - 20, 22);
      c.fillStyle = '#adb5bd'; for (let i = 0; i < 2; i++) c.fillRect(10, 66 + i * 14, w - 42, 7);
    }), [0, 9.5, 0.94], false, s);
    return { group: g, top: 24, ports: [v(0, 2, -13)], air: v(0, 5, 4), board: 44 };
  },
  'test-gear'() {
    const g = new THREE.Group(), k = kit(g);
    k.box(34, 12, 24, C.slate(), [0, 0.8, 0], 2);
    k.box(36, 3.6, 26, C.yellow(), [0, 0, 0], 1.5);
    k.box(36, 2.2, 26, C.yellow(), [0, 10.6, 0], 1.2);
    // Tilted OTDR trace screen
    const s = k.sub([0, 12.6, -2], 0, -0.58);
    k.box(26, 16, 1.8, C.dark(), [0, 0, 0], 0.8, s);
    k.plane(23.8, 13.8, screen('otdr', 192, 112, (c, w, h) => {
      c.fillStyle = '#091220'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#1d3656'; c.lineWidth = 1;
      for (let x = 0; x < w; x += 24) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
      for (let y = 0; y < h; y += 22) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      c.strokeStyle = '#f5d33a'; c.lineWidth = 2.5; c.beginPath();
      c.moveTo(6, 22); c.lineTo(116, 48); c.lineTo(122, 14); c.lineTo(128, 96); c.lineTo(w - 4, 98); c.stroke();
      c.fillStyle = '#f0483e'; c.beginPath(); c.arc(122, 14, 4, 0, Math.PI * 2); c.fill();
    }), [0, 8, 0.94], false, s);
    k.cyl(1.4, 2.2, C.alu(), [15, 5, 11.5], 12).rotation.x = Math.PI / 2;
    k.tube([[15, 5, 12.6], [23, 2.5, 19], [31, 0.8, 22]], 0.42, C.fibre());
    return { group: g, top: 27, ports: [v(16, 5, 12)], air: v(0, 22, 0), board: 38 };
  },
  // ---- parts inside devices (millimetres; drawn on symbolic journey boards)
  keyboard() {
    const g = new THREE.Group(), k = kit(g);
    k.box(286, 5, 116, C.alu(), [0, 0, 0], 2.5);
    k.box(276, 2.4, 106, C.black(), [0, 4.2, 0], 1.2);
    k.plane(272, 102, face('pkeys-a', 384, 150, KEYS(15, 6, true)), [0, 6.68, 0], true);
    // Raised highlighted 'A' keycap
    k.box(16, 3.2, 14, mat(0xb3da92, 0.4, 0, 0x3c8a47, 0.45), [-108, 6.4, 6], 1.2);
    // Ribbon flex cable + gold connector
    k.box(30, 0.8, 52, C.kapton(), [60, 0.4, 78]);
    k.box(30, 1.0, 6, C.gold(), [60, 0.4, 104]);
    return { group: g, top: 10, ports: [v(60, 1, 106)], air: v(0, 8, 0), board: 56 };
  },
  screen() {
    const g = new THREE.Group(), k = kit(g);
    const p = k.sub([0, 10, 0], 0, -0.14);
    k.box(346, 216, 5, C.alu(), [0, 0, -0.8], 3, p);
    k.box(340, 210, 3.5, C.black(), [0, 3, 1.0], 2, p);
    k.plane(326, 196, screen('desktop', 320, 180, DESKTOP), [0, 108, 2.8], false, p);
    // Hinge mounts + lower timing controller board + flex cable
    for (const x of [-110, 110]) k.box(26, 10, 14, C.steel(), [x, 0, -4], 1.5);
    k.box(160, 3, 14, C.green(), [0, 0.5, -10]);
    k.box(28, 1, 56, C.kapton(), [96, 0.5, -42]);
    return { group: g, top: 226, ports: [v(96, 1, -70)], air: v(0, 215, 0), board: 48 };
  },
  camera() {
    const g = new THREE.Group(), k = kit(g);
    k.box(14, 6.4, 14, C.dark(), [0, 0, 0], 1.0);
    k.box(13.2, 1.4, 13.2, C.steel(), [0, 5.4, 0], 0.5);
    k.cyl(4.8, 3.4, C.black(), [0, 6.4, 0], 32);
    k.cyl(4.2, 0.6, C.chrome(), [0, 9.6, 0], 32);
    k.cyl(3.4, 0.3, mat(0x10284c, 0.08, 0.5, 0x20589c, 0.45), [0, 9.9, 0], 32);
    k.box(5.6, 0.4, 17, C.kapton(), [0, 0.5, 15]);
    k.box(6.4, 0.8, 2.8, C.gold(), [0, 0.5, 23]);
    return { group: g, top: 10.6, ports: [v(0, 0.6, 24)], air: v(0, 10, 0), board: 42 };
  },
  chip() {
    const g = new THREE.Group(), k = kit(g);
    k.box(24, 1.4, 24, C.pcbDark(), [0, 0, 0], 0.4);
    for (const sx of [-9.5, 9.5]) for (const sz of [-9.5, 9.5]) k.cyl(1.1, 1.5, C.gold(), [sx, 0, sz], 12);
    k.box(11, 1.6, 11, C.black(), [0, 1.4, 0], 0.35);
    for (let i = 0; i < 7; i++) {
      const o = -4.2 + i * 1.4;
      for (const [x, z, w, d] of [[-6.1, o, 1.6, 0.55], [6.1, o, 1.6, 0.55], [o, -6.1, 0.55, 1.6], [o, 6.1, 0.55, 1.6]] as const) {
        k.box(w, 0.45, d, C.chrome(), [x, 1.4, z]);
      }
    }
    k.cyl(0.7, 0.08, C.alu(), [-3.6, 3.0, -3.6], 12);
    return { group: g, top: 3.2, ports: [v(0, 0.7, 12)], air: v(0, 3.0, 0), board: 42 };
  },
  soc() {
    const g = new THREE.Group(), k = kit(g);
    k.box(28, 1.6, 28, C.green(), [0, 0, 0], 0.4);
    // Gold alignment corner + silicon die + mirror bezel
    k.box(2.2, 0.15, 2.2, C.gold(), [-11.5, 1.6, -11.5]);
    k.box(14, 1.1, 15, C.silicon(), [0, 1.6, 0], 0.2);
    for (let i = 0; i < 12; i++) {
      const side = i < 6 ? -1 : 1, x = -10 + (i % 6) * 4;
      k.box(1.4, 0.7, 0.7, C.copper(), [x, 1.6, side * 11]);
      k.box(0.7, 0.7, 1.4, C.copper(), [side * 11, 1.6, x]);
    }
    return { group: g, top: 2.9, ports: [v(0, 0.8, 14)], air: v(0, 2.8, 0), board: 44 };
  },
  gpu() {
    const g = new THREE.Group(), k = kit(g);
    k.box(46, 1.4, 34, C.pcbDark(), [0, 0, 0], 0.5);
    k.box(19, 1.3, 19, C.green(), [-2, 1.4, 0], 0.3);
    k.box(11, 0.9, 12, C.silicon(), [-2, 2.7, 0], 0.15);
    // 6 GDDR packages + VRM row + gold PCIe edge fingers
    for (const [x, z] of [[-16, -9], [-16, 9], [-2, -13], [-2, 13], [11, -9], [11, 9]] as const) {
      k.box(7, 1.2, 8.5, C.black(), [x, 1.4, z], 0.2);
    }
    for (let i = 0; i < 4; i++) k.box(3.4, 2.4, 3.4, C.slate(), [19, 1.4, -10.5 + i * 7], 0.25);
    k.box(32, 0.15, 3, C.gold(), [-4, 1.4, 15.5]);
    return { group: g, top: 4.0, ports: [v(0, 0.7, 17)], air: v(0, 3.8, 0), board: 48 };
  },
  ram() {
    const g = new THREE.Group(), k = kit(g);
    k.box(74, 1.2, 31, C.green(), [0, 0, 0], 0.3);
    for (let i = 0; i < 4; i++) k.box(12, 1.3, 10, C.black(), [-25.5 + i * 17, 1.2, -4], 0.25);
    k.box(5, 1.0, 5, C.slate(), [0, 1.2, 6.5], 0.15);
    for (let i = 0; i < 24; i++) {
      if (i === 11) continue;
      k.box(1.9, 0.12, 3.6, C.gold(), [-33.5 + i * 2.9, 1.22, 13.7]);
    }
    k.box(46, 0.08, 6.2, C.white(), [0, 2.52, -4]);
    return { group: g, top: 2.8, ports: [v(0, 0.6, 15.5)], air: v(0, 2.6, 0), board: 58 };
  },
  flash() {
    const g = new THREE.Group(), k = kit(g);
    k.box(34, 1.2, 24, C.pcbDark(), [0, 0, 0], 0.4);
    k.box(15, 1.6, 17, C.black(), [-6, 1.2, 0], 0.3);
    k.box(8, 1.2, 8, C.slate(), [9, 1.2, -3], 0.2);
    k.box(4, 0.9, 2.4, C.alu(), [9, 1.2, 6], 0.15);
    for (let i = 0; i < 6; i++) k.box(1.2, 0.5, 0.8, C.gold(), [-14 + i * 5.6, 1.2, 10]);
    return { group: g, top: 3.0, ports: [v(0, 0.6, 12)], air: v(0, 2.8, 0), board: 42 };
  },
  'wifi-card'() {
    const g = new THREE.Group(), k = kit(g);
    k.box(22, 1.0, 30, mat(0x1b4d78, 0.5), [0, 0, 0], 0.3);
    k.box(17, 1.7, 15, C.alu(), [0, 1.0, 2], 0.35);
    k.box(18, 0.1, 3.4, C.gold(), [0, 1.02, 13.3]);
    for (const [x, m] of [[-6, C.black()], [6, C.white()]] as const) {
      k.cyl(1.1, 1.2, C.gold(), [x, 1.0, -10], 16);
      k.tube([[x, 2.2, -10], [x * 1.45, 3.6, -17], [x * 2.5, 1.4, -27]], 0.55, m);
    }
    return { group: g, top: 3.6, ports: [v(0, 0.5, 15)], air: v(0, 3.5, -16), board: 46 };
  },
  coil() {
    const g = new THREE.Group(), k = kit(g);
    k.box(44, 0.8, 34, C.dark(), [0, 0, 0], 0.8);
    k.box(41, 0.25, 31, C.kapton(), [0, 0.8, 0], 0.4);
    for (let t = 0; t < 7; t++) {
      const hw = 18 - t * 1.55, hd = 13.2 - t * 1.55, y = 1.15;
      k.tube([[-hw, y, -hd], [hw, y, -hd], [hw, y, hd], [-hw, y, hd]], 0.38, C.copper(), g, true);
    }
    for (const x of [-4, 4]) k.box(2.2, 0.4, 4.5, C.gold(), [x, 1.0, 15]);
    return { group: g, top: 1.8, ports: [v(0, 1.0, 17)], air: v(0, 1.8, 0), board: 48 };
  },
  'rfid-tag'() {
    const g = new THREE.Group(), k = kit(g);
    // Hardcover book with spine ribs, white pages, and translucent RFID inlay
    k.box(156, 32, 224, mat(0x285684, 0.65), [0, 0, 0], 3.5);
    k.box(144, 27, 214, mat(0xf6f1e4, 0.9), [5, 2.5, 0]);
    for (let i = 0; i < 4; i++) k.box(3, 33, 6, mat(0x1f456b, 0.6), [-76, 0, -70 + i * 46], 1);
    k.plane(104, 44, face('inlay', 256, 112, (c, w, h) => {
      c.fillStyle = '#f8f7f2'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#c47a3c'; c.lineWidth = 5; c.beginPath();
      for (let x = 14; x < w - 14; x += 16) { c.moveTo(x, 16); c.lineTo(x, h - 16); c.lineTo(x + 8, h - 16); c.lineTo(x + 8, 16); }
      c.stroke();
      c.fillStyle = '#1b1d21'; c.fillRect(w / 2 - 8, h / 2 - 8, 16, 16);
      c.strokeStyle = '#36b5d8'; c.lineWidth = 2; c.strokeRect(4, 4, w - 8, h - 8);
    }, 0.35, 0.35), [4, 32.15, 24], true);
    return { group: g, top: 33.5, ports: [v(0, 16, 112)], air: v(4, 33, 24), board: 48 };
  },
  // ---- buildings (sizes approximate; drawn on symbolic boards)
  mast() {
    const g = new THREE.Group(), k = kit(g), H = 310;
    const legs: V[] = [[-24, 0, -24], [24, 0, -24], [24, 0, 24], [-24, 0, 24]];
    const at = (p: V, y: number): V => [p[0] * (1 - (0.7 * y) / H), y, p[2] * (1 - (0.7 * y) / H)];
    // Concrete foundation pad
    k.box(64, 5, 64, C.concrete(), [0, 0, 0], 1);
    for (const p of legs) k.tube([at(p, 4), at(p, H)], 1.8, C.steel());
    for (let y = 10; y < H - 40; y += 48) {
      for (let i = 0; i < 4; i++) {
        const a = legs[i]!, b = legs[(i + 1) % 4]!;
        k.tube([at(a, y), at(b, y + 48)], 0.85, C.steel());
        k.tube([at(b, y), at(a, y + 48)], 0.85, C.steel());
      }
    }
    // Upper maintenance platform + 3-sector 5G panel antennas + red aviation beacon
    k.box(34, 2.5, 34, C.steel(), [0, H - 62, 0], 0.5);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3, s = k.sub([Math.sin(a) * 16, H - 56, Math.cos(a) * 16], a);
      s.name = i === 0 ? 'antenna-panel' : '';
      k.box(4.8, 25, 2, C.white(), [0, 0, 0], 0.8, s);
      k.box(3.8, 23, 0.35, C.light(), [0, 0.8, 1], 0.2, s);
      for (const y of [3, 19]) k.box(4.2, 1.2, 4.2, C.steel(), [0, y, -2.8], 0.25, s);
      for (const x of [-1.25, 0, 1.25]) k.cyl(0.28, 0.7, C.chrome(), [x, -0.7, 0], 10, s);
    }
    k.cyl(2.2, 6, C.ledRed(), [0, H, 0], 12);
    // Microwave backhaul drum
    const mw = k.cyl(9, 6, C.white(), [-18, H - 105, 0], 20); mw.rotation.z = Math.PI / 2;
    // Base-station equipment shelter with AC unit
    k.box(46, 52, 34, C.light(), [56, 0, 12], 1.5);
    k.box(14, 28, 8, C.dark(), [56, 0, 29.2], 0.4);
    k.box(12, 16, 10, C.grey(), [82, 18, 12], 0.6);
    return { group: g, top: H + 8, ports: [v(56, 10, 30)], air: v(0, H - 25, 0), board: 88 };
  },
  office() {
    const g = new THREE.Group(), k = kit(g);
    k.box(74, 66, 48, C.concrete(), [0, 0, 0], 0.6);
    k.plane(68, 60, face('offwin', 256, 200, WINDOWS(4, 8, '#7eb0d8', '#c4bfb5')), [0, 34, 24.08]);
    const side = k.plane(42, 60, face('offwin2', 160, 200, WINDOWS(4, 5, '#7eb0d8', '#c4bfb5')), [37.08, 34, 0]); side.rotation.y = Math.PI / 2;
    // Parapet roof trim + mechanical penthouse + lobby canopy
    k.box(76, 2.4, 50, C.light(), [0, 66, 0], 0.4);
    k.box(24, 9, 16, C.slate(), [-14, 68, -6], 0.6);
    k.box(12, 5, 10, C.grey(), [16, 68, 6], 0.5);
    k.box(22, 12, 8, C.dark(), [0, 0, 26], 0.5);
    k.box(26, 2, 10, C.alu(), [0, 12, 27], 0.4);
    return { group: g, top: 77, ports: [v(32, 4, 24.5), v(-32, 4, 24.5)], air: v(0, 74, 0), board: 74 };
  },
  exchange() {
    const g = new THREE.Group(), k = kit(g);
    k.box(64, 32, 44, C.brick(), [0, 0, 0], 0.5);
    k.plane(58, 26, face('exwin', 256, 120, WINDOWS(2, 6, '#7590a8', '#9d5b44')), [0, 16, 22.08]);
    k.box(66, 2.6, 46, C.concrete(), [0, 32, 0], 0.4);
    // Rooftop antenna mast + twin microwave dishes + street fibre cabinet
    k.cyl(1.1, 26, C.steel(), [-18, 34.6, -10], 10);
    k.cyl(0.8, 20, C.steel(), [-8, 34.6, -10], 10);
    for (const [x, z, rx] of [[16, 4, -1.05], [22, -10, -1.2]] as const) {
      const dish = new THREE.Mesh(new THREE.SphereGeometry(7.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.6), C.white());
      dish.position.set(x, 42, z); dish.rotation.x = rx; g.add(dish);
      k.cyl(0.9, 8, C.steel(), [x, 34.6, z], 8);
    }
    k.box(12, 18, 9, mat(0x2d6a4f, 0.7), [-38, 0, 10], 0.5);
    return { group: g, top: 61, ports: [v(32, 4, 0), v(-32, 4, 0), v(0, 4, 22.5)], air: v(-14, 60, -10), board: 68 };
  },
  datacentre() {
    const g = new THREE.Group(), k = kit(g);
    // Raised concrete campus pad
    k.box(118, 2, 74, C.concrete(), [0, 0, 0], 0.6);
    // Main metal-clad server hall
    k.box(102, 26, 56, mat(0xd0d3d8, 0.55, 0.25), [-2, 2, -2], 0.5);
    k.plane(99, 24.5, face('louvre', 320, 76, LOUVRE, 0.55, 0.2), [-2, 14.5, 26.08]);
    // Rooftop HVAC units (Poly Haven CC0 aircon GLB)
    for (let i = 0; i < 4; i++) k.model('aircon', [-35 + i * 22, 28, -6]);
    // Twin exterior backup diesel generators + security gatehouse
    for (const gx of [-32, -8]) {
      k.box(18, 12, 10, C.yellow(), [gx, 2, 32], 0.6);
      k.cyl(0.8, 16, C.steel(), [gx - 6, 2, 32], 10);
    }
    k.box(24, 15, 14, C.white(), [34, 2, 30], 0.6);
    k.plane(16, 6, C.glass(), [34, 11, 37.08]);
    return { group: g, top: 44, ports: [v(-53, 4, -2), v(50, 4, -2), v(0, 4, 28)], air: v(0, 34, 0), board: 84 };
  },
  landing() {
    const g = new THREE.Group(), k = kit(g);
    // Beach terrace + shallow turquoise surf strip
    k.box(84, 1.4, 54, C.sand(), [0, 0, 0], 0.4);
    k.box(22, 0.9, 54, C.waterEdge(), [36, 0.2, 0], 0.3);
    // Coastal station building
    k.box(38, 18, 26, C.white(), [-16, 1.4, -6], 0.5);
    k.box(40, 1.8, 28, C.concrete(), [-16, 19.4, -6], 0.4);
    k.plane(32, 11, face('lswin', 160, 64, WINDOWS(1, 4, '#7bb0d6', '#f2efe9')), [-16, 11, 7.08]);
    k.box(10, 6, 8, C.grey(), [-24, 21.2, -8], 0.4);
    // Beach cable vault manhole + hazard bollards + armoured sea cable entering from sea
    k.box(12, 2.2, 12, C.concrete(), [18, 1.4, 8], 0.4);
    for (const [bx, bz] of [[11, 2], [25, 2], [11, 14], [25, 14]] as const) k.cyl(0.65, 5, C.yellow(), [bx, 1.4, bz], 10);
    k.tube([[46, 1.2, 10], [32, 1.8, 9], [22, 2.2, 8]], 1.4, C.black());
    return { group: g, top: 27, ports: [v(24, 2.5, 8), v(-16, 3, 7)], air: v(-16, 26, 0), board: 68 };
  },
  // ---- the sea
  ship() {
    const g = new THREE.Group(), k = kit(g);
    const hull = new THREE.Shape();
    hull.moveTo(-52, -10); hull.lineTo(38, -10); hull.quadraticCurveTo(58, -7, 64, 0);
    hull.quadraticCurveTo(58, 7, 38, 10); hull.lineTo(-52, 10); hull.lineTo(-52, -10);
    const hg = new THREE.ExtrudeGeometry(hull, { depth: 11, bevelEnabled: false }); hg.rotateX(-Math.PI / 2);
    g.add(new THREE.Mesh(hg, C.hull()));
    const deck = new THREE.Mesh(new THREE.ExtrudeGeometry(hull, { depth: 0.8, bevelEnabled: false }).rotateX(-Math.PI / 2), C.red());
    deck.position.y = 11; g.add(deck);
    // Multi-deck bridge superstructure + dark wraparound windows + radar mast + funnel
    k.box(24, 14, 17, C.white(), [24, 11.8, 0], 1);
    k.box(20, 5.5, 16, C.white(), [26, 25.8, 0], 0.8);
    k.box(20.6, 2.8, 16.4, C.glass(), [26.2, 27.2, 0], 0.3);
    k.cyl(0.7, 12, C.alu(), [24, 31.3, 0], 10);
    k.box(8, 0.9, 1.2, C.white(), [24, 40, 0]);
    k.box(6, 9, 5, C.yellow(), [10, 25.8, 0], 0.8);
    k.box(6.2, 2.2, 5.2, C.black(), [10, 34.4, 0], 0.5);
    // Twin circular cable tank hatches + orange lifeboats
    k.cyl(7.8, 3.6, C.dark(), [-22, 11.8, 0], 28);
    k.cyl(7.8, 3.6, C.dark(), [-3, 11.8, 0], 28);
    for (const z of [-9.2, 9.2]) k.box(8, 2.8, 3.2, mat(0xe86b24, 0.45), [16, 17, z], 1.2);
    // Twin bow cable sheaves + draped recovery cable + stern A-frame
    for (const z of [-2.4, 2.4]) {
      const sheave = new THREE.Mesh(new THREE.TorusGeometry(4.8, 1.2, 10, 24), C.yellow());
      sheave.position.set(62, 14.5, z); g.add(sheave);
    }
    k.tube([[38, 13, 0], [64, 19, 0], [72, 6, 0]], 0.9, C.black());
    k.box(3.5, 14, 1.5, C.steel(), [-48, 11.8, -7]); k.box(3.5, 14, 1.5, C.steel(), [-48, 11.8, 7]);
    k.box(3.5, 1.6, 15.5, C.steel(), [-48, 25.5, 0]);
    return { group: g, top: 43, ports: [v(64, 8, 0), v(-52, 8, 0)], air: v(24, 42, 0), board: 78 };
  },
  'sea-cable'() {
    const g = new THREE.Group(), k = kit(g);
    k.box(106, 1.4, 44, C.sand(), [0, 0, 0], 0.4);
    for (const [rx, rz, rr_] of [[-32, -13, 3.2], [14, -14, 2.4], [-10, 14, 2.8]] as const) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rr_, 0), C.rock());
      rock.scale.set(1.3, 0.6, 1.1); rock.position.set(rx, 2, rz); g.add(rock);
    }
    k.tube([[-50, 4.4, 7], [-12, 4.4, -3], [24, 4.4, 4], [36, 4.4, 3]], 3.4, C.black());
    // Stepped cutaway end: steel armour wires -> copper tube -> white buffer -> glowing yellow fibres
    const end = k.sub([36, 4.4, 3], Math.PI / 2 + 0.08, 0);
    const ring = (r: number, m: THREE.Material, l: number) => {
      const c = new THREE.Mesh(cylg(r, r, l, 28), m); c.rotation.x = Math.PI / 2; c.position.z = l / 2; end.add(c);
    };
    ring(3.0, C.steel(), 2.8);
    ring(2.1, C.copper(), 5.2);
    ring(1.35, C.white(), 7.4);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const fx = Math.cos(a) * 0.6, fy = Math.sin(a) * 0.6;
      k.tube([[fx, fy, 7.2], [fx * 2.2, fy * 2.2, 12.5]], 0.24, C.fibre(), end);
    }
    return { group: g, top: 10, ports: [v(-50, 4.4, 7), v(48, 4.4, 3)], air: v(0, 8, 0), board: 56 };
  },
  repeater() {
    const g = new THREE.Group(), k = kit(g);
    k.box(114, 1.4, 38, C.sand(), [0, 0, 0], 0.4);
    const body = new THREE.Mesh(cylg(6.4, 6.4, 52, 28), mat(0x707880, 0.32, 0.84));
    body.rotation.z = Math.PI / 2; body.position.set(0, 7.6, 0); g.add(body);
    // Yellow visibility bands & cooling ribs
    for (const x of [-18, 18]) {
      const band = new THREE.Mesh(cylg(6.6, 6.6, 3.2, 28), C.yellow());
      band.rotation.z = Math.PI / 2; band.position.set(x, 7.6, 0); g.add(band);
    }
    for (const s of [-1, 1]) {
      const cone = new THREE.Mesh(cylg(2.2, 6.4, 11, 20), mat(0x5e656d, 0.35, 0.8));
      cone.rotation.z = (-s * Math.PI) / 2; cone.position.set(s * 31.5, 7.6, 0); g.add(cone);
      k.tube([[s * 37, 7.6, 0], [s * 47, 3.5, 2], [s * 56, 3.5, 0]], 2.1, C.black());
    }
    return { group: g, top: 15, ports: [v(-56, 3.5, 0), v(56, 3.5, 0)], air: v(0, 15, 0), board: 58 };
  },
  grapnel() {
    const g = new THREE.Group(), k = kit(g);
    k.box(64, 1.4, 44, C.sand(), [0, 0, 0], 0.4);
    // Seabed cable caught on the grapnel prongs
    k.tube([[-30, 3.2, 10], [-6, 6.8, 3], [6, 7.2, -2], [30, 3.2, -10]], 2.0, C.black());
    k.cyl(1.9, 28, C.steel(), [0, 7, 0], 14);
    k.cyl(3.2, 3, C.yellow(), [0, 34, 0], 14);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const p = new THREE.Mesh(new THREE.TorusGeometry(6.5, 1.35, 8, 18, Math.PI * 0.82), C.steel());
      p.position.set(Math.sin(a) * 6.5, 11, Math.cos(a) * 6.5);
      p.rotation.set(0, a - Math.PI / 2, Math.PI * 1.05); g.add(p);
    }
    k.tube([[0, 37, 0], [5, 48, -3], [12, 60, -8]], 0.75, mat(0xd2ad6a, 0.75));
    return { group: g, top: 60, ports: [v(12, 60, -8)], air: v(0, 36, 0), board: 44 };
  },
  'cable-drum'() {
    const g = new THREE.Group(), k = kit(g);
    // Steel A-frame cradle stand
    for (const x of [-17, 17]) {
      k.box(2.6, 2.2, 34, C.steel(), [x, 0, 0], 0.4);
      k.box(2.2, 24, 3.6, C.steel(), [x, 2, 0], 0.4);
    }
    const s = k.sub([0, 24, 0], 0, 0); s.rotation.z = Math.PI / 2;
    for (const x of [-14.5, 14.5]) { const f = new THREE.Mesh(cylg(22.5, 22.5, 2.6, 40), C.wood()); f.position.y = x; s.add(f); }
    s.add(new THREE.Mesh(cylg(17.2, 17.2, 26.5, 40), C.black()));
    for (let i = 0; i < 8; i++) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(17.8, 1.7, 8, 40), C.black());
      t.rotation.x = Math.PI / 2; t.position.y = -11.2 + i * 3.2; s.add(t);
    }
    k.tube([[0, 8, 18], [4, 2.2, 24], [12, 2.2, 28]], 1.7, C.black());
    return { group: g, top: 47, ports: [v(12, 3, 28)], air: v(0, 47, 0), board: 46 };
  },
  break() {
    const g = new THREE.Group(), k = kit(g);
    k.box(96, 1.4, 44, C.sand(), [0, 0, 0], 0.4);
    // Anchor gouge scar across the seabed
    k.box(16, 0.5, 36, mat(0x9b8967, 0.96), [0, 1.3, 0], 1).rotation.y = 0.25;
    k.tube([[-46, 4.4, 6], [-22, 4.4, -2], [-7, 5.0, 0]], 3.2, C.black());
    k.tube([[7, 5.0, 3], [24, 4.4, 6], [46, 4.4, -4]], 3.2, C.black());
    for (let i = 0; i < 6; i++) {
      const m = i % 2 ? C.fibre() : C.steel();
      k.tube([[-6.5, 5.0, -0.8 + i * 0.35], [-1.5, 5.8 + (i % 3) * 0.6, -1.6 + i * 0.7]], 0.32, m);
      k.tube([[6.5, 5.0, 2.0 + i * 0.35], [1.8, 5.8 + (i % 3) * 0.5, 1.5 + i * 0.65]], 0.32, m);
    }
    return { group: g, top: 10, ports: [v(-46, 4.4, 6), v(46, 4.4, -4)], air: v(0, 7, 0), board: 52 };
  },
};

/** A short example of a 34 mm armoured optical cable. The exposed fibres are schematic. */
export function armouredCableSample(): THREE.Group {
  const group = new THREE.Group();
  const shell = (r: number, start: number, end: number, y: number, z: number, material: THREE.Material) => {
    const mesh = new THREE.Mesh(cylg(r, r, end - start, 32), material);
    mesh.rotation.z = Math.PI / 2;
    mesh.position.set((start + end) / 2, y, z);
    group.add(mesh);
  };
  shell(1.7, -6, 0, 0, 0, C.black());
  shell(1.2, -6, 2.2, 0, 0, C.steel());
  for (let i = 0; i < 24; i++) {
    const angle = i * Math.PI / 12;
    shell(0.13, -0.1, 2.2, Math.cos(angle) * 1.3, Math.sin(angle) * 1.3, C.chrome());
  }
  shell(0.86, -6, 3.9, 0, 0, C.copper());
  shell(0.59, -6, 5.3, 0, 0, C.white());
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    shell(0.035, 5.29, 6.7, Math.cos(angle) * 0.25, Math.sin(angle) * 0.25, C.fibre());
  }
  return group;
}

/** Build one thing. Every mesh casts and takes shadows. */
export function buildProp(kind: PropKind): Built {
  const b = PROPS[kind]();
  b.group.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !(m.material as THREE.Material).transparent) { m.castShadow = true; m.receiveShadow = true; }
  });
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
      k.plane(170, 90, face('wb-sketch', 256, 136, (c, w, h) => {
        c.fillStyle = '#f8f9fa'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#2f6fd6'; c.lineWidth = 3;
        c.strokeRect(20, 48, 44, 34); c.strokeRect(106, 48, 44, 34); c.strokeRect(192, 48, 44, 34);
        c.strokeStyle = '#e0703a'; c.beginPath(); c.moveTo(64, 65); c.lineTo(106, 65); c.moveTo(150, 65); c.lineTo(192, 65); c.stroke();
        c.fillStyle = '#23703f'; c.fillRect(20, 20, 96, 8);
      }, 0.25), [0, 140, 2.08]);
      for (const [w, h, y] of [[184, 3, 88.5], [184, 3, 190]] as const) k.box(w, h, 3, C.alu(), [0, y, 1.5]);
      k.box(60, 2, 6, C.alu(), [0, 88, 4]);
      break;
    case 'shelf': {
      k.box(80, 180, 2, C.wood(), [0, 0, -14]);
      for (const x of [-39, 39]) k.box(2, 180, 30, C.wood(), [x, 0, 0]);
      for (let s = 0; s < 5; s++) k.box(76, 2, 28, C.wood(), [0, s * 43 + (s === 4 ? -6 : 0), 0]);
      const cols = [0xa83232, 0x2f5d8a, 0x3a7d44, 0xd9a43a, 0x5b4a8a, 0x2b2b2b];
      for (let s = 0; s < 4; s++) for (let i = 0; i < 9; i++) k.box(6.5, 22 + ((i * 7) % 6), 20, mat(cols[(i + s) % cols.length]!, 0.8), [-32 + i * 8, 2 + s * 43, 0]);
      break;
    }
    case 'window': {
      k.box(124, 114, 4, C.white(), [0, 88, 0], 0.4);
      k.box(130, 4, 10, C.wood(), [0, 86, 3], 0.4);
      k.plane(114, 104, new THREE.MeshStandardMaterial({ color: 0xc8e4f6, emissive: 0xa4d0f0, emissiveIntensity: 0.4, roughness: 0.05, metalness: 0.2 }), [0, 145, 2.1]);
      k.box(2.4, 104, 1.2, C.white(), [0, 93, 2.2]);
      k.box(114, 2.4, 1.2, C.white(), [0, 145, 2.2]);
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
  const S: Partial<Record<SceneryKind, ModelName[]>> = {
    desk: ['table', 'school-chair'], chair: ['school-chair'], 'side-table': ['side-table'],
    'coffee-table': ['coffee-table'], sofa: ['sofa'], 'tv-cabinet': ['tv-cabinet'],
    'teacher-desk': ['office-desk'], 'projector-screen': ['projector-screen'], plant: ['plant'],
  };
  for (const s of scenery) for (const m of S[s] ?? []) out.add(m);
  return [...out];
}

/** A room's floor texture. */
export function floorMaterial(kind: 'tiles' | 'wood', w: number, d: number): THREE.MeshStandardMaterial {
  const t = tex(`floor-${kind}`, 256, 256, (c, W, H) => {
    if (kind === 'tiles') {
      c.fillStyle = '#d7d3cb'; c.fillRect(0, 0, W, H);
      c.strokeStyle = '#beb9b0'; c.lineWidth = 3; c.strokeRect(0, 0, W, H);
      c.fillStyle = 'rgba(0,0,0,0.03)'; c.fillRect(0, 0, W / 2, H / 2); c.fillRect(W / 2, H / 2, W / 2, H / 2);
    } else {
      for (let i = 0; i < 8; i++) {
        c.fillStyle = ['#b38658', '#ab7d51', '#bc8f60', '#a6784d'][i % 4]!;
        c.fillRect(0, i * (H / 8), W, H / 8);
        c.fillStyle = 'rgba(0,0,0,0.16)'; c.fillRect(0, i * (H / 8), W, 2);
        c.fillRect(((i * 97) % W), i * (H / 8), 2, H / 8);
      }
    }
  }).clone();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(w / (kind === 'tiles' ? 60 : 160), d / (kind === 'tiles' ? 60 : 160));
  t.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map: t, roughness: kind === 'tiles' ? 0.58 : 0.52 });
}
