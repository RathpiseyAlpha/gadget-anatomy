// Realistic 1:1 cm 3D rooms for Cloud Computing (SPEC decision 23):
//   1. CloudServicesBoard   — Your Office (office-desk.glb + school-chair.glb + live screens) beside
//                             Provider's Data Centre Hall (42U 7-layer sliding-blade rack + sliding glass security door).
//   2. CloudDeploymentBoard — Your Office + Glass-Walled Private Server Closet + Public Cloud Data Centre Hall,
//                             with a real Wall Fibre ONT (yellow SC plug physically unplugs on Cut Internet) and
//                             hinged Laptop + Smartphone stand (phone wakes up syncing cloud when laptop breaks).
import * as THREE from 'three';
import { onBoardTap } from './board-navigation.ts';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  DEPLOYMENT_MODES,
  SERVICE_MODELS,
  STACK_LAYERS,
  type DeploymentModeId,
  type ServiceModelId,
} from '../content/cloud.ts';
import {
  COL_BLUE,
  COL_CYAN,
  COL_GOLD,
  COL_GREEN,
  COL_RED,
  COL_SELECT,
  LabRoomBase,
  makeLiveLaptop,
  makeLiveMonitor,
  makeLivePhoneStand,
  makeTextCanvas,
  makeWallFibreOnt,
  makeWallOutlet,
  orthoCurve,
  roundedPath,
  type BuiltRoom,
  type LiveDeviceStandHandle,
  type LiveLaptopHandle,
  type LiveMonitorHandle,
  type PacketStream,
  type WallFibreOntHandle,
} from './lab-room.ts';
import { REDUCE } from './stage.ts';
import { radioWaveCurve } from './traffic.ts';

function addRoomWindow(room: BuiltRoom, parent: THREE.Object3D, x: number, y: number, z: number, w = 112, h = 76) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.5 });
  const skyMat = new THREE.MeshStandardMaterial({
    color: 0xbde0fe,
    emissive: 0xdbeafe,
    emissiveIntensity: 0.42,
    roughness: 0.12,
  });
  const outer = new THREE.Mesh(new THREE.BoxGeometry(w + 6, h + 6, 3.2), frameMat);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), skyMat);
  pane.position.z = 1.7;
  const mullV = new THREE.Mesh(new THREE.BoxGeometry(2.4, h, 2.2), frameMat);
  mullV.position.z = 1.5;
  const mullH = new THREE.Mesh(new THREE.BoxGeometry(w, 2.4, 2.2), frameMat);
  mullH.position.set(0, -6, 1.5);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 10, 2.8, 7), frameMat);
  sill.position.set(0, -h / 2 - 2.5, 3);
  g.add(outer, pane, mullV, mullH, sill);
  parent.add(g);
  room.mountOnWall(g, x, z);
}

/** Remove an interior shared wall from a BuiltRoom so adjacent rooms stay open to view. */
function openRoomSide(room: BuiltRoom, allWalls: BuiltRoom['walls'], nx: number, nz: number) {
  const idx = room.walls.findIndex((w) => w.normal.x === nx && w.normal.z === nz);
  if (idx === -1) return;
  const [removed] = room.walls.splice(idx, 1);
  if (removed) {
    removed.mesh.removeFromParent();
    const gIdx = allWalls.indexOf(removed);
    if (gIdx !== -1) allWalls.splice(gIdx, 1);
  }
}

/* ============================================================================
 * 1. CLOUD SERVICE MODELS — TWO-ROOM 1:1 CM OFFICE + 7-LAYER DATA CENTRE HALL
 * ============================================================================ */
interface Blade3D {
  idx: number;
  group: THREE.Group;
  ledMat: THREE.MeshStandardMaterial;
  bezelMat: THREE.MeshStandardMaterial;
  selectFrame: THREE.LineSegments;
  fans: THREE.Object3D[];
  targetZ: number;
  curZ: number;
}

export class CloudServicesBoard extends LabRoomBase {
  private blades: Blade3D[] = [];
  private secDoor!: THREE.Group;
  private secGlass!: THREE.Mesh;
  private secTopRail!: THREE.Mesh;
  private doorTargetH = 100;
  private doorCurH = 100;
  private laptop!: LiveLaptopHandle;
  private monitor!: LiveMonitorHandle;
  private localServerLedMat!: THREE.MeshStandardMaterial;
  private localStream!: PacketStream;
  private fibreStream!: PacketStream;
  private dcStream!: PacketStream;
  private modelId: ServiceModelId = 'iaas';
  private selectedLayer = 0;
  private ray = new THREE.Raycaster();
  private ptr = new THREE.Vector2();
  private onLayerPick?: (layerIdx: number) => void;

  constructor(host: HTMLElement, onLayerPick?: (layerIdx: number) => void) {
    super(
      host,
      'Interactive 3D Cloud Service Models: 1:1 centimetre office desk beside a provider data centre hall with a 7-layer sliding server rack.',
    );
    this.onLayerPick = onLayerPick;

    onBoardTap(this.renderer.domElement, (e) => this.pickAt(e));

    this.loadAndBuild(['office-desk', 'school-chair', 'plant'], () => this.build());
  }

  private build() {
    // Two matching 1:1 cm rooms side-by-side: Your Office (left) & Provider's Data Centre Hall (right)
    const officeRoom = this.addRoom({
      x0: -320, x1: -12, z0: -150, z1: 150, wall: 225, floor: 'wood', label: 'Your office',
    });
    const dcRoom = this.addRoom({
      x0: 12, x1: 344, z0: -150, z1: 150, wall: 225, floor: 'raised', label: "Provider's data centre hall",
    });
    // Open interior shared wall between the two rooms and add a clean architectural glass divider with fibre pass-through
    openRoomSide(officeRoom, this.walls, 1, 0);
    openRoomSide(dcRoom, this.walls, -1, 0);
    this.buildGlassDivider(0, -148, 148, 212);

    // Back-wall architectural details
    addRoomWindow(officeRoom, this.scene, -135, 148, -149, 118, 76);
    const outlet = makeWallOutlet();
    outlet.position.set(-80, 32, -148);
    this.scene.add(outlet);
    officeRoom.mountOnWall(outlet, -80, -148);

    // LEFT ROOM: Poly Haven Metal Office Desk (200 x 79 x 95 cm) + School Chair (57 x 101 x 68 cm)
    const desk = this.placeOfficeDesk(this.scene, -144, 28, { turn: 0, deskMat: true, chairX: -8 });

    // Laptop on desk (LiveScreen updates for On-Prem / IaaS / PaaS / SaaS)
    this.laptop = makeLiveLaptop((g, w, h) => this.drawLaptopScreen(g, w, h));
    this.laptop.group.position.copy(desk.onTop(-34, 0, 6));
    this.scene.add(this.laptop.group);
    this.addLabel('Your laptop', desk.onTop(-34, 28, 6), '#2ea043');

    // 24" Responsibility Dashboard Monitor beside laptop (angled gently toward camera)
    this.monitor = makeLiveMonitor(24, (g, w, h) => this.drawMonitorScreen(g, w, h));
    this.monitor.group.position.copy(desk.onTop(36, 0, -14));
    this.monitor.group.rotation.y = 0.22;
    this.scene.add(this.monitor.group);

    // Office Gateway Router on back-right corner of desk
    const routerPos = desk.onTop(78, 0, -28);
    const rt = this.placeRealProp(this.scene, 'router', routerPos.x, routerPos.y, routerPos.z, { turn: 0 });
    this.addLabel('Office router', rt.top.clone().add(new THREE.Vector3(0, 4, 0)), '#2563eb');

    // Local Office Server (active in On-Premises, dims to standby in IaaS/PaaS/SaaS)
    const srv = this.placeRealProp(this.scene, 'tower-server', -276, 0, -86, { turn: 0 });
    this.localServerLedMat = new THREE.MeshStandardMaterial({
      color: COL_GREEN,
      emissive: COL_GREEN,
      emissiveIntensity: 1.4,
    });
    const srvBeacon = new THREE.Mesh(new THREE.BoxGeometry(16, 1.8, 1.4), this.localServerLedMat);
    srvBeacon.position.set(-276, 49.5, -54);
    this.scene.add(srvBeacon);
    this.addLabel('Local server', srv.top.clone().add(new THREE.Vector3(0, 6, 0)), '#2ea043');

    const netCab = this.placeRealProp(this.scene, 'net-cabinet', -254, 126, -124, { turn: 0 });
    officeRoom.mountOnWall(netCab.group, -254, -148);
    this.placeScenery(this.scene, 'plant', -280, 104, 0);

    // RIGHT ROOM: 42U 7-Layer Interactive Cloud Stack Rack unobstructed in front, flanking Compute/Storage along back row
    this.buildSevenLayerRack(106, 26);

    const cRack = this.placeRealProp(this.scene, 'rack', 196, 0, -84, { turn: 0 });
    this.addLabel('Compute rack', cRack.top.clone().add(new THREE.Vector3(0, 6, 0)), '#2563eb');
    const sRack = this.placeRealProp(this.scene, 'storage', 280, 0, -84, { turn: 0 });
    this.addLabel('Storage rack', sRack.top.clone().add(new THREE.Vector3(0, 6, 0)), '#2563eb');

    // Overhead yellow fibre cable ladder linking the 7-layer stack to the back compute/storage row
    const trayMat = new THREE.MeshStandardMaterial({ color: 0xe8b931, roughness: 0.42, metalness: 0.35 });
    const tray = new THREE.Mesh(new THREE.BoxGeometry(196, 2.2, 16), trayMat);
    tray.position.set(192, 206, -84);
    const trayBranch = new THREE.Mesh(new THREE.BoxGeometry(16, 2.2, 118), trayMat);
    trayBranch.position.set(106, 206, -32);
    this.scene.add(tray, trayBranch);

    // Realistic routed cabling & animated packet streams
    const localCurve = roundedPath([
      desk.onTop(-34, 2, -8),
      new THREE.Vector3(-178, 79, -22),
      new THREE.Vector3(-250, 12, -22),
      new THREE.Vector3(-276, 26, -54),
    ], 10);
    this.localStream = this.addStream(localCurve, 1.5, COL_GREEN, 0x4ade80, 4, 0.28);

    const fibreCurve = roundedPath([
      desk.onTop(-16, 2, -8),
      routerPos.clone().add(new THREE.Vector3(-6, 3, -6)),
      new THREE.Vector3(-40, 10, 26),
      new THREE.Vector3(44, 10, 26),
      new THREE.Vector3(54, 26, 26),
    ], 10);
    this.fibreStream = this.addStream(fibreCurve, 1.7, COL_GOLD, 0xfde047, 5, 0.30);

    const dcCurve = roundedPath([
      new THREE.Vector3(106, 28, -18),
      new THREE.Vector3(106, 10, -84),
      new THREE.Vector3(166, 10, -84),
      new THREE.Vector3(196, 24, -84),
    ], 10);
    this.dcStream = this.addStream(dcCurve, 1.7, COL_BLUE, 0x60a5fa, 5, 0.28);

    // Smooth camera focus presets
    const fullBox = new THREE.Box3(new THREE.Vector3(-326, -6, -158), new THREE.Vector3(350, 226, 158));
    const rackBox = new THREE.Box3(new THREE.Vector3(38, 0, -40), new THREE.Vector3(178, 212, 102));
    const deskBox = new THREE.Box3(new THREE.Vector3(-262, 0, -52), new THREE.Vector3(-34, 150, 134));
    this.setFocusPresets([
      { id: 'both', label: 'Both rooms', box: fullBox },
      { id: 'rack', label: 'Zoom 7-layer rack', box: rackBox },
      { id: 'office', label: 'Zoom office desk', box: deskBox },
    ]);

    this.setInspectionTargets([
      { id: 'laptop', label: 'Laptop', object: this.laptop.group },
      { id: 'router', label: 'Office router', object: rt.group },
      { id: 'server', label: 'Local server', object: srv.group },
      { id: 'compute', label: 'Compute rack', object: cRack.group },
      { id: 'storage', label: 'Storage rack', object: sRack.group },
    ]);
    this.finishSetup(fullBox);
    this.setModel(this.modelId);
    this.setSelectedLayer(this.selectedLayer);
  }

  private buildGlassDivider(x: number, z0: number, z1: number, h: number) {
    const postMat = new THREE.MeshStandardMaterial({ color: 0x3b424d, roughness: 0.38, metalness: 0.72 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.12,
      metalness: 0.2,
      transparent: true,
      opacity: 0.14,
    });
    const d = z1 - z0;
    const cz = (z0 + z1) / 2;
    for (const pz of [z0, z0 + d * 0.35, z1 - d * 0.35, z1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(3.5, h, 3.5), postMat);
      post.position.set(x, h / 2, pz);
      this.scene.add(post);
    }
    const header = new THREE.Mesh(new THREE.BoxGeometry(4, 4, d), postMat);
    header.position.set(x, h, cz);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(6, 12, d), postMat);
    sill.position.set(x, 6, cz);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.2, h - 14, d - 6), glassMat);
    pane.position.set(x, h / 2 + 4, cz);
    this.scene.add(header, sill, pane);
  }

  private buildSevenLayerRack(rx: number, rz: number) {
    const rackGroup = new THREE.Group();
    rackGroup.position.set(rx, 0, rz);
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x20252d, roughness: 0.42, metalness: 0.74 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x646e7c, roughness: 0.3, metalness: 0.84 });
    const darkBody = new THREE.MeshStandardMaterial({ color: 0x2a303a, roughness: 0.46, metalness: 0.45 });
    const aluMat = new THREE.MeshStandardMaterial({ color: 0xbac2cc, roughness: 0.28, metalness: 0.86 });

    // 42U cabinet base plinth & ventilated roof header (106 x 202 x 84 cm)
    const plinth = new THREE.Mesh(new RoundedBoxGeometry(106, 10, 84, 2, 1.5), steelMat);
    plinth.position.set(0, 5, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const roof = new THREE.Mesh(new RoundedBoxGeometry(106, 8, 84, 2, 1.5), steelMat);
    roof.position.set(0, 198, 0);
    roof.castShadow = true;
    rackGroup.add(plinth, roof);

    for (const sx of [-49, 49]) {
      for (const sz of [-38, 38]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(5, 190, 5), railMat);
        post.position.set(sx, 102, sz);
        post.castShadow = true;
        rackGroup.add(post);
      }
    }
    const backPanel = new THREE.Mesh(new THREE.BoxGeometry(96, 186, 2.2), steelMat);
    backPanel.position.set(0, 102, -39);
    rackGroup.add(backPanel);

    // 7 realistic 3U-4U telescopic server chassis drawers (top idx=0 App & Data -> bottom idx=6 Networking)
    for (let i = 0; i < STACK_LAYERS.length; i++) {
      const layer = STACK_LAYERS[i]!;
      const y = 178 - i * 24;
      const g = new THREE.Group();
      g.position.set(0, y, 0);
      g.userData.layerIdx = i;

      const body = new THREE.Mesh(new RoundedBoxGeometry(92, 18.5, 68, 2, 1.2), darkBody);
      body.castShadow = true;
      body.receiveShadow = true;
      body.userData.layerIdx = i;
      g.add(body);

      const bezelMat = new THREE.MeshStandardMaterial({ color: 0x3b424d, roughness: 0.36, metalness: 0.55 });
      const bezel = new THREE.Mesh(new RoundedBoxGeometry(90, 16.8, 2.6, 2, 0.8), bezelMat);
      bezel.position.set(0, 0, 34.4);
      bezel.userData.layerIdx = i;
      g.add(bezel);

      // Printed crisp chassis front label
      const plateTex = makeTextCanvas(`${i + 1}. ${layer.short.toUpperCase()}`, '#141922', '#f8fafc');
      const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(66, 13.2),
        new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.4, metalness: 0.1 }),
      );
      plate.position.set(-4, 0, 35.9);
      plate.userData.layerIdx = i;
      g.add(plate);

      // Status LED bar on right front bezel
      const ledMat = new THREE.MeshStandardMaterial({
        color: COL_GREEN,
        emissive: COL_GREEN,
        emissiveIntensity: 1.4,
        roughness: 0.2,
      });
      const led = new THREE.Mesh(new THREE.BoxGeometry(11, 3.2, 1.4), ledMat);
      led.position.set(34, 0, 35.8);
      g.add(led);

      // Brushed aluminum drawer pull handles
      for (const hx of [-42.5, 42.5]) {
        const handle = new THREE.Mesh(new THREE.BoxGeometry(2.6, 11.5, 4.2), aluMat);
        handle.position.set(hx, 0, 36.8);
        g.add(handle);
      }

      // Layer-specific top hardware detail (visible when drawer slides forward on rails)
      const bladeFans: THREE.Object3D[] = [];
      if (i === 6) {
        // Networking: SFP+ fibre & Ethernet port row
        for (let p = 0; p < 8; p++) {
          const port = new THREE.Mesh(
            new THREE.BoxGeometry(4.5, 2.6, 2.2),
            new THREE.MeshStandardMaterial({ color: p < 3 ? COL_GOLD : COL_BLUE }),
          );
          port.position.set(-28 + p * 8, 10.2, 24);
          g.add(port);
        }
      } else if (i === 5) {
        // Storage: 6 hot-swap SAS/NVMe drive carriers
        for (let d = 0; d < 6; d++) {
          const bay = new THREE.Mesh(new THREE.BoxGeometry(12, 2.4, 28), aluMat);
          bay.position.set(-34 + d * 13.6, 10.2, 12);
          g.add(bay);
        }
      } else if (i === 4) {
        // Servers: Dual finned CPU heatsinks + 2 spinning server fans
        for (const cx of [-20, 20]) {
          const hs = new THREE.Mesh(new THREE.BoxGeometry(22, 3.2, 22), aluMat);
          hs.position.set(cx, 10.6, 10);
          g.add(hs);
          const f = new THREE.Group();
          f.position.set(cx, 12.6, 10);
          for (let k = 0; k < 4; k++) {
            const b = new THREE.Mesh(new THREE.BoxGeometry(14, 0.5, 2.2), railMat);
            b.rotation.y = (k * Math.PI) / 4;
            f.add(b);
          }
          g.add(f);
          bladeFans.push(f);
        }
      } else {
        // Upper virtualization / OS / runtime / app modules
        for (let t = 0; t < 3; t++) {
          const tile = new THREE.Mesh(new RoundedBoxGeometry(22, 2.8, 18, 2, 0.5), aluMat);
          tile.position.set(-26 + t * 26, 10.4, 14);
          g.add(tile);
        }
      }

      const selectFrame = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(95, 20.8, 72)),
        new THREE.LineBasicMaterial({ color: COL_SELECT }),
      );
      selectFrame.visible = false;
      g.add(selectFrame);

      rackGroup.add(g);
      this.blades.push({ idx: i, group: g, ledMat, bezelMat, selectFrame, fans: bladeFans, targetZ: 0, curZ: 0 });
    }

    // Sliding tinted-glass Provider Security Door covering the bottom provider-managed tiers
    this.secDoor = new THREE.Group();
    this.secDoor.position.set(0, 12, 43);
    const doorGlassMat = new THREE.MeshStandardMaterial({
      color: COL_BLUE,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.16,
      roughness: 0.12,
      metalness: 0.2,
      transparent: true,
      opacity: 0.28,
    });
    this.secGlass = new THREE.Mesh(new THREE.BoxGeometry(98, 1, 1.8), doorGlassMat);
    this.secGlass.position.set(0, 0.5, 0);
    const railLedMat = new THREE.MeshStandardMaterial({
      color: COL_BLUE,
      emissive: COL_BLUE,
      emissiveIntensity: 1.2,
      roughness: 0.25,
    });
    this.secTopRail = new THREE.Mesh(new RoundedBoxGeometry(102, 3.6, 3.6, 2, 0.5), railLedMat);
    this.secDoor.add(this.secGlass, this.secTopRail);
    rackGroup.add(this.secDoor);

    this.scene.add(rackGroup);
    this.addLabel('42U 7-Layer Stack', new THREE.Vector3(rx, 208, rz), '#2563eb');
  }

  private drawLaptopScreen(g: CanvasRenderingContext2D, w: number, h: number) {
    const m = SERVICE_MODELS.find((x) => x.id === this.modelId) ?? SERVICE_MODELS[1]!;
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = this.modelId === 'onprem' ? '#166534' : '#1d4ed8';
    g.fillRect(0, 0, w, 46);
    g.fillStyle = '#f8fafc';
    g.font = 'bold 24px "JetBrains Mono", monospace';
    g.fillText(`${m.name.toUpperCase()} — YOUR WORK`, 18, 31);

    const lines: Record<ServiceModelId, [string, string, string]> = {
      onprem: ['> ssh admin@local-rack-01', 'Hardware, cables, OS & apps:', 'ALL MANAGED IN YOUR OFFICE'],
      iaas: ['> ssh admin@cloud-vm-04', 'Renting virtual servers + storage', 'YOU MANAGE OS, RUNTIME & APPS'],
      paas: ['> git push cloud main', 'Platform auto-patches OS + server', 'YOU ONLY DEPLOY APP & DATA'],
      saas: ['https://app.cloud-office.example', 'Signed in via web browser', 'PROVIDER MANAGES ALL 7 LAYERS'],
    };
    const [l1, l2, l3] = lines[this.modelId];
    g.fillStyle = '#4ade80';
    g.font = 'bold 21px "JetBrains Mono", monospace';
    g.fillText(l1, 18, 96);
    g.fillStyle = '#e2e8f0';
    g.font = '19px sans-serif';
    g.fillText(l2, 18, 146);
    g.fillStyle = '#fde047';
    g.font = 'bold 20px "JetBrains Mono", monospace';
    g.fillText(l3, 18, 198);

    // Bottom progress bar of your layers
    g.fillStyle = '#1e293b';
    g.fillRect(18, 232, w - 36, 26);
    g.fillStyle = '#2ea043';
    g.fillRect(18, 232, ((w - 36) * m.youCount) / 7, 26);
    g.fillStyle = '#ffffff';
    g.font = 'bold 16px "JetBrains Mono", monospace';
    g.fillText(`YOU: ${m.youCount}/7   PROVIDER: ${7 - m.youCount}/7`, 28, 251);
  }

  private drawMonitorScreen(g: CanvasRenderingContext2D, w: number, h: number) {
    const m = SERVICE_MODELS.find((x) => x.id === this.modelId) ?? SERVICE_MODELS[1]!;
    g.fillStyle = '#111827';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1e293b';
    g.fillRect(0, 0, w, 40);
    g.fillStyle = '#f8fafc';
    g.font = 'bold 20px "JetBrains Mono", monospace';
    g.fillText(`7-LAYER RESPONSIBILITY · ${m.name.toUpperCase()}`, 16, 26);

    const rowH = 31;
    STACK_LAYERS.forEach((layer, idx) => {
      const y = 48 + idx * (rowH + 4);
      const you = idx < m.youCount;
      const sel = idx === this.selectedLayer;
      g.fillStyle = you ? '#14532d' : '#1e3a8a';
      g.fillRect(16, y, w - 32, rowH);
      if (sel) {
        g.strokeStyle = '#f59e0b';
        g.lineWidth = 4;
        g.strokeRect(16, y, w - 32, rowH);
      }
      g.fillStyle = '#f8fafc';
      g.font = 'bold 17px "JetBrains Mono", monospace';
      g.fillText(`${idx + 1}. ${layer.name}`, 26, y + 21);
      g.fillStyle = you ? '#86efac' : '#93c5fd';
      g.fillText(you ? 'YOU' : 'PROVIDER', w - 128, y + 21);
    });
  }

  private pickAt(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.ray.setFromCamera(this.ptr, this.camera);
    const hits = this.ray.intersectObjects(this.blades.map((b) => b.group), true);
    for (const h of hits) {
      const idx = h.object.userData.layerIdx;
      if (typeof idx === 'number') {
        this.setSelectedLayer(idx);
        this.onLayerPick?.(idx);
        return;
      }
    }
  }

  setSelectedLayer(idx: number) {
    this.selectedLayer = idx;
    this.blades.forEach((b) => { b.selectFrame.visible = b.idx === idx; });
    if (this.built) this.monitor.redraw((g, w, h) => this.drawMonitorScreen(g, w, h));
    this.dirty = true;
  }

  setModel(id: ServiceModelId) {
    this.modelId = id;
    if (!this.built) return;
    const m = SERVICE_MODELS.find((x) => x.id === id) ?? SERVICE_MODELS[1]!;

    for (const b of this.blades) {
      const you = b.idx < m.youCount;
      b.targetZ = you ? 24 : 0;
      const col = you ? COL_GREEN : COL_BLUE;
      b.ledMat.color.setHex(col);
      b.ledMat.emissive.setHex(col);
      b.bezelMat.color.setHex(you ? 0x1e4d34 : 0x1e355e);
      if (REDUCE) {
        b.curZ = b.targetZ;
        b.group.position.z = b.curZ;
      }
    }

    // Provider glass security door covers bottom (7 - youCount) tiers
    const provCount = STACK_LAYERS.length - m.youCount;
    this.doorTargetH = provCount > 0 ? provCount * 24 + 8 : 0;
    this.secDoor.visible = provCount > 0;
    if (REDUCE && provCount > 0) {
      this.doorCurH = this.doorTargetH;
      this.secGlass.scale.y = this.doorCurH;
      this.secGlass.position.y = this.doorCurH / 2;
      this.secTopRail.position.y = this.doorCurH;
    }

    // Local office server active in On-Premises, standby otherwise
    const onPrem = id === 'onprem';
    this.localServerLedMat.color.setHex(onPrem ? COL_GREEN : 0x475569);
    this.localServerLedMat.emissive.setHex(onPrem ? COL_GREEN : 0x000000);
    this.localServerLedMat.emissiveIntensity = onPrem ? 1.5 : 0;

    this.localStream.active = onPrem;
    this.fibreStream.active = !onPrem;
    this.dcStream.active = !onPrem;
    this.fibreStream.lineMat.opacity = onPrem ? 0.3 : 0.94;
    this.dcStream.lineMat.opacity = onPrem ? 0.3 : 0.94;

    this.laptop.redraw((g, w, h) => this.drawLaptopScreen(g, w, h));
    this.monitor.redraw((g, w, h) => this.drawMonitorScreen(g, w, h));
    this.dirty = true;
  }

  protected override updateCustom(dt: number): boolean {
    let moving = false;
    const k = REDUCE ? 1 : 1 - Math.exp(-dt * 9);
    for (const b of this.blades) {
      const diff = b.targetZ - b.curZ;
      if (Math.abs(diff) > 0.08) {
        b.curZ += diff * k;
        b.group.position.z = b.curZ;
        moving = true;
      } else if (b.curZ !== b.targetZ) {
        b.curZ = b.targetZ;
        b.group.position.z = b.curZ;
      }
      if (!REDUCE && b.fans.length) {
        for (const f of b.fans) f.rotation.y += dt * 7;
        moving = true;
      }
    }
    if (this.secDoor.visible) {
      const dh = this.doorTargetH - this.doorCurH;
      if (Math.abs(dh) > 0.2) {
        this.doorCurH += dh * k;
        this.secGlass.scale.y = Math.max(1, this.doorCurH);
        this.secGlass.position.y = this.doorCurH / 2;
        this.secTopRail.position.y = this.doorCurH;
        moving = true;
      }
    }
    return moving;
  }
}

/* ============================================================================
 * 2. CLOUD DEPLOYMENT & FAILURE LAB — OFFICE + PRIVATE CLOSET + PUBLIC HALL
 * ============================================================================ */
export class CloudDeploymentBoard extends LabRoomBase {
  private modeId: DeploymentModeId = 'hybrid';
  private netCut = false;
  private lapBroken = false;

  private laptop!: LiveLaptopHandle;
  private phone!: LiveDeviceStandHandle;
  private ont!: WallFibreOntHandle;
  private privReaderLed!: THREE.MeshStandardMaterial;
  private pubStatusLed!: THREE.MeshStandardMaterial;

  private privStream!: PacketStream;
  private lapToNetStream!: PacketStream;
  private phoneToNetStream!: PacketStream;
  private netToCloudStream!: PacketStream;
  private hybBridgeStream!: PacketStream;

  constructor(host: HTMLElement) {
    super(
      host,
      'Interactive 3D Cloud Deployment Lab: 1:1 centimetre office desk, glass-walled private server closet, wall fibre ONT, and public cloud data centre hall.',
    );
    this.loadAndBuild(['office-desk', 'school-chair', 'plant'], () => this.build());
  }

  private build() {
    // 1. Front-Left: Your Office (wood floor, office desk + chair)
    const officeRoom = this.addRoom({
      x0: -310, x1: 26, z0: -10, z1: 204, wall: 215, floor: 'wood', label: 'Your office',
    });
    // 2. Back-Left: Private Server Closet (tiled floor, glass front divider)
    const privRoom = this.addRoom({
      x0: -310, x1: -44, z0: -210, z1: -10, wall: 215, floor: 'tiles',
    });
    // 3. Right: Public Cloud Data Centre Hall (raised floor, 200 cm racks)
    const pubRoom = this.addRoom({
      x0: 62, x1: 326, z0: -210, z1: 204, wall: 215, floor: 'raised', label: 'Public cloud data centre',
    });

    // Open interior shared walls so every room stays unobstructed from the default view
    openRoomSide(officeRoom, this.walls, 0, -1); // replaced below by glass partition + solid ONT wall stub
    openRoomSide(officeRoom, this.walls, 1, 0);
    openRoomSide(privRoom, this.walls, 0, 1);
    openRoomSide(pubRoom, this.walls, -1, 0);

    // Glass partition between Your Office and Private Server Closet (-310..-44 at z = -10)
    const postMat = new THREE.MeshStandardMaterial({ color: 0x2f3742, roughness: 0.4, metalness: 0.78 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x1b4332,
      roughness: 0.14,
      metalness: 0.2,
      transparent: true,
      opacity: 0.18,
    });
    for (const px of [-306, -176, -46]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(4, 210, 4), postMat);
      p.position.set(px, 105, -10);
      this.scene.add(p);
    }
    const gHeader = new THREE.Mesh(new THREE.BoxGeometry(264, 4, 4), postMat);
    gHeader.position.set(-176, 210, -10);
    const gPane = new THREE.Mesh(new THREE.BoxGeometry(260, 198, 1.4), glassMat);
    gPane.position.set(-176, 104, -10);
    this.scene.add(gHeader, gPane);

    // Realistic wall card-access reader on private closet glass frame
    const readerBox = new THREE.Mesh(
      new RoundedBoxGeometry(7, 13, 2.2, 2, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.45 }),
    );
    readerBox.position.set(-54, 122, -7.5);
    this.privReaderLed = new THREE.MeshStandardMaterial({ color: COL_GREEN, emissive: COL_GREEN, emissiveIntensity: 1.5 });
    const readerLed = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.4, 0.5), this.privReaderLed);
    readerLed.position.set(-54, 126.5, -6.2);
    this.scene.add(readerBox, readerLed);

    // Solid drywall stub (-44..26 at z = -10) holding the real Wall Fibre ONT facing +z!
    const stubMat = new THREE.MeshStandardMaterial({ color: 0xece8e0, roughness: 0.9 });
    const stub = new THREE.Mesh(new THREE.BoxGeometry(70, 215, 8), stubMat);
    stub.position.set(-9, 101.5, -10);
    stub.castShadow = true;
    stub.receiveShadow = true;
    this.scene.add(stub);

    this.ont = makeWallFibreOnt();
    this.ont.group.position.set(-10, 104, -6);
    this.scene.add(this.ont.group);
    this.addLabel('Wall fibre ONT', new THREE.Vector3(-10, 132, -2), '#e8b931');

    // OFFICE DESK & CHAIR (Poly Haven 1:1 cm)
    const desk = this.placeOfficeDesk(this.scene, -148, 96, { turn: 0, deskMat: true, chairX: -10 });

    this.laptop = makeLiveLaptop((g, w, h) => this.drawLaptopScreen(g, w, h));
    this.laptop.group.position.copy(desk.onTop(-38, 0, 2));
    this.scene.add(this.laptop.group);
    this.addLabel('Office laptop', desk.onTop(-38, 28, 2), '#2ea043');

    this.phone = makeLivePhoneStand((g, w, h) => this.drawPhoneScreen(g, w, h));
    this.phone.group.position.copy(desk.onTop(26, 0, 12));
    this.scene.add(this.phone.group);
    this.addLabel('Smartphone', desk.onTop(26, 22, 12), '#22b8cf');

    const rtPos = desk.onTop(76, 0, -24);
    const rt = this.placeRealProp(this.scene, 'router', rtPos.x, rtPos.y, rtPos.z, { turn: 0 });
    this.addLabel('Shop router', rt.top.clone().add(new THREE.Vector3(0, 4, 0)), '#2563eb');
    this.placeScenery(this.scene, 'plant', -274, 152, 0);

    // PRIVATE SERVER CLOSET (Real 200 cm Racks + Wall Switch Cabinet)
    const pRack = this.placeRealProp(this.scene, 'rack', -246, 0, -138, { turn: 0 });
    this.addLabel('Private server', pRack.top.clone().add(new THREE.Vector3(0, 6, 0)), '#2ea043');
    const pStore = this.placeRealProp(this.scene, 'storage', -162, 0, -138, { turn: 0 });
    this.addLabel('Local records', pStore.top.clone().add(new THREE.Vector3(0, 6, 0)), '#2ea043');
    const pCab = this.placeRealProp(this.scene, 'net-cabinet', -92, 130, -184, { turn: 0 });
    privRoom.mountOnWall(pCab.group, -92, -208);

    // PUBLIC CLOUD DATA CENTRE HALL (Real 200 cm Compute & Storage Racks along back row + unobstructed front ISP Core Router)
    const cRack1 = this.placeRealProp(this.scene, 'rack', 152, 0, -124, { turn: 0 });
    this.addLabel('Cloud compute', cRack1.top.clone().add(new THREE.Vector3(0, 6, 0)), '#2563eb');
    const cStore = this.placeRealProp(this.scene, 'storage', 248, 0, -124, { turn: 0 });
    this.addLabel('Cloud storage', cStore.top.clone().add(new THREE.Vector3(0, 6, 0)), '#2563eb');
    const core = this.placeRealProp(this.scene, 'core-router', 118, 0, 118, { turn: 0 });
    this.addLabel('ISP fibre gateway', core.top.clone().add(new THREE.Vector3(0, 6, 0)), '#e8b931');
    this.placeRealProp(this.scene, 'rack', 252, 0, 64, { turn: 0 });

    // Overhead fibre cable tray + real status light bar on Public Cloud aisle header
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(142, 2.2, 16),
      new THREE.MeshStandardMaterial({ color: 0xe8b931, roughness: 0.42, metalness: 0.35 }),
    );
    tray.position.set(198, 206, -124);
    this.pubStatusLed = new THREE.MeshStandardMaterial({ color: COL_BLUE, emissive: COL_BLUE, emissiveIntensity: 1.5 });
    const pubBar = new THREE.Mesh(new THREE.BoxGeometry(116, 2.4, 2.4), this.pubStatusLed);
    pubBar.position.set(198, 206, -72);
    this.scene.add(tray, pubBar);

    // REALISTIC CABLING & ANIMATED PACKET STREAMS
    const ontLanWorld = this.ont.group.position.clone().add(this.ont.lanPortLocal);
    const ontFibreWorld = this.ont.group.position.clone().add(this.ont.fibrePortLocal);

    // 1) Private LAN: Office Laptop -> Router -> Private Closet Rack
    const privPath = roundedPath([
      desk.onTop(-38, 2, -10),
      new THREE.Vector3(-186, 12, 52),
      new THREE.Vector3(-212, 12, -32),
      new THREE.Vector3(-246, 24, -86),
    ], 10);
    this.privStream = this.addStream(privPath, 1.7, COL_GREEN, 0x4ade80, 4, 0.28);

    // 2) Laptop -> Shop Router -> Wall Fibre ONT
    const lapNetPath = roundedPath([
      desk.onTop(-20, 2, -10),
      rtPos.clone().add(new THREE.Vector3(-6, 3, -6)),
      new THREE.Vector3(-26, 78, 34),
      ontLanWorld,
    ], 8);
    this.lapToNetStream = this.addStream(lapNetPath, 1.5, COL_BLUE, 0x60a5fa, 4, 0.30);

    // 3) Smartphone on stand -> Shop Router / Cloud sync (stays alive when Laptop breaks!)
    const phone = desk.onTop(26, 14, 12);
    const router = rtPos.clone().add(new THREE.Vector3(4, 14, 0));
    const radioMid = phone.clone().lerp(router, 0.5).add(new THREE.Vector3(0, 10, 0));
    const phoneNetPath = new THREE.CurvePath<THREE.Vector3>();
    const wifiLink = radioWaveCurve(new THREE.QuadraticBezierCurve3(phone, radioMid, router));
    phoneNetPath.add(wifiLink);
    phoneNetPath.add(roundedPath([
      router,
      new THREE.Vector3(6, 98, 28),
      ontLanWorld.clone().add(new THREE.Vector3(2, -4, 4)),
    ], 8));
    this.phoneToNetStream = this.addStream(phoneNetPath, 1.4, COL_CYAN, 0x67e8f9, 4, 0.32);
    this.phoneToNetStream.packets.wirelessFraction = wifiLink.getLength() / phoneNetPath.getLength();

    // 4) Wall Fibre ONT (yellow SC optical fibre!) -> ISP Fibre Gateway -> Public Cloud Racks
    const netCloudPath = roundedPath([
      ontFibreWorld,
      new THREE.Vector3(24, 12, -4),
      new THREE.Vector3(64, 12, 118),
      new THREE.Vector3(106, 24, 118),
      new THREE.Vector3(152, 12, -72),
    ], 10);
    this.netToCloudStream = this.addStream(netCloudPath, 1.8, COL_GOLD, 0xfde047, 5, 0.28);

    // 5) Hybrid Sync Link: Private Server Closet Switch -> Wall Fibre ONT
    const hybPath = orthoCurve(new THREE.Vector3(-92, 130, -160), new THREE.Vector3(-18, 108, -14), 10, 12);
    this.hybBridgeStream = this.addStream(hybPath, 1.4, COL_GOLD, 0xfde047, 3, 0.26);

    const fullBox = new THREE.Box3(new THREE.Vector3(-318, -6, -218), new THREE.Vector3(334, 220, 212));
    const deskBox = new THREE.Box3(new THREE.Vector3(-254, 0, -24), new THREE.Vector3(28, 156, 186));
    const privBox = new THREE.Box3(new THREE.Vector3(-310, 0, -210), new THREE.Vector3(-44, 212, -4));
    this.setFocusPresets([
      { id: 'all', label: 'All 3 rooms', box: fullBox },
      { id: 'desk', label: 'Zoom desk & fibre ONT', box: deskBox },
      { id: 'private', label: 'Private closet', box: privBox },
    ]);

    this.setInspectionTargets([
      { id: 'phone', label: 'Smartphone', object: this.phone.group },
      { id: 'laptop', label: 'Office laptop', object: this.laptop.group },
      { id: 'router', label: 'Shop router', object: rt.group },
      { id: 'private', label: 'Private server rack', object: pRack.group },
      { id: 'compute', label: 'Cloud compute rack', object: cRack1.group },
      { id: 'storage', label: 'Cloud storage rack', object: cStore.group },
      { id: 'gateway', label: 'Fibre gateway', object: core.group },
    ]);
    this.finishSetup(fullBox);
    this.setState(this.modeId, this.netCut, this.lapBroken);
  }

  private drawLaptopScreen(g: CanvasRenderingContext2D, w: number, h: number) {
    if (this.lapBroken) {
      g.fillStyle = '#450a0a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#dc2626';
      g.fillRect(0, 0, w, 46);
      g.fillStyle = '#ffffff';
      g.font = 'bold 23px "JetBrains Mono", monospace';
      g.fillText('HARDWARE FAULT — LAPTOP OFFLINE', 16, 31);
      g.fillStyle = '#fecaca';
      g.font = '20px sans-serif';
      g.fillText('Local SSD & screen cannot boot.', 18, 112);
      g.fillStyle = '#fde047';
      g.font = 'bold 20px "JetBrains Mono", monospace';
      g.fillText(this.modeId === 'private' ? 'USE ANOTHER OFFICE PC ON LAN' : 'CHECK SMARTPHONE FOR CLOUD COPY', 18, 178);
      return;
    }

    const mode = DEPLOYMENT_MODES.find((m) => m.id === this.modeId) ?? DEPLOYMENT_MODES[2]!;
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1e293b';
    g.fillRect(0, 0, w, 44);
    g.fillStyle = '#f8fafc';
    g.font = 'bold 22px "JetBrains Mono", monospace';
    g.fillText(`${mode.name.toUpperCase()} · SHOP CONSOLE`, 16, 29);

    // Row 1: Local private records
    g.fillStyle = mode.usePrivate ? '#14532d' : '#1e293b';
    g.fillRect(18, 66, w - 36, 76);
    g.fillStyle = mode.usePrivate ? '#86efac' : '#94a3b8';
    g.font = 'bold 20px "JetBrains Mono", monospace';
    g.fillText(mode.usePrivate ? 'PRIVATE CLOSET LAN: CONNECTED' : 'PRIVATE CLOSET: NOT USED', 32, 98);
    g.fillStyle = '#e2e8f0';
    g.font = '17px sans-serif';
    g.fillText(mode.usePrivate ? 'Billing & records stay online on local LAN' : 'All records live in public cloud', 32, 126);

    // Row 2: Public cloud storefront
    const pubOk = mode.usePublic && !this.netCut;
    g.fillStyle = !mode.usePublic ? '#1e293b' : pubOk ? '#1e3a8a' : '#7f1d1d';
    g.fillRect(18, 160, w - 36, 90);
    g.fillStyle = !mode.usePublic ? '#94a3b8' : pubOk ? '#93c5fd' : '#fca5a5';
    g.font = 'bold 20px "JetBrains Mono", monospace';
    g.fillText(
      !mode.usePublic ? 'PUBLIC CLOUD: NOT USED' : pubOk ? 'PUBLIC CLOUD FIBRE: LIVE' : 'NO INTERNET: FIBRE UNPLUGGED',
      32, 194,
    );
    g.fillStyle = '#f8fafc';
    g.font = '17px sans-serif';
    g.fillText(
      !mode.usePublic ? 'No outside network dependency' : pubOk ? 'Web orders syncing in real time' : 'Cannot reach cloud until fibre reconnects',
      32, 226,
    );
  }

  private drawPhoneScreen(g: CanvasRenderingContext2D, w: number, h: number) {
    const mode = DEPLOYMENT_MODES.find((m) => m.id === this.modeId) ?? DEPLOYMENT_MODES[2]!;
    const pubOk = mode.usePublic && !this.netCut;
    g.fillStyle = pubOk ? '#082f49' : '#1e293b';
    g.fillRect(0, 0, w, h);

    g.fillStyle = pubOk ? '#0284c7' : this.netCut && mode.usePublic ? '#b91c1c' : '#334155';
    g.fillRect(0, 0, w, 64);
    g.fillStyle = '#ffffff';
    g.font = 'bold 20px "JetBrains Mono", monospace';
    g.fillText('CLOUD APP', 18, 40);

    g.fillStyle = pubOk ? '#67e8f9' : '#fca5a5';
    g.font = 'bold 24px "JetBrains Mono", monospace';
    if (!mode.usePublic) {
      g.fillText('LOCAL', 18, 130);
      g.fillText('ONLY', 18, 162);
      g.fillStyle = '#cbd5e1';
      g.font = '18px sans-serif';
      g.fillText('Private LAN', 18, 224);
      g.fillText('required', 18, 252);
    } else if (this.netCut) {
      g.fillText('OFFLINE', 18, 130);
      g.fillStyle = '#fecaca';
      g.font = '18px sans-serif';
      g.fillText('Fibre cut:', 18, 196);
      g.fillText('waiting for', 18, 224);
      g.fillText('Internet', 18, 252);
    } else if (this.lapBroken) {
      g.fillStyle = '#4ade80';
      g.fillText('CLOUD OK!', 18, 130);
      g.fillStyle = '#f8fafc';
      g.font = '19px sans-serif';
      g.fillText('Laptop broke,', 18, 196);
      g.fillText('files safe &', 18, 226);
      g.fillText('open here!', 18, 256);
    } else {
      g.fillText('SYNCED', 18, 130);
      g.fillStyle = '#e0f2fe';
      g.font = '18px sans-serif';
      g.fillText('Orders &', 18, 196);
      g.fillText('backups live', 18, 224);
    }

    // Status pill at bottom
    g.fillStyle = pubOk ? '#22c55e' : '#ef4444';
    g.fillRect(18, h - 76, w - 36, 44);
    g.fillStyle = '#0f172a';
    g.font = 'bold 18px "JetBrains Mono", monospace';
    g.fillText(pubOk ? 'ONLINE' : 'NO LINK', 54, h - 48);
  }

  setState(modeId: DeploymentModeId, netCut: boolean, lapBroken: boolean) {
    this.modeId = modeId;
    this.netCut = netCut;
    this.lapBroken = lapBroken;
    if (!this.built) return;

    const mode = DEPLOYMENT_MODES.find((m) => m.id === modeId) ?? DEPLOYMENT_MODES[2]!;
    const usePriv = mode.usePrivate;
    const usePub = mode.usePublic;
    const pubLive = usePub && !netCut;
    const privLive = usePriv && !lapBroken;

    // 1. Wall Fibre ONT physically unplugs its yellow SC fibre connector & blinks red LOS LED
    this.ont.setCut(netCut);

    // 2. Broken laptop tilts lid forward slightly and shows dark hardware fault screen
    this.laptop.setLidAngle(lapBroken ? 0.34 : -0.22);
    this.laptop.ledMat.color.setHex(lapBroken ? COL_RED : COL_GREEN);
    this.laptop.ledMat.emissive.setHex(lapBroken ? COL_RED : COL_GREEN);
    this.laptop.redraw((g, w, h) => this.drawLaptopScreen(g, w, h));

    // 3. Smartphone screen updates live (shows CLOUD OK rescue when laptop breaks!)
    this.phone.redraw((g, w, h) => this.drawPhoneScreen(g, w, h));

    // 4. Realistic wall access-control LED (private closet) & data-centre aisle status LED bar
    this.privReaderLed.color.setHex(usePriv ? COL_GREEN : 0x475569);
    this.privReaderLed.emissive.setHex(usePriv ? COL_GREEN : 0x000000);
    this.privReaderLed.emissiveIntensity = usePriv ? 1.5 : 0;

    this.pubStatusLed.color.setHex(pubLive ? COL_BLUE : netCut && usePub ? COL_RED : 0x475569);
    this.pubStatusLed.emissive.setHex(pubLive ? COL_BLUE : netCut && usePub ? COL_RED : 0x000000);
    this.pubStatusLed.emissiveIntensity = pubLive || (netCut && usePub) ? 1.5 : 0;

    // 5. Update packet streams
    const styleStream = (s: PacketStream, active: boolean, broken: boolean, okCol: number) => {
      s.active = active;
      const col = broken ? COL_RED : active ? okCol : 0x64748b;
      s.lineMat.color.setHex(col);
      s.lineMat.opacity = active || broken ? 0.94 : 0.32;
    };

    styleStream(this.privStream, privLive, usePriv && lapBroken, COL_GREEN);
    styleStream(this.lapToNetStream, pubLive && !lapBroken, usePub && (netCut || lapBroken), COL_BLUE);
    styleStream(this.phoneToNetStream, pubLive, usePub && netCut, COL_CYAN);
    styleStream(this.netToCloudStream, pubLive, usePub && netCut, COL_GOLD);
    styleStream(this.hybBridgeStream, modeId === 'hybrid' && !netCut, modeId === 'hybrid' && netCut, COL_GOLD);

    this.renderer.shadowMap.needsUpdate = true;
    this.dirty = true;
  }

  protected override updateCustom(dt: number): boolean {
    const a = this.ont.update(dt);
    const b = this.laptop.update(dt);
    return a || b;
  }
}
