// Gadget Anatomy adapter (not from PC Anatomy): builds one PC Anatomy notebook or desktop level with PC Anatomy's own
// builders and hands back plain pieces (an object, where it sits, which way it leaves) for Gadget Anatomy's stage. The
// toolkit below follows PC Anatomy's lib/models.ts `buildModel` (materials, rounded boxes, circuit boards, instances,
// flat labels, assemblies); what it leaves out is listed in CHANGES.md. Imported through the `pc-anatomy` alias
// (api.d.ts), so this folder keeps PC Anatomy's own compiler settings.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { supplyModels } from './concepts/psu.ts';
import { buildCooler } from './cooler.ts';
import { defaultBuild, type DesktopBuild } from './desktop-build.ts';
import { buildFanUnit } from './fan-unit.ts';
import { roundedBox } from './geometry-cache.ts';
import { buildHardware } from './gpu-card.ts';
import type { ModelTools, Piece } from './hardware.ts';
import type { Vec3 } from './layout.ts';
import { buildMachine } from './machine.ts';
import { buildMotherboard } from './mainboard.ts';
import { buildDimm } from './memory-module.ts';
import { buildNotebook } from './notebooks.ts';
export { notebookKit } from './notebook-kit.ts';
import type { NotebookLevel } from './notebook-levels.ts';
import { buildNvme } from './nvme.ts';
import { pcbRoughness, pcbTexture, type BoardVariant } from './pcb.ts';
import { buildPowerSupply } from './power-supply.ts';
import { buildSsd } from './ssd.ts';
import { surfaceTexture } from './surfaces.ts';

export type DesktopLevel = 'pc' | 'motherboard' | 'card' | 'dimm' | 'nvme' | 'cooler' | 'psu1000' | 'ssd' | 'fan';
export type KitLevel = NotebookLevel | DesktopLevel;

export interface KitPiece { id: string; object: T.Object3D; home: T.Vector3; lift: T.Vector3 }
export interface KitModel { object: T.Group; pieces: KitPiece[] }

/** PC Anatomy draws notebooks at 20 mm per scene unit. */
export const MM_PER_UNIT = 20;

const materials = new Map<string, T.MeshStandardMaterial>();
const surfaces = new Map<string, T.Texture>();
function material(color: string, metal = 0.5, rough = 0.4) {
  const key = [color, metal, rough].join();
  let m = materials.get(key);
  if (!m) {
    const kind = metal > 0.7 ? 'brushed' : 'molded';
    if (!surfaces.has(kind)) surfaces.set(kind, surfaceTexture(kind));
    m = new T.MeshStandardMaterial({
      color, metalness: metal, roughness: metal > 0.7 ? rough * 0.72 : rough,
      bumpMap: surfaces.get(kind), bumpScale: metal > 0.7 ? 0.0026 : 0.0016, roughnessMap: surfaces.get(kind),
      envMapIntensity: metal > 0.7 ? 1.85 : 1.1,
    });
    materials.set(key, m);
  }
  return m;
}
function box(size: Vec3, color: string, metal = 0.5, r = 0.008) {
  r = Math.min(r, Math.min(...size) * 0.2);
  return new T.Mesh(roundedBox(...size, 2, r), material(color, metal));
}
function pcb(size: Vec3, variant: BoardVariant = 'motherboard') {
  const face = new T.MeshStandardMaterial({ map: pcbTexture(variant), roughnessMap: pcbRoughness(variant), roughness: 0.82, metalness: 0.12, envMapIntensity: 1.0 });
  const edge = material('#2c3a2c', 0.05, 0.86);
  const thin = size.indexOf(Math.min(...size));
  const faces: T.Material[] = [edge, edge, edge, edge, edge, edge];
  faces[thin * 2] = face; faces[thin * 2 + 1] = face;
  return new T.Mesh(new T.BoxGeometry(...size), faces);
}
/** Flat printed text (the board's silkscreen, the keyboard's legends), cached so identical labels share one GPU texture. */
const labelMats = new Map<string, T.MeshBasicMaterial>();
function label(parent: T.Group, text: string, pos: Vec3, width: number, color = '#c7d0cb') {
  const key = `${text}|${color}`;
  let m = labelMats.get(key);
  if (!m) {
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 48;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.font = '500 22px monospace';
    ctx.fillText(text, 128, 32, 240);
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    m = new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
    labelMats.set(key, m);
  }
  const plane = new T.Mesh(new T.PlaneGeometry(width, (width * 48) / 256), m);
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(...pos);
  parent.add(plane);
}

/** Merge static sub-meshes inside an installed assembly by material (cuts thousands of GPU draw calls down to dozens),
 *  preserving any sub-objects tagged with processor/ram/nvme flags so machine.ts can still lift them out. */
function bakeAssembly(root: T.Group): T.Group {
  root.updateMatrixWorld(true);
  const out = new T.Group();
  out.userData = { ...root.userData };
  const keep = new Set<T.Object3D>();
  root.traverse((o) => {
    if (o !== root && (o.userData.processor || o.userData.ram || o.userData.nvme)) keep.add(o);
  });
  for (const k of keep) {
    const m = k.matrixWorld.clone();
    k.removeFromParent();
    m.decompose(k.position, k.quaternion, k.scale);
    out.add(k);
  }
  root.updateMatrixWorld(true);
  const byMat = new Map<T.Material, T.BufferGeometry[]>();
  root.traverse((o) => {
    const mesh = o as T.Mesh;
    if (!mesh.isMesh || !o.visible || (o as T.InstancedMesh).isInstancedMesh) {
      if ((o as T.InstancedMesh).isInstancedMesh) {
        const c = o.clone();
        // Decompose matrixWorld directly so local transforms are not applied twice.
        o.matrixWorld.decompose(c.position, c.quaternion, c.scale);
        out.add(c);
      }
      return;
    }
    if (Array.isArray(mesh.material)) {
      const c = mesh.clone();
      o.matrixWorld.decompose(c.position, c.quaternion, c.scale);
      out.add(c);
      return;
    }
    let geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
    if (geo.index) geo = geo.toNonIndexed();
    const pos = geo.attributes.position;
    if (!pos) return;
    const clean = new T.BufferGeometry();
    clean.setAttribute('position', pos);
    clean.setAttribute('normal', geo.attributes.normal ?? new T.BufferAttribute(new Float32Array(pos.count * 3), 3));
    clean.setAttribute('uv', geo.attributes.uv ?? new T.BufferAttribute(new Float32Array(pos.count * 2), 2));
    if (geo.attributes.color) clean.setAttribute('color', geo.attributes.color);
    if (!geo.attributes.normal) clean.computeVertexNormals();
    const list = byMat.get(mesh.material) ?? [];
    list.push(clean);
    byMat.set(mesh.material, list);
  });
  for (const [m, list] of byMat) {
    const merged = mergeGeometries(list, false);
    list.forEach((g) => g.dispose());
    if (merged) out.add(new T.Mesh(merged, m));
  }
  return out;
}

const desktopBuilders: Record<DesktopLevel, (tools: ModelTools, root: T.Group) => void> = {
  pc: buildMachine,
  motherboard: buildMotherboard,
  card: (tools) => buildHardware(tools),
  dimm: (tools) => buildDimm(tools),
  nvme: buildNvme,
  cooler: buildCooler,
  psu1000: (tools, root) => buildPowerSupply(tools, root, supplyModels.psu1000),
  ssd: buildSsd,
  fan: buildFanUnit,
};

/** Levels Gadget Anatomy builds itself with this toolkit (its own devices, such as the iPhone), by id. */
const own = new Map<string, (tools: ModelTools) => void>();
export function registerKitLevel(level: string, build: (tools: ModelTools) => void) { own.set(level, build); }

const METALLIC_CONCEPTS = new Set(['heatsink', 'fastener', 'bga', 'standoff', 'boardstandoff', 'dramball', 'ddr4ball']);

/** Build one level: each `add` becomes a piece the stage moves and picks; `assembly` nests a whole level as one object.
 *  A level registered with `registerKitLevel` is built by its own builder; desktop levels use desktopBuilders; any other is a notebook level. */
export function buildKitLevel(level: string, desktopBuild: DesktopBuild = defaultBuild): KitModel {
  const root = new T.Group(), pieces: KitPiece[] = [];
  const add: ModelTools['add'] = (concept, object, pos, delta = [0, 1, 0]) => {
    const bounds = new T.Box3().setFromObject(object);
    const p: Piece = {
      concept, object, base: new T.Vector3(...pos), delta: new T.Vector3(...delta),
      extent: bounds.getSize(new T.Vector3()), center: bounds.getCenter(new T.Vector3()),
    };
    object.position.copy(p.base);
    root.add(object);
    pieces.push({ id: concept, object, home: p.base, lift: p.delta });
    return p;
  };
  const instances: ModelTools['instances'] = (concept, positions, size, _reveal = 0, color = '#2a2e33', customGeometry) => {
    if (!positions.length) return [];
    const metallic = METALLIC_CONCEPTS.has(concept);
    const mat = customGeometry
      ? new T.MeshStandardMaterial({ vertexColors: true, metalness: metallic ? 0.82 : 0.22, roughness: metallic ? 0.32 : 0.57 })
      : material(color, metallic ? 0.88 : 0.08, metallic ? 0.31 : 0.62);
    const geo = customGeometry ?? roundedBox(...size, 2, Math.min(...size) * 0.1);
    if (positions.length > 36) {
      const mesh = new T.InstancedMesh(geo, mat, positions.length);
      const mtx = new T.Matrix4();
      positions.forEach((pos, i) => { mtx.makeTranslation(pos[0], pos[1], pos[2]); mesh.setMatrixAt(i, mtx); });
      mesh.instanceMatrix.needsUpdate = true;
      const p = add(concept, mesh, [0, 0, 0], [0, 0.5, 0]);
      return [p];
    }
    return positions.map((pos, i) => {
      const m = new T.Mesh(geo, mat);
      return add(concept, m, pos, [(i % 2 ? 1 : -1) * 0.4, 0.9 + (i % 3) * 0.3, 0]);
    });
  };
  const assembly: ModelTools['assembly'] = (sub, b) => bakeAssembly(buildKitLevel(sub, b ?? desktopBuild).object);
  const tools: ModelTools = { build: desktopBuild, add, instances, assembly, airflow: () => new T.Group(), box, pcb, material, label };
  const build = own.get(level);
  if (build) build(tools);
  else if (level in desktopBuilders) desktopBuilders[level as DesktopLevel](tools, root);
  else buildNotebook(level as NotebookLevel, tools, root);
  return { object: root, pieces };
}
