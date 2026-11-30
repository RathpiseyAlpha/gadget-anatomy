// What Gadget Anatomy sees of the reused PC Anatomy code: `import { buildKitLevel } from 'pc-anatomy'`. The alias
// points at kit.ts (vite.config.ts) and these types stand for it (tsconfig.json `paths`), so the copied code keeps its
// own compiler settings; api-check.ts fails the vendor type check if this file and kit.ts ever disagree.
import type { BufferGeometry, Group, Mesh, MeshStandardMaterial, Object3D, Vector3 } from 'three';

export type KitLevel =
  | 'legion' | 'legionboard' | 'legionmemory' | 'legionpackage' | 'legionstorage' | 'legioncooling' | 'legionbattery' | 'legiondisplay'
  | 'macbook' | 'macboard' | 'macstorage' | 'maccooling' | 'macbattery' | 'macdisplay'
  | 'pc' | 'motherboard' | 'card' | 'dimm' | 'nvme' | 'cooler' | 'psu1000' | 'ssd' | 'fan';
export interface KitPiece { id: string; object: Object3D; home: Vector3; lift: Vector3 }
export interface KitModel { object: Group; pieces: KitPiece[] }
export declare const MM_PER_UNIT: number;
/** Build a PC Anatomy notebook or desktop level, or a level registered with `registerKitLevel`. */
export declare function buildKitLevel(level: string): KitModel;

// ---- for Gadget Anatomy's own builders (the iPhone): PC Anatomy's toolkit and its notebook helpers
export type Vec3 = [number, number, number];
export type BoardVariant = 'motherboard' | 'graphics' | 'psu' | 'memory' | 'storage' | 'small';
export interface Piece { concept: string; object: Object3D; base: Vector3; delta: Vector3; extent: Vector3; center: Vector3 }
export interface DesktopBuild {
  processor: 'ryzen' | 'corei9';
  cooler: 'cooler' | 'liquid';
  board: 'motherboard' | 'z890' | 'b650m' | 'tomahawk' | 'aorus' | 'b850m';
  memory: 'dimm' | 'dimm4' | 'ddr4';
  storage: 'nvmesata' | 'nvme';
  graphics: 'card' | 'rx9070' | 'arcb580' | 'rtx5060ti' | 'rtx5060';
  power: 'psu650' | 'psubronze' | 'psu' | 'psu1000' | 'psu1200';
}
export interface ModelTools {
  build: DesktopBuild;
  add: (concept: string, object: Object3D, pos: Vec3, delta?: Vec3, reveal?: number) => Piece;
  instances: (concept: string, positions: Vec3[], size: Vec3, reveal?: number, color?: string, customGeometry?: BufferGeometry) => Piece[];
  assembly: (level: string, build?: DesktopBuild) => Group;
  airflow: (streams: unknown[]) => Group;
  box: (size: Vec3, color: string, metal?: number, r?: number) => Mesh;
  pcb: (size: Vec3, variant?: BoardVariant) => Mesh;
  material: (color: string, metal?: number, rough?: number) => MeshStandardMaterial;
  label: (parent: Group, text: string, pos: Vec3, width: number, color?: string) => void;
}
export declare function registerKitLevel(level: string, build: (tools: ModelTools) => void): void;
export interface Opening { x: number; z: number; w: number; d: number; r?: number }
/** PC Anatomy's notebook helpers (lib/notebook-kit.ts): sizes in millimetres, 20 mm a scene unit. */
export interface NotebookKit {
  mm: (value: number) => number;
  v: (x: number, y: number, z: number) => Vec3;
  put: <O extends Object3D>(parent: Group, object: O, at: Vec3, rotate?: Vec3) => O;
  slab: (size: Vec3, color?: string, metal?: number, radius?: number) => Mesh;
  plate: (w: number, d: number, thickness: number, radius: number, color: string, holes?: Opening[]) => Mesh;
  board: (points: [number, number][], holes?: Opening[]) => Mesh;
  cylinder: (radius: number, height: number, color: string, segments?: number) => Mesh;
  screw: (radius?: number) => Object3D;
  tube: (points: Vec3[], radius: number, color: string, flat?: number) => Mesh;
  chip: (name: string, size: Vec3, color?: string) => Group;
  ribbon: (width: number, length: number, color?: string) => Group;
}
export declare function notebookKit(tools: ModelTools): NotebookKit;
