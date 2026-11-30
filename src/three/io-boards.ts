// Realistic 1:1 cm 3D rooms for Input & Output labs (SPEC decision 23):
//   1. IoStationBoard — Office desk room with IPOS cycle (Input -> Process -> Output -> Storage) & living devices
//   2. IoDisplayBoard — Office desk with 27" pixel-resolution monitor, optical RGB loupe, flatbed scanner & live decoder
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  IO_DEVICES,
  RESOLUTION_PRESETS,
  type IoCategory,
  type IposStageId,
  type ReaderId,
  type ResolutionId,
} from '../content/labs.ts';
import {
  COL_BLUE,
  COL_CYAN,
  COL_GOLD,
  COL_GREEN,
  COL_PURPLE,
  COL_SELECT,
  LabRoomBase,
  makeLiveKeyboardMouse,
  makeLiveMonitor,
  makeLivePcTower,
  makeWallOutlet,
  orthoCurve,
  roundedPath,
  type LiveKeyboardMouseHandle,
  type LiveMonitorHandle,
  type LivePcTowerHandle,
  type PacketStream,
} from './lab-room.ts';
import { REDUCE } from './stage.ts';

/* ============================================================================
 * 1. IPOS CYCLE & INPUT / OUTPUT / BOTH OFFICE WORKSTATION (1:1 cm ROOM)
 * ============================================================================ */
interface StationPad {
  id: string;
  category: 'input' | 'output' | 'both' | 'process';
  ringMat: THREE.MeshBasicMaterial;
}

export class IoStationBoard extends LabRoomBase {
  private pads: StationPad[] = [];
  private monitor!: LiveMonitorHandle;
  private tower!: LivePcTowerHandle;
  private kbMouse!: LiveKeyboardMouseHandle;
  private scannerBar!: THREE.Mesh;
  private paperSheet!: THREE.Mesh;
  private speakerRing!: THREE.Mesh;
  private controllerGroup!: THREE.Group;
  private controllerBasePos = new THREE.Vector3();

  private streamIn!: PacketStream;
  private streamScan!: PacketStream;
  private streamOutMon!: PacketStream;
  private streamOutPrt!: PacketStream;
  private streamBoth!: PacketStream;

  private paperZ = 0;
  private paperRestZ = 0;
  private paperTargetZ = 0;
  private animPhase = 0;

  private stage: IposStageId = 'input';
  private filter: IoCategory = 'all';
  private selectedId = 'keyboard';
  private ray = new THREE.Raycaster();
  private ptr = new THREE.Vector2();
  private downPos = { x: 0, y: 0 };
  private onPick?: (deviceId: string) => void;

  constructor(host: HTMLElement, onPick?: (deviceId: string) => void) {
    super(
      host,
      'Interactive 3D office workstation showing Input, Process, Output, and Storage devices at real scale on a metal office desk.',
    );
    this.onPick = onPick;
    const c = this.renderer.domElement;
    c.addEventListener('pointerdown', (e) => { this.downPos = { x: e.clientX, y: e.clientY }; });
    c.addEventListener('pointerup', (e) => {
      if (Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y) > 6) return;
      this.pickAt(e);
    });
    this.loadAndBuild(['office-desk', 'school-chair', 'side-table', 'plant'], () => this.build());
  }

  private drawStationScreen(g: CanvasRenderingContext2D, w: number, h: number) {
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, w, h);
    // Top bar
    g.fillStyle = '#1e293b';
    g.fillRect(0, 0, w, 34);
    g.fillStyle = '#e2e8f0';
    g.font = 'bold 18px "JetBrains Mono", monospace';
    g.fillText(`IPOS STEP: ${this.stage.toUpperCase()}`, 18, 23);

    // Document card on screen
    g.fillStyle = '#f8fafc';
    g.fillRect(22, 50, w - 44, h - 72);
    g.fillStyle = '#0f172a';
    g.font = 'bold 24px sans-serif';
    g.fillText('Class Science Report', 40, 88);

    g.font = '18px monospace';
    g.fillStyle = '#334155';
    g.fillText('Input: Keyboard & scanner signals', 40, 126);
    if (this.stage === 'input') {
      g.fillStyle = '#16a34a';
      g.fillText('> Receiving keystrokes: "Solar energy..."|', 40, 164);
    } else if (this.stage === 'process') {
      g.fillStyle = '#2563eb';
      g.fillText('> CPU calculating chart totals in RAM...', 40, 164);
      g.fillStyle = '#dbeafe';
      g.fillRect(40, 186, 360, 22);
      g.fillStyle = '#2563eb';
      g.fillRect(40, 186, 260, 22);
    } else if (this.stage === 'output') {
      g.fillStyle = '#b45309';
      g.fillText('> Displaying chart & printing hardcopy...', 40, 164);
      // Mini bar chart drawn as visual output
      [68, 102, 84, 118].forEach((val, i) => {
        g.fillStyle = ['#2563eb', '#16a34a', '#eab308', '#06b6d4'][i]!;
        g.fillRect(50 + i * 74, 268 - val * 0.65, 44, val * 0.65);
      });
    } else {
      g.fillStyle = '#15803d';
      g.fillText('> Saved: Report.docx -> Internal M.2 SSD', 40, 164);
      g.fillStyle = '#dcfce7';
      g.fillRect(40, 190, 380, 44);
      g.fillStyle = '#166534';
      g.font = 'bold 20px monospace';
      g.fillText('SAVED PERMANENTLY (NON-VOLATILE)', 54, 218);
    }
  }

  private build() {
    const room = this.addRoom({ x0: -190, z0: -135, x1: 190, z1: 135, wall: 215, floor: 'wood', label: 'Office workstation' });

    const win = this.placeScenery(this.scene, 'window', -20, -133, 0);
    room.mountOnWall(win, -20, -133);
    const outlet = makeWallOutlet();
    outlet.position.set(78, 30, -133.5);
    this.scene.add(outlet);
    room.mountOnWall(outlet, 78, -133.5);
    this.placeScenery(this.scene, 'plant', -150, -92, 0);

    // Real 200 x 79 x 95 cm Metal Office Desk + School Chair
    const desk = this.placeOfficeDesk(this.scene, -24, -12, { deskMat: true, chairX: -14 });
    // Real 55 x 55 x 45 cm Side Table beside desk holding the Laser Printer
    this.placeScenery(this.scene, 'side-table', 124, -14, 0);
    const sideTopY = 55;

    const regPad = (id: string, obj: THREE.Object3D, at: THREE.Vector3, radius: number, cat: StationPad['category']) => {
      obj.traverse((o) => { o.userData.ioId = id; });
      const ringMat = new THREE.MeshBasicMaterial({ color: COL_GREEN, transparent: true, opacity: 0.55 });
      const ring = new THREE.Mesh(new THREE.RingGeometry(radius - 1.5, radius, 28), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(at.x, at.y + 0.35, at.z);
      ring.userData.ioId = id;
      this.scene.add(ring);
      this.pads.push({ id, category: cat, ringMat });
    };

    // 1. 24" Live Monitor on desk center
    this.monitor = makeLiveMonitor(24, (g, w, h) => this.drawStationScreen(g, w, h));
    const monPos = desk.onTop(-14, 0, -24);
    this.monitor.group.position.copy(monPos);
    this.scene.add(this.monitor.group);
    this.addLabel('Monitor', monPos.clone().add(new THREE.Vector3(0, 48, 0)), '#e8b931');
    regPad('monitor', this.monitor.group, monPos, 20, 'output');

    // 2. Live Keyboard & Mouse on desk mat
    this.kbMouse = makeLiveKeyboardMouse();
    const kbPos = desk.onTop(-18, 0.4, 14);
    this.kbMouse.group.position.copy(kbPos);
    this.scene.add(this.kbMouse.group);
    this.addLabel('Keyboard & mouse', kbPos.clone().add(new THREE.Vector3(0, 12, 0)), '#2ea043');
    regPad('keyboard', this.kbMouse.group, kbPos.clone().add(new THREE.Vector3(4, 0, 0)), 25, 'input');

    // 3. Glass-side Living ATX PC Tower on right corner of office desk (internals clearly visible!)
    this.tower = makeLivePcTower();
    const pcPos = desk.onTop(78, 0, -14);
    this.tower.group.position.copy(pcPos);
    this.scene.add(this.tower.group);
    this.addLabel('PC tower', pcPos.clone().add(new THREE.Vector3(0, 50, 0)), '#2563eb');
    regPad('pc', this.tower.group, pcPos, 24, 'process');

    // 4. Compact Flatbed Optical Scanner on left rear of office desk (26 x 36 x 5.5 cm)
    const scanGroup = new THREE.Group();
    const scanPos = desk.onTop(-74, 0, -14);
    scanGroup.position.copy(scanPos);
    const sDark = new THREE.MeshStandardMaterial({ color: 0x20252d, roughness: 0.42, metalness: 0.3 });
    const sBody = new THREE.Mesh(new RoundedBoxGeometry(28, 5.2, 38, 2, 1.0), sDark);
    sBody.position.y = 2.6; sBody.castShadow = true; sBody.receiveShadow = true;
    const sGlass = new THREE.Mesh(new THREE.PlaneGeometry(22, 30), new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.15, metalness: 0.25 }));
    sGlass.rotation.x = -Math.PI / 2; sGlass.position.y = 5.3;
    const sPage = new THREE.Mesh(new THREE.PlaneGeometry(18, 25), new THREE.MeshStandardMaterial({ color: 0xfaf8f2, roughness: 0.7 }));
    sPage.rotation.x = -Math.PI / 2; sPage.position.y = 5.45;
    this.scannerBar = new THREE.Mesh(
      new THREE.BoxGeometry(21, 1.0, 1.8),
      new THREE.MeshStandardMaterial({ color: COL_GREEN, emissive: COL_GREEN, emissiveIntensity: 1.5 }),
    );
    this.scannerBar.position.set(0, 6.2, 0);
    scanGroup.add(sBody, sGlass, sPage, this.scannerBar);
    this.scene.add(scanGroup);
    this.addLabel('Scanner', scanPos.clone().add(new THREE.Vector3(0, 14, 0)), '#2ea043');
    regPad('scanner', scanGroup, scanPos, 22, 'input');

    // 5. Touchscreen Tablet on desk stand (25 x 17 cm — Both Input & Output)
    const tablet = this.buildDeskTablet();
    const tabPos = desk.onTop(-72, 0, 24);
    tablet.position.copy(tabPos);
    this.scene.add(tablet);
    this.addLabel('Tablet', tabPos.clone().add(new THREE.Vector3(0, 25, 0)), '#22b8cf');
    regPad('touchscreen', tablet, tabPos, 17, 'both');

    // 6. Wireless Game Controller (16 x 10 cm — Both Input & Haptic Output)
    this.controllerGroup = this.buildGameController();
    this.controllerBasePos.copy(desk.onTop(42, 0, 22));
    this.controllerGroup.position.copy(this.controllerBasePos);
    this.scene.add(this.controllerGroup);
    this.addLabel('Controller', this.controllerBasePos.clone().add(new THREE.Vector3(0, 14, 0)), '#22b8cf');
    regPad('controller', this.controllerGroup, this.controllerBasePos, 13, 'both');

    // 7. Desktop Speaker (9 x 18 cm — Audio Output)
    const spkPos = desk.onTop(36, 0, -24);
    const spk = this.placeRealProp(this.scene, 'speaker', spkPos.x, spkPos.y, spkPos.z);
    this.speakerRing = new THREE.Mesh(
      new THREE.RingGeometry(6, 7.8, 28),
      new THREE.MeshBasicMaterial({ color: COL_GOLD, transparent: true, opacity: 0.7, side: THREE.DoubleSide }),
    );
    this.speakerRing.rotation.x = -Math.PI / 2;
    this.speakerRing.position.set(spkPos.x, spkPos.y + 16, spkPos.z);
    this.speakerRing.visible = false;
    this.scene.add(this.speakerRing);
    this.addLabel('Speaker', spk.top, '#e8b931');
    regPad('speaker', spk.group, spkPos, 10, 'output');

    // 8. Laser Printer on adjacent side table (44 x 21 x 36 cm — Hardcopy Output)
    const prt = this.placeRealProp(this.scene, 'printer', 124, sideTopY, -14);
    this.addLabel('Laser printer', prt.top, '#e8b931');
    regPad('printer', prt.group, new THREE.Vector3(124, sideTopY, -14), 26, 'output');

    // Animated hardcopy printed sheet sliding out of the laser printer catch tray!
    this.paperRestZ = -2;
    this.paperZ = this.paperRestZ;
    this.paperTargetZ = this.paperRestZ;
    this.paperSheet = new THREE.Mesh(
      new THREE.BoxGeometry(20, 0.35, 26),
      new THREE.MeshStandardMaterial({ color: 0xfcfbf7, roughness: 0.75 }),
    );
    this.paperSheet.position.set(124, sideTopY + 9.7, this.paperRestZ);
    this.paperSheet.castShadow = true;
    this.scene.add(this.paperSheet);

    // --- Real desk cables & animated IPOS signal flows ---
    const pcBack = pcPos.clone().add(this.tower.rearPortLocal);
    const monBack = monPos.clone().add(this.monitor.portLocal);
    const kbBack = kbPos.clone().add(this.kbMouse.cablePortLocal);

    this.streamIn = this.addStream(
      roundedPath([kbBack, new THREE.Vector3(kbBack.x, desk.deskY + 1, -46), new THREE.Vector3(pcBack.x - 4, desk.deskY + 1, -46), pcBack], 6),
      1.1, COL_GREEN, 0x4ade80, 4, 0.34,
    );
    this.streamScan = this.addStream(
      roundedPath([scanPos.clone().add(new THREE.Vector3(0, 2, -19)), new THREE.Vector3(scanPos.x, desk.deskY + 1, -50), new THREE.Vector3(pcBack.x - 8, desk.deskY + 1, -50), pcBack], 6),
      1.0, COL_GREEN, 0x4ade80, 3, 0.30,
    );
    this.streamOutMon = this.addStream(
      roundedPath([pcBack, new THREE.Vector3(pcBack.x, desk.deskY + 2, -48), new THREE.Vector3(monBack.x, desk.deskY + 2, -48), monBack], 6),
      1.15, COL_GOLD, 0xfde047, 4, 0.32,
    );
    this.streamOutPrt = this.addStream(
      roundedPath([pcBack, new THREE.Vector3(pcBack.x + 8, desk.deskY + 2, -46), new THREE.Vector3(96, 12, -46), new THREE.Vector3(114, sideTopY + 6, -32)], 8),
      1.15, COL_GOLD, 0xfde047, 4, 0.28,
    );
    this.streamBoth = this.addStream(
      orthoCurve(tabPos.clone().add(new THREE.Vector3(0, 4, -8)), pcBack, desk.deskY + 1.5, 6),
      1.0, COL_CYAN, 0x67e8f9, 3, 0.30,
    );

    const wholeBox = new THREE.Box3(new THREE.Vector3(-190, 0, -135), new THREE.Vector3(190, 180, 135));
    const deskBox = new THREE.Box3(new THREE.Vector3(-124, 65, -62), new THREE.Vector3(156, 145, 44));
    this.setFocusPresets([
      { id: 'overview', label: 'Whole room', box: wholeBox },
      { id: 'desk', label: 'Desk close-up', box: deskBox },
    ]);

    this.setInspectionTargets([
      { id: 'monitor', label: 'Monitor', object: this.monitor.group },
      { id: 'keyboard', label: 'Keyboard and mouse', object: this.kbMouse.group },
      { id: 'pc', label: 'PC tower', object: this.tower.group },
      { id: 'scanner', label: 'Scanner', object: scanGroup },
      { id: 'tablet', label: 'Tablet', object: tablet },
      { id: 'controller', label: 'Controller', object: this.controllerGroup },
      { id: 'speaker', label: 'Speaker', object: spk.group },
      { id: 'printer', label: 'Laser printer', object: prt.group },
    ]);
    this.finishSetup(wholeBox);
    this.syncVisuals();
  }

  private buildDeskTablet(): THREE.Group {
    const g = new THREE.Group();
    const alu = new THREE.MeshStandardMaterial({ color: 0xc2c8d1, roughness: 0.28, metalness: 0.85 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.38, metalness: 0.3 });
    const stand = new THREE.Mesh(new RoundedBoxGeometry(12, 1.4, 12, 2, 0.4), alu);
    stand.position.y = 0.7; stand.castShadow = true;
    const body = new THREE.Group();
    body.position.set(0, 10.5, -1);
    body.rotation.x = -0.35;
    const frame = new THREE.Mesh(new RoundedBoxGeometry(25, 17, 1.1, 2, 0.5), dark);
    frame.castShadow = true;
    const c = document.createElement('canvas');
    c.width = 256; c.height = 170;
    const ctx = c.getContext('2d')!;
    const grd = ctx.createLinearGradient(0, 0, 256, 170);
    grd.addColorStop(0, '#0f766e'); grd.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, 256, 170);
    ctx.strokeStyle = 'rgba(103,232,249,0.92)'; ctx.lineWidth = 4;
    for (const r of [14, 28, 42]) { ctx.beginPath(); ctx.arc(128, 78, r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center';
    ctx.fillText('TOUCH IN + SCREEN OUT', 128, 150);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const scr = new THREE.Mesh(
      new THREE.PlaneGeometry(23, 15),
      new THREE.MeshStandardMaterial({ color: 0x050505, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.92, roughness: 0.14 }),
    );
    scr.position.z = 0.6;
    body.add(frame, scr);
    g.add(stand, body);
    return g;
  }

  private buildGameController(): THREE.Group {
    const g = new THREE.Group();
    const dark = new THREE.MeshStandardMaterial({ color: 0x242933, roughness: 0.42, metalness: 0.2 });
    const grip = new THREE.Mesh(new RoundedBoxGeometry(16, 3.6, 10, 3, 1.4), dark);
    grip.position.y = 2.6; grip.castShadow = true;
    g.add(grip);
    for (const hx of [-5.8, 5.8]) {
      const h = new THREE.Mesh(new RoundedBoxGeometry(4.8, 3.2, 7.2, 3, 1.3), dark);
      h.position.set(hx, 1.9, 4); h.rotation.y = hx < 0 ? 0.24 : -0.24; h.castShadow = true;
      g.add(h);
    }
    const stick = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.55 });
    for (const sx of [-3.2, 3.2]) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.1, 1.6, 14), stick);
      s.position.set(sx, 4.9, 0.8);
      g.add(s);
    }
    const led = new THREE.Mesh(new THREE.BoxGeometry(5, 0.8, 0.8), new THREE.MeshStandardMaterial({ color: COL_CYAN, emissive: COL_CYAN, emissiveIntensity: 1.4 }));
    led.position.set(0, 4.4, -4.6);
    g.add(led);
    return g;
  }

  private pickAt(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.ray.setFromCamera(this.ptr, this.camera);
    const hits = this.ray.intersectObjects(this.scene.children, true);
    for (const h of hits) {
      const id = h.object.userData.ioId;
      if (typeof id === 'string' && IO_DEVICES.some((d) => d.id === id)) {
        this.selectedId = id;
        this.syncVisuals();
        this.onPick?.(id);
        return;
      }
    }
  }

  setState(stage: IposStageId, filter: IoCategory, selectedId?: string) {
    this.stage = stage;
    this.filter = filter;
    if (selectedId) this.selectedId = selectedId;
    this.syncVisuals();
  }

  private syncVisuals() {
    if (!this.built) return;
    this.monitor.redraw((g, w, h) => this.drawStationScreen(g, w, h));

    const catCol = (c: StationPad['category']) =>
      c === 'input' ? COL_GREEN : c === 'output' ? COL_GOLD : c === 'both' ? COL_CYAN : COL_BLUE;
    for (const p of this.pads) {
      const match = this.filter === 'all' || p.category === this.filter;
      const sel = p.id === this.selectedId;
      p.ringMat.color.setHex(sel ? COL_SELECT : catCol(p.category));
      p.ringMat.opacity = sel ? 1.0 : match ? 0.65 : 0.12;
    }

    const setS = (s: PacketStream, active: boolean) => {
      s.active = active;
      s.lineMat.opacity = active ? 0.75 : 0.25;
    };
    if (this.filter !== 'all') {
      setS(this.streamIn, this.filter === 'input');
      setS(this.streamScan, this.filter === 'input');
      setS(this.streamOutMon, this.filter === 'output');
      setS(this.streamOutPrt, this.filter === 'output');
      setS(this.streamBoth, this.filter === 'both');
    } else {
      setS(this.streamIn, this.stage === 'input');
      setS(this.streamScan, this.stage === 'input');
      setS(this.streamOutMon, this.stage === 'output');
      setS(this.streamOutPrt, this.stage === 'output');
      setS(this.streamBoth, this.stage === 'input' || this.stage === 'output');
    }

    this.paperTargetZ = this.stage === 'output' || this.filter === 'output' ? this.paperRestZ + 18 : this.paperRestZ;
    this.speakerRing.visible = this.stage === 'output' || this.filter === 'output';
    if (REDUCE) {
      this.paperZ = this.paperTargetZ;
      this.paperSheet.position.z = this.paperZ;
    }
    this.dirty = true;
  }

  protected override updateCustom(dt: number): boolean {
    let moving = false;
    this.animPhase += dt;

    // 1. Live ATX PC tower fans & internal CPU/RAM/SSD LEDs
    const pcMoving = this.tower.update(dt, {
      powerOn: true,
      cpuLoad: this.stage === 'process' ? 0.95 : 0.35,
      ramActive: this.stage === 'process' || this.stage === 'input',
      ssdActive: this.stage === 'storage',
    });
    if (pcMoving) moving = true;

    // 2. Typing keycaps & sweeping scanner bar during Input
    const inputActive = (this.filter === 'all' && this.stage === 'input') || this.filter === 'input';
    if (this.kbMouse.update(dt, inputActive)) moving = true;
    if (!REDUCE && inputActive) {
      this.scannerBar.position.z = Math.sin(this.animPhase * 2.4) * 12;
      moving = true;
    }

    // 3. Printed hardcopy sliding out of laser printer + speaker audio ring pulse
    const diff = this.paperTargetZ - this.paperZ;
    if (Math.abs(diff) > 0.1) {
      this.paperZ += diff * (REDUCE ? 1 : 1 - Math.exp(-dt * 7));
      this.paperSheet.position.z = this.paperZ;
      moving = true;
    }
    if (!REDUCE && this.speakerRing.visible) {
      const s = 1 + ((this.animPhase * 1.4) % 1) * 1.1;
      this.speakerRing.scale.setScalar(s);
      (this.speakerRing.material as THREE.MeshBasicMaterial).opacity = Math.max(0.05, 1 - (s - 1) / 1.1);
      moving = true;
    }

    // 4. Subtle game controller haptic rumble when inspected or filtering Both I/O
    if (!REDUCE && (this.selectedId === 'controller' || this.filter === 'both')) {
      this.controllerGroup.position.x = this.controllerBasePos.x + Math.sin(this.animPhase * 42) * 0.45;
      moving = true;
    } else {
      this.controllerGroup.position.copy(this.controllerBasePos);
    }

    return moving;
  }
}

/* ============================================================================
 * 2. PIXELS, RESOLUTION & OPTICAL READERS OFFICE DESK (1:1 cm ROOM)
 * ============================================================================ */
function drawPixelArt(g: CanvasRenderingContext2D, cw: number, ch: number, gridN: number) {
  g.fillStyle = '#0c1118';
  g.fillRect(0, 0, cw, ch);

  const off = document.createElement('canvas');
  off.width = gridN;
  off.height = Math.max(4, Math.round((gridN * ch) / cw));
  const og = off.getContext('2d')!;
  og.fillStyle = '#0f172a';
  og.fillRect(0, 0, off.width, off.height);

  if (gridN === 4) {
    const lit = [
      [1, 0, '#38bdf8'], [2, 0, '#38bdf8'],
      [0, 1, '#4ade80'], [3, 1, '#4ade80'],
      [0, 2, '#facc15'], [1, 2, '#facc15'], [2, 2, '#facc15'], [3, 2, '#facc15'],
    ] as const;
    for (const [cx, cy, col] of lit) {
      og.fillStyle = col;
      og.fillRect(cx, cy, 1, 1);
    }
  } else {
    const w = off.width, h = off.height;
    const sky = og.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#1d4ed8'); sky.addColorStop(1, '#38bdf8');
    og.fillStyle = sky; og.fillRect(0, 0, w, h);
    og.fillStyle = '#fde047';
    og.beginPath(); og.arc(w * 0.78, h * 0.25, Math.max(1.2, h * 0.14), 0, Math.PI * 2); og.fill();
    og.fillStyle = '#15803d';
    og.beginPath(); og.moveTo(0, h); og.lineTo(w * 0.35, h * 0.45); og.lineTo(w * 0.72, h); og.fill();
    og.fillStyle = '#166534';
    og.beginPath(); og.moveTo(w * 0.45, h); og.lineTo(w * 0.8, h * 0.52); og.lineTo(w, h); og.fill();
    og.fillStyle = '#ffffff';
    og.font = `bold ${Math.round(h * 0.65)}px sans-serif`;
    og.textBaseline = 'middle';
    og.fillText('A', w * 0.12, h * 0.48);
  }

  const cols = off.width, rows = off.height;
  const img = og.getImageData(0, 0, cols, rows).data;
  const cellW = cw / cols, cellH = ch / rows;
  const gap = gridN <= 12 ? 3 : gridN <= 24 ? 1.2 : 0;

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const idx = (y * cols + x) * 4;
      g.fillStyle = `rgb(${img[idx]},${img[idx + 1]},${img[idx + 2]})`;
      g.fillRect(x * cellW + gap / 2, y * cellH + gap / 2, cellW - gap, cellH - gap);
    }
  }
}

function drawDocumentCard(reader: ReaderId): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 400;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f8f6f0';
  g.fillRect(0, 0, 320, 400);
  g.strokeStyle = '#cbd5e1';
  g.lineWidth = 4;
  g.strokeRect(8, 8, 304, 384);

  if (reader === 'omr') {
    g.fillStyle = '#0f172a'; g.font = 'bold 22px monospace'; g.fillText('EXAM ANSWER SHEET', 34, 48);
    for (let q = 0; q < 6; q++) {
      const y = 96 + q * 46;
      g.fillStyle = '#334155'; g.font = 'bold 18px monospace'; g.fillText(`Q${q + 1}`, 34, y + 6);
      for (let o = 0; o < 4; o++) {
        const x = 96 + o * 50;
        const filled = (q === 0 && o === 1) || (q === 1 && o === 2) || (q === 2 && o === 0) || (q === 3 && o === 1) || (q === 4 && o === 3) || (q === 5 && o === 1);
        g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2);
        if (filled) { g.fillStyle = '#1e293b'; g.fill(); }
        else { g.strokeStyle = '#64748b'; g.lineWidth = 2.5; g.stroke(); }
      }
    }
  } else if (reader === 'ocr') {
    g.fillStyle = '#0f172a'; g.font = 'bold 24px serif'; g.fillText('Printed Book Page', 34, 56);
    g.font = '20px serif'; g.fillStyle = '#1e293b';
    const lines = ['Optical Character', 'Recognition reads', 'printed letters and', 'turns them into', 'editable text files.'];
    lines.forEach((ln, i) => {
      const y = 114 + i * 44;
      g.fillText(ln, 34, y);
      g.strokeStyle = 'rgba(34,197,94,0.65)'; g.lineWidth = 2;
      g.strokeRect(30, y - 22, 240, 30);
    });
  } else if (reader === 'micr') {
    g.fillStyle = '#ecfdf5'; g.fillRect(14, 14, 292, 372);
    g.fillStyle = '#065f46'; g.font = 'bold 22px monospace'; g.fillText('BANK CHEQUE', 30, 56);
    g.fillStyle = '#334155'; g.font = '18px sans-serif'; g.fillText('PAY TO: SCIENCE LAB', 30, 120);
    g.fillText('AMOUNT: $ 1,250.00', 30, 168);
    g.fillStyle = '#e2e8f0'; g.fillRect(24, 296, 272, 64);
    g.fillStyle = '#111827'; g.font = 'bold 26px monospace';
    g.fillText('⑆021000021⑆ 80421⑈', 28, 336);
  } else {
    g.fillStyle = '#0f172a'; g.font = 'bold 22px monospace'; g.fillText('SCAN TO PAY (QR)', 46, 52);
    const cell = 14, ox = 64, oy = 96;
    const finder = (fx: number, fy: number) => {
      g.fillStyle = '#0f172a'; g.fillRect(ox + fx * cell, oy + fy * cell, 4 * cell, 4 * cell);
      g.fillStyle = '#ffffff'; g.fillRect(ox + (fx + 1) * cell, oy + (fy + 1) * cell, 2 * cell, 2 * cell);
      g.fillStyle = '#0f172a'; g.fillRect(ox + (fx + 1.5) * cell, oy + (fy + 1.5) * cell, cell, cell);
    };
    finder(0, 0); finder(10, 0); finder(0, 10);
    for (let r = 0; r < 14; r++) for (let col = 0; col < 14; col++) {
      if ((r < 5 && col < 5) || (r < 5 && col > 8) || (r > 8 && col < 5)) continue;
      if ((r * 7 + col * 11 + r * col) % 3 === 0) {
        g.fillStyle = '#0f172a'; g.fillRect(ox + col * cell, oy + r * cell, cell - 1, cell - 1);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class IoDisplayBoard extends LabRoomBase {
  private pixelMon!: LiveMonitorHandle;
  private decodeMon!: LiveMonitorHandle;
  private tower!: LivePcTowerHandle;
  private docMesh!: THREE.Mesh;
  private docMat!: THREE.MeshStandardMaterial;
  private docBaseZ = 0;
  private docSlide = 0;
  private scanBar!: THREE.Mesh;
  private scanBaseZ = 0;
  private scanPhase = 0;
  private rgbBars: THREE.MeshStandardMaterial[] = [];
  private scanStream!: PacketStream;
  private resId: ResolutionId = 'grid4';
  private readerId: ReaderId = 'omr';

  constructor(host: HTMLElement) {
    super(
      host,
      'Interactive 3D office desk with a 27-inch pixel-resolution monitor, optical RGB magnifier loupe, flatbed scanner, and live decoded output display.',
    );
    this.loadAndBuild(['office-desk', 'school-chair', 'plant'], () => this.build());
  }

  private drawDecodedScreen(g: CanvasRenderingContext2D, w: number, h: number) {
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1e293b';
    g.fillRect(0, 0, w, 40);
    g.fillStyle = '#38bdf8';
    g.font = 'bold 20px "JetBrains Mono", monospace';
    g.fillText(`DECODED (${this.readerId.toUpperCase()})`, 18, 27);

    g.fillStyle = '#f8fafc';
    g.font = 'bold 24px monospace';
    if (this.readerId === 'omr') {
      g.fillText('Exam Bubbles Read', 20, 86);
      g.fillStyle = '#4ade80';
      g.font = 'bold 22px monospace';
      g.fillText('Q1:B  Q2:C  Q3:A', 20, 138);
      g.fillText('Q4:B  Q5:D  Q6:B', 20, 174);
      g.fillStyle = '#facc15';
      g.fillText('Score: 6 / 6 (100%)', 20, 236);
    } else if (this.readerId === 'ocr') {
      g.fillText('Editable Text Output', 20, 86);
      g.fillStyle = '#e2e8f0';
      g.font = '19px sans-serif';
      g.fillText('"Optical Character Recognition', 20, 136);
      g.fillText('reads printed letters and turns', 20, 168);
      g.fillText('them into editable text files."', 20, 200);
      g.fillStyle = '#4ade80';
      g.font = 'bold 18px monospace';
      g.fillText('Saved as searchable PDF', 20, 248);
    } else if (this.readerId === 'micr') {
      g.fillText('Magnetic Ink Verified', 20, 86);
      g.fillStyle = '#facc15';
      g.font = 'bold 22px monospace';
      g.fillText('Routing: 021000021', 20, 142);
      g.fillText('Account: 80421', 20, 178);
      g.fillStyle = '#4ade80';
      g.fillText('Cheque cleared ($1,250.00)', 20, 236);
    } else {
      g.fillText('2D QR Pattern Decoded', 20, 86);
      g.fillStyle = '#38bdf8';
      g.font = 'bold 20px monospace';
      g.fillText('ID: SHOP-PAY-4092', 20, 142);
      g.fillText('Amount: $4.50', 20, 178);
      g.fillStyle = '#4ade80';
      g.fillText('Payment request ready', 20, 236);
    }
  }

  private build() {
    const room = this.addRoom({ x0: -180, z0: -130, x1: 180, z1: 130, wall: 215, floor: 'tiles', label: 'Office desk · Pixels & scanners' });
    const wb = this.placeScenery(this.scene, 'whiteboard', -10, -128, 0);
    room.mountOnWall(wb, -10, -128);
    this.placeScenery(this.scene, 'plant', -144, -90, 0);

    // Real 200 x 79 x 95 cm Office Desk + School Chair
    const desk = this.placeOfficeDesk(this.scene, 0, -12, { deskMat: false, chairX: -36 });

    // Living PC tower standing on the floor beside left desk leg
    this.tower = makeLivePcTower();
    this.tower.group.position.set(-118, 0, -14);
    this.scene.add(this.tower.group);

    // 1. Left half of desk: 27" Resolution Monitor + keyboard/mouse
    this.pixelMon = makeLiveMonitor(27, (g, w, h) => drawPixelArt(g, w, h, 4));
    const monPos = desk.onTop(-52, 0, -22);
    this.pixelMon.group.position.copy(monPos);
    this.scene.add(this.pixelMon.group);
    this.addLabel('27" Resolution Screen', monPos.clone().add(new THREE.Vector3(0, 52, 0)), '#2563eb');

    const kb = makeLiveKeyboardMouse();
    kb.group.position.copy(desk.onTop(-52, 0, 18));
    this.scene.add(kb.group);

    // 2. Desktop Optical Magnifier Loupe right beside the 27" screen showing R · G · B sub-pixels!
    const loupePos = desk.onTop(-4, 0, 6);
    const loupe = this.buildRgbLoupe();
    loupe.position.copy(loupePos);
    this.scene.add(loupe);
    this.addLabel('RGB Sub-Pixel Loupe', loupePos.clone().add(new THREE.Vector3(0, 32, 0)), '#22b8cf');

    // 3. Right half of desk: Realistic Flatbed Optical Scanner (32 x 44 x 6.5 cm, lid propped open!)
    const scanPos = desk.onTop(38, 0, 2);
    const scanner = new THREE.Group();
    scanner.position.copy(scanPos);
    const alu = new THREE.MeshStandardMaterial({ color: 0xc2c8d1, roughness: 0.28, metalness: 0.85 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1c2026, roughness: 0.42, metalness: 0.35 });

    const bed = new THREE.Mesh(new RoundedBoxGeometry(34, 6.2, 44, 2, 1.0), dark);
    bed.position.y = 3.1; bed.castShadow = true; bed.receiveShadow = true;
    const trim = new THREE.Mesh(new RoundedBoxGeometry(30, 0.8, 38, 2, 0.3), alu);
    trim.position.y = 6.3;

    // Propped-open white lid behind the glass bed
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 6.4, -21);
    lidPivot.rotation.x = -0.68;
    const lid = new THREE.Mesh(new RoundedBoxGeometry(33, 1.4, 42, 2, 0.5), new THREE.MeshStandardMaterial({ color: 0xe6e4de, roughness: 0.55 }));
    lid.position.set(0, 0.7, 21);
    lid.castShadow = true;
    lidPivot.add(lid);

    this.docMat = new THREE.MeshStandardMaterial({ map: drawDocumentCard('omr'), roughness: 0.65 });
    this.docMesh = new THREE.Mesh(new THREE.PlaneGeometry(25, 32), this.docMat);
    this.docMesh.rotation.x = -Math.PI / 2;
    this.docMesh.position.set(0, 6.9, 0);
    this.docBaseZ = 0;

    this.scanBar = new THREE.Mesh(
      new RoundedBoxGeometry(28, 1.4, 2.2, 2, 0.4),
      new THREE.MeshStandardMaterial({ color: COL_CYAN, emissive: COL_CYAN, emissiveIntensity: 1.5 }),
    );
    this.scanBaseZ = 0;
    this.scanBar.position.set(0, 8.2, 0);

    scanner.add(bed, trim, lidPivot, this.docMesh, this.scanBar);
    this.scene.add(scanner);
    this.addLabel('Flatbed Optical Scanner', scanPos.clone().add(new THREE.Vector3(0, 32, -8)), '#2ea043');

    // 4. Compact 18" Decoded Output Monitor angled gently toward viewer on right corner of desk
    this.decodeMon = makeLiveMonitor(18, (g, w, h) => this.drawDecodedScreen(g, w, h));
    const decPos = desk.onTop(78, 0, -24);
    this.decodeMon.group.position.copy(decPos);
    this.decodeMon.group.rotation.y = 0.28;
    this.scene.add(this.decodeMon.group);
    this.addLabel('Decoded output', decPos.clone().add(new THREE.Vector3(0, 38, 0)), '#e8b931');

    // USB data cable streaming decoded readings from flatbed scanner -> receiver screen
    this.scanStream = this.addStream(
      roundedPath([
        scanPos.clone().add(new THREE.Vector3(16, 4, -14)),
        new THREE.Vector3(scanPos.x + 24, desk.deskY + 2, -32),
        decPos.clone().add(new THREE.Vector3(0, 10, -6)),
      ], 6),
      1.1, COL_GREEN, 0x4ade80, 4, 0.34,
    );

    const wholeBox = new THREE.Box3(new THREE.Vector3(-180, 0, -130), new THREE.Vector3(180, 180, 130));
    const pixelBox = new THREE.Box3(new THREE.Vector3(-92, 74, -46), new THREE.Vector3(16, 134, 30));
    const scanBox = new THREE.Box3(new THREE.Vector3(14, 74, -44), new THREE.Vector3(106, 128, 34));
    this.setFocusPresets([
      { id: 'overview', label: 'Whole room', box: wholeBox },
      { id: 'pixels', label: 'Zoom pixels', box: pixelBox },
      { id: 'scanner', label: 'Zoom scanner', box: scanBox },
    ]);

    this.setInspectionTargets([
      { id: 'screen', label: '27-inch monitor', object: this.pixelMon.group },
      { id: 'loupe', label: 'RGB subpixel loupe', object: loupe },
      { id: 'scanner', label: 'Flatbed scanner', object: scanner },
      { id: 'output', label: 'Decoded output', object: this.decodeMon.group },
    ]);
    this.finishSetup(wholeBox);
    this.setState(this.resId, this.readerId);
  }

  private buildRgbLoupe(): THREE.Group {
    const g = new THREE.Group();
    const steel = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.32, metalness: 0.8 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x161a20, roughness: 0.45 });
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(7, 8, 1.8, 24), steel);
    foot.position.y = 0.9; foot.castShadow = true;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 14, 14), steel);
    stem.position.set(0, 8, -3);
    const lensRing = new THREE.Mesh(new THREE.TorusGeometry(9.5, 1.3, 12, 32), steel);
    lensRing.position.set(0, 17, 0);
    const backDisc = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.2, 1.2, 28), dark);
    backDisc.rotation.x = Math.PI / 2;
    backDisc.position.set(0, 17, -0.8);
    g.add(foot, stem, lensRing, backDisc);

    // Three glowing R · G · B sub-pixel phosphor bars inside the optical magnifier ring
    const cols = [0xef4444, 0x22c55e, 0x3b82f6];
    this.rgbBars = [];
    cols.forEach((col, i) => {
      const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.0, roughness: 0.2 });
      this.rgbBars.push(m);
      const bar = new THREE.Mesh(new RoundedBoxGeometry(3.8, 11.5, 1.2, 2, 0.4), m);
      bar.position.set(-4.6 + i * 4.6, 17, 0.2);
      g.add(bar);
    });
    return g;
  }

  setState(resId: ResolutionId, readerId: ReaderId) {
    const readerChanged = this.readerId !== readerId;
    this.resId = resId;
    this.readerId = readerId;
    if (!this.built) return;

    const preset = RESOLUTION_PRESETS.find((r) => r.id === resId) ?? RESOLUTION_PRESETS[0]!;
    this.pixelMon.redraw((g, w, h) => drawPixelArt(g, w, h, preset.gridN));
    this.decodeMon.redraw((g, w, h) => this.drawDecodedScreen(g, w, h));

    this.docMat.map?.dispose();
    this.docMat.map = drawDocumentCard(readerId);
    this.docMat.needsUpdate = true;
    if (readerChanged && !REDUCE) this.docSlide = 14;

    const barCol = readerId === 'micr' ? COL_GOLD : readerId === 'qr' ? COL_BLUE : COL_CYAN;
    const mat = this.scanBar.material as THREE.MeshStandardMaterial;
    mat.color.setHex(barCol);
    mat.emissive.setHex(barCol);
    this.scanStream.active = true;
    this.dirty = true;
  }

  protected override updateCustom(dt: number): boolean {
    let moving = this.tower.update(dt, { powerOn: true, cpuLoad: 0.45, ramActive: true, ssdActive: false });
    if (!REDUCE) {
      this.scanPhase = (this.scanPhase + dt * 1.4) % (Math.PI * 2);
      this.scanBar.position.z = this.scanBaseZ + Math.sin(this.scanPhase) * 14.5;
      // Subtle living phosphor shimmer inside the RGB optical loupe
      this.rgbBars.forEach((m, i) => {
        m.emissiveIntensity = 0.85 + 0.3 * Math.sin(this.scanPhase * 1.8 + i * 2.1);
      });
      if (this.docSlide > 0.1) {
        this.docSlide *= Math.exp(-dt * 9);
        this.docMesh.position.z = this.docBaseZ + this.docSlide;
      } else if (this.docSlide !== 0) {
        this.docSlide = 0;
        this.docMesh.position.z = this.docBaseZ;
      }
      moving = true;
    }
    return moving;
  }
}

export { COL_PURPLE };
