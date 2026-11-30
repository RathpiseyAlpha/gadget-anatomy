// Realistic 1:1 cm 3D rooms for Secondary Storage labs (SPEC decision 23):
//   1. StorageDrivesBoard     — IT workbench office desk with live PC, clickable desk power strip, and cutaway HDD vs SSD on ESD mat
//   2. StorageEnterpriseBoard — 5 dedicated real-scale rooms: RAID IT corner, Two-desk DAS/NAS office, Data Centre SAN aisle,
//                               Archive Tape/Optical office, and true-scale Portable & Smart Cards desk
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { EnterpriseModeId } from '../content/labs.ts';
import {
  COL_BLUE,
  COL_CYAN,
  COL_GOLD,
  COL_GREEN,
  COL_PURPLE,
  COL_RED,
  LabRoomBase,
  makeDeskPowerStrip,
  makeLiveKeyboardMouse,
  makeLiveMonitor,
  makeLivePcTower,
  makeWallOutlet,
  orthoCurve,
  roundedPath,
  type DeskPowerStripHandle,
  type LiveMonitorHandle,
  type LivePcTowerHandle,
  type PacketStream,
  type RoomWall,
} from './lab-room.ts';
import type { InspectionTarget } from './inspection.ts';
import { REDUCE } from './stage.ts';

function makeSdCard(): THREE.Group {
  const group = new THREE.Group();
  const card = new THREE.Shape();
  card.moveTo(-1.2, -1.6);
  card.lineTo(1.2, -1.6);
  card.lineTo(1.2, 1.18);
  card.lineTo(0.78, 1.6);
  card.lineTo(-1.2, 1.6);
  card.closePath();
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(card, { depth: 0.21, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4 }),
  );
  body.rotation.x = -Math.PI / 2;
  body.castShadow = true;
  group.add(body);
  const gold = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.28, metalness: 0.85 });
  for (let i = 0; i < 9; i++) {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.015, 0.6), gold);
    pin.position.set(-0.95 + i * 0.215, 0.212, -0.98);
    group.add(pin);
  }
  return group;
}

/* ============================================================================
 * 1. RAM VS. STORAGE (DESK POWER STRIP) + CUTAWAY HDD VS. SSD WORKBENCH
 * ============================================================================ */
export class StorageDrivesBoard extends LabRoomBase {
  private powerOn = true;
  private wasCut = false;
  private seekTimer = 0;

  private monitor!: LiveMonitorHandle;
  private tower!: LivePcTowerHandle;
  private powerStrip!: DeskPowerStripHandle;

  // Cutaway HDD moving platter + mechanical actuator arm
  private hddPlatter!: THREE.Group;
  private hddArmPivot!: THREE.Group;
  private hddLedMat!: THREE.MeshStandardMaterial;
  private hddSpinSpeed = 5.0;

  // Open SATA SSD & M.2 NVMe NAND chips (zero moving parts!)
  private ssdChipMats: THREE.MeshStandardMaterial[] = [];

  private hddStream!: PacketStream;
  private ssdStream!: PacketStream;

  private ray = new THREE.Raycaster();
  private ptr = new THREE.Vector2();
  private downPos = { x: 0, y: 0 };

  constructor(host: HTMLElement) {
    super(
      host,
      'Interactive 3D IT workbench with a live PC, desk surge power strip, cutaway spinning HDD, and solid-state SSD on an anti-static mat.',
    );
    const c = this.renderer.domElement;
    c.addEventListener('pointerdown', (e) => { this.downPos = { x: e.clientX, y: e.clientY }; });
    c.addEventListener('pointerup', (e) => {
      if (Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y) > 6) return;
      this.pickAt(e);
    });
    this.loadAndBuild(['office-desk', 'school-chair', 'plant'], () => this.build());
  }

  private drawWorkbenchScreen(g: CanvasRenderingContext2D, w: number, h: number) {
    if (!this.powerOn) {
      g.fillStyle = '#07090d';
      g.fillRect(0, 0, w, h);
      return;
    }
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1e293b';
    g.fillRect(0, 0, w, 34);
    g.fillStyle = '#e2e8f0';
    g.font = 'bold 17px "JetBrains Mono", monospace';
    g.fillText('SYSTEM POWER: ON', 16, 22);

    // Left window: Volatile RAM (open unsaved work)
    g.fillStyle = '#2e1065';
    g.fillRect(16, 48, 232, 134);
    g.strokeStyle = '#a855f7';
    g.lineWidth = 3;
    g.strokeRect(16, 48, 232, 134);
    g.fillStyle = '#e9d5ff';
    g.font = 'bold 17px monospace';
    g.fillText('RAM (VOLATILE)', 28, 74);
    g.font = '15px sans-serif';
    if (this.wasCut) {
      g.fillStyle = '#fca5a5';
      g.fillText('Unsaved draft: LOST', 28, 108);
      g.fillText('Cleared when power cut', 28, 134);
    } else {
      g.fillStyle = '#f3e8ff';
      g.fillText('Open: Essay_Draft*', 28, 108);
      g.fillText('(Unsaved in RAM)', 28, 134);
    }

    // Right window: Non-volatile Storage (saved files survive power cut!)
    g.fillStyle = '#052e16';
    g.fillRect(264, 48, 232, 134);
    g.strokeStyle = '#22c55e';
    g.lineWidth = 3;
    g.strokeRect(264, 48, 232, 134);
    g.fillStyle = '#bbf7d0';
    g.font = 'bold 17px monospace';
    g.fillText('STORAGE (SAVED)', 276, 74);
    g.fillStyle = '#dcfce7';
    g.font = '15px sans-serif';
    g.fillText('Homework.pdf  OK', 276, 108);
    g.fillText('Photos/ (312) OK', 276, 134);

    // Bottom read speed comparison bar (lights up during Seek & Read!)
    g.fillStyle = '#1e293b';
    g.fillRect(16, 198, 480, 86);
    g.fillStyle = '#94a3b8';
    g.font = 'bold 15px monospace';
    g.fillText(this.seekTimer > 0 ? 'READING FILE: SSD vs HDD' : 'READY (Press S to read a file)', 28, 220);

    const ssdPct = this.seekTimer > 0 ? Math.min(1, (2.4 - this.seekTimer) / 0.45) : 0.15;
    const hddPct = this.seekTimer > 0 ? Math.min(1, (2.4 - this.seekTimer) / 2.0) : 0.15;
    g.fillStyle = '#22d3ee';
    g.fillText('SSD', 28, 248);
    g.fillRect(76, 235, Math.round(396 * ssdPct), 15);
    g.fillStyle = '#facc15';
    g.fillText('HDD', 28, 274);
    g.fillRect(76, 261, Math.round(396 * hddPct), 15);
  }

  private build() {
    const room = this.addRoom({ x0: -185, z0: -130, x1: 185, z1: 130, wall: 215, floor: 'tiles', label: 'IT workbench · Memory & storage' });
    const win = this.placeScenery(this.scene, 'window', 45, -128, 0);
    room.mountOnWall(win, 45, -128);
    const sh = this.placeScenery(this.scene, 'shelf', -168, -42, 1);
    room.mountOnWall(sh, -168, -42);
    const outlet = makeWallOutlet();
    outlet.position.set(-72, 28, -128.5);
    this.scene.add(outlet);
    room.mountOnWall(outlet, -72, -128.5);

    // Real 200 x 79 x 95 cm Office Desk + School Chair on left side
    const desk = this.placeOfficeDesk(this.scene, 4, -10, { chairX: -48, deskMat: false });

    // Living glass-side ATX PC Tower on floor right beside the desk (-114, 0, -10)
    this.tower = makeLivePcTower();
    this.tower.group.position.set(-114, 0, -10);
    this.scene.add(this.tower.group);
    this.addLabel('PC (RAM + M.2 SSD inside)', new THREE.Vector3(-114, 52, -10), '#a855f7');

    // Left half of office desk: 24" Live Monitor + Keyboard/Mouse + Clickable Desk Power Strip
    this.monitor = makeLiveMonitor(24, (g, w, h) => this.drawWorkbenchScreen(g, w, h));
    const monPos = desk.onTop(-52, 0, -22);
    this.monitor.group.position.copy(monPos);
    this.scene.add(this.monitor.group);
    this.addLabel('Live PC Monitor', monPos.clone().add(new THREE.Vector3(0, 48, 0)), '#2563eb');

    const kb = makeLiveKeyboardMouse();
    kb.group.position.copy(desk.onTop(-54, 0, 14));
    this.scene.add(kb.group);

    this.powerStrip = makeDeskPowerStrip();
    const stripPos = desk.onTop(-6, 0, 32);
    this.powerStrip.group.position.copy(stripPos);
    this.scene.add(this.powerStrip.group);
    this.addLabel('Desk Power Strip (P)', stripPos.clone().add(new THREE.Vector3(0, 10, 0)), '#ef4444');

    // Right half of office desk: Blue Anti-Static ESD Repair Mat (78 x 54 cm)
    const matPos = desk.onTop(48, 0, -4);
    const esdMat = new THREE.Mesh(
      new RoundedBoxGeometry(82, 0.5, 58, 2, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x1d4e78, roughness: 0.85 }),
    );
    esdMat.position.set(matPos.x, matPos.y + 0.25, matPos.z);
    esdMat.receiveShadow = true;
    this.scene.add(esdMat);

    // Use the same centimetre scale for the drives and the workbench.
    const hddPos = desk.onTop(26, 0.5, 4);
    const hdd = this.buildCutawayHdd(hddPos.x, hddPos.y, hddPos.z);

    const ssdPos = desk.onTop(41, 0.5, 4);
    const { sata, m2 } = this.buildCutawaySsd(ssdPos.x, ssdPos.y, ssdPos.z);
    const sd = makeSdCard();
    sd.position.copy(desk.onTop(61, 0.5, 4));
    this.scene.add(sd);
    this.addLabel('SD card', sd.position.clone().add(new THREE.Vector3(0, 2, 0)), '#2563eb');

    // SATA/USB Dual Drive Test Dock at rear of ESD mat
    const dockPos = desk.onTop(46, 0.5, -24);
    const dock = new THREE.Mesh(
      new RoundedBoxGeometry(36, 5.5, 9, 2, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.42, metalness: 0.45 }),
    );
    dock.position.set(dockPos.x, dockPos.y + 2.75, dockPos.z);
    dock.castShadow = true;
    this.scene.add(dock);

    // Data streams running from cutaway drives -> test dock -> PC monitor
    this.hddStream = this.addStream(
      roundedPath([hddPos.clone().add(new THREE.Vector3(0, 1, -7.35)), dockPos.clone().add(new THREE.Vector3(-10, 2.5, 4))], 4),
      0.22, COL_GOLD, 0xfde047, 3, 0.24,
    );
    this.ssdStream = this.addStream(
      roundedPath([ssdPos.clone().add(new THREE.Vector3(0, 0.6, -5)), dockPos.clone().add(new THREE.Vector3(10, 2.5, 4))], 4),
      0.22, COL_CYAN, 0x67e8f9, 4, 0.68,
    );

    const wholeBox = new THREE.Box3(new THREE.Vector3(-185, 0, -130), new THREE.Vector3(185, 180, 130));
    const matBox = new THREE.Box3(new THREE.Vector3(hddPos.x - 7, hddPos.y - 1, hddPos.z - 11), new THREE.Vector3(sd.position.x + 4, sd.position.y + 4, sd.position.z + 11));
    this.setFocusPresets([
      { id: 'overview', label: 'Whole room', box: wholeBox },
      { id: 'drives', label: 'Zoom drive mat', box: matBox },
    ]);

    this.setInspectionTargets([
      { id: 'pc', label: 'PC tower', object: this.tower.group },
      { id: 'monitor', label: 'Monitor', object: this.monitor.group },
      { id: 'hdd', label: '3.5-inch HDD', object: hdd, size: '147 x 102 mm' },
      { id: 'sata', label: '2.5-inch SATA SSD', object: sata, size: '100 x 69.9 mm' },
      { id: 'm2', label: 'M.2 2280 SSD', object: m2, size: '80 x 22 mm' },
      { id: 'sd', label: 'SD card', object: sd, size: '32 x 24 mm' },
    ]);
    this.finishSetup(wholeBox);
    this.setPower(true);
  }

  private buildCutawayHdd(cx: number, cy: number, cz: number) {
    const g = new THREE.Group();
    g.position.set(cx, cy, cz);
    const castAlu = new THREE.MeshStandardMaterial({ color: 0xb4bcc7, roughness: 0.34, metalness: 0.82 });
    const cavity = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.55, metalness: 0.3 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.08, metalness: 0.96 });
    const copper = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.88 });

    const housing = new THREE.Mesh(new RoundedBoxGeometry(16, 3.2, 22, 2, 0.5), castAlu);
    housing.position.y = 1.6; housing.castShadow = true; housing.receiveShadow = true;
    const well = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.8, 19.6), cavity);
    well.position.y = 3.0;
    g.add(housing, well);

    // Spinning magnetic platter
    this.hddPlatter = new THREE.Group();
    this.hddPlatter.position.set(0, 3.8, -2.6);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.2, 0.45, 40), chrome);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.85, 24), castAlu);
    hub.position.y = 0.25;
    const marker = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.55, 0.45),
      new THREE.MeshStandardMaterial({ color: COL_GOLD, emissive: COL_GOLD, emissiveIntensity: 0.7 }),
    );
    marker.position.set(3.4, 0.06, 0);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.09, 8, 36), new THREE.MeshBasicMaterial({ color: 0x64748b }));
    r1.rotation.x = Math.PI / 2; r1.position.y = 0.28;
    this.hddPlatter.add(disc, hub, marker, r1);
    g.add(this.hddPlatter);

    // Voice-coil magnet + pivoting read/write actuator arm
    const magnet = new THREE.Mesh(new RoundedBoxGeometry(4.2, 1.4, 3.8, 2, 0.3), copper);
    magnet.position.set(-3.8, 3.6, 6.4);
    g.add(magnet);

    this.hddArmPivot = new THREE.Group();
    this.hddArmPivot.position.set(-3.8, 4.3, 5.4);
    const pivot = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.0, 16), castAlu);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.35, 8.2), chrome);
    arm.position.set(0, 0.3, -3.8);
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 0.4, 1.2),
      new THREE.MeshStandardMaterial({ color: COL_GOLD, emissive: COL_GOLD, emissiveIntensity: 1.2 }),
    );
    head.position.set(0, 0.25, -7.8);
    this.hddArmPivot.add(pivot, arm, head);
    this.hddArmPivot.rotation.y = -0.35;
    g.add(this.hddArmPivot);

    this.hddLedMat = new THREE.MeshStandardMaterial({ color: COL_GOLD, emissive: COL_GOLD, emissiveIntensity: 1.4 });
    const led = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.7, 0.5), this.hddLedMat);
    led.position.set(4.5, 2.2, 10.75);
    g.add(led);

    this.scene.add(g);
    g.scale.set(10.185 / 16, 2.61 / 3.2, 14.7 / 22);
    this.addLabel('3.5-inch HDD', new THREE.Vector3(cx, cy + 5, cz), '#e8b931');
    return g;
  }

  private buildCutawaySsd(cx: number, cy: number, cz: number) {
    const g = new THREE.Group();
    g.position.set(cx, cy, cz);
    const pcbMat = new THREE.MeshStandardMaterial({ color: 0x102a1d, roughness: 0.45, metalness: 0.15 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd8aa48, roughness: 0.22, metalness: 0.95 });
    const ctrlMat = new THREE.MeshStandardMaterial({ color: 0xbac4d0, roughness: 0.25, metalness: 0.88 });

    // Open 7 mm SATA case. The lid is removed and the chips are exposed.
    const tray = new THREE.Mesh(
      new RoundedBoxGeometry(11.4, 1.1, 16, 2, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.4, metalness: 0.55 }),
    );
    tray.position.y = 0.55; tray.castShadow = true;
    const pcb = new THREE.Mesh(new RoundedBoxGeometry(9.8, 0.5, 14.2, 2, 0.15), pcbMat);
    pcb.position.y = 1.3;
    g.add(tray, pcb);

    for (let i = 0; i < 6; i++) {
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.25, 1.5), goldMat);
      pin.position.set(-2.5 + i * 1.0, 1.6, 6.8);
      g.add(pin);
    }

    const ctrl = new THREE.Mesh(new RoundedBoxGeometry(3.0, 0.7, 3.0, 2, 0.2), ctrlMat);
    ctrl.position.set(0, 1.9, 3.6);
    g.add(ctrl);

    const pos = [[-2.4, -0.8], [2.4, -0.8], [-2.4, -4.6], [2.4, -4.6]] as const;
    for (const [nx, nz] of pos) {
      const m = new THREE.MeshStandardMaterial({ color: 0x161b22, emissive: COL_CYAN, emissiveIntensity: 0.5, roughness: 0.35 });
      this.ssdChipMats.push(m);
      const chip = new THREE.Mesh(new RoundedBoxGeometry(3.6, 0.75, 3.2, 2, 0.2), m);
      chip.position.set(nx, 1.95, nz);
      g.add(chip);
    }

    // M.2 2280 uses a 22 x 80 mm board.
    const m2 = new THREE.Group();
    m2.position.set(cx + 11, cy, cz);
    m2.scale.set(2.2 / 3.2, 0.35 / 0.925, 8 / 11.2);
    const m2Pcb = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.4, 11.2, 2, 0.1), pcbMat);
    m2Pcb.position.y = 0.2; m2Pcb.castShadow = true;
    for (let i = 0; i < 23; i++) {
      if (i === 17 || i === 18) continue;
      const contact = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.035, 0.96), goldMat);
      contact.position.set(-1.4 + i * 0.122, 0.415, 5.1);
      m2.add(contact);
    }
    const mount = new THREE.Mesh(new THREE.RingGeometry(0.23, 0.44, 24), goldMat);
    mount.rotation.x = -Math.PI / 2;
    mount.position.set(0, 0.42, -5.1);
    m2.add(mount);
    for (let i = 0; i < 8; i++) {
      const passive = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.28), ctrlMat);
      passive.position.set(1.33, 0.465, -3.5 + i * 0.86);
      m2.add(passive);
    }
    const m2ChipMat = new THREE.MeshStandardMaterial({ color: 0x161b22, emissive: COL_CYAN, emissiveIntensity: 0.55 });
    this.ssdChipMats.push(m2ChipMat);
    const m2Chip = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.55, 3.6, 2, 0.1), m2ChipMat);
    m2Chip.position.set(0, 0.65, -2.0);
    const m2Ctrl = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.5, 2.0, 2, 0.1), ctrlMat);
    m2Ctrl.position.set(0, 0.62, 2.0);
    m2.add(m2Pcb, m2Chip, m2Ctrl);
    g.scale.set(6.99 / 11.4, 0.7 / 2.325, 10 / 16);

    this.scene.add(g, m2);
    this.addLabel('2.5-inch SATA SSD', new THREE.Vector3(cx, cy + 3, cz), '#22b8cf');
    this.addLabel('M.2 SSD', m2.position.clone().add(new THREE.Vector3(0, 2, 0)), '#22b8cf');
    return { sata: g, m2 };
  }

  private pickAt(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.ray.setFromCamera(this.ptr, this.camera);
    const hits = this.ray.intersectObjects(this.powerStrip.group.children, true);
    if (hits.length) {
      const btn = document.getElementById('btn-power') as HTMLButtonElement | null;
      btn?.click();
    }
  }

  setPower(on: boolean) {
    if (!on && this.powerOn) this.wasCut = true;
    this.powerOn = on;
    if (!this.built) return;
    this.powerStrip.setPower(on);
    this.monitor.setPower(on);
    this.monitor.redraw((g, w, h) => this.drawWorkbenchScreen(g, w, h));
    this.hddStream.active = on;
    this.ssdStream.active = on;
    this.hddLedMat.emissiveIntensity = on ? 1.4 : 0;
    this.ssdChipMats.forEach((m) => { m.emissiveIntensity = on ? 0.55 : 0.08; });
    this.dirty = true;
  }

  triggerSeek() {
    if (!this.powerOn) return;
    this.seekTimer = 2.4;
    this.monitor.redraw((g, w, h) => this.drawWorkbenchScreen(g, w, h));
    this.dirty = true;
  }

  protected override updateCustom(dt: number): boolean {
    let moving = false;
    const k = REDUCE ? 1 : 1 - Math.exp(-dt * 10);
    if (this.powerStrip.update(dt)) moving = true;
    if (this.tower.update(dt, { powerOn: this.powerOn, cpuLoad: this.seekTimer > 0 ? 0.85 : 0.3, ramActive: this.powerOn, ssdActive: this.seekTimer > 0 })) {
      moving = true;
    }

    if (!REDUCE) {
      const wantSpeed = this.powerOn ? (this.seekTimer > 0 ? 11.0 : 5.0) : 0;
      this.hddSpinSpeed += (wantSpeed - this.hddSpinSpeed) * Math.min(1, dt * 3.5);
      if (this.hddSpinSpeed > 0.04) {
        this.hddPlatter.rotation.y += dt * this.hddSpinSpeed;
        moving = true;
      }

      if (this.seekTimer > 0) {
        this.seekTimer = Math.max(0, this.seekTimer - dt);
        this.hddArmPivot.rotation.y = -0.35 + Math.sin(this.seekTimer * 15) * 0.28;
        const boost = this.seekTimer > 1.85 ? 1.9 : 0.65;
        this.ssdChipMats.forEach((m) => { m.emissiveIntensity = boost; });
        this.monitor.redraw((g, w, h) => this.drawWorkbenchScreen(g, w, h));
        moving = true;
      } else {
        const park = this.powerOn ? -0.36 : -0.82;
        if (Math.abs(this.hddArmPivot.rotation.y - park) > 0.01) {
          this.hddArmPivot.rotation.y += (park - this.hddArmPivot.rotation.y) * k;
          moving = true;
        }
        if (this.powerOn) this.ssdChipMats.forEach((m) => { m.emissiveIntensity = 0.55; });
      }
    }
    return moving;
  }
}

/* ============================================================================
 * 2. ENTERPRISE STORAGE (5 REALISTIC 1:1 cm ROOMS: RAID, DAS/NAS, SAN, TAPE, CARDS)
 * ============================================================================ */
interface ModeScene {
  group: THREE.Group;
  walls: RoomWall[];
  bounds: THREE.Box3;
  labels: HTMLElement[];
  streams: PacketStream[];
}

export class StorageEnterpriseBoard extends LabRoomBase {
  private mode: EnterpriseModeId = 'raid';
  private driveFailed = false;
  private scenes = new Map<EnterpriseModeId, ModeScene>();
  private inspectObjects: InspectionTarget[] = [];

  // RAID elements
  private raidMon!: LiveMonitorHandle;
  private raidTower!: LivePcTowerHandle;
  private raidBay2!: THREE.Group;
  private raidBay2Led!: THREE.MeshStandardMaterial;
  private raidBay2Z = 10.5;
  private raidBay2TargetZ = 10.5;
  private raidStreamFault!: PacketStream;
  private raidStreamMirror!: PacketStream;

  // Tape & Optical animated parts
  private tapeReelL!: THREE.Group;
  private tapeReelR!: THREE.Group;
  private optDisc!: THREE.Group;
  private optLaser!: THREE.Mesh;

  // Cards animated smart card dipping into POS reader
  private smartCard!: THREE.Group;
  private smartCardBase = new THREE.Vector3();
  private cardPhase = 0;

  constructor(host: HTMLElement) {
    super(
      host,
      'Interactive 3D Enterprise and Portable Storage rooms: office RAID desk, two-desk DAS and NAS office, data centre SAN aisle, archive tape/optical room, and true-scale desk cards.',
    );
    this.loadAndBuild(['office-desk', 'school-chair', 'plant'], () => this.build());
  }

  private build() {
    this.buildRaidRoom();
    this.buildNasRoom();
    this.buildSanRoom();
    this.buildTapeRoom();
    this.buildCardsRoom();

    this.setInspectionTargets(this.inspectObjects);
    this.finishSetup(this.scenes.get('raid')!.bounds);
    this.setState(this.mode, this.driveFailed);
  }

  private initMode(id: EnterpriseModeId, bounds: THREE.Box3): ModeScene {
    const group = new THREE.Group();
    this.scene.add(group);
    const ms: ModeScene = { group, walls: [], bounds, labels: [], streams: [] };
    this.scenes.set(id, ms);
    return ms;
  }

  private addModeLabel(ms: ModeScene, text: string, at: THREE.Vector3, col?: string) {
    const el = this.addLabel(text, at, col);
    ms.labels.push(el);
    return el;
  }

  private addModeStream(ms: ModeScene, curve: THREE.Curve<THREE.Vector3>, r: number, tCol: number, oCol: number, count = 4, speed = 0.3) {
    const s = this.addStream(curve, r, tCol, oCol, count, speed, ms.group);
    ms.streams.push(s);
    return s;
  }

  private drawRaidScreen(g: CanvasRenderingContext2D, w: number, h: number) {
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = this.driveFailed ? '#7f1d1d' : '#14532d';
    g.fillRect(0, 0, w, 46);
    g.fillStyle = '#ffffff';
    g.font = 'bold 20px "JetBrains Mono", monospace';
    g.fillText(this.driveFailed ? 'RAID-1 DEGRADED · SERVING FROM MIRROR' : 'RAID-1 HEALTHY · 4 BAYS ONLINE', 16, 30);

    for (let i = 0; i < 4; i++) {
      const fail = this.driveFailed && i === 1;
      const x = 22 + i * 120;
      g.fillStyle = fail ? '#450a0a' : '#052e16';
      g.fillRect(x, 72, 104, 150);
      g.strokeStyle = fail ? '#ef4444' : '#22c55e';
      g.lineWidth = 3;
      g.strokeRect(x, 72, 104, 150);
      g.fillStyle = '#f8fafc';
      g.font = 'bold 17px monospace';
      g.fillText(`BAY ${i + 1}`, x + 20, 112);
      g.fillStyle = fail ? '#fca5a5' : '#86efac';
      g.font = 'bold 18px monospace';
      g.fillText(fail ? 'FAILED' : 'OK', x + (fail ? 16 : 36), 160);
    }
    g.fillStyle = '#cbd5e1';
    g.font = '18px monospace';
    g.fillText(this.driveFailed ? 'Data loss: 0 bytes · Replace Drive 2' : 'Mirrored writes active across drives', 22, 266);
  }

  private buildRaidRoom() {
    const bounds = new THREE.Box3(new THREE.Vector3(-175, 0, -125), new THREE.Vector3(175, 185, 125));
    const ms = this.initMode('raid', bounds);
    const room = this.addRoom({ x0: -175, z0: -125, x1: 175, z1: 125, wall: 210, floor: 'tiles' }, ms.group, false);
    ms.walls = room.walls;

    const win = this.placeScenery(ms.group, 'window', -40, -123, 0);
    room.mountOnWall(win, -40, -123);
    this.placeScenery(ms.group, 'plant', -138, -86, 0);

    const desk = this.placeOfficeDesk(ms.group, 0, -10, { chairX: -32, deskMat: true });
    this.raidMon = makeLiveMonitor(24, (g, w, h) => this.drawRaidScreen(g, w, h));
    const monPos = desk.onTop(-34, 0, -20);
    this.raidMon.group.position.copy(monPos);
    ms.group.add(this.raidMon.group);
    this.addModeLabel(ms, 'Admin Monitor (RAID Health)', monPos.clone().add(new THREE.Vector3(0, 48, 0)), '#2563eb');

    const kb = makeLiveKeyboardMouse();
    kb.group.position.copy(desk.onTop(-34, 0.4, 14));
    ms.group.add(kb.group);

    this.raidTower = makeLivePcTower();
    this.raidTower.group.position.set(-116, 0, -10);
    ms.group.add(this.raidTower.group);

    // Realistic 4-Bay Desktop RAID Enclosure sitting on the right side of the office desk (36 x 24 x 28 cm)
    const raidPos = desk.onTop(54, 0, -8);
    const box = new THREE.Group();
    box.position.copy(raidPos);
    const chassis = new THREE.Mesh(
      new RoundedBoxGeometry(38, 24, 28, 2, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x1e2229, roughness: 0.44, metalness: 0.55 }),
    );
    chassis.position.y = 12; chassis.castShadow = true; chassis.receiveShadow = true;
    box.add(chassis);

    const alu = new THREE.MeshStandardMaterial({ color: 0xbac2cc, roughness: 0.28, metalness: 0.85 });
    for (let i = 0; i < 4; i++) {
      const bay = new THREE.Group();
      bay.position.set(-13.5 + i * 9, 12, 10.5);
      const caddy = new THREE.Mesh(
        new RoundedBoxGeometry(7.6, 19, 8, 2, 0.4),
        new THREE.MeshStandardMaterial({ color: 0x333944, roughness: 0.42, metalness: 0.45 }),
      );
      caddy.castShadow = true;
      const latch = new THREE.Mesh(new RoundedBoxGeometry(5.8, 2.8, 1.2, 2, 0.3), alu);
      latch.position.set(0, -5.2, 4.3);
      const ledMat = new THREE.MeshStandardMaterial({ color: COL_GREEN, emissive: COL_GREEN, emissiveIntensity: 1.5 });
      const led = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.1, 0.6), ledMat);
      led.position.set(0, 6.8, 4.2);
      bay.add(caddy, latch, led);
      box.add(bay);
      if (i === 1) {
        this.raidBay2 = bay;
        this.raidBay2Led = ledMat;
      }
    }
    ms.group.add(box);
    this.inspectObjects.push({ id: 'raid-enclosure', label: 'RAID enclosure', object: box });
    this.addModeLabel(ms, '4-Bay Desktop RAID', raidPos.clone().add(new THREE.Vector3(0, 32, 0)), '#2ea043');

    this.raidStreamMirror = this.addModeStream(
      ms,
      roundedPath([monPos.clone().add(new THREE.Vector3(18, 6, -12)), raidPos.clone().add(new THREE.Vector3(-18, 8, -10))], 6),
      1.2, COL_GREEN, 0x4ade80, 4, 0.34,
    );
    this.raidStreamFault = this.addModeStream(
      ms,
      roundedPath([monPos.clone().add(new THREE.Vector3(18, 6, 4)), raidPos.clone().add(new THREE.Vector3(-18, 8, 6))], 6),
      1.1, COL_BLUE, 0x60a5fa, 3, 0.30,
    );
  }

  private buildNasRoom() {
    const bounds = new THREE.Box3(new THREE.Vector3(-230, 0, -140), new THREE.Vector3(230, 190, 140));
    const ms = this.initMode('nas', bounds);
    const room = this.addRoom({ x0: -230, z0: -140, x1: 230, z1: 140, wall: 215, floor: 'wood' }, ms.group, false);
    ms.walls = room.walls;

    const cab = this.placeRealProp(ms.group, 'net-cabinet', 0, 130, -118);
    room.mountOnWall(cab.group, 0, -138);
    this.addModeLabel(ms, 'Office LAN Switch', cab.top, '#2563eb');

    // Desk 1 (Left): Office PC + Direct-Attached Storage (DAS) box wired straight to PC 1!
    const d1 = this.placeOfficeDesk(ms.group, -112, 24, { chairX: -20 });
    const mon1 = makeLiveMonitor(24, (g, w, h) => {
      g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#facc15'; g.font = 'bold 22px monospace'; g.fillText('DAS (Direct USB) + NAS (LAN)', 22, 62);
      g.fillStyle = '#e2e8f0'; g.font = '18px monospace'; g.fillText('D:\\ Local_DAS_Video (Direct)', 22, 128);
      g.fillStyle = '#4ade80'; g.fillText('\\\\OFFICE-NAS\\Shared (LAN)', 22, 174);
    });
    const m1Pos = d1.onTop(-24, 0, -18);
    mon1.group.position.copy(m1Pos);
    ms.group.add(mon1.group);
    const kb1 = makeLiveKeyboardMouse(); kb1.group.position.copy(d1.onTop(-24, 0, 16)); ms.group.add(kb1.group);
    const pc1 = makeLivePcTower(); pc1.group.position.set(-206, 0, 10); ms.group.add(pc1.group);
    this.addModeLabel(ms, 'Workstation 1', m1Pos.clone().add(new THREE.Vector3(0, 48, 0)), '#2563eb');

    // Direct Attached Storage (DAS) enclosure sitting right beside Monitor 1 on Desk 1!
    const dasPos = d1.onTop(58, 0, -10);
    const das = new THREE.Mesh(
      new RoundedBoxGeometry(16, 20, 24, 2, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.4, metalness: 0.5 }),
    );
    das.position.set(dasPos.x, dasPos.y + 10, dasPos.z); das.castShadow = true;
    const dasLed = new THREE.Mesh(new THREE.BoxGeometry(6, 1.4, 0.6), new THREE.MeshStandardMaterial({ color: COL_GOLD, emissive: COL_GOLD, emissiveIntensity: 1.5 }));
    dasLed.position.set(dasPos.x, dasPos.y + 16, dasPos.z + 12.2);
    ms.group.add(das, dasLed);
    this.addModeLabel(ms, 'DAS (Direct to 1 PC)', dasPos.clone().add(new THREE.Vector3(0, 26, 0)), '#e8b931');

    // Desk 2 (Right): Laptop + Smartphone accessing the shared NAS over the LAN
    const d2 = this.placeOfficeDesk(ms.group, 112, 24, { chairX: 0 });
    const lapPos = d2.onTop(-20, 0, -6);
    const lap = this.placeRealProp(ms.group, 'laptop', lapPos.x, lapPos.y, lapPos.z);
    this.addModeLabel(ms, 'Laptop (Shared NAS)', lap.top, '#22b8cf');
    const phPos = d2.onTop(44, 0, 10);
    const ph = this.placeRealProp(ms.group, 'phone', phPos.x, phPos.y, phPos.z);
    this.addModeLabel(ms, 'Phone', ph.top, '#22b8cf');
    this.inspectObjects.push(
      { id: 'das', label: 'DAS enclosure', object: das },
      { id: 'nas-phone', label: 'Phone', object: ph.group, size: '146.7 mm long' },
    );

    // Shared NAS box standing beside a desk-side Wi-Fi router near back wall
    const rt = this.placeRealProp(ms.group, 'router', -26, 0, -110);
    const nas = this.placeRealProp(ms.group, 'tower-server', 44, 0, -100);
    this.inspectObjects.push({ id: 'nas', label: 'NAS server', object: nas.group });
    this.addModeLabel(ms, 'NAS (Shared on LAN)', nas.top, '#2ea043');

    // Direct dedicated cable: PC 1 -> DAS (bypasses switch!)
    this.addModeStream(ms, roundedPath([m1Pos.clone().add(new THREE.Vector3(16, 4, -8)), dasPos.clone().add(new THREE.Vector3(-8, 6, -4))], 5), 1.2, COL_GOLD, 0xfde047, 3, 0.36);
    // Shared LAN cables: PC 1 -> Switch, Switch -> NAS, Wi-Fi -> Laptop & Phone
    this.addModeStream(ms, orthoCurve(new THREE.Vector3(-196, 20, -10), new THREE.Vector3(-16, 130, -118), 10, 10), 1.2, COL_BLUE, 0x60a5fa, 4, 0.28);
    this.addModeStream(ms, orthoCurve(new THREE.Vector3(12, 130, -118), new THREE.Vector3(44, 34, -100), 20, 10), 1.4, COL_GREEN, 0x4ade80, 4, 0.32);
    this.addModeStream(ms, new THREE.QuadraticBezierCurve3(rt.top, new THREE.Vector3(40, 155, -45), lap.top), 0.9, COL_CYAN, 0x67e8f9, 3, 0.34);
    this.addModeStream(ms, new THREE.QuadraticBezierCurve3(rt.top, new THREE.Vector3(76, 148, -32), ph.top), 0.85, COL_CYAN, 0x67e8f9, 3, 0.34);
  }

  private buildSanRoom() {
    const bounds = new THREE.Box3(new THREE.Vector3(-220, 0, -135), new THREE.Vector3(220, 225, 135));
    const ms = this.initMode('san', bounds);
    const room = this.addRoom({ x0: -220, z0: -135, x1: 220, z1: 135, wall: 230, floor: 'raised' }, ms.group, false);
    ms.walls = room.walls;

    // True 1:1 200 cm server & SAN storage racks in a raised-floor Data Centre Aisle
    const s1 = this.placeRealProp(ms.group, 'rack', -144, 0, -56, { turn: 1 });
    const s2 = this.placeRealProp(ms.group, 'rack', -144, 0, 56, { turn: 1 });
    const sw = this.placeRealProp(ms.group, 'core-router', 0, 0, -64, { turn: 0 });
    const st1 = this.placeRealProp(ms.group, 'storage', 144, 0, -56, { turn: 3 });
    const st2 = this.placeRealProp(ms.group, 'storage', 144, 0, 56, { turn: 3 });

    this.addModeLabel(ms, 'App Server Rack A', s1.top, '#2563eb');
    this.addModeLabel(ms, 'App Server Rack B', s2.top, '#2563eb');
    this.addModeLabel(ms, 'Fibre Channel SAN Switch', sw.top, '#e8b931');
    this.addModeLabel(ms, 'SAN Storage Array 1', st1.top, '#e8b931');
    this.addModeLabel(ms, 'SAN Storage Array 2', st2.top, '#e8b931');

    this.inspectObjects.push(
      { id: 'rack', label: 'Server rack', object: s1.group, size: 'About 2 m tall' },
      { id: 'server', label: '2U server and drive bays', object: s2.group, detail: this.rackServerDetail(),
        size: '2U occupies 88.9 mm of rack height' },
      { id: 'storage-array', label: 'Storage array', object: st1.group, size: 'About 2 m tall' },
    );

    // Overhead optical fibre trunk routing across the server aisle
    const oy = 208;
    this.addModeStream(ms, roundedPath([new THREE.Vector3(-124, 202, -56), new THREE.Vector3(-124, oy, -56), new THREE.Vector3(-16, oy, -64), new THREE.Vector3(-16, 120, -64)], 10), 1.6, COL_GOLD, 0xfde047, 4, 0.36);
    this.addModeStream(ms, roundedPath([new THREE.Vector3(-124, 202, 56), new THREE.Vector3(-124, oy, 56), new THREE.Vector3(-16, oy, -52), new THREE.Vector3(-16, 120, -52)], 10), 1.6, COL_GOLD, 0xfde047, 4, 0.36);
    this.addModeStream(ms, roundedPath([new THREE.Vector3(16, 120, -64), new THREE.Vector3(16, oy, -64), new THREE.Vector3(124, oy, -56), new THREE.Vector3(124, 202, -56)], 10), 1.8, COL_GOLD, 0xfde047, 5, 0.42);
    this.addModeStream(ms, roundedPath([new THREE.Vector3(16, 120, -52), new THREE.Vector3(16, oy, 56), new THREE.Vector3(124, oy, 56), new THREE.Vector3(124, 202, 56)], 10), 1.8, COL_GOLD, 0xfde047, 5, 0.42);
  }

  private rackServerDetail() {
    const group = new THREE.Group();
    const steel = new THREE.MeshStandardMaterial({ color: 0x8e9eae, metalness: 0.55, roughness: 0.4 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x242932, metalness: 0.3, roughness: 0.46 });
    const drive = new THREE.MeshStandardMaterial({ color: 0xc3cbd4, metalness: 0.65, roughness: 0.35 });
    const board = new THREE.MeshStandardMaterial({ color: 0x254a38, roughness: 0.62 });
    const green = new THREE.MeshStandardMaterial({ color: COL_GREEN, emissive: COL_GREEN, emissiveIntensity: 0.5 });
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, material: THREE.Material) => {
      const part = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      part.position.set(x, y, z);
      group.add(part);
    };
    // Open 2U chassis, with one 3.5-inch drive partly withdrawn from its front bay.
    box(44, 0.25, 65, 0, 0.125, 0, steel);
    for (const x of [-22, 22]) {
      box(0.35, 8.89, 65, x, 4.445, 0, steel);
      box(2, 8.89, 0.6, x * 1.046, 4.445, 32.5, steel);
      for (const y of [1.4, 7.4]) box(0.55, 0.55, 0.62, x * 1.046, y, 32.8, dark);
    }
    box(44, 8.89, 0.3, 0, 4.445, -32.5, steel);
    box(42, 0.3, 33, 0, 0.8, -12, board);
    for (const x of [-14, 0, 14]) {
      box(9, 5, 2, x, 3, 9, dark);
      for (let i = 0; i < 10; i++) box(0.35, 3.4, 2.3, x + (i - 4.5) * 0.75, 3, 9, steel);
    }
    for (const x of [-15.9, -5.3, 5.3, 15.9]) {
      box(10.4, 0.2, 16, x, 0.4, 24, steel);
      if (x === -5.3) {
        box(10.185, 2.61, 14.7, x, 1.805, 34.7, drive);
        box(8.8, 0.06, 10, x, 3.14, 34, dark);
      } else {
        box(10.2, 3.6, 0.6, x, 2.1, 32.65, dark);
        box(1.2, 0.35, 0.2, x - 3.6, 2.75, 33.03, green);
      }
    }
    return group;
  }

  private buildTapeRoom() {
    const bounds = new THREE.Box3(new THREE.Vector3(-190, 0, -130), new THREE.Vector3(190, 190, 130));
    const ms = this.initMode('tape', bounds);
    const room = this.addRoom({ x0: -190, z0: -130, x1: 190, z1: 130, wall: 215, floor: 'tiles' }, ms.group, false);
    ms.walls = room.walls;

    const desk = this.placeOfficeDesk(ms.group, -44, -8, { chairX: -28 });
    const mon = makeLiveMonitor(24, (g, w, h) => {
      g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#facc15'; g.font = 'bold 20px monospace'; g.fillText('ARCHIVE CONSOLE', 20, 48);
      g.fillStyle = '#e2e8f0'; g.font = '18px monospace';
      g.fillText('Archive tape: Sequential seek...', 20, 118);
      g.fillStyle = '#38bdf8';
      g.fillText('DVD Laser: Track 42 reading', 20, 168);
      g.fillStyle = '#4ade80';
      g.fillText('Cold archive cost: very low/TB', 20, 224);
    });
    const mPos = desk.onTop(-34, 0, -18);
    mon.group.position.copy(mPos);
    ms.group.add(mon.group);
    const kb = makeLiveKeyboardMouse(); kb.group.position.copy(desk.onTop(-34, 0, 16)); ms.group.add(kb.group);

    // Desktop Optical CD/DVD Drive on the right half of the office desk with spinning disc & red laser sled!
    const optPos = desk.onTop(48, 0, 2);
    const opt = new THREE.Group();
    opt.position.copy(optPos);
    const dark = new THREE.MeshStandardMaterial({ color: 0x1d2229, roughness: 0.44, metalness: 0.45 });
    const alu = new THREE.MeshStandardMaterial({ color: 0xc2c8d1, roughness: 0.28, metalness: 0.85 });
    const base = new THREE.Mesh(new RoundedBoxGeometry(22, 4.5, 24, 2, 0.6), dark);
    base.position.set(0, 2.25, -4); base.castShadow = true;
    const tray = new THREE.Mesh(new RoundedBoxGeometry(19, 1.1, 22, 2, 0.3), new THREE.MeshStandardMaterial({ color: 0x2f3540, roughness: 0.45 }));
    tray.position.set(0, 4.8, 6); tray.castShadow = true;

    this.optDisc = new THREE.Group();
    this.optDisc.position.set(0, 5.8, 7.5);
    const discOutline = new THREE.Shape();
    discOutline.absarc(0, 0, 6, 0, 2 * Math.PI, false);
    const spindleHole = new THREE.Path();
    spindleHole.absarc(0, 0, 0.75, 0, 2 * Math.PI, true);
    discOutline.holes.push(spindleHole);
    const disc = new THREE.Mesh(
      new THREE.ExtrudeGeometry(discOutline, { depth: 0.12, bevelEnabled: false, curveSegments: 36 }),
      new THREE.MeshStandardMaterial({ color: 0xa5f3fc, roughness: 0.12, metalness: 0.92 }),
    );
    disc.rotation.x = -Math.PI / 2;
    const sector = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.02, 0.45), new THREE.MeshStandardMaterial({ color: COL_BLUE, emissive: COL_BLUE, emissiveIntensity: 0.7 }));
    sector.position.set(3.35, 0.12, 0);
    this.optDisc.add(disc, sector);

    this.optLaser = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 12, 10),
      new THREE.MeshStandardMaterial({ color: COL_RED, emissive: COL_RED, emissiveIntensity: 1.6 }),
    );
    this.optLaser.position.set(0, 5.5, 3.2);
    opt.add(base, tray, this.optDisc, this.optLaser);
    ms.group.add(opt);
    this.inspectObjects.push({ id: 'optical', label: 'Optical drive', object: opt, size: '120 mm disc diameter' });
    this.addModeLabel(ms, 'Optical Drive (CD / DVD Laser)', optPos.clone().add(new THREE.Vector3(0, 16, 4)), '#22b8cf');

    // Standing Enterprise Magnetic Tape Deck Cabinet beside the office desk (66 x 110 x 62 cm)
    const tapePos = new THREE.Vector3(114, 0, -14);
    const tapeCab = new THREE.Group();
    tapeCab.position.copy(tapePos);
    const cabBody = new THREE.Mesh(new RoundedBoxGeometry(66, 92, 58, 2, 1.4), dark);
    cabBody.position.y = 46; cabBody.castShadow = true; cabBody.receiveShadow = true;
    const recess = new THREE.Mesh(new THREE.BoxGeometry(58, 3.2, 46), new THREE.MeshStandardMaterial({ color: 0x0f1318, roughness: 0.6 }));
    recess.position.y = 92;
    tapeCab.add(cabBody, recess);

    const makeReel = (rx: number) => {
      const rg = new THREE.Group();
      rg.position.set(rx, 95, 0);
      const fl = new THREE.Mesh(new THREE.CylinderGeometry(13.5, 13.5, 1.6, 32), alu);
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 9.6, 2.4, 32), new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.55 }));
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(22, 1.9, 2.2), dark);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 3.0, 18), alu);
      rg.add(fl, sp, spoke, hub);
      return rg;
    };
    this.tapeReelL = makeReel(-15.5);
    this.tapeReelR = makeReel(15.5);
    const head = new THREE.Mesh(new RoundedBoxGeometry(8, 5, 7, 2, 0.5), alu);
    head.position.set(0, 95, 15);
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(34, 1.8, 0.7), new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.45 }));
    ribbon.position.set(0, 95, 12);
    tapeCab.add(this.tapeReelL, this.tapeReelR, head, ribbon);
    ms.group.add(tapeCab);
    this.inspectObjects.push({ id: 'tape-deck', label: 'Tape deck', object: tapeCab });
    this.addModeLabel(ms, 'Magnetic Tape Deck (Sequential)', tapePos.clone().add(new THREE.Vector3(0, 108, 0)), '#e8b931');

    this.addModeStream(ms, orthoCurve(mPos.clone().add(new THREE.Vector3(24, 6, -10)), new THREE.Vector3(82, 56, -14), 84, 8), 1.2, COL_GOLD, 0xfde047, 4, 0.24);
    this.addModeStream(ms, orthoCurve(mPos.clone().add(new THREE.Vector3(20, 4, 4)), optPos.clone().add(new THREE.Vector3(-10, 3, -6)), desk.deskY + 2, 6), 1.0, COL_CYAN, 0x67e8f9, 3, 0.30);
  }

  private buildCardsRoom() {
    const bounds = new THREE.Box3(new THREE.Vector3(-175, 0, -125), new THREE.Vector3(175, 180, 125));
    const ms = this.initMode('cards', bounds);
    const room = this.addRoom({ x0: -175, z0: -125, x1: 175, z1: 125, wall: 210, floor: 'wood' }, ms.group, false);
    ms.walls = room.walls;
    this.placeScenery(ms.group, 'plant', -138, -86, 0);

    // Real 200 x 79 x 95 cm Office Desk + School Chair — portable drives & cards at true realistic proportion!
    const desk = this.placeOfficeDesk(ms.group, 0, -8, { chairX: -34, deskMat: false });
    const lapPos = desk.onTop(-56, 0, -6);
    const lap = this.placeRealProp(ms.group, 'laptop', lapPos.x, lapPos.y, lapPos.z);
    this.addModeLabel(ms, 'Laptop', lap.top, '#2563eb');

    // Felt inspection mat on right half of the office desk (92 x 62 cm)
    const trayPos = desk.onTop(36, 0, 0);
    const felt = new THREE.Mesh(
      new RoundedBoxGeometry(96, 0.4, 64, 2, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x262e39, roughness: 0.92 }),
    );
    felt.position.set(trayPos.x, trayPos.y + 0.2, trayPos.z);
    felt.receiveShadow = true;
    ms.group.add(felt);

    const alu = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.88 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.2, metalness: 0.96 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.45, metalness: 0.25 });

    // 1. 2.5" External HDD (10 x 14 cm, real portable drive size, plugged into laptop!)
    const hddPos = desk.onTop(6, 0.4, -14);
    const ext = new THREE.Group();
    ext.position.copy(hddPos);
    const ehBody = new THREE.Mesh(new RoundedBoxGeometry(10.5, 2.0, 14.5, 2, 0.5), new THREE.MeshStandardMaterial({ color: 0x2b313a, roughness: 0.36, metalness: 0.65 }));
    ehBody.position.y = 1.0; ehBody.castShadow = true;
    const ehLed = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.4, 0.6), new THREE.MeshStandardMaterial({ color: COL_BLUE, emissive: COL_BLUE, emissiveIntensity: 1.5 }));
    ehLed.position.set(0, 2.1, 5.8);
    ext.add(ehBody, ehLed);
    ms.group.add(ext);
    this.addModeLabel(ms, 'External HDD (2 TB)', hddPos.clone().add(new THREE.Vector3(0, 8, 0)), '#2563eb');

    // 2. USB Flash Drive (3 x 8 cm)
    const usbPos = desk.onTop(26, 0.4, -14);
    const usb = new THREE.Group();
    usb.position.copy(usbPos);
    const uBody = new THREE.Mesh(new RoundedBoxGeometry(3.0, 1.4, 6.2, 2, 0.35), dark);
    uBody.position.set(0, 0.7, 1.0); uBody.castShadow = true;
    const uPlug = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.8, 2.4), alu);
    uPlug.position.set(0, 0.7, -3.2);
    usb.add(uBody, uPlug);
    ms.group.add(usb);
    this.addModeLabel(ms, 'USB Flash', usbPos.clone().add(new THREE.Vector3(0, 7, 0)), '#22b8cf');

    // 3. Full-size SD card (24 x 32 x 2.1 mm).
    const sdPos = desk.onTop(8, 0.4, 14);
    const sd = makeSdCard();
    sd.position.copy(sdPos);
    ms.group.add(sd);
    this.addModeLabel(ms, 'SD Card', sdPos.clone().add(new THREE.Vector3(0, 3, 0)), '#2563eb');

    // 4. ISO ID-1 Magnetic Stripe Card (85.60 x 53.98 mm)
    const magPos = desk.onTop(30, 0.4, 14);
    const mag = new THREE.Group();
    mag.position.copy(magPos);
    const magBody = new THREE.Mesh(new RoundedBoxGeometry(8.56, 0.076, 5.398, 2, 0.028), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 }));
    magBody.position.y = 0.038; magBody.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(8.54, 0.005, 1.1), new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.22 }));
    stripe.position.set(0, 0.078, -1.7);
    mag.add(magBody, stripe);
    ms.group.add(mag);
    this.addModeLabel(ms, 'Magnetic Stripe Card', magPos.clone().add(new THREE.Vector3(0, 6, 0)), '#94a3b8');

    // 5. Real Counter POS Smart Card Terminal + Dipping Gold-Chip Smart Card (85.60 x 53.98 mm)
    const rdrPos = desk.onTop(66, 0.4, -8);
    const rdr = this.placeRealProp(ms.group, 'card-reader', rdrPos.x, rdrPos.y, rdrPos.z);
    this.addModeLabel(ms, 'Smart Card Reader', rdr.top, '#2ea043');

    this.smartCardBase.copy(desk.onTop(66, 0.4, 18));
    this.smartCard = new THREE.Group();
    this.smartCard.position.copy(this.smartCardBase);
    const scBody = new THREE.Mesh(new RoundedBoxGeometry(8.56, 0.076, 5.398, 2, 0.028), new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.32 }));
    scBody.position.y = 0.038; scBody.castShadow = true;
    const chip = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.015, 0.95, 2, 0.006), gold);
    chip.position.set(-2.6, 0.08, 0.2);
    this.smartCard.add(scBody, chip);
    ms.group.add(this.smartCard);
    this.inspectObjects.push(
      { id: 'portable-drive', label: 'External HDD', object: ext },
      { id: 'usb', label: 'USB flash drive', object: usb },
      { id: 'portable-sd', label: 'SD card', object: sd, size: '32 x 24 mm' },
      { id: 'stripe-card', label: 'Magnetic stripe card', object: mag, size: '85.60 x 53.98 mm' },
      { id: 'smart-card', label: 'Smart card', object: this.smartCard, size: '85.60 x 53.98 mm' },
      { id: 'card-terminal', label: 'Card reader', object: rdr.group },
    );
    this.addModeLabel(ms, 'Smart Card (Gold Chip)', this.smartCardBase.clone().add(new THREE.Vector3(0, 7, 0)), '#e8b931');

    this.addModeStream(ms, orthoCurve(hddPos.clone().add(new THREE.Vector3(-5, 1, 0)), lapPos.clone().add(new THREE.Vector3(18, 2, -6)), desk.deskY + 1.5, 4), 0.75, COL_BLUE, 0x60a5fa, 3, 0.32);
    this.addModeStream(ms, orthoCurve(this.smartCardBase.clone().add(new THREE.Vector3(0, 1.5, -4)), rdrPos.clone().add(new THREE.Vector3(0, 3, 12)), desk.deskY + 2, 4), 0.75, COL_GOLD, 0xfde047, 3, 0.32);
  }

  setState(mode: EnterpriseModeId, driveFailed: boolean) {
    const modeChanged = this.mode !== mode;
    this.mode = mode;
    this.driveFailed = driveFailed;
    if (!this.built) return;

    for (const [id, ms] of this.scenes) {
      const on = id === mode;
      ms.group.visible = on;
      ms.labels.forEach((el) => { el.style.display = on ? '' : 'none'; });
      ms.streams.forEach((s) => {
        s.group.visible = on;
        s.active = on;
      });
    }

    const active = this.scenes.get(mode)!;
    if (modeChanged || this.walls !== active.walls) this.refreshInspectionTargets();
    if (mode === 'cards' && (modeChanged || this.walls !== active.walls)) {
      const deskClose = new THREE.Box3(new THREE.Vector3(-84, 74, -42), new THREE.Vector3(96, 118, 38));
      this.setFocusPresets([
        { id: 'cards', label: 'Zoom desk cards', box: deskClose },
        { id: 'overview', label: 'Whole room', box: active.bounds },
      ]);
      this.setActiveBounds(deskClose, active.walls);
    } else if (modeChanged || this.walls !== active.walls) {
      this.setFocusPresets([]);
      this.setActiveBounds(active.bounds, active.walls);
    }

    if (mode === 'raid') {
      this.raidBay2TargetZ = driveFailed ? 17.5 : 10.5;
      this.raidBay2Led.color.setHex(driveFailed ? COL_RED : COL_GREEN);
      this.raidBay2Led.emissive.setHex(driveFailed ? COL_RED : COL_GREEN);
      this.raidStreamFault.active = !driveFailed;
      this.raidStreamFault.lineMat.color.setHex(driveFailed ? COL_RED : COL_BLUE);
      this.raidStreamMirror.active = true;
      this.raidMon.redraw((g, w, h) => this.drawRaidScreen(g, w, h));
      if (REDUCE) {
        this.raidBay2Z = this.raidBay2TargetZ;
        this.raidBay2.position.z = this.raidBay2Z;
      }
    }

    this.renderer.shadowMap.needsUpdate = true;
    this.dirty = true;
  }

  protected override updateCustom(dt: number): boolean {
    let moving = false;
    if (this.mode === 'raid') {
      if (this.raidTower.update(dt, { powerOn: true, cpuLoad: this.driveFailed ? 0.7 : 0.35, ramActive: true, ssdActive: true })) moving = true;
      const diff = this.raidBay2TargetZ - this.raidBay2Z;
      if (Math.abs(diff) > 0.08) {
        this.raidBay2Z += diff * (REDUCE ? 1 : 1 - Math.exp(-dt * 9));
        this.raidBay2.position.z = this.raidBay2Z;
        moving = true;
      }
    }
    if (this.mode === 'tape' && !REDUCE) {
      this.tapeReelL.rotation.y += dt * 1.9;
      this.tapeReelR.rotation.y += dt * 1.9;
      this.optDisc.rotation.y -= dt * 5.2;
      this.optLaser.position.z = 3.2 + Math.sin(performance.now() * 0.003) * 2.4;
      moving = true;
    }
    if (this.mode === 'cards' && !REDUCE) {
      this.cardPhase += dt * 1.6;
      const dip = Math.max(0, Math.sin(this.cardPhase)) * 7.5;
      this.smartCard.position.z = this.smartCardBase.z - dip;
      this.smartCard.position.y = this.smartCardBase.y + dip * 0.22;
      moving = true;
    }
    return moving;
  }
}

export { COL_PURPLE };
