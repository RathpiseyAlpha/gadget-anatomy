// Shared realistic 1:1 cm 3D room engine for all seven interactive labs (SPEC decision 23).
// Every lab stands inside a real architectural room with dynamic cutaway walls, tiled/wood/raised floors,
// Poly Haven CC0 office-desk.glb (200 x 79 x 95 cm) and school-chair.glb (57 x 101 x 68 cm), true-scale real
// hardware with living motion (spinning fans, live canvas screens, depressing keys, real cables, power strips,
// wall fibre ONT), and smooth camera focus presets so small real parts can be inspected up close without distortion.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { isLoaded, loadModels, model, type ModelName } from './assets.ts';
import { addObjectLabelToggle, BoardInspection, type InspectionTarget } from './inspection.ts';
import { orthoCurve, roundedPath } from './journey.ts';
import { INK } from './models.ts';
import { buildProp, buildScenery, floorMaterial } from './props.ts';
import { REDUCE, studioRoom } from './stage.ts';
import { PacketDots, trafficLine } from './traffic.ts';

const token = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#cccccc';

export const COL_GREEN = 0x2ea043;
export const COL_BLUE = 0x2563eb;
export const COL_GOLD = 0xe8b931;
export const COL_CYAN = 0x22b8cf;
export const COL_PURPLE = 0x9333ea;
export const COL_RED = 0xd9383a;
export const COL_SELECT = 0xf59e0b;

export interface RoomSpec {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  wall: number;
  floor: 'wood' | 'tiles' | 'raised';
  label?: string;
}

export interface RoomWall {
  mesh: THREE.Object3D;
  normal: THREE.Vector3;
  on: THREE.Object3D[];
}

export interface BuiltRoom {
  group: THREE.Group;
  spec: RoomSpec;
  walls: RoomWall[];
  /** Attach a wall-mounted prop so it hides cleanly whenever its parent wall hides. */
  mountOnWall(obj: THREE.Object3D, x: number, z: number): void;
}

export interface FocusPreset {
  id: string;
  label: string;
  box: THREE.Box3;
  /** Optional azimuth offset in radians (defaults to active quarter-turn azimuth). */
  azOffset?: number;
  /** Optional elevation in radians (defaults to isometric ~35°). */
  elevation?: number;
}

export interface PacketStream {
  group: THREE.Group;
  curve: THREE.Curve<THREE.Vector3>;
  packets: PacketDots;
  lineMat: ReturnType<typeof trafficLine>['material'];
  active: boolean;
  speed: number;
  phase: number;
}

export interface LiveScreenHandle {
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  redraw(draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): void;
}

export interface LiveMonitorHandle {
  group: THREE.Group;
  screen: LiveScreenHandle;
  ledMat: THREE.MeshStandardMaterial;
  setPower(on: boolean): void;
  redraw(draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): void;
  portLocal: THREE.Vector3;
}

export interface LivePcTowerHandle {
  group: THREE.Group;
  fans: THREE.Object3D[];
  ramMats: THREE.MeshStandardMaterial[];
  ssdLedMat: THREE.MeshStandardMaterial;
  cpuLedMat: THREE.MeshStandardMaterial;
  pwrLedMat: THREE.MeshStandardMaterial;
  fanSpeed: number;
  update(dt: number, state: { powerOn: boolean; cpuLoad?: number; ramActive?: boolean; ssdActive?: boolean }): boolean;
  rearPortLocal: THREE.Vector3;
}

export interface LiveKeyboardMouseHandle {
  group: THREE.Group;
  keyRows: THREE.Mesh[];
  mouse: THREE.Group;
  phase: number;
  update(dt: number, active: boolean): boolean;
  cablePortLocal: THREE.Vector3;
}

export interface DeskPowerStripHandle {
  group: THREE.Group;
  rocker: THREE.Group;
  ledMat: THREE.MeshStandardMaterial;
  angle: number;
  targetAngle: number;
  setPower(on: boolean): void;
  update(dt: number): boolean;
}

export interface WallFibreOntHandle {
  group: THREE.Group;
  plugGroup: THREE.Group;
  losMat: THREE.MeshStandardMaterial;
  ponMat: THREE.MeshStandardMaterial;
  dropY: number;
  targetDropY: number;
  cut: boolean;
  blinkPhase: number;
  setCut(cut: boolean): void;
  update(dt: number): boolean;
  fibrePortLocal: THREE.Vector3;
  lanPortLocal: THREE.Vector3;
}

export interface LiveLaptopHandle {
  group: THREE.Group;
  lid: THREE.Group;
  screen: LiveScreenHandle;
  ledMat: THREE.MeshStandardMaterial;
  lidAngle: number;
  targetLidAngle: number;
  setLidAngle(rad: number): void;
  redraw(draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): void;
  update(dt: number): boolean;
}

export interface LiveDeviceStandHandle {
  group: THREE.Group;
  screen: LiveScreenHandle;
  redraw(draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): void;
}

export interface PlacedOfficeDesk {
  group: THREE.Group;
  deskY: number;
  w: number;
  d: number;
  /** Convert desk-local (x right, y above desktop, z forward toward chair) to parent coordinates. */
  onTop(lx: number, ly: number, lz: number): THREE.Vector3;
}

/** Raised perforated data-centre floor tiles (60 x 60 cm tiles). */
function raisedFloorMaterial(w: number, d: number): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#c8cdd4';
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#9aa3af';
  g.lineWidth = 4;
  g.strokeRect(2, 2, 252, 252);
  // Subtle airflow vent grid on alternating floor tiles
  g.fillStyle = '#aeb6c0';
  for (let y = 26; y < 110; y += 14) {
    for (let x = 26; x < 110; x += 14) g.fillRect(x, y, 7, 7);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(w / 60, d / 60);
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.56, metalness: 0.08 });
}

export function makeTextCanvas(text: string, bg: string, fg: string, sub?: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const g = c.getContext('2d')!;
  g.fillStyle = bg;
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = 'rgba(255,255,255,0.08)';
  g.fillRect(0, 0, c.width, 10);
  g.fillStyle = fg;
  g.font = 'bold 34px "JetBrains Mono", ui-monospace, monospace';
  g.textBaseline = 'middle';
  g.fillText(text, 22, sub ? 44 : 58);
  if (sub) {
    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.font = '600 22px "JetBrains Mono", ui-monospace, monospace';
    g.fillText(sub, 22, 84);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function makeLiveScreen(
  wCm: number,
  hCm: number,
  pxW: number,
  pxH: number,
  initial: (g: CanvasRenderingContext2D, w: number, h: number) => void,
): LiveScreenHandle {
  const canvas = document.createElement('canvas');
  canvas.width = pxW;
  canvas.height = pxH;
  const ctx = canvas.getContext('2d')!;
  initial(ctx, pxW, pxH);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({
    color: 0x050505,
    emissive: 0xffffff,
    emissiveMap: tex,
    emissiveIntensity: 0.94,
    roughness: 0.16,
    metalness: 0.08,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wCm, hCm), mat);
  return {
    mesh,
    mat,
    canvas,
    ctx,
    tex,
    redraw(draw) {
      draw(ctx, pxW, pxH);
      tex.needsUpdate = true;
    },
  };
}

/** Real 24" (55x33 cm) or 27" (61x36 cm) slim-bezel studio monitor, bottom flush at y = 0, facing +z. */
export function makeLiveMonitor(
  inch: 18 | 21 | 24 | 27,
  initial: (g: CanvasRenderingContext2D, w: number, h: number) => void,
): LiveMonitorHandle {
  const g = new THREE.Group();
  const sw = inch * 2.54 * 16 / Math.hypot(16, 9);
  const sh = sw * 9 / 16;
  const bw = sw + 2.4;
  const bh = sh + 3.2;

  const alu = new THREE.MeshStandardMaterial({ color: 0xc2c8d1, roughness: 0.28, metalness: 0.85 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.42, metalness: 0.25 });

  // Sculpted stand base + angled column
  const base = new THREE.Mesh(new RoundedBoxGeometry(24, 1.3, 18, 2, 0.5), alu);
  base.position.set(0, 0.65, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  const neck = new THREE.Mesh(new RoundedBoxGeometry(5.2, 22, 2.8, 2, 0.6), alu);
  neck.position.set(0, 11.5, -5.8);
  neck.rotation.x = 0.08;
  neck.castShadow = true;

  // Monitor panel tilted slightly back for natural ergonomics
  const head = new THREE.Group();
  head.position.set(0, 12 + bh / 2, -2.5);
  head.rotation.x = -0.06;
  const bezel = new THREE.Mesh(new RoundedBoxGeometry(bw, bh, 2.2, 2, 0.6), dark);
  bezel.castShadow = true;
  bezel.receiveShadow = true;
  const chin = new THREE.Mesh(new RoundedBoxGeometry(bw - 0.6, 1.4, 0.4, 2, 0.2), alu);
  chin.position.set(0, -bh / 2 + 0.9, 1.15);

  const screen = makeLiveScreen(sw, sh, 512, 300, initial);
  screen.mesh.position.set(0, 0.55, 1.16);

  const ledMat = new THREE.MeshStandardMaterial({
    color: COL_GREEN,
    emissive: COL_GREEN,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const led = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 0.25), ledMat);
  led.position.set(bw / 2 - 4, -bh / 2 + 0.9, 1.4);

  head.add(bezel, chin, screen.mesh, led);
  g.add(base, neck, head);

  return {
    group: g,
    screen,
    ledMat,
    setPower(on) {
      screen.mat.emissiveIntensity = on ? 0.94 : 0.0;
      ledMat.color.setHex(on ? COL_GREEN : 0x334155);
      ledMat.emissive.setHex(on ? COL_GREEN : 0x000000);
      ledMat.emissiveIntensity = on ? 1.4 : 0;
    },
    redraw(draw) {
      screen.redraw(draw);
    },
    portLocal: new THREE.Vector3(0, 16, -6.5),
  };
}

/** Real ATX mid-tower PC (21 x 44 x 43 cm) with glass side window, spinning fans, RAM DIMMs, CPU & M.2 SSD LEDs. */
export function makeLivePcTower(): LivePcTowerHandle {
  const g = new THREE.Group();
  const chassisMat = new THREE.MeshStandardMaterial({ color: 0x1d2128, roughness: 0.44, metalness: 0.35 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x2c323d, roughness: 0.4, metalness: 0.55 });
  const pcbMat = new THREE.MeshStandardMaterial({ color: 0x133323, roughness: 0.52, metalness: 0.14 });
  const aluMat = new THREE.MeshStandardMaterial({ color: 0xbac2cc, roughness: 0.28, metalness: 0.86 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0f1722,
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.24,
  });

  // Rubber feet
  for (const fx of [-7.5, 7.5]) {
    for (const fz of [-16, 16]) {
      const foot = new THREE.Mesh(new RoundedBoxGeometry(3.2, 1.8, 4.2, 2, 0.4), darkSteel);
      foot.position.set(fx, 0.9, fz);
      g.add(foot);
    }
  }

  // Open-left steel chassis (right wall + top + bottom + back + front bezel frame so internals are visible on -x!)
  const bottom = new THREE.Mesh(new RoundedBoxGeometry(21, 1.6, 43, 2, 0.4), chassisMat);
  bottom.position.set(0, 2.4, 0);
  bottom.castShadow = true;
  bottom.receiveShadow = true;
  const top = new THREE.Mesh(new RoundedBoxGeometry(21, 1.8, 43, 2, 0.5), chassisMat);
  top.position.set(0, 44.8, 0);
  top.castShadow = true;
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 42, 43), chassisMat);
  rightWall.position.set(9.8, 23.6, 0);
  rightWall.castShadow = true;
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(21, 42, 1.4), darkSteel);
  backWall.position.set(0, 23.6, -20.8);
  backWall.castShadow = true;
  const psuShroud = new THREE.Mesh(new THREE.BoxGeometry(19, 10, 40), darkSteel);
  psuShroud.position.set(0.2, 8.2, 0);
  g.add(bottom, top, rightWall, backWall, psuShroud);

  // Motherboard mounted inside against right wall (visible through left glass window!)
  const mobo = new THREE.Mesh(new THREE.BoxGeometry(0.9, 28, 26), pcbMat);
  mobo.position.set(8.2, 28, -5);
  g.add(mobo);

  // CPU cooler heatsink + glowing CPU status LED + spinning CPU fan
  const cpuBlock = new THREE.Mesh(new RoundedBoxGeometry(7, 8.5, 8.5, 2, 0.5), aluMat);
  cpuBlock.position.set(4.2, 32, -8);
  const cpuLedMat = new THREE.MeshStandardMaterial({ color: COL_BLUE, emissive: COL_BLUE, emissiveIntensity: 1.2 });
  const cpuLed = new THREE.Mesh(new THREE.BoxGeometry(0.8, 5, 5), cpuLedMat);
  cpuLed.position.set(0.5, 32, -8);
  g.add(cpuBlock, cpuLed);

  const makeFan = (r: number) => {
    const fg = new THREE.Group();
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.28, r * 0.28, 1.1, 14), darkSteel);
    hub.rotation.x = Math.PI / 2;
    fg.add(hub);
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(r * 0.24, r * 0.78, 0.35), aluMat);
      blade.position.set(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52, 0);
      blade.rotation.z = a + 0.35;
      blade.rotation.y = 0.25;
      fg.add(blade);
    }
    return fg;
  };

  const fans: THREE.Object3D[] = [];
  // 3 front intake fans (visible behind front mesh!)
  for (let i = 0; i < 3; i++) {
    const fy = 12 + i * 11.4;
    const f = makeFan(4.7);
    f.position.set(0, fy, 19.6);
    g.add(f);
    fans.push(f);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(5.1, 0.42, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x2563eb, emissiveIntensity: 0.45 }),
    );
    ring.position.set(0, fy, 20.8);
    g.add(ring);
  }
  // CPU fan facing -x inside window
  const cpuFan = makeFan(3.6);
  cpuFan.rotation.y = -Math.PI / 2;
  cpuFan.position.set(0.3, 32, -8);
  g.add(cpuFan);
  fans.push(cpuFan);

  // Two real DDR4 DIMM RAM sticks beside CPU (glow purple when active, dark when power OFF!)
  const ramMats: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 2; i++) {
    const rm = new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: COL_PURPLE, emissiveIntensity: 1.1, roughness: 0.25 });
    ramMats.push(rm);
    const stick = new THREE.Mesh(new THREE.BoxGeometry(3.2, 12.8, 0.7), darkSteel);
    stick.position.set(6.2, 32, 0.8 + i * 1.9);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.6, 12.2, 0.72), rm);
    bar.position.set(4.5, 32, 0.8 + i * 1.9);
    g.add(stick, bar);
  }

  // M.2 NVMe SSD mounted flat on motherboard below CPU + green activity LED
  const ssd = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.2, 8.0), darkSteel);
  ssd.position.set(7.4, 23.2, -6);
  const ssdLedMat = new THREE.MeshStandardMaterial({ color: COL_GREEN, emissive: COL_GREEN, emissiveIntensity: 1.2 });
  const ssdLed = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.0, 1.6), ssdLedMat);
  ssdLed.position.set(7.2, 23.2, -9.2);
  g.add(ssd, ssdLed);

  // GPU card horizontal below M.2
  const gpu = new THREE.Mesh(new RoundedBoxGeometry(12.5, 3.8, 25, 2, 0.4), darkSteel);
  gpu.position.set(2.2, 18.2, -5.5);
  const gpuBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.8, 20),
    new THREE.MeshStandardMaterial({ color: COL_CYAN, emissive: COL_CYAN, emissiveIntensity: 0.8 }),
  );
  gpuBar.position.set(-4.1, 18.8, -5.5);
  g.add(gpu, gpuBar);

  // Front mesh + top power button LED
  const frontFrame = new THREE.Mesh(new RoundedBoxGeometry(20.6, 42, 1.0, 2, 0.4), darkSteel);
  frontFrame.position.set(0, 23.6, 21.1);
  frontFrame.material = new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.6, transparent: true, opacity: 0.45 });
  const pwrLedMat = new THREE.MeshStandardMaterial({ color: COL_CYAN, emissive: COL_CYAN, emissiveIntensity: 1.5 });
  const pwrBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.4, 14), pwrLedMat);
  pwrBtn.position.set(-5, 45.8, 17);
  g.add(frontFrame, pwrBtn);

  // Tempered glass panel on -x side
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(39, 39), glassMat);
  glass.rotation.y = -Math.PI / 2;
  glass.position.set(-10.45, 24.5, 0);
  g.add(glass);

  const handle: LivePcTowerHandle = {
    group: g,
    fans,
    ramMats,
    ssdLedMat,
    cpuLedMat,
    pwrLedMat,
    fanSpeed: 6.0,
    rearPortLocal: new THREE.Vector3(0, 26, -21.6),
    update(dt, st) {
      const targetSpeed = st.powerOn ? 5.5 + (st.cpuLoad ?? 0.35) * 9.0 : 0;
      const k = REDUCE ? 1 : Math.min(1, dt * 3.5);
      handle.fanSpeed += (targetSpeed - handle.fanSpeed) * k;
      let moving = false;
      if (!REDUCE && handle.fanSpeed > 0.05) {
        for (let i = 0; i < fans.length; i++) {
          const f = fans[i]!;
          if (i < 3) f.rotation.z += dt * handle.fanSpeed;
          else f.rotation.x += dt * handle.fanSpeed * 1.3;
        }
        moving = true;
      }
      const pulse = REDUCE ? 1 : 0.72 + 0.35 * Math.sin(performance.now() * 0.009);
      pwrLedMat.emissiveIntensity = st.powerOn ? 1.4 : 0;
      pwrLedMat.color.setHex(st.powerOn ? COL_CYAN : 0x334155);
      cpuLedMat.emissiveIntensity = st.powerOn ? (0.45 + (st.cpuLoad ?? 0.3) * 1.1) * pulse : 0;
      const ramOn = st.powerOn && (st.ramActive ?? true);
      for (const m of ramMats) {
        m.emissiveIntensity = ramOn ? 1.15 * pulse : 0;
        m.color.setHex(ramOn ? 0xc084fc : 0x262b33);
      }
      ssdLedMat.emissiveIntensity = st.powerOn ? (st.ssdActive ? 1.9 * pulse : 0.35) : 0.08;
      return moving;
    },
  };
  return handle;
}

/** Real 43x14 cm mechanical keyboard with animated typing keycap clusters + 6.4x10.5 cm mouse. */
export function makeLiveKeyboardMouse(): LiveKeyboardMouseHandle {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x242933, roughness: 0.42, metalness: 0.25 });
  const keyMat = new THREE.MeshStandardMaterial({ color: 0x383f4d, roughness: 0.5, metalness: 0.1 });
  const accentMat = new THREE.MeshStandardMaterial({ color: COL_GREEN, emissive: COL_GREEN, emissiveIntensity: 0.25, roughness: 0.4 });

  const kb = new THREE.Group();
  kb.rotation.x = 0.06;
  const deck = new THREE.Mesh(new RoundedBoxGeometry(43, 1.8, 14, 2, 0.5), baseMat);
  deck.position.set(0, 0.9, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  kb.add(deck);

  // 5 animated keycap bars/clusters that physically depress when typing!
  const keyRows: THREE.Mesh[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const kw = c === 1 && r === 3 ? 13 : 8.8;
      const key = new THREE.Mesh(
        new RoundedBoxGeometry(kw, 0.85, 2.2, 2, 0.2),
        r === 2 && c === 0 ? accentMat : keyMat,
      );
      key.position.set(-14.5 + c * 9.8, 2.1, -4.2 + r * 2.8);
      key.userData.restY = 2.1;
      kb.add(key);
      keyRows.push(key);
    }
  }
  g.add(kb);

  // Ergonomic mouse beside keyboard
  const mouse = new THREE.Group();
  mouse.position.set(30, 0, 0.5);
  const mBody = new THREE.Mesh(new RoundedBoxGeometry(6.4, 2.8, 10.6, 3, 1.3), baseMat);
  mBody.position.set(0, 1.4, 0);
  mBody.castShadow = true;
  const wheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 1.2, 12),
    new THREE.MeshStandardMaterial({ color: 0xc2c8d1, metalness: 0.8, roughness: 0.25 }),
  );
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0, 2.6, -2.2);
  mouse.add(mBody, wheel);
  g.add(mouse);

  const handle: LiveKeyboardMouseHandle = {
    group: g,
    keyRows,
    mouse,
    phase: 0,
    cablePortLocal: new THREE.Vector3(0, 1.0, -7.2),
    update(dt, active) {
      if (REDUCE || !active) {
        keyRows.forEach((k) => { k.position.y = k.userData.restY as number; });
        mouse.position.set(30, 0, 0.5);
        return false;
      }
      handle.phase += dt * 7.5;
      keyRows.forEach((k, idx) => {
        const wave = Math.sin(handle.phase * 1.4 - idx * 0.9);
        k.position.y = (k.userData.restY as number) - (wave > 0.72 ? (wave - 0.72) * 1.8 : 0);
      });
      mouse.position.x = 30 + Math.sin(handle.phase * 0.35) * 2.2;
      mouse.position.z = 0.5 + Math.cos(handle.phase * 0.28) * 1.4;
      return true;
    },
  };
  return handle;
}

/** Realistic 6-outlet desk surge protector (28 x 3.8 x 7.2 cm) with clickable illuminated rocker switch. */
export function makeDeskPowerStrip(): DeskPowerStripHandle {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.45, metalness: 0.15 });
  const socketMat = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.65 });

  const body = new THREE.Mesh(new RoundedBoxGeometry(28, 3.6, 7.2, 2, 0.7), bodyMat);
  body.position.set(0, 1.8, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // 5 recessed power outlets along the strip
  for (let i = 0; i < 5; i++) {
    const ox = -4.5 + i * 4.2;
    const well = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.4, 4.2), socketMat);
    well.position.set(ox, 3.55, 0);
    g.add(well);
  }

  // Clickable pivoting red illuminated rocker switch on left end
  const rocker = new THREE.Group();
  rocker.position.set(-10.5, 3.6, 0);
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 1.35,
    roughness: 0.25,
  });
  const cap = new THREE.Mesh(new RoundedBoxGeometry(3.8, 1.4, 2.4, 2, 0.3), ledMat);
  cap.position.y = 0.4;
  rocker.add(cap);
  g.add(rocker);

  g.traverse((o) => { o.userData.powerToggle = true; });

  const handle: DeskPowerStripHandle = {
    group: g,
    rocker,
    ledMat,
    angle: -0.24,
    targetAngle: -0.24,
    setPower(on) {
      handle.targetAngle = on ? -0.24 : 0.24;
      ledMat.color.setHex(on ? 0xef4444 : 0x5c2424);
      ledMat.emissive.setHex(on ? 0xef4444 : 0x000000);
      ledMat.emissiveIntensity = on ? 1.35 : 0;
      if (REDUCE) {
        handle.angle = handle.targetAngle;
        rocker.rotation.z = handle.angle;
      }
    },
    update(dt) {
      const diff = handle.targetAngle - handle.angle;
      if (Math.abs(diff) > 0.008) {
        handle.angle += diff * (REDUCE ? 1 : 1 - Math.exp(-dt * 14));
        rocker.rotation.z = handle.angle;
        return true;
      }
      return false;
    },
  };
  return handle;
}

/** Realistic wall-mounted optical fibre ONT (18 x 22 x 4.4 cm) with detaching yellow SC plug & blinking red LOS LED. */
export function makeWallFibreOnt(): WallFibreOntHandle {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xf1efe9, roughness: 0.42 });
  const light = new THREE.MeshStandardMaterial({ color: 0xd9d6ce, roughness: 0.5 });
  const scGreen = new THREE.MeshStandardMaterial({ color: 0x228b42, roughness: 0.35 });
  const fibreYellow = new THREE.MeshStandardMaterial({ color: 0xf0c638, emissive: 0xd9a81e, emissiveIntensity: 0.25, roughness: 0.35 });

  const body = new THREE.Mesh(new RoundedBoxGeometry(18, 22, 4.4, 2, 1.0), white);
  body.position.set(0, 11, 2.2);
  body.castShadow = true;
  body.receiveShadow = true;
  const strip = new THREE.Mesh(new THREE.BoxGeometry(15.5, 1.6, 0.5), light);
  strip.position.set(0, 16.5, 4.4);
  g.add(body, strip);

  const pwrLed = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.8, 0.4),
    new THREE.MeshStandardMaterial({ color: COL_GREEN, emissive: COL_GREEN, emissiveIntensity: 1.4 }),
  );
  pwrLed.position.set(-5.2, 16.5, 4.65);

  const ponMat = new THREE.MeshStandardMaterial({ color: COL_GREEN, emissive: COL_GREEN, emissiveIntensity: 1.4 });
  const ponLed = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 0.4), ponMat);
  ponLed.position.set(-1.8, 16.5, 4.65);

  const losMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, emissive: 0x000000, emissiveIntensity: 0 });
  const losLed = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 0.4), losMat);
  losLed.position.set(1.6, 16.5, 4.65);

  const lanLed = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.8, 0.4),
    new THREE.MeshStandardMaterial({ color: COL_BLUE, emissive: COL_BLUE, emissiveIntensity: 1.2 }),
  );
  lanLed.position.set(5.0, 16.5, 4.65);
  g.add(pwrLed, ponLed, losLed, lanLed);

  // Detachable SC/APC optical connector plug hanging below the ONT
  const plugGroup = new THREE.Group();
  plugGroup.position.set(3.6, 0, 2.2);
  const boot = new THREE.Mesh(new RoundedBoxGeometry(2.2, 3.2, 2.2, 2, 0.3), scGreen);
  boot.position.set(0, -1.6, 0);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 8, 10), fibreYellow);
  tail.position.set(0, -6.5, 0);
  plugGroup.add(boot, tail);
  g.add(plugGroup);

  const handle: WallFibreOntHandle = {
    group: g,
    plugGroup,
    losMat,
    ponMat,
    dropY: 0,
    targetDropY: 0,
    cut: false,
    blinkPhase: 0,
    fibrePortLocal: new THREE.Vector3(3.6, -10.5, 2.2),
    lanPortLocal: new THREE.Vector3(-4.0, 0, 2.2),
    setCut(cut) {
      handle.cut = cut;
      handle.targetDropY = cut ? -11 : 0;
      ponMat.color.setHex(cut ? 0x4b5563 : COL_GREEN);
      ponMat.emissive.setHex(cut ? 0x000000 : COL_GREEN);
      ponMat.emissiveIntensity = cut ? 0 : 1.4;
      if (!cut) {
        losMat.color.setHex(0x4b5563);
        losMat.emissive.setHex(0x000000);
        losMat.emissiveIntensity = 0;
      } else {
        losMat.color.setHex(COL_RED);
        losMat.emissive.setHex(COL_RED);
        losMat.emissiveIntensity = 1.6;
      }
      if (REDUCE) {
        handle.dropY = handle.targetDropY;
        plugGroup.position.y = handle.dropY;
        plugGroup.rotation.z = cut ? 0.35 : 0;
      }
    },
    update(dt) {
      let moving = false;
      const diff = handle.targetDropY - handle.dropY;
      if (Math.abs(diff) > 0.08) {
        handle.dropY += diff * (REDUCE ? 1 : 1 - Math.exp(-dt * 10));
        plugGroup.position.y = handle.dropY;
        plugGroup.rotation.z = (handle.dropY / -11) * 0.35;
        moving = true;
      }
      if (handle.cut && !REDUCE) {
        handle.blinkPhase += dt * 6;
        const on = Math.sin(handle.blinkPhase) > 0;
        losMat.emissiveIntensity = on ? 1.8 : 0.2;
        moving = true;
      }
      return moving;
    },
  };
  return handle;
}

/** Realistic wall AC power outlet plate (10 x 10 cm). */
export function makeWallOutlet(): THREE.Group {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(
    new RoundedBoxGeometry(11, 11, 1.0, 2, 0.3),
    new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.45 }),
  );
  const dark = new THREE.MeshStandardMaterial({ color: 0x1f242c, roughness: 0.6 });
  for (const x of [-2.4, 2.4]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.2, 0.4), dark);
    s.position.set(x, 0, 0.45);
    g.add(s);
  }
  g.add(plate);
  return g;
}

/** Realistic 15.6" open laptop (36 x 24.5 cm base) with hinged lid & live canvas screen, bottom at y = 0, facing +z. */
export function makeLiveLaptop(
  initial: (g: CanvasRenderingContext2D, w: number, h: number) => void,
): LiveLaptopHandle {
  const g = new THREE.Group();
  const alu = new THREE.MeshStandardMaterial({ color: 0x3b424d, roughness: 0.34, metalness: 0.62 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.48, metalness: 0.25 });
  const keyMat = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.52 });

  // Base deck (36 x 1.7 x 24.5 cm)
  const base = new THREE.Mesh(new RoundedBoxGeometry(36, 1.7, 24.5, 2, 0.4), alu);
  base.position.set(0, 0.85, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Recessed keyboard & trackpad
  const kbWell = new THREE.Mesh(new THREE.BoxGeometry(31, 0.25, 11.5), dark);
  kbWell.position.set(0, 1.72, -3.2);
  g.add(kbWell);
  for (let r = 0; r < 4; r++) {
    const row = new THREE.Mesh(new THREE.BoxGeometry(29.6, 0.35, 2.0), keyMat);
    row.position.set(0, 1.9, -7.2 + r * 2.65);
    g.add(row);
  }
  const pad = new THREE.Mesh(new RoundedBoxGeometry(10.5, 0.12, 6.8, 2, 0.2), dark);
  pad.position.set(0, 1.72, 7.2);
  g.add(pad);

  const ledMat = new THREE.MeshStandardMaterial({
    color: COL_GREEN,
    emissive: COL_GREEN,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const led = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.4, 0.4), ledMat);
  led.position.set(14.5, 1.82, -10.4);
  g.add(led);

  // Hinged display lid (pivots at back edge z = -11.8, y = 1.6)
  const lid = new THREE.Group();
  lid.position.set(0, 1.6, -11.8);
  const openAngle = -0.22; // tilted slightly back past vertical for ergonomic viewing
  lid.rotation.x = openAngle;

  const lidShell = new THREE.Mesh(new RoundedBoxGeometry(36, 23.2, 0.9, 2, 0.35), alu);
  lidShell.position.set(0, 11.6, 0);
  lidShell.castShadow = true;
  lidShell.receiveShadow = true;
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(34.6, 21.8, 0.2), dark);
  bezel.position.set(0, 11.6, 0.46);
  const screen = makeLiveScreen(33.2, 19.6, 480, 284, initial);
  screen.mesh.position.set(0, 11.9, 0.62);
  lid.add(lidShell, bezel, screen.mesh);
  g.add(lid);

  const handle: LiveLaptopHandle = {
    group: g,
    lid,
    screen,
    ledMat,
    lidAngle: openAngle,
    targetLidAngle: openAngle,
    setLidAngle(rad) {
      handle.targetLidAngle = rad;
      if (REDUCE) {
        handle.lidAngle = rad;
        lid.rotation.x = rad;
      }
    },
    redraw(draw) {
      screen.redraw(draw);
    },
    update(dt) {
      const diff = handle.targetLidAngle - handle.lidAngle;
      if (Math.abs(diff) > 0.008) {
        handle.lidAngle += diff * (REDUCE ? 1 : 1 - Math.exp(-dt * 9));
        lid.rotation.x = handle.lidAngle;
        return true;
      }
      return false;
    },
  };
  return handle;
}

/** Realistic smartphone (7.6 x 15.6 cm) on an angled brushed-aluminum desk stand, bottom at y = 0, facing +z. */
export function makeLivePhoneStand(
  initial: (g: CanvasRenderingContext2D, w: number, h: number) => void,
): LiveDeviceStandHandle {
  const g = new THREE.Group();
  const alu = new THREE.MeshStandardMaterial({ color: 0xc2c8d1, roughness: 0.28, metalness: 0.85 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.35, metalness: 0.35 });

  const base = new THREE.Mesh(new RoundedBoxGeometry(9.5, 0.8, 10.5, 2, 0.3), alu);
  base.position.set(0, 0.4, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  const spine = new THREE.Mesh(new RoundedBoxGeometry(4.6, 12, 0.9, 2, 0.2), alu);
  spine.position.set(0, 6.0, -2.5);
  spine.rotation.x = -0.32;
  g.add(base, spine);

  const phone = new THREE.Group();
  phone.position.set(0, 10.2, -0.5);
  phone.rotation.x = -0.34;
  const body = new THREE.Mesh(new RoundedBoxGeometry(8.2, 16.4, 1.0, 2, 0.8), dark);
  body.castShadow = true;
  const screen = makeLiveScreen(7.3, 15.2, 220, 440, initial);
  screen.mesh.position.set(0, 0, 0.56);
  phone.add(body, screen.mesh);
  g.add(phone);

  return { group: g, screen, redraw: (draw) => screen.redraw(draw) };
}

/** Realistic 11" tablet (25 x 17.5 cm) on an angled aluminum desk stand, bottom at y = 0, facing +z. */
export function makeLiveTabletStand(
  initial: (g: CanvasRenderingContext2D, w: number, h: number) => void,
): LiveDeviceStandHandle {
  const g = new THREE.Group();
  const alu = new THREE.MeshStandardMaterial({ color: 0xc2c8d1, roughness: 0.28, metalness: 0.85 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x191d24, roughness: 0.35, metalness: 0.35 });

  const base = new THREE.Mesh(new RoundedBoxGeometry(16, 0.9, 13, 2, 0.3), alu);
  base.position.set(0, 0.45, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  const neck = new THREE.Mesh(new RoundedBoxGeometry(6, 13, 1.1, 2, 0.2), alu);
  neck.position.set(0, 6.8, -2.8);
  neck.rotation.x = -0.3;
  g.add(base, neck);

  const tab = new THREE.Group();
  tab.position.set(0, 12.2, -0.4);
  tab.rotation.x = -0.32;
  const body = new THREE.Mesh(new RoundedBoxGeometry(26, 18.4, 0.9, 2, 0.7), dark);
  body.castShadow = true;
  const screen = makeLiveScreen(24.2, 16.6, 384, 264, initial);
  screen.mesh.position.set(0, 0, 0.52);
  tab.add(body, screen.mesh);
  g.add(tab);

  return { group: g, screen, redraw: (draw) => screen.redraw(draw) };
}

/** Shared base class for all 7 realistic 1:1 cm 3D lab rooms. */
export abstract class LabRoomBase {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -20000, 20000);
  readonly controls: OrbitControls;
  protected fitBox = new THREE.Box3();
  protected activeFitBox = new THREE.Box3();
  protected center = new THREE.Vector3();
  protected walls: RoomWall[] = [];
  protected labelsLayer: HTMLElement;
  protected pinsSvg: SVGSVGElement;
  protected labelAnchors: { el: HTMLElement; at: THREE.Vector3; dotColor?: string }[] = [];
  protected placeEls: { el: HTMLElement; corners: THREE.Vector3[] }[] = [];
  protected streams: PacketStream[] = [];
  protected grid!: THREE.GridHelper;
  private tools: HTMLElement;
  private focusWrap: HTMLElement;
  private focusPresets: FocusPreset[] = [];
  private inspection?: BoardInspection;
  private inspected?: InspectionTarget;
  private overviewView?: {
    position: THREE.Vector3; target: THREE.Vector3; zoom: number; bounds: THREE.Box3;
    flat: boolean; turns: number;
  };
  private inspectionScene?: THREE.Scene;
  private targetCamCenter = new THREE.Vector3();
  private targetCamZoom = 1;
  private curCamCenter = new THREE.Vector3();
  private curCamZoom = 1;
  private easingFocus = false;
  private hintEl: HTMLElement;
  private flat = false;
  private turns = 0;
  private sun: THREE.DirectionalLight;
  private raf = 0;
  private lastTick = 0;
  private observers: { disconnect(): void }[] = [];
  private disposed = false;
  protected built = false;
  protected dirty = true;
  private onTheme = () => { this.paint(); this.dirty = true; };
  private onKey = (e: KeyboardEvent) => {
    if ((e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.toLowerCase() === 'r') { e.preventDefault(); this.rotate(); }
  };

  constructor(protected host: HTMLElement, ariaLabel: string) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;

    const c = this.renderer.domElement;
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', ariaLabel);
    host.prepend(c);

    this.controls = new OrbitControls(this.camera, c);
    this.controls.enableDamping = !REDUCE;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = true;
    this.controls.enableZoom = true;
    this.controls.minZoom = 0.45;
    this.controls.maxZoom = 4.8;
    this.controls.minPolarAngle = 0.14;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.06;
    this.controls.addEventListener('start', () => { this.easingFocus = false; });
    this.controls.addEventListener('change', () => {
      this.updateWalls();
      this.dirty = true;
    });

    this.labelsLayer = document.createElement('div');
    this.labelsLayer.className = 'labels';
    this.labelsLayer.setAttribute('aria-hidden', 'true');
    this.pinsSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.pinsSvg.setAttribute('class', 'lab-pins');
    this.labelsLayer.append(this.pinsSvg);
    host.append(this.labelsLayer);

    this.hintEl = document.createElement('p');
    this.hintEl.className = 'hint board-hint';
    this.hintEl.textContent = 'Drag to orbit · right-drag to pan · scroll to zoom';
    host.append(this.hintEl);
    c.addEventListener('pointerdown', () => { this.hintEl.hidden = true; }, { once: true });

    this.tools = document.createElement('div');
    this.tools.className = 'board-tools';
    this.tools.innerHTML =
      '<div class="seg" role="group" aria-label="View"><button type="button" data-view="3d" aria-pressed="true">3D</button><button type="button" data-view="flat" aria-pressed="false">Flat</button></div>' +
      '<button class="btn" type="button" data-rotate aria-label="Rotate view">Rotate</button>';
    addObjectLabelToggle(host, this.tools, () => { this.dirty = true; });
    this.focusWrap = document.createElement('div');
    this.focusWrap.className = 'seg focus-presets';
    this.focusWrap.setAttribute('role', 'group');
    this.focusWrap.setAttribute('aria-label', 'Camera focus');
    this.focusWrap.hidden = true;
    this.tools.append(this.focusWrap);
    host.append(this.tools);

    this.tools.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
      if (!b) return;
      if (b.dataset.view) this.setFlat(b.dataset.view === 'flat');
      else if (b.hasAttribute('data-rotate')) this.rotate();
      else if (b.dataset.focus) this.focusOn(b.dataset.focus);
    });

    this.scene.environment = studioRoom(this.renderer);
    this.scene.environmentIntensity = 0.88;
    this.scene.add(new THREE.HemisphereLight(0xe6eef6, 0x3b362e, 0.62));
    this.sun = new THREE.DirectionalLight(0xfff4e6, 2.2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.6;
    this.scene.add(this.sun, this.sun.target);
    const rim = new THREE.DirectionalLight(0xb6d2e4, 0.78);
    rim.position.set(580, 420, -480);
    this.scene.add(rim);

    window.addEventListener('ga-theme', this.onTheme);
    window.addEventListener('keydown', this.onKey);
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(host);
    this.observers.push(ro);

    const loop = (now: number) => {
      if (this.disposed) return;
      this.tick(now);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  protected loadAndBuild(models: ModelName[], buildFn: () => void) {
    this.host.dataset.boardModels = models.join(' ');
    loadModels(models).then(() => {
      if (this.disposed) return;
      this.host.dataset.boardMissing = models.filter((m) => !isLoaded(m)).join(' ');
      buildFn();
    });
  }

  /** Build a 1:1 cm architectural room with floor, baseboards, and dynamic camera-facing cutaway walls. */
  protected addRoom(spec: RoomSpec, parent: THREE.Object3D = this.scene, registerWalls = true): BuiltRoom {
    const g = new THREE.Group();
    const w = spec.x1 - spec.x0;
    const d = spec.z1 - spec.z0;
    const cx = (spec.x0 + spec.x1) / 2;
    const cz = (spec.z0 + spec.z1) / 2;
    const t = 8;

    const fMat = spec.floor === 'raised' ? raisedFloorMaterial(w, d) : floorMaterial(spec.floor, w, d);
    const floorGeo = new THREE.BoxGeometry(w, 6, d);
    const floor = new THREE.Mesh(floorGeo, fMat);
    floor.position.set(cx, -3, cz);
    floor.receiveShadow = true;
    floor.add(new THREE.LineSegments(new THREE.EdgesGeometry(floorGeo, 25), INK));
    g.add(floor);

    const wallColor = spec.floor === 'raised' ? 0xdde2e8 : 0xece8e0;
    const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.9 });
    const trimMat = new THREE.MeshStandardMaterial({ color: spec.floor === 'raised' ? 0x3b424d : 0xd0c9bc, roughness: 0.72 });

    const walls: RoomWall[] = [];
    for (const [nx, nz] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as const) {
      const along = nx === 0;
      const wg = new THREE.Group();
      const wm = new THREE.Mesh(new THREE.BoxGeometry(along ? w + 2 * t : t, spec.wall, along ? t : d), wallMat);
      wm.position.set(
        nx ? (nx < 0 ? spec.x0 - t / 2 : spec.x1 + t / 2) : cx,
        spec.wall / 2 - 6,
        nz ? (nz < 0 ? spec.z0 - t / 2 : spec.z1 + t / 2) : cz,
      );
      wm.castShadow = true;
      wm.receiveShadow = true;
      wg.add(wm);

      // Baseboard trim along inner bottom edge
      const bb = new THREE.Mesh(new THREE.BoxGeometry(along ? w : 1.4, 9, along ? 1.4 : d), trimMat);
      bb.position.set(
        nx ? (nx < 0 ? spec.x0 + 0.7 : spec.x1 - 0.7) : cx,
        4.5,
        nz ? (nz < 0 ? spec.z0 + 0.7 : spec.z1 - 0.7) : cz,
      );
      wg.add(bb);

      g.add(wg);
      const rw: RoomWall = { mesh: wg, normal: new THREE.Vector3(nx, 0, nz), on: [] };
      walls.push(rw);
      if (registerWalls) this.walls.push(rw);
    }

    if (spec.label) {
      const el = document.createElement('span');
      el.className = 'place-tag';
      el.textContent = spec.label;
      this.labelsLayer.append(el);
      this.placeEls.push({
        el,
        corners: [
          new THREE.Vector3(spec.x0 + 12, 0, spec.z1 - 12),
          new THREE.Vector3(spec.x1 - 12, 0, spec.z1 - 12),
          new THREE.Vector3(spec.x0 + 12, 0, spec.z0 + 12),
          new THREE.Vector3(spec.x1 - 12, 0, spec.z0 + 12),
        ],
      });
    }

    parent.add(g);
    const mountOnWall = (obj: THREE.Object3D, x: number, z: number) => {
      const gap = (wl: RoomWall) =>
        wl.normal.x ? Math.abs(x - (wl.normal.x < 0 ? spec.x0 : spec.x1)) : Math.abs(z - (wl.normal.z < 0 ? spec.z0 : spec.z1));
      walls.reduce((best, wl) => (gap(wl) < gap(best) ? wl : best)).on.push(obj);
    };
    return { group: g, spec, walls, mountOnWall };
  }

  /** Place a true 1:1 cm Poly Haven Metal Office Desk (200 x 79 x 95 cm) + School Chair (57 x 101 x 68 cm). */
  protected placeOfficeDesk(
    parent: THREE.Object3D,
    x: number,
    z: number,
    opts: { turn?: number; withChair?: boolean; chairX?: number; deskMat?: boolean } = {},
  ): PlacedOfficeDesk {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const rotY = ((opts.turn ?? 0) * Math.PI) / 2;
    g.rotation.y = rotY;

    const desk = model('office-desk');
    let deskY = 79;
    let w = 200;
    let d = 95;
    if (desk.children.length) {
      const bb = new THREE.Box3().setFromObject(desk);
      deskY = bb.max.y;
      const sz = bb.getSize(new THREE.Vector3());
      w = sz.x;
      d = sz.z;
      g.add(desk);
    } else {
      // Fallback exact-size metal office desk if GLB missing
      const top = new THREE.Mesh(
        new RoundedBoxGeometry(200, 4, 95, 2, 0.8),
        new THREE.MeshStandardMaterial({ color: 0xb8a389, roughness: 0.65 }),
      );
      top.position.set(0, 77, 0);
      top.castShadow = true;
      top.receiveShadow = true;
      const frame = new THREE.MeshStandardMaterial({ color: 0x3b424d, roughness: 0.4, metalness: 0.65 });
      for (const lx of [-92, 92]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(5, 75, 84), frame);
        leg.position.set(lx, 37.5, 0);
        leg.castShadow = true;
        g.add(leg);
      }
      g.add(top);
    }

    if (opts.withChair !== false) {
      const chair = model('school-chair');
      chair.position.set(opts.chairX ?? -6, 0, 62);
      chair.rotation.y = Math.PI + 0.14;
      g.add(chair);
    }

    if (opts.deskMat) {
      const pad = new THREE.Mesh(
        new RoundedBoxGeometry(92, 0.4, 42, 2, 0.2),
        new THREE.MeshStandardMaterial({ color: 0x262e39, roughness: 0.9 }),
      );
      pad.position.set(-18, deskY + 0.2, 8);
      pad.receiveShadow = true;
      g.add(pad);
    }

    parent.add(g);
    g.updateMatrixWorld(true);

    const onTop = (lx: number, ly: number, lz: number) => {
      const local = new THREE.Vector3(lx, deskY + ly, lz);
      return local.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(new THREE.Vector3(x, 0, z));
    };
    return { group: g, deskY, w, d, onTop };
  }

  /** Place any real-size prop from props.ts at 1:1 cm scale (scale defaults to 1). */
  protected placeRealProp(
    parent: THREE.Object3D,
    kind: Parameters<typeof buildProp>[0],
    x: number,
    y: number,
    z: number,
    opts: { scale?: number; turn?: number } = {},
  ) {
    const built = buildProp(kind);
    const g = built.group;
    g.scale.setScalar(opts.scale ?? 1);
    g.rotation.y = ((opts.turn ?? 0) * Math.PI) / 2;
    g.position.set(x, y, z);
    parent.add(g);
    g.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(g);
    return { group: g, built, top: new THREE.Vector3(x, bb.max.y, z), bb };
  }

  protected placeScenery(parent: THREE.Object3D, kind: Parameters<typeof buildScenery>[0], x: number, z: number, turn = 0) {
    const g = buildScenery(kind);
    g.position.set(x, 0, z);
    g.rotation.y = (turn * Math.PI) / 2;
    parent.add(g);
    return g;
  }

  protected addLabel(text: string, at: THREE.Vector3, dotColor?: string): HTMLElement {
    const el = document.createElement('span');
    el.className = 'lbl';
    if (dotColor) el.style.setProperty('--c', dotColor);
    el.innerHTML = '<i></i>';
    el.append(text);
    this.labelsLayer.append(el);
    this.labelAnchors.push({ el, at, dotColor });
    return el;
  }

  protected addStream(
    curve: THREE.Curve<THREE.Vector3>,
    lineWidth: number,
    lineColor: number,
    orbColor: number,
    orbCount = 4,
    speed = 0.28,
    parent: THREE.Object3D = this.scene,
  ): PacketStream {
    const group = new THREE.Group();
    const line = trafficLine(curve, lineColor, {
      width: THREE.MathUtils.clamp(lineWidth, 1.1, 1.4),
      opacity: 0.7,
      dash: curve instanceof THREE.QuadraticBezierCurve3 ? 4 : 0,
    });
    const color = new THREE.Color(lineColor).lerp(new THREE.Color(orbColor), 0.35);
    const packets = new PacketDots(Math.min(3, orbCount), color.getHex());
    packets.follow(curve, 0, REDUCE);
    group.add(line, packets);
    parent.add(group);
    const stream = { group, curve, packets, lineMat: line.material, active: true, speed, phase: 0 };
    this.streams.push(stream);
    return stream;
  }

  protected setInspectionTargets(targets: InspectionTarget[]) {
    this.inspection = new BoardInspection(this.host, this.tools, this.renderer.domElement, this.camera, targets,
      'Room proportions · Select an object to zoom', (target) => this.inspect(target));
    if (targets.some((t) => t.detail)) {
      const scene = this.inspectionScene = new THREE.Scene();
      scene.environment = this.scene.environment;
      scene.add(new THREE.HemisphereLight(0xe6eef6, 0x494541, 1.4));
      const key = new THREE.DirectionalLight(0xfff4e6, 2.3);
      key.position.set(-3, 6, 5);
      scene.add(key, key.target);
    }
  }

  protected refreshInspectionTargets() {
    this.inspect(undefined);
    this.inspection?.refreshAvailability();
  }

  private inspect(target: InspectionTarget | undefined) {
    if (!this.built || this.inspected === target) return;
    if (!this.inspected && target) {
      this.overviewView = {
        position: this.camera.position.clone(), target: this.controls.target.clone(), zoom: this.camera.zoom,
        bounds: this.activeFitBox.clone(), flat: this.flat, turns: this.turns,
      };
    }
    this.inspected = target;
    this.inspection?.setTarget(target);
    this.labelsLayer.hidden = Boolean(target);
    this.focusWrap.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
      b.setAttribute('aria-pressed', String(!target && b.dataset.focus === this.host.dataset.boardFocus));
    });
    if (target) {
      if (this.inspectionScene) {
        this.inspectionScene.getObjectByName('inspection-model')?.removeFromParent();
        if (target.detail) {
          target.detail.name = 'inspection-model';
          this.inspectionScene.add(target.detail);
        }
      }
      this.activeFitBox.setFromObject(target.detail ?? target.object);
      this.animateFocus();
    } else if (this.overviewView) {
      const saved = this.overviewView;
      this.overviewView = undefined;
      this.easingFocus = false;
      this.activeFitBox.copy(saved.bounds);
      this.flat = saved.flat;
      this.turns = saved.turns;
      this.syncViewControls();
      this.controls.maxZoom = Math.max(4.8, saved.zoom * 4);
      this.camera.position.copy(saved.position);
      this.controls.target.copy(saved.target);
      this.camera.zoom = saved.zoom;
      this.camera.updateProjectionMatrix();
      this.controls.update();
      this.updateWalls();
      this.dirty = true;
    }
    this.host.dataset.inspected = target?.id ?? '';
  }

  /** Register optional smooth camera focus presets (e.g., Whole room / Desk close-up / Drive mat). */
  protected setFocusPresets(presets: FocusPreset[]) {
    this.focusPresets = presets;
    this.focusWrap.innerHTML = '';
    if (presets.length <= 1) {
      this.focusWrap.hidden = true;
      return;
    }
    this.focusWrap.hidden = false;
    this.host.dataset.boardFocus = presets[0]!.id;
    presets.forEach((p, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.focus = p.id;
      b.textContent = p.label;
      b.setAttribute('aria-pressed', String(idx === 0));
      this.focusWrap.append(b);
    });
  }

  focusOn(id: string) {
    const p = this.focusPresets.find((x) => x.id === id);
    if (!p || !this.built) return;
    this.inspect(undefined);
    this.host.dataset.boardFocus = id;
    this.focusWrap.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.focus === id));
    });
    this.activeFitBox.copy(p.box);
    this.animateFocus();
  }

  private animateFocus() {
    const { center, zoom } = this.computeFrame(this.activeFitBox);
    this.targetCamCenter.copy(center);
    this.targetCamZoom = zoom;
    if (REDUCE || this.inspected?.detail) {
      this.applyCamFrame(center, zoom);
      this.easingFocus = false;
    } else {
      this.curCamCenter.copy(this.controls.target);
      this.curCamZoom = this.camera.zoom;
      this.easingFocus = true;
    }
    this.dirty = true;
  }

  /** Switch active room framing & cutaway walls (used by multi-room boards like StorageEnterpriseBoard). */
  protected setActiveBounds(box: THREE.Box3, walls: RoomWall[]) {
    this.inspect(undefined);
    this.walls = walls;
    this.fitBox.copy(box);
    this.activeFitBox.copy(box);
    this.host.dataset.boardFocus = this.focusPresets[0]?.id ?? 'overview';
    this.easingFocus = false;
    this.aim();
    this.updateWalls();
  }

  protected finishSetup(customBounds?: THREE.Box3) {
    this.fitBox = customBounds ? customBounds.clone() : new THREE.Box3().setFromObject(this.scene);
    this.activeFitBox.copy(this.fitBox);
    this.fitBox.getCenter(this.center);
    const span = this.fitBox.getSize(new THREE.Vector3());
    const maxDim = Math.max(span.x, span.z) * 1.6;

    this.grid = new THREE.GridHelper(maxDim, Math.round(maxDim / 40), 0x888888, 0x888888);
    this.grid.position.set(this.center.x, -6.4, this.center.z);
    const gMats = Array.isArray(this.grid.material) ? this.grid.material : [this.grid.material];
    gMats.forEach((m) => { m.transparent = true; m.opacity = 0.2; });
    this.scene.add(this.grid);

    const r = Math.max(span.x, span.y, span.z) * 0.9;
    this.sun.position.set(this.center.x - r * 0.78, this.center.y + r * 1.55, this.center.z + r * 0.92);
    this.sun.target.position.copy(this.center);
    const sc = this.sun.shadow.camera;
    sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r;
    sc.near = 10; sc.far = r * 5;
    sc.updateProjectionMatrix();

    this.paint();
    this.built = true;
    this.host.dataset.boardView = '3d';
    this.host.dataset.boardTurns = '0';
    this.aim();
    this.resize();
    this.updateWalls();
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
    this.updateLabels();
    this.host.dataset.boardReady = 'true';
    this.dirty = true;
  }

  protected updateWalls() {
    if (!this.walls.length) return;
    const look = this.camera.position.clone().sub(this.controls.target);
    for (const wl of this.walls) {
      const show = this.flat ? false : wl.normal.dot(look) < 0;
      wl.mesh.visible = show;
      for (const item of wl.on) item.visible = show;
    }
  }

  protected paint() {
    if (this.grid) {
      const col = new THREE.Color(token('--grid'));
      const gMats = Array.isArray(this.grid.material) ? this.grid.material : [this.grid.material];
      gMats.forEach((m) => (m as THREE.LineBasicMaterial).color.copy(col));
    }
    this.dirty = true;
  }

  private computeFrame(box: THREE.Box3): { center: THREE.Vector3; zoom: number } {
    const center = box.getCenter(new THREE.Vector3());
    const w = this.host.clientWidth || 1;
    const h = this.host.clientHeight || 1;
    const savedPos = this.camera.position.clone();
    const savedQuat = this.camera.quaternion.clone();

    const span = box.getSize(new THREE.Vector3());
    const d = Math.max(span.x, span.y, span.z, 60) * 2.4;
    const az = Math.PI / 4 + (this.turns * Math.PI) / 2;
    if (this.flat) {
      this.camera.position.set(center.x + Math.sin(az) * 0.01 * d, center.y + d, center.z + Math.cos(az) * 0.01 * d);
    } else {
      const el = Math.atan(1 / Math.SQRT2);
      const horiz = Math.cos(el) * d;
      this.camera.position.set(center.x + Math.sin(az) * horiz, center.y + Math.sin(el) * d, center.z + Math.cos(az) * horiz);
    }
    this.camera.lookAt(center);
    this.camera.updateMatrixWorld(true);

    const corners = [
      new THREE.Vector3(box.min.x, box.min.y, box.min.z), new THREE.Vector3(box.max.x, box.min.y, box.min.z),
      new THREE.Vector3(box.min.x, box.max.y, box.min.z), new THREE.Vector3(box.max.x, box.max.y, box.min.z),
      new THREE.Vector3(box.min.x, box.min.y, box.max.z), new THREE.Vector3(box.max.x, box.min.y, box.max.z),
      new THREE.Vector3(box.min.x, box.max.y, box.max.z), new THREE.Vector3(box.max.x, box.max.y, box.max.z),
    ];
    const inv = this.camera.matrixWorldInverse;
    const screenUp = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const c of corners) {
      const p = c.clone().applyMatrix4(inv);
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    }
    this.camera.position.copy(savedPos);
    this.camera.quaternion.copy(savedQuat);
    this.camera.updateMatrixWorld(true);

    const padW = w * 0.86;
    const top = this.tools.offsetHeight + 18;
    const bottom = this.inspection?.readoutHeight ?? 0;
    const close = Boolean(this.inspected) || (this.inspection && !box.equals(this.fitBox));
    const padH = close ? Math.max(h * 0.30, h - top - bottom) * 0.88 : h * 0.78;
    const zoom = Math.min(padW / Math.max(1, maxX - minX), padH / Math.max(1, maxY - minY));
    if (close) center.addScaledVector(screenUp, (top - bottom) / (2 * zoom));
    else center.y += span.y * 0.05;
    return { center, zoom };
  }

  private applyCamFrame(center: THREE.Vector3, zoom: number) {
    const span = this.fitBox.getSize(new THREE.Vector3());
    const d = Math.max(span.x, span.y, span.z, 100) * 2.4;
    const az = Math.PI / 4 + (this.turns * Math.PI) / 2;
    if (this.flat) {
      this.camera.position.set(center.x + Math.sin(az) * 0.01 * d, center.y + d, center.z + Math.cos(az) * 0.01 * d);
    } else {
      const el = Math.atan(1 / Math.SQRT2);
      const horiz = Math.cos(el) * d;
      this.camera.position.set(center.x + Math.sin(az) * horiz, center.y + Math.sin(el) * d, center.z + Math.cos(az) * horiz);
    }
    this.controls.target.copy(center);
    this.controls.maxZoom = Math.max(4.8, zoom * 4);
    this.camera.zoom = zoom;
    this.camera.updateProjectionMatrix();
    this.controls.update();
    this.updateWalls();
  }

  protected aim() {
    if (!this.built) return;
    const w = this.host.clientWidth || 1;
    const h = this.host.clientHeight || 1;
    this.camera.left = -w / 2;
    this.camera.right = w / 2;
    this.camera.top = h / 2;
    this.camera.bottom = -h / 2;
    this.camera.updateProjectionMatrix();
    const { center, zoom } = this.computeFrame(this.activeFitBox);
    this.applyCamFrame(center, zoom);
    this.dirty = true;
  }

  private syncViewControls() {
    this.host.dataset.boardView = this.flat ? 'flat' : '3d';
    this.host.dataset.boardTurns = String(this.turns);
    this.tools.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((b) => {
      b.setAttribute('aria-pressed', String((b.dataset.view === 'flat') === this.flat));
    });
  }

  setFlat(flat: boolean) {
    this.flat = flat;
    this.syncViewControls();
    this.easingFocus = false;
    this.aim();
  }

  rotate() {
    this.turns = (this.turns + 1) % 4;
    this.syncViewControls();
    this.easingFocus = false;
    this.aim();
  }

  protected resize() {
    const w = this.host.clientWidth || 1;
    const h = this.host.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    if (this.built) this.aim();
  }

  protected updateCustom(_dt: number): boolean { return false; }

  private project(p: THREE.Vector3, w: number, h: number): [number, number] {
    const v = p.clone().project(this.camera);
    return [(v.x * 0.5 + 0.5) * w, (-v.y * 0.5 + 0.5) * h];
  }

  private updateLabels() {
    const w = this.host.clientWidth || 1;
    const h = this.host.clientHeight || 1;
    const close = this.inspection && !this.activeFitBox.equals(this.fitBox);
    for (const pl of this.placeEls) {
      if (pl.el.style.display === 'none') continue;
      pl.el.style.visibility = close ? 'hidden' : '';
      if (close) continue;
      let best = pl.corners[0]!, bestY = -Infinity;
      for (const c of pl.corners) {
        const [, sy] = this.project(c, w, h);
        if (sy > bestY) { bestY = sy; best = c; }
      }
      const [x, y] = this.project(best, w, h);
      const pw = pl.el.offsetWidth || 120;
      const cx = Math.min(w - pw - 12, Math.max(12, x - pw / 2));
      const footer = this.inspection?.readoutHeight ?? 0;
      const cy = Math.min(h - Math.max(32, footer + pl.el.offsetHeight), Math.max(62, y - 4));
      pl.el.style.transform = `translate(${Math.round(cx)}px, ${Math.round(cy)}px)`;
    }

    if (this.host.dataset.objectLabels === 'hidden') return;

    // Project all visible callout pills and run a fast 2D collision-relaxation pass so pills never overlap
    const yMin = Math.max(68, this.tools.offsetHeight + 22);
    const yMax = Math.max(yMin + 40, h - 36);
    const items: {
      el: HTMLElement;
      ax: number;
      ay: number;
      cx: number;
      cy: number;
      bw: number;
      bh: number;
      dot?: string;
    }[] = [];

    for (const a of this.labelAnchors) {
      if (a.el.style.display === 'none') continue;
      const [ax, ay] = this.project(a.at, w, h);
      const offscreen = close && (ax < 0 || ax > w || ay < yMin || ay > yMax);
      a.el.style.visibility = offscreen ? 'hidden' : '';
      if (offscreen) continue;
      const bw = Math.max(48, a.el.offsetWidth || 96);
      const bh = Math.max(20, a.el.offsetHeight || 22);
      const cx = Math.min(w - bw / 2 - 10, Math.max(bw / 2 + 10, ax));
      const cy = Math.min(yMax - bh / 2, Math.max(yMin + bh / 2, ay - 14 - bh / 2));
      items.push({ el: a.el, ax, ay, cx, cy, bw, bh, dot: a.dotColor });
    }

    // Sort top-to-bottom so natural vertical order is preserved during separation
    items.sort((a, b) => a.cy - b.cy || a.cx - b.cx);
    const padX = 6;
    const padY = 4;
    for (let iter = 0; iter < 18; iter++) {
      let moved = false;
      for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
          const a = items[i]!;
          const b = items[j]!;
          const dx = b.cx - a.cx;
          const dy = b.cy - a.cy;
          const ox = (a.bw + b.bw) / 2 + padX - Math.abs(dx);
          const oy = (a.bh + b.bh) / 2 + padY - Math.abs(dy);
          if (ox > 0 && oy > 0) {
            moved = true;
            // Push primarily along the smaller overlap axis, with gentle horizontal spread when tightly stacked
            if (oy <= ox * 0.72) {
              const push = oy / 2 + 0.5;
              const dir = dy >= 0 ? 1 : -1;
              a.cy -= dir * push;
              b.cy += dir * push;
            } else {
              const push = Math.min(ox / 2 + 0.5, 22);
              const dir = dx >= 0 ? 1 : -1;
              a.cx -= dir * push;
              b.cx += dir * push;
            }
          }
        }
      }
      for (const it of items) {
        it.cx = Math.min(w - it.bw / 2 - 10, Math.max(it.bw / 2 + 10, it.cx));
        it.cy = Math.min(yMax - it.bh / 2, Math.max(yMin + it.bh / 2, it.cy));
      }
      if (!moved) break;
    }

    const svgLines: string[] = [];
    for (const it of items) {
      it.el.style.transform = `translate(${Math.round(it.cx)}px, ${Math.round(it.cy)}px) translate(-50%, -50%)`;
      const inBounds = it.ax >= 8 && it.ax <= w - 8 && it.ay >= 8 && it.ay <= h - 8;
      if (inBounds && Math.hypot(it.cx - it.ax, it.cy - it.ay) > 12) {
        const edgeY = it.ay > it.cy ? it.cy + it.bh / 2 : it.cy - it.bh / 2;
        const stroke = it.dot ?? 'currentColor';
        svgLines.push(
          `<line x1="${it.ax.toFixed(1)}" y1="${it.ay.toFixed(1)}" x2="${it.cx.toFixed(1)}" y2="${edgeY.toFixed(1)}" stroke="${stroke}"/>` +
          `<circle cx="${it.ax.toFixed(1)}" cy="${it.ay.toFixed(1)}" r="2.6" fill="${stroke}"/>`,
        );
      }
    }
    this.pinsSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    this.pinsSvg.innerHTML = svgLines.join('');
  }

  private tick(now: number) {
    if (document.hidden || !this.built) return;
    const elapsed = this.lastTick ? now - this.lastTick : 33;
    const hasStream = !REDUCE && this.streams.some((s) => s.active && s.group.visible);
    if (!this.dirty && !hasStream && !this.easingFocus && elapsed < 90) return;
    if (elapsed < 32 && !this.dirty && !this.easingFocus) return;
    const dt = Math.min(elapsed / 1000, 0.06);
    this.lastTick = now;

    let moving = false;
    if (this.easingFocus) {
      const k = 1 - Math.exp(-dt * 8);
      this.curCamCenter.lerp(this.targetCamCenter, k);
      this.curCamZoom *= Math.pow(this.targetCamZoom / this.curCamZoom, k);
      this.applyCamFrame(this.curCamCenter, this.curCamZoom);
      if (this.curCamCenter.distanceTo(this.targetCamCenter) < 0.4 && Math.abs(this.curCamZoom - this.targetCamZoom) < 0.01) {
        this.applyCamFrame(this.targetCamCenter, this.targetCamZoom);
        this.easingFocus = false;
      } else {
        moving = true;
      }
    }

    this.controls.update();
    const animatingCustom = this.updateCustom(dt);

    for (const stream of this.streams) {
      stream.packets.visible = stream.active;
      if (!stream.active || !stream.group.visible || (REDUCE && !this.dirty)) continue;
      if (!REDUCE) stream.phase = (stream.phase + dt * stream.speed) % 1;
      stream.packets.follow(stream.curve, stream.phase, REDUCE);
    }

    if (this.dirty || hasStream || animatingCustom || moving) {
      this.renderer.render(this.inspected?.detail && this.inspectionScene ? this.inspectionScene : this.scene, this.camera);
      this.inspection?.updateRuler(this.camera.zoom / (this.inspected?.cmPerUnit ?? 1));
      if (!this.inspected) this.updateLabels();
      this.dirty = false;
    }
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('ga-theme', this.onTheme);
    window.removeEventListener('keydown', this.onKey);
    this.observers.forEach((o) => o.disconnect());
    this.controls.dispose();
    this.streams.forEach((s) => s.packets.dispose());
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry?.dispose();
        const ms = Array.isArray(m.material) ? m.material : [m.material];
        ms.forEach((mat) => {
          const std = mat as THREE.MeshStandardMaterial;
          std.map?.dispose();
          std.emissiveMap?.dispose();
          mat?.dispose();
        });
      }
    });
    this.inspection?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.labelsLayer.remove();
    this.tools.remove();
    this.hintEl.remove();
  }
}

export { orthoCurve, roundedPath };
