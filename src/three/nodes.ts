// The blocks of a journey or a network scene, in Archboard's look (../system-design-editor, same author): solid blocks
// with ink edges, a light sticker with a line icon on the top face, a rack server with status lights, drive bays and
// vents, cylinders for storage. Archboard draws them as SVG; this is the same design built in three.js.
import * as THREE from 'three';
import { INK } from './models.ts';
import { LINE_ICONS } from './lineicons.ts';

export type NodeShape = 'chip' | 'box' | 'server' | 'disk' | 'tower' | 'router' | 'building' | 'coil' | 'tag';

/** Height of each block: where its label and the packet attach. */
export const H: Record<NodeShape, number> = { chip: 6, box: 18, server: 48, disk: 26, tower: 70, router: 12, building: 56, coil: 10, tag: 4 };

/** The icon a block shows on its sticker when the content does not name one. */
export const DEFAULT_ICON: Record<NodeShape, string | null> = {
  chip: 'chip', box: 'window', server: null, disk: 'db', tower: 'radio', router: 'route', building: 'gate', coil: null, tag: null,
};

// ---- stickers: a canvas (light rounded square, dark ring, the line icon), one texture per icon, drawn once.
const textures = new Map<string, THREE.CanvasTexture>();
const STICKER_INK = '#1d1b18', STICKER_FACE = '#fffbf2';

function sticker(name: string, ready: () => void): THREE.CanvasTexture {
  const hit = textures.get(name);
  if (hit) return hit;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const g = c.getContext('2d')!;
  const frame = () => {
    g.clearRect(0, 0, 128, 128);
    g.beginPath(); g.roundRect(6, 6, 116, 116, 22); g.fillStyle = STICKER_FACE; g.fill(); g.lineWidth = 7; g.strokeStyle = STICKER_INK; g.stroke();
  };
  frame();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="256" height="256" fill="none" stroke="${STICKER_INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${LINE_ICONS[name] ?? LINE_ICONS.cube}</svg>`;
  const img = new Image();
  img.onload = () => { g.drawImage(img, 26, 26, 76, 76); t.needsUpdate = true; ready(); };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  textures.set(name, t);
  return t;
}

function stickerOn(g: THREE.Group, name: string, size: number, y: number, ready: () => void) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: sticker(name, ready), transparent: true }));
  m.rotation.x = -Math.PI / 2; m.position.y = y + 0.4; m.userData.sticker = true; g.add(m);
}

const DARK = new THREE.MeshBasicMaterial({ color: 0x1d1b18, transparent: true, opacity: 0.55 });
const LED = new THREE.MeshBasicMaterial({ color: 0x35b058 });

/** The front of a rack server: grooves between three units; in each a status light and a drive bay (front) and two vent slots (side). */
function rackFront(g: THREE.Group, w: number, h: number, d: number) {
  const units = 3, u = h / units, add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); g.add(mesh); };
  for (let k = 1; k < units; k++) {
    add(new THREE.BoxGeometry(w, 0.9, 0.5), DARK, 0, k * u, d / 2 + 0.25);
    add(new THREE.BoxGeometry(0.5, 0.9, d), DARK, w / 2 + 0.25, k * u, 0);
  }
  for (let k = 0; k < units; k++) {
    const y = u * (k + 0.5);
    add(new THREE.BoxGeometry(3.2, 3.2, 1), LED, -w / 2 + 5, y, d / 2 + 0.4);
    add(new THREE.BoxGeometry(11, 3, 0.6), DARK, -w / 2 + 14, y, d / 2 + 0.3);
    for (const dy of [-2, 2]) add(new THREE.BoxGeometry(0.6, 1, 11), DARK, w / 2 + 0.3, y + dy, -d / 4);
  }
}

/** Build one block, standing on the ground at the origin. `m` is its role-coloured material; `icon` overrides the sticker's icon. */
export function buildNode(shape: NodeShape, m: THREE.Material, icon: string | undefined, ready: () => void): THREE.Group {
  const g = new THREE.Group(), h = H[shape];
  const box = (w: number, hh: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => {
    const geo = new THREE.BoxGeometry(w, hh, d), mesh = new THREE.Mesh(geo, mat); mesh.position.set(x, y, z);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), INK)); g.add(mesh);
  };
  const icn = icon ?? DEFAULT_ICON[shape];
  if (shape === 'disk') {
    const geo = new THREE.CylinderGeometry(18, 18, h, 28), mesh = new THREE.Mesh(geo, m); mesh.position.y = h / 2;
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 40), INK)); g.add(mesh);
    if (icn) stickerOn(g, icn, 24, h, ready);
  } else if (shape === 'coil') {
    // A flat loop of wire (an aerial) lying on a small pad: the part that picks up or sends the radio field.
    box(40, 4, 40, m, 0, 2, 0);
    const geo = new THREE.TorusGeometry(14, 3.2, 8, 32), ring = new THREE.Mesh(geo, m);
    ring.rotation.x = Math.PI / 2; ring.position.y = 7; ring.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 60), INK)); g.add(ring);
  } else {
    const [w, d] = shape === 'chip' ? [34, 34] : shape === 'tag' ? [44, 28] : shape === 'tower' ? [16, 16] : shape === 'router' ? [46, 30] : shape === 'building' ? [44, 44] : shape === 'server' ? [30, 30] : [42, 30];
    box(w, h, d, m, 0, h / 2, 0);
    if (shape === 'router') {
      for (const ax of [-14, 14]) box(3, 24, 3, m, ax, h + 12, -10);
      for (const lx of [-10, 0, 10]) { const led = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 1), LED); led.position.set(lx, h / 2, d / 2 + 0.4); g.add(led); }
    }
    if (shape === 'tower') box(30, 4, 4, m, 0, h - 8, 0);
    if (shape === 'server') rackFront(g, w, h, d);
    if (icn) stickerOn(g, icn, shape === 'chip' ? 24 : shape === 'router' ? 20 : shape === 'building' ? 26 : shape === 'tower' ? 12 : 24, h, ready);
  }
  return g;
}
