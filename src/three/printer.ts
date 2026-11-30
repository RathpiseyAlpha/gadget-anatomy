// A detailed 3D all-in-one inkjet printer (420 × 320 × 155 mm, typical home A4 size) and its depth-2
// printhead carriage assembly. Built in millimetres: +X right, +Y up, +Z front. No brand logos.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Model } from './models.ts';

const std = (color: number, roughness = 0.52, metalness = 0.06) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness: metalness > 0.7 ? roughness * 0.72 : roughness,
    metalness,
    envMapIntensity: metalness > 0.7 ? 1.85 : 0.45,
  });

const PM = {
  shell: std(0xf2efe9, 0.52, 0.04),
  shellDark: std(0x2d3138, 0.56, 0.08),
  trim: std(0x474d56, 0.48, 0.14),
  tray: std(0x25282e, 0.62, 0.06),
  guide: std(0x2c6eb8, 0.48, 0.05),
  steel: std(0xcad0d6, 0.24, 0.9),
  brass: std(0xd4a442, 0.28, 0.88),
  copper: std(0xc67844, 0.3, 0.85),
  rubber: std(0x1b1d21, 0.84, 0.02),
  foam: std(0xfaf8f3, 0.92, 0),
  paper: std(0xfcfbf8, 0.88, 0),
  glass: new THREE.MeshStandardMaterial({ color: 0xbcd4e6, roughness: 0.08, metalness: 0.12, transparent: true, opacity: 0.48 }),
  pcb: std(0x1f6b3c, 0.58, 0.1),
  psuPcb: std(0x8a6d3b, 0.65, 0.08),
  chip: std(0x17191d, 0.42, 0.1),
  screen: std(0x131b26, 0.2, 0.15),
  screenGlow: new THREE.MeshStandardMaterial({ color: 0x3b86c8, emissive: 0x2a6ca8, emissiveIntensity: 0.65, roughness: 0.25 }),
  ledGreen: new THREE.MeshStandardMaterial({ color: 0x38b354, emissive: 0x2a9442, emissiveIntensity: 0.95 }),
  ledBlue: new THREE.MeshStandardMaterial({ color: 0x3898e8, emissive: 0x2a78c8, emissiveIntensity: 0.9 }),
  ledScan: new THREE.MeshStandardMaterial({ color: 0xe6f6ff, emissive: 0x8cd2ff, emissiveIntensity: 1.1 }),
  cyan: std(0x00a4e0, 0.36, 0.05),
  magenta: std(0xd92678, 0.36, 0.05),
  yellow: std(0xf0be18, 0.36, 0.05),
  blackInk: std(0x181a1f, 0.4, 0.06),
  xfmr: std(0xdcb428, 0.45, 0.1),
  ribbon: std(0xe5dfd2, 0.55, 0.05),
  encoder: new THREE.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.55 }),
};

const box = (w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
};
const rbox = (w: number, h: number, d: number, r: number, mat: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, Math.min(w, h, d) * 0.42)), mat);
  m.position.set(x, y, z);
  return m;
};
const cyl = (r: number, h: number, mat: THREE.Material, x = 0, y = 0, z = 0, seg = 24) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat);
  m.position.set(x, y, z);
  return m;
};

function computeAnchors(parts: THREE.Object3D[]) {
  const size = new THREE.Vector3();
  for (const p of parts) {
    p.updateWorldMatrix(true, true);
    let best: THREE.Box3 | null = null, area = -1;
    p.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !m.visible) return;
      const b = new THREE.Box3().setFromObject(m, true);
      b.getSize(size);
      const a = Math.max(size.x * size.z, size.x * size.y, size.y * size.z);
      if (a > area) { area = a; best = b; }
    });
    const b: THREE.Box3 = best ?? new THREE.Box3().setFromObject(p);
    const c = b.getCenter(new THREE.Vector3());
    const top = new THREE.Vector3(c.x, b.max.y, c.z);
    p.userData.anchor = top.sub(p.getWorldPosition(new THREE.Vector3()));
  }
}

class PBuilder {
  object = new THREE.Group();
  parts: THREE.Group[] = [];
  part(id: string, kids: THREE.Object3D[], home: [number, number, number], lift: [number, number, number]) {
    const g = new THREE.Group();
    kids.forEach((k) => g.add(k));
    g.position.set(...home);
    g.userData = { id, home: new THREE.Vector3(...home), lift: new THREE.Vector3(...lift) };
    this.parts.push(g);
    this.object.add(g);
    return g;
  }
  done(): Model {
    computeAnchors(this.parts);
    return { object: this.object, parts: this.parts };
  }
}

/** Top-level 3D All-in-One Inkjet Printer (12 parts, 7 layers, flush when assembled at t=0). */
export function buildPrinter(): Model {
  const b = new PBuilder();
  const W = 420, D = 310;

  // 1. Paper tray & base chassis (Layer 7)
  const base = new THREE.Group();
  // Bottom pan & four rubber feet
  base.add(rbox(W, 14, D, 4, PM.tray, 0, 11, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    base.add(cyl(12, 4, PM.rubber, sx * (W / 2 - 28), 2, sz * (D / 2 - 26), 18));
  }
  // Internal structural side bulkheads
  base.add(box(12, 76, D - 32, PM.shellDark, -W / 2 + 12, 54, -4));
  base.add(box(12, 76, D - 32, PM.shellDark, W / 2 - 12, 54, -4));
  base.add(box(W - 24, 72, 10, PM.shellDark, 0, 52, -D / 2 + 14));
  // Rear paper input tray backing + A4 sheet stack + blue adjustable paper guides
  const rearTray = new THREE.Group();
  rearTray.position.set(0, 74, -D / 2 + 28);
  rearTray.rotation.x = -0.34;
  rearTray.add(rbox(236, 110, 6, 3, PM.shellDark, 0, 36, -6));
  rearTray.add(box(210, 96, 10, PM.paper, 0, 32, 3));
  rearTray.add(box(8, 72, 14, PM.guide, -109, 26, 3));
  rearTray.add(box(8, 72, 14, PM.guide, 109, 26, 3));
  base.add(rearTray);
  // Flat print platen bed under the carriage path
  base.add(box(276, 8, 66, PM.trim, -14, 28, 22));
  for (let i = 0; i < 9; i++) {
    base.add(box(14, 2, 58, PM.rubber, -134 + i * 30, 32.5, 22));
  }
  b.part('pr-tray', [base], [0, 0, 0], [0, -24, 0]);

  // 2. Internal switching Power Supply (Layer 6)
  const psu = new THREE.Group();
  psu.add(box(112, 3, 66, PM.psuPcb, 0, 0, 0));
  psu.add(box(26, 22, 24, PM.xfmr, -10, 12, 0));
  psu.add(cyl(9, 24, PM.chip, -36, 13, -12, 18));
  psu.add(cyl(7, 18, PM.chip, 22, 10, -14, 16));
  psu.add(cyl(7, 18, PM.chip, 38, 10, -14, 16));
  psu.add(box(4, 24, 42, PM.steel, 8, 13, 6));
  psu.add(box(20, 16, 18, PM.shellDark, -46, 9, 18)); // AC mains socket
  psu.add(cyl(2, 8, PM.brass, -49, 9, 18, 10).rotateX(Math.PI / 2));
  psu.add(cyl(2, 8, PM.brass, -43, 9, 18, 10).rotateX(Math.PI / 2));
  b.part('pr-psu', [psu], [-128, 22, -72], [-80, 18, -50]);

  // 3. Main Controller Board with Wi-Fi & USB/Ethernet (Layer 5)
  const board = new THREE.Group();
  board.add(box(134, 2.5, 86, PM.pcb, 0, 0, 0));
  board.add(box(22, 3.2, 22, PM.chip, -12, 2.8, -6)); // Main ARM printer SoC
  board.add(box(14, 2.6, 10, PM.chip, 18, 2.5, -14)); // RAM buffer
  board.add(box(12, 2.6, 12, PM.chip, -42, 2.5, 16)); // Motor driver IC
  board.add(box(12, 2.6, 12, PM.chip, -20, 2.5, 22)); // Stepper driver IC
  board.add(box(24, 4, 18, PM.steel, 34, 3.2, 16));   // Shielded Wi-Fi module
  board.add(box(16, 14, 16, PM.steel, -44, 8, -36));  // Rear USB-B port
  board.add(box(18, 15, 18, PM.steel, -18, 8.5, -36));// Rear Ethernet port
  board.add(box(38, 6, 6, PM.ribbon, 18, 4.2, 34));   // Carriage ribbon header
  for (let i = 0; i < 6; i++) board.add(cyl(3.2, 7, PM.steel, -54 + i * 10, 4.8, -14, 12));
  b.part('pr-board', [board], [116, 24, -68], [90, 24, -40]);

  // 4. Paper Feed Rollers & Gear Shaft (Layer 5)
  const rollers = new THREE.Group();
  // Main rear pickup shaft + front pinch shaft
  const shaft1 = cyl(4.5, 290, PM.steel, 0, 0, 0, 16); shaft1.rotation.z = Math.PI / 2; rollers.add(shaft1);
  const shaft2 = cyl(3.8, 290, PM.steel, 0, -6, 48, 16); shaft2.rotation.z = Math.PI / 2; rollers.add(shaft2);
  for (const x of [-96, -32, 32, 96]) {
    const r1 = cyl(13, 24, PM.rubber, x, 0, 0, 22); r1.rotation.z = Math.PI / 2; rollers.add(r1);
    const r2 = cyl(9, 18, PM.rubber, x, -6, 48, 18); r2.rotation.z = Math.PI / 2; rollers.add(r2);
  }
  // White drive gear on left end
  const gear = cyl(17, 7, PM.shell, -142, 0, 0, 20); gear.rotation.z = Math.PI / 2; rollers.add(gear);
  const gear2 = cyl(12, 6, PM.shell, -142, -6, 48, 18); gear2.rotation.z = Math.PI / 2; rollers.add(gear2);
  b.part('pr-rollers', [rollers], [-12, 42, -16], [0, 32, 16]);

  // 5. Drive Motors (carriage motor + paper feed motor) (Layer 4)
  const motors = new THREE.Group();
  const m1 = cyl(19, 44, PM.steel, -158, 0, 0, 24); m1.rotation.z = Math.PI / 2; motors.add(m1);
  const p1 = cyl(7, 12, PM.brass, -132, 0, 0, 16); p1.rotation.z = Math.PI / 2; motors.add(p1);
  const m2 = cyl(17, 40, PM.steel, 146, 4, 24, 24); m2.rotation.z = Math.PI / 2; motors.add(m2);
  const p2 = cyl(7, 12, PM.brass, 122, 4, 24, 16); p2.rotation.z = Math.PI / 2; motors.add(p2);
  motors.add(box(12, 38, 36, PM.trim, -138, 0, 0));
  motors.add(box(12, 36, 34, PM.trim, 128, 4, 24));
  b.part('pr-motor', [motors], [0, 48, 6], [0, 48, 30]);

  // 6. Printhead Carriage + Steel Guide Rail + Encoder Strip + Timing Belt (Layer 4 — OPENABLE!)
  const head = new THREE.Group();
  const rail = cyl(5, 340, PM.steel, 0, 6, -12, 18); rail.rotation.z = Math.PI / 2; head.add(rail);
  head.add(box(336, 6, 1.5, PM.encoder, 0, 18, -20)); // Optical encoder strip
  head.add(box(330, 5, 3, PM.rubber, 0, 8, -22));     // Toothed timing belt
  // Carriage shuttle body positioned along the rail
  const shuttle = new THREE.Group();
  shuttle.position.set(-24, 2, 4);
  shuttle.add(rbox(92, 42, 62, 4, PM.shellDark, 0, 6, 0));
  shuttle.add(box(78, 6, 46, PM.copper, 0, -16, 4));  // Bottom micro-nozzle plate
  shuttle.add(box(82, 8, 12, PM.trim, 0, 26, -24));   // Rear latch hinge rail
  shuttle.add(box(20, 28, 3, PM.ribbon, 54, 4, -14)); // Trailing flat flex ribbon loop
  head.add(shuttle);
  b.part('pr-head', [head], [-4, 56, 22], [0, 62, 45]);

  // 7. Four Snap-in CMYK Ink Cartridges (Layer 3)
  const ink = new THREE.Group();
  const tanks: [number, number, THREE.Material][] = [
    [-28, 22, PM.blackInk],
    [-6, 16, PM.cyan],
    [12, 16, PM.magenta],
    [30, 16, PM.yellow],
  ];
  for (const [x, w, mat] of tanks) {
    ink.add(rbox(w, 34, 42, 2.5, PM.shell, x, 0, 0));
    ink.add(box(w - 2, 7, 40, mat, x, 17, 0));        // Colour-coded top cap
    ink.add(box(w - 4, 22, 4, mat, x, -1, 20));       // Front ink level window
    ink.add(box(w - 5, 10, 2, PM.brass, x, -8, -21)); // Gold chip contacts
  }
  b.part('pr-ink', [ink], [-28, 72, 28], [0, 96, 52]);

  // 8. Sculpted Upper Shell Wrap (Layer 3)
  const shell = new THREE.Group();
  // Left, right, rear, and top trim panels enclosing the mechanism
  shell.add(rbox(32, 74, D - 18, 5, PM.shell, -W / 2 + 16, 0, 0));
  shell.add(rbox(32, 74, D - 18, 5, PM.shell, W / 2 - 16, 0, 0));
  shell.add(rbox(W - 44, 74, 18, 4, PM.shell, 0, 0, -D / 2 + 12));
  shell.add(rbox(W - 44, 14, 72, 3, PM.shell, 0, 30, -D / 2 + 48));
  shell.add(rbox(W - 44, 14, 56, 3, PM.shell, 0, 30, D / 2 - 36));
  shell.add(box(W - 60, 22, 12, PM.shellDark, 0, 18, D / 2 - 10)); // Front access brow
  b.part('pr-shell', [shell], [0, 62, 0], [0, 86, 0]);

  // 9. Angled Front Control Panel (Layer 2)
  const panel = new THREE.Group();
  const face = new THREE.Group();
  face.rotation.x = -0.58;
  face.add(rbox(156, 44, 14, 4, PM.shellDark, 0, 0, 0));
  face.add(box(58, 28, 2, PM.screen, -28, 0, 7.2));
  face.add(box(50, 22, 1.5, PM.screenGlow, -28, 0, 7.8));
  face.add(cyl(5, 3, PM.shell, 22, 8, 7.5, 16).rotateX(Math.PI / 2));  // Copy button
  face.add(cyl(5, 3, PM.shell, 40, 8, 7.5, 16).rotateX(Math.PI / 2));  // OK button
  face.add(cyl(4.5, 3, PM.magenta, 58, 8, 7.5, 16).rotateX(Math.PI / 2)); // Stop button
  face.add(cyl(3.2, 2.5, PM.ledGreen, 22, -10, 7.5, 12).rotateX(Math.PI / 2)); // Power LED
  face.add(cyl(3.2, 2.5, PM.ledBlue, 40, -10, 7.5, 12).rotateX(Math.PI / 2));  // Wi-Fi LED
  panel.add(face);
  b.part('pr-panel', [panel], [106, 94, D / 2 - 14], [75, 70, 95]);

  // 10. Flatbed Optical Scanner Bed + Glass Platen + CIS Scan Bar (Layer 2)
  const scanner = new THREE.Group();
  // Perimeter bezel framing the A4 glass window
  scanner.add(rbox(W, 20, 34, 4, PM.shell, 0, 0, -D / 2 + 17));
  scanner.add(rbox(W, 20, 34, 4, PM.shell, 0, 0, D / 2 - 17));
  scanner.add(rbox(48, 20, D - 60, 4, PM.shell, -W / 2 + 24, 0, 0));
  scanner.add(rbox(48, 20, D - 60, 4, PM.shell, W / 2 - 24, 0, 0));
  scanner.add(box(W - 88, 3, D - 60, PM.glass, 0, 7, 0)); // Glass platen
  // Internal moving LED/CIS scan bar & chrome slide rod
  const scanRod = cyl(3, W - 104, PM.steel, 0, -2, 0, 12); scanRod.rotation.z = Math.PI / 2; scanner.add(scanRod);
  scanner.add(box(24, 9, D - 74, PM.shellDark, -64, 0, 0));
  scanner.add(box(6, 2.5, D - 82, PM.ledScan, -64, 5, 0)); // Glowing scan light strip
  b.part('pr-scanner', [scanner], [0, 114, 0], [0, 125, -20]);

  // 11. Hinged Scanner Lid with Foam Document Pad (Layer 1)
  const lid = new THREE.Group();
  lid.add(rbox(W - 4, 14, D - 4, 5, PM.shell, 0, 7, 0));
  lid.add(box(W - 64, 4, D - 54, PM.foam, 0, -1, 0)); // White document backing mat
  lid.add(box(24, 14, 16, PM.trim, -135, -3, -D / 2 + 10)); // Left hinge
  lid.add(box(24, 14, 16, PM.trim, 135, -3, -D / 2 + 10));  // Right hinge
  b.part('pr-lid', [lid], [0, 126, 0], [0, 178, -60]);

  // 12. Pull-out Paper Output Tray with Printed Colour-Bar Sheet (Layer 1)
  const output = new THREE.Group();
  output.add(rbox(244, 7, 108, 3, PM.tray, 0, 0, 0));
  output.add(box(244, 10, 6, PM.trim, 0, 5, 52)); // Paper catch lip
  // Printed A4 page with crisp CMYK test bars
  output.add(box(196, 1.5, 92, PM.paper, 0, 4.5, -2));
  output.add(box(40, 0.8, 12, PM.cyan, -60, 5.5, -18));
  output.add(box(40, 0.8, 12, PM.magenta, -16, 5.5, -18));
  output.add(box(40, 0.8, 12, PM.yellow, 28, 5.5, -18));
  output.add(box(32, 0.8, 12, PM.blackInk, 68, 5.5, -18));
  for (let row = 0; row < 4; row++) {
    output.add(box(150 - row * 18, 0.6, 5, PM.trim, -8 - row * 9, 5.5, 4 + row * 11));
  }
  b.part('pr-output', [output], [-10, 22, D / 2 - 44], [0, 20, 110]);

  return b.done();
}

/** Depth-2 Printhead Carriage Assembly (6 detailed parts, 5 layers, millimetre scale). */
export function buildPrinthead(): Model {
  const b = new PBuilder();

  // 1. Precision Carriage Frame with brass linear bushings (Layer 5)
  const frame = new THREE.Group();
  frame.add(rbox(114, 16, 76, 4, PM.shellDark, 0, 8, 0));
  frame.add(box(10, 56, 76, PM.shellDark, -52, 34, 0));
  frame.add(box(10, 56, 76, PM.shellDark, 52, 34, 0));
  frame.add(box(114, 56, 10, PM.shellDark, 0, 34, -33));
  // Rear linear rail bushing sleeves
  const bushL = cyl(9, 18, PM.brass, -38, 22, -42, 20); bushL.rotation.z = Math.PI / 2; frame.add(bushL);
  const bushR = cyl(9, 18, PM.brass, 38, 22, -42, 20); bushR.rotation.z = Math.PI / 2; frame.add(bushR);
  b.part('prhead-frame', [frame], [0, 0, 0], [0, -18, 0]);

  // 2. Micro-Nozzle Plate (bottom copper/steel plate with four CMYK jet rows) (Layer 4)
  const nozzles = new THREE.Group();
  nozzles.add(box(88, 3.5, 48, PM.copper, 0, 0, 4));
  nozzles.add(box(76, 1.5, 38, PM.steel, 0, -2.2, 4));
  const rowCols = [PM.blackInk, PM.cyan, PM.magenta, PM.yellow];
  rowCols.forEach((mat, idx) => {
    const x = -28 + idx * 19;
    for (let j = 0; j < 7; j++) {
      nozzles.add(cyl(1.1, 1.6, mat, x, -3.2, -10 + j * 4.6, 8));
    }
  });
  b.part('prhead-nozzles', [nozzles], [0, -2, 0], [0, -40, 0]);

  // 3. Optical Encoder Sensor (Layer 4)
  const sensor = new THREE.Group();
  sensor.add(box(22, 18, 12, PM.chip, 0, 0, 0));
  sensor.add(box(18, 2, 14, PM.pcb, 0, -9, 0));
  sensor.add(box(6, 12, 4, PM.ledBlue, 0, 2, -6));
  sensor.add(box(64, 8, 1.2, PM.encoder, 0, 2, -9)); // Segment of encoder strip
  b.part('prhead-sensor', [sensor], [0, 44, -44], [0, 26, -55]);

  // 4. Thermal Heater & Contact Driver Flex (Layer 3)
  const chip = new THREE.Group();
  chip.add(box(84, 34, 2.5, PM.copper, 0, 0, 0));   // Flex PCB substrate
  chip.add(box(22, 16, 4, PM.chip, 0, -2, 2.5));    // Thermal driver IC
  for (let r = 0; r < 3; r++) for (let c = 0; c < 10; c++) {
    chip.add(cyl(1.6, 1.2, PM.brass, -34 + c * 7.5, -10 + r * 10, -1.6, 10).rotateX(Math.PI / 2));
  }
  b.part('prhead-chip', [chip], [0, 32, -26], [0, 32, -24]);

  // 5. Cutaway CMYK Ink Chambers with sponge & seal rings (Layer 2)
  const tanks = new THREE.Group();
  const specs: [number, number, THREE.Material][] = [
    [-31, 26, PM.blackInk],
    [-6, 19, PM.cyan],
    [15, 19, PM.magenta],
    [36, 19, PM.yellow],
  ];
  for (const [x, w, mat] of specs) {
    tanks.add(rbox(w, 42, 50, 3, PM.shell, x, 0, 0));
    tanks.add(box(w - 4, 30, 40, mat, x, -2, 5.5));   // Visible ink reservoir
    tanks.add(box(w - 2, 7, 48, mat, x, 21, 0));      // Colour top cap
    tanks.add(cyl(5.5, 4, PM.rubber, x, -22, 4, 16)); // Ink seal gasket
  }
  b.part('prhead-tanks', [tanks], [0, 40, 6], [0, 66, 26]);

  // 6. Spring-Loaded Locking Latches (Layer 1)
  const latches = new THREE.Group();
  latches.add(box(98, 6, 12, PM.trim, 0, 0, -18));
  for (const [x, mat] of [[-31, PM.blackInk], [-6, PM.cyan], [15, PM.magenta], [36, PM.yellow]] as const) {
    latches.add(rbox(14, 7, 36, 2, PM.shellDark, x, 3, 2));
    latches.add(box(10, 4, 10, mat, x, 6.5, 16));
  }
  b.part('prhead-latches', [latches], [0, 66, 4], [0, 102, 18]);

  return b.done();
}

const LM = {
  body: std(0xeae6de, 0.54, 0.04),
  dark: std(0x282c32, 0.58, 0.08),
  mid: std(0x525862, 0.5, 0.12),
  drum: std(0x1f8a58, 0.14, 0.45),        // Glossy emerald-green OPC photoconductor drum
  fuserHot: std(0xc94228, 0.28, 0.22),    // Red-orange Teflon fuser heat roller
  fuserPress: std(0x7c2c24, 0.72, 0.05),  // Silicone fuser pressure roller
  fuserGlow: new THREE.MeshStandardMaterial({ color: 0xff9238, emissive: 0xff6218, emissiveIntensity: 1.1 }),
  laserBeam: new THREE.MeshStandardMaterial({ color: 0xff3b3b, emissive: 0xff2222, emissiveIntensity: 1.3 }),
  mirror: std(0xe2e8ee, 0.06, 0.96),      // Polygon & deflection optical mirrors
  tonerPowder: std(0x141518, 0.95, 0.02),
  nylon: std(0xf2efe6, 0.45, 0.04),
  warn: std(0xe8a41c, 0.42, 0.05),
};

/** Top-level 3D Office Laser Printer (13 parts, 7 layers, 380 × 360 × 215 mm, flush at t=0). */
export function buildLaserPrinter(): Model {
  const b = new PBuilder();
  const W = 380, D = 350;

  // 1. Pull-out Bottom Paper Cassette & Steel Base Frame (Layer 7)
  const cassette = new THREE.Group();
  cassette.add(rbox(W - 8, 12, D - 8, 4, LM.dark, 0, 10, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cassette.add(cyl(13, 4, PM.rubber, sx * (W / 2 - 28), 2, sz * (D / 2 - 28), 16));
  }
  // Removable paper drawer front & tray cavity
  cassette.add(rbox(264, 48, 304, 4, LM.body, 0, 38, 18));
  cassette.add(box(246, 36, 286, LM.dark, 0, 44, 16));
  cassette.add(box(212, 26, 272, PM.paper, 0, 39, 14)); // Crisp A4 paper ream inside drawer
  cassette.add(box(8, 30, 120, PM.guide, -110, 42, 14));
  cassette.add(box(8, 30, 120, PM.guide, 110, 42, 14));
  cassette.add(rbox(112, 14, 12, 3, LM.mid, 0, 38, D / 2 + 2)); // Drawer pull handle
  // Inner structural metal side chassis walls
  cassette.add(box(8, 124, D - 44, LM.mid, -W / 2 + 22, 92, -6));
  cassette.add(box(8, 124, D - 44, LM.mid, W / 2 - 22, 92, -6));
  b.part('ls-cassette', [cassette], [0, 0, 0], [0, -24, 0]);

  // 2. Heavy-Duty Power Supply & Fuser Triac Board (Layer 6)
  const psu = new THREE.Group();
  psu.add(box(128, 3, 140, PM.psuPcb, 0, 0, 0));
  psu.add(box(32, 26, 30, PM.xfmr, -18, 14, -12));
  psu.add(cyl(11, 28, PM.chip, -44, 15, 24, 18));
  psu.add(cyl(9, 22, PM.chip, -18, 12, 34, 16));
  psu.add(box(5, 28, 56, PM.steel, 24, 15, -16));
  psu.add(box(26, 18, 22, LM.dark, -44, 10, -54)); // IEC C14 mains socket
  psu.add(box(18, 16, 16, PM.guide, 32, 9, 32));   // Fuser AC relay
  b.part('ls-psu', [psu], [-94, 72, -62], [-95, 20, -40]);

  // 3. Formatter Logic Board & High-Voltage Contacts (Layer 6)
  const board = new THREE.Group();
  board.add(box(4, 116, 154, PM.pcb, 0, 0, 0));
  board.add(box(4, 24, 24, PM.chip, 4, 12, -10));    // Main printer processor
  board.add(box(4, 14, 22, PM.chip, 4, -18, -14));   // Page-buffer DRAM
  board.add(box(5, 22, 18, PM.steel, 4, 24, 34));    // Wi-Fi radio shield
  board.add(box(14, 16, 18, PM.steel, -6, -34, -64));// USB-B port
  board.add(box(16, 18, 20, PM.steel, -6, -8, -64)); // Ethernet port
  for (let i = 0; i < 4; i++) board.add(cyl(3.2, 6, PM.brass, -4, -36 + i * 22, 46, 12).rotateZ(Math.PI / 2));
  b.part('ls-board', [board], [W / 2 - 32, 118, -14], [95, 22, 0]);

  // 4. Main Drive Motor & Synchronised Gear Train (Layer 5)
  const drive = new THREE.Group();
  const motor = cyl(24, 46, PM.steel, 0, 0, 0, 24); motor.rotation.z = Math.PI / 2; drive.add(motor);
  drive.add(box(8, 86, 126, LM.mid, 24, 8, -10));
  for (const [y, z, r] of [[0, 0, 14], [22, -22, 22], [-10, -42, 18], [26, -62, 20], [-20, 28, 16]] as const) {
    const g = cyl(r, 8, LM.nylon, 31, y, z, 20); g.rotation.z = Math.PI / 2; drive.add(g);
    const hub = cyl(4, 11, PM.steel, 31, y, z, 12); hub.rotation.z = Math.PI / 2; drive.add(hub);
  }
  b.part('ls-drive', [drive], [-W / 2 + 44, 108, 4], [-90, 34, 12]);

  // 5. Pickup & Registration Paper Rollers (Layer 5)
  const pickup = new THREE.Group();
  const s1 = cyl(4.5, 236, PM.steel, 0, 0, 0, 14); s1.rotation.z = Math.PI / 2; pickup.add(s1);
  const s2 = cyl(5, 236, PM.steel, 0, 18, -42, 14); s2.rotation.z = Math.PI / 2; pickup.add(s2);
  // Central D-shaped pickup roller + registration pinch rollers
  const dRoll = cyl(15, 36, PM.rubber, 0, 0, 0, 22); dRoll.rotation.z = Math.PI / 2; pickup.add(dRoll);
  for (const x of [-74, -24, 24, 74]) {
    const r = cyl(9, 20, PM.rubber, x, 18, -42, 18); r.rotation.z = Math.PI / 2; pickup.add(r);
  }
  pickup.add(box(44, 5, 24, LM.mid, 0, -16, 4)); // Friction separation pad
  b.part('ls-pickup', [pickup], [0, 74, 92], [0, 32, 65]);

  // 6. Side Exhaust Cooling Fan (Layer 4)
  const fan = new THREE.Group();
  fan.add(rbox(18, 66, 66, 4, LM.dark, 0, 0, 0));
  const hub = cyl(11, 14, LM.mid, 0, 0, 0, 18); hub.rotation.z = Math.PI / 2; fan.add(hub);
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI * 2) / 7;
    const blade = box(5, 22, 8, LM.mid, 0, Math.cos(a) * 18, Math.sin(a) * 18);
    blade.rotation.x = a;
    fan.add(blade);
  }
  b.part('ls-fan', [fan], [-W / 2 + 34, 136, -110], [-85, 45, -60]);

  // 7. High-Heat Fuser Unit (Heat Roller + Pressure Roller + Halogen Lamp) (Layer 4)
  const fuser = new THREE.Group();
  fuser.add(rbox(276, 52, 64, 4, LM.dark, 0, 0, 0));
  const hot = cyl(14, 232, LM.fuserHot, 0, 8, -4, 24); hot.rotation.z = Math.PI / 2; fuser.add(hot);
  const lamp = cyl(4.5, 242, LM.fuserGlow, 0, 8, -4, 14); lamp.rotation.z = Math.PI / 2; fuser.add(lamp);
  const press = cyl(13, 232, LM.fuserPress, 0, -14, 8, 22); press.rotation.z = Math.PI / 2; fuser.add(press);
  fuser.add(box(224, 5, 10, LM.warn, 0, 27, -14)); // High-temperature warning strip
  const fGear = cyl(14, 8, LM.nylon, -128, 8, -4, 18); fGear.rotation.z = Math.PI / 2; fuser.add(fGear);
  b.part('ls-fuser', [fuser], [0, 128, -114], [0, 72, -92]);

  // 8. Conductive Transfer Roller (Layer 3)
  const transfer = new THREE.Group();
  const tShaft = cyl(3.5, 250, PM.steel, 0, 0, 0, 14); tShaft.rotation.z = Math.PI / 2; transfer.add(tShaft);
  const tFoam = cyl(9.5, 224, PM.rubber, 0, 0, 0, 22); tFoam.rotation.z = Math.PI / 2; transfer.add(tFoam);
  transfer.add(box(12, 16, 16, LM.nylon, -122, 0, 0));
  transfer.add(box(12, 16, 16, LM.nylon, 122, 0, 0));
  b.part('ls-transfer', [transfer], [0, 92, 6], [0, 48, 24]);

  // 9. Laser Scan Unit (Laser Diode + Spinning Polygon Mirror + Deflection Mirror) (Layer 3)
  const laser = new THREE.Group();
  laser.add(rbox(248, 32, 92, 4, LM.dark, 0, 0, 0));
  laser.add(box(236, 4, 80, LM.mid, 0, 15, 0));
  // Visible optical interior recessed on top
  const poly = cyl(14, 10, LM.mirror, 0, 18, -16, 6); laser.add(poly); // 6-sided spinning polygon mirror
  laser.add(cyl(4, 14, PM.brass, 0, 18, -16, 14));
  laser.add(box(22, 12, 12, PM.brass, -68, 18, -16));                 // Laser diode barrel
  laser.add(box(54, 2.5, 2.5, LM.laserBeam, -34, 18, -16));           // Red beam to polygon
  laser.add(box(188, 6, 10, LM.mirror, 0, 18, 26));                   // Long deflection mirror
  laser.add(box(2.5, 2.5, 42, LM.laserBeam, 0, 18, 5));               // Reflected beam across lens
  laser.add(rbox(82, 8, 12, 3, PM.glass, 0, 18, 6));                  // F-theta focusing lens
  b.part('ls-laser', [laser], [0, 158, 12], [0, 118, 20]);

  // 10. Slide-in Toner & Drum Cartridge (Layer 2 — OPENABLE DEPTH-2 ASSEMBLY!)
  const toner = new THREE.Group();
  toner.add(rbox(256, 46, 86, 5, LM.dark, 0, 4, 0));
  const drum = cyl(14, 232, LM.drum, 0, -14, -10, 26); drum.rotation.z = Math.PI / 2; toner.add(drum);
  toner.add(rbox(106, 10, 18, 3, LM.mid, 0, 18, 42));    // Front pull handle
  toner.add(box(24, 12, 4, PM.brass, 112, 4, 43));       // Cartridge smart chip
  const tGear = cyl(12, 8, LM.nylon, -132, -14, -10, 18); tGear.rotation.z = Math.PI / 2; toner.add(tGear);
  b.part('ls-toner', [toner], [0, 118, 18], [0, 88, 72]);

  // 11. Wraparound Outer Casing & Front Toner Access Door (Layer 2)
  const shell = new THREE.Group();
  shell.add(rbox(20, 166, D - 10, 5, LM.body, -W / 2 + 10, 0, 0));
  shell.add(rbox(20, 166, D - 10, 5, LM.body, W / 2 - 10, 0, 0));
  shell.add(rbox(W - 28, 166, 16, 4, LM.body, 0, 0, -D / 2 + 8));
  shell.add(rbox(W - 28, 92, 16, 4, LM.body, 0, 32, D / 2 - 8)); // Front toner access door
  // Cooling vent louvres on left side
  for (let i = 0; i < 6; i++) {
    shell.add(box(22, 4, 52, LM.dark, -W / 2 + 9, 44 - i * 11, -108));
  }
  b.part('ls-shell', [shell], [0, 104, 0], [0, 95, 0]);

  // 12. Top Control Panel (Layer 1)
  const panel = new THREE.Group();
  panel.add(rbox(144, 16, 44, 4, LM.dark, 0, 0, 0));
  panel.add(box(52, 3, 22, PM.screenGlow, -32, 8, 0));
  panel.add(cyl(5.5, 4, PM.ledGreen, 18, 8.5, 0, 16)); // Go button
  panel.add(cyl(5, 4, PM.magenta, 38, 8.5, 0, 16));    // Cancel button
  panel.add(cyl(3, 3, PM.ledBlue, 56, 8.5, -6, 12));   // Wi-Fi LED
  panel.add(cyl(3, 3, LM.warn, 56, 8.5, 6, 12));       // Toner LED
  b.part('ls-panel', [panel], [94, 194, D / 2 - 36], [70, 110, 60]);

  // 13. Top Output Bin Cover with Printed Sheet (Layer 1)
  const top = new THREE.Group();
  top.add(rbox(W, 20, 74, 5, LM.body, 0, 0, -D / 2 + 37));
  top.add(rbox(W, 20, 64, 5, LM.body, 0, 0, D / 2 - 32));
  top.add(rbox(68, 20, D - 120, 4, LM.body, -W / 2 + 34, 0, 0));
  top.add(rbox(68, 20, D - 120, 4, LM.body, W / 2 - 34, 0, 0));
  top.add(box(W - 120, 6, D - 124, LM.dark, 0, -6, 0)); // Recessed output bin floor
  // Printed crisp black-text laser page resting in top bin
  top.add(box(204, 1.5, 192, PM.paper, 0, -2, -2));
  for (let row = 0; row < 8; row++) {
    top.add(box(164 - (row % 3) * 26, 0.7, 5, LM.dark, -10, -0.8, -66 + row * 18));
  }
  top.add(box(96, 16, 6, LM.mid, 0, 8, D / 2 - 58)); // Flip-up paper stop
  b.part('ls-top', [top], [0, 196, 0], [0, 140, -30]);

  return b.done();
}

/** Depth-2 Toner & Drum Cartridge Assembly (6 detailed parts, 5 layers, millimetre scale). */
export function buildTonerCartridge(): Model {
  const b = new PBuilder();

  // 1. Moulded Waste Bin & Cartridge Shell (Layer 5)
  const waste = new THREE.Group();
  waste.add(rbox(264, 24, 96, 5, LM.dark, 0, 12, 0));
  waste.add(rbox(110, 10, 18, 3, LM.mid, 0, 16, 54)); // Pull handle
  waste.add(box(24, 14, 4, PM.brass, 114, 16, 49));   // Smart counter chip
  const gear = cyl(14, 8, LM.nylon, -136, 18, -16, 20); gear.rotation.z = Math.PI / 2; waste.add(gear);
  b.part('lstoner-waste', [waste], [0, 0, 0], [0, -18, 0]);

  // 2. Cutaway Toner Powder Hopper & Agitator Paddle (Layer 4)
  const hopper = new THREE.Group();
  hopper.add(rbox(238, 32, 46, 4, LM.mid, 0, 0, 0));
  hopper.add(box(224, 20, 34, LM.tonerPowder, 0, 7, 0)); // Fine dry black toner powder bed
  const agitator = cyl(3, 224, PM.steel, 0, 14, 0, 12); agitator.rotation.z = Math.PI / 2; hopper.add(agitator);
  for (let i = -3; i <= 3; i++) hopper.add(box(12, 12, 2, PM.steel, i * 32, 14, 0));
  b.part('lstoner-hopper', [hopper], [0, 32, 18], [0, 26, 46]);

  // 3. Doctor Metering Blade & Drum Wiper Blade (Layer 3)
  const blade = new THREE.Group();
  blade.add(box(234, 4, 14, PM.steel, 0, 0, 10));   // Metering doctor blade
  blade.add(box(234, 4, 14, PM.guide, 0, 6, -16));  // Polyurethane cleaning wiper blade
  blade.add(box(234, 6, 8, LM.mid, 0, 8, -22));
  b.part('lstoner-blade', [blade], [0, 44, -6], [0, 48, -14]);

  // 4. Magnetic Developer Roller (Layer 2)
  const dev = new THREE.Group();
  const dCore = cyl(4, 250, PM.steel, 0, 0, 0, 14); dCore.rotation.z = Math.PI / 2; dev.add(dCore);
  const dSleeve = cyl(10, 228, LM.mid, 0, 0, 0, 24); dSleeve.rotation.z = Math.PI / 2; dev.add(dSleeve);
  b.part('lstoner-dev', [dev], [0, 46, 6], [0, 68, 22]);

  // 5. Primary Charge Roller (PCR) (Layer 2)
  const charge = new THREE.Group();
  const cCore = cyl(3.5, 246, PM.steel, 0, 0, 0, 14); cCore.rotation.z = Math.PI / 2; charge.add(cCore);
  const cRoll = cyl(8, 226, PM.rubber, 0, 0, 0, 22); cRoll.rotation.z = Math.PI / 2; charge.add(cRoll);
  b.part('lstoner-charge', [charge], [0, 52, -32], [0, 74, -42]);

  // 6. Emerald-Green OPC Photoconductor Drum (Layer 1)
  const drum = new THREE.Group();
  const cylDrum = cyl(16, 234, LM.drum, 0, 0, 0, 32); cylDrum.rotation.z = Math.PI / 2; drum.add(cylDrum);
  const capL = cyl(15.5, 10, LM.nylon, -120, 0, 0, 22); capL.rotation.z = Math.PI / 2; drum.add(capL);
  const capR = cyl(15.5, 10, PM.steel, 120, 0, 0, 22); capR.rotation.z = Math.PI / 2; drum.add(capR);
  b.part('lstoner-drum', [drum], [0, 56, -14], [0, 98, -14]);

  return b.done();
}
