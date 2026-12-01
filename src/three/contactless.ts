import * as THREE from 'three';
import type { ContactDevice } from '../content/contactless.ts';
import { Builder } from './models.ts';

const material = (color: number, metalness = 0, roughness = 0.52) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness });
const copper = material(0xc18a52, 0.54), silver = material(0xcbd3d6, 0.64);
const pale = material(0xeceae2), black = material(0x202a2c), teal = material(0x194d50);
const carrier = material(0xc0b99e), chip = material(0x282626), gold = material(0xdbac50, 0.6);
const printInk = new THREE.MeshBasicMaterial({ color: 0x273435, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });

export function block(w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}

function disc(radius: number, height: number, mat: THREE.Material, y = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 64), mat);
  m.position.y = y;
  return m;
}

// Extrude a rounded outline rather than rounding the edges of a thick box. A card has
// millimetre-radius corners in plan even though the whole laminate is under 1 mm thick.
function outline(w: number, d: number, r: number) {
  const x = w / 2, z = d / 2, s = new THREE.Shape();
  s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.quadraticCurveTo(x, -z, x, -z + r);
  s.lineTo(x, z - r); s.quadraticCurveTo(x, z, x - r, z); s.lineTo(-x + r, z);
  s.quadraticCurveTo(-x, z, -x, z - r); s.lineTo(-x, -z + r); s.quadraticCurveTo(-x, -z, -x + r, -z);
  return s;
}
export function panel(w: number, d: number, h: number, r: number, mat: THREE.Material) {
  const geo = new THREE.ExtrudeGeometry(outline(w, d, r), { depth: h, bevelEnabled: false, curveSegments: 8 });
  geo.rotateX(-Math.PI / 2); geo.translate(0, -h / 2, 0);
  return new THREE.Mesh(geo, mat);
}

// Ink is a flat print on the part. It adds no thickness to the measured assembly.
export function print(text: string, w: number, d: number, color: string, y: number, x = 0, z = 0) {
  const c = document.createElement('canvas');
  c.width = 640; c.height = Math.max(48, Math.round(c.width * d / w));
  const ctx = c.getContext('2d')!;
  ctx.font = 'bold ' + Math.round(c.height * .72) + 'px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = color;
  ctx.fillText(text, c.width / 2, c.height / 2, c.width * .97);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const ink = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({
    map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, toneMapped: false,
  }));
  ink.rotation.x = -Math.PI / 2; ink.position.set(x, y, z);
  return ink;
}

function winding(w: number, d: number, round: boolean, turns: number, pitch: number, trace: number) {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < turns; i++) {
    const width = w - trace - 2 * i * pitch, depth = d - trace - 2 * i * pitch;
    const path = round ? new THREE.Path().absarc(0, 0, width / 2, 0, Math.PI * 2, false) : outline(width, depth, 4);
    const ring = path.getSpacedPoints(96).slice(0, -1);
    points.push(...ring.map(v => new THREE.Vector3(v.x, 0, -v.y)));
  }
  // Flat etched tracks use the published antenna footprint; turn pattern is illustrative.
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const geo = new THREE.TubeGeometry(curve, points.length, trace / 2, 5, false);
  geo.scale(1, 0.19, 1);
  return new THREE.Mesh(geo, copper);
}

function dipole() {
  const group = new THREE.Group();
  for (const side of [-1, 1]) {
    const s = new THREE.Shape();
    const vertices = [[0.6,1],[13,1],[22,4],[33,4],[33,11],[47,12],[47,-12],[33,-11],[33,-4],[22,-4],[13,-1],[0.6,-1]];
    vertices.forEach(([x,z], i) => i ? s.lineTo(side*x!,z!) : s.moveTo(side*x!,z!));
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: .025, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    group.add(new THREE.Mesh(g, silver));
  }
  return group;
}

function credential(id: Exclude<ContactDevice, 'smart-lock'>, b: Builder) {
  const round = id === 'nfc-sticker', uhf = id === 'uhf-inlay', lf = id === 'lf-badge';
  const w = round ? 25 : uhf ? 97 : 85.6, d = round ? 25 : uhf ? 27 : 53.98;
  const h = round || uhf ? .30 : .76;
  const sheet = (height: number, mat: THREE.Material) => round ? disc(w / 2, height, mat) : panel(w, d, height, uhf ? 1.2 : 3.18, mat);
  const face = sheet(h * .2, round ? black : uhf || lf ? pale : teal);
  const surface = h * .1;
  if (round) {
    face.add(print('NFC', 14, 4.4, 'white', surface));
  } else if (uhf) {
    face.add(print('UHF   /   EPC', 33, 5, '#263337', surface, -25, 0));
    for (let i = 0; i < 40; i++) {
      const bar = block(i % 3 === 0 ? .95 : .46, .002, 12, printInk, 6 + i * .9, surface);
      face.add(bar);
    }
  } else {
    const ink = lf ? '#18384c' : '#ffffff';
    face.add(print(lf ? 'STAFF  /  ID' : 'ACCESS PASS', 53, 8, ink, surface, -9, -9));
    face.add(print(lf ? 'PROXIMITY    125 kHz' : 'CONTACTLESS    13.56 MHz', 53, 4, ink, surface, -9, 13));
    for (let i = 0; i < 3; i++) face.add(block(2, .002, 16 + i * 5, printInk, 29 + i * 3.5, surface, -2));
  }
  b.part(id+'-face', [face], [0, h*.9, 0], [0,w*.4,0]);
  const layers: THREE.Object3D[] = [];
  const skinHeight = round || uhf ? 0 : h * .08;
  if (skinHeight) {
    const skin = sheet(skinHeight,pale);
    skin.position.y = skinHeight/2;
    layers.push(skin);
  }
  const base = sheet(h*.55-skinHeight, carrier);
  base.position.y = (h*.55+skinHeight)/2;
  b.part(id+'-core', [...layers,base], [0,0,0], [0,0,0]);
  const antenna = uhf ? dipole() : winding(round ? 21 : lf ? 69 : 77, round ? 21 : lf ? 39 : 45, round, lf ? 16 : 5, round ? .62 : lf ? .23 : .82, round ? .33 : lf ? .17 : .46);
  b.part(id+'-coil', [antenna], [0,h*.66,0], [0,w*.19,0]);
  const cx = uhf ? 0 : round ? 8 : -28, cz = uhf || round ? 0 : lf ? 16 : 19;
  const dieW = round || uhf ? 1.1 : 2.7;
  b.part(id+'-chip', [block(dieW*1.9,.04,dieW*.92,carrier), block(dieW*.4,.01,dieW*.75,gold,-dieW*.7,.024),
    block(dieW*.4,.01,dieW*.75,gold,dieW*.7,.024), block(dieW,.06,dieW,chip,0,.045)],
    [cx,h*.66,cz], [0,w*.28,0]);
}

function cylinderLock(b: Builder) {
  const id = 'smart-lock-';
  const cap = disc(16, 2.4, black);
  cap.add(print('TAP', 12, 4, '#e5e9e7', 1.2));
  b.part(id+'cap', [cap], [0,42.8,0], [0,64,0]);
  const board = disc(14.4, 1.1, teal);
  board.add(winding(26,26,true,3,.8,.48),block(4.8,1,4,chip,0,1.2),block(2,1,1.4,gold,5,1,3));
  board.children[0]!.position.y = .65;
  for (let i = 0; i < 6; i++) {
    board.add(block(1.2,.65,.7,i%2 ? black : gold,-5 + i*1.8,.88,5.2));
    board.add(block(.34,.15,1.4,silver,-1.9+i*.76,.68,-2.1));
  }
  b.part(id+'reader',[board],[0,39.2,0],[0,46,0]);
  const cell = disc(7.8,26.6,black);
  cell.add(disc(7.81,2.1,silver,10.5),disc(3.4,.4,gold,13.5),disc(7.81,.8,silver,-12.7));
  b.part(id+'cell',[cell],[0,20,0],[0,32,0]);
  const wall = new THREE.LatheGeometry([new THREE.Vector2(14.8,0),new THREE.Vector2(16,0),new THREE.Vector2(16,41.6),new THREE.Vector2(14.8,41.6),new THREE.Vector2(14.8,0)],64);
  b.part(id+'shell',[new THREE.Mesh(wall,silver)],[0,0,0],[0,18,0]);
  const body = new THREE.Group();
  for (const y of [-17,17]) {
    body.add(disc(8.5,26,silver,y),block(10,26,19,silver,0,y,9));
  }
  body.add(block(10,8,5,silver,0,0,16));
  b.part(id+'body',[body],[0,-30,0],[0,0,0]);
  b.part(id+'cam',[disc(9.2,8,black),block(10,8,16,black,0,0,-8)],[0,-30,0],[15,8,0]);
}

export function buildContactDevice(id: ContactDevice) {
  const b = new Builder();
  if (id === 'smart-lock') cylinderLock(b);
  else credential(id, b);
  return b.done();
}
