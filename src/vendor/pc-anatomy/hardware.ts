// Gadget Anatomy shim (not from PC Anatomy): PC Anatomy's builder toolkit (ModelTools) used by both its notebook and desktop builders.
import type * as T from 'three';
import type { DesktopBuild } from './desktop-build.ts';
import type { Vec3 } from './layout.ts';
import type { BoardVariant } from './pcb.ts';

/** One selectable piece: where it sits assembled (`base`) and which way it travels as the device comes apart. */
export interface Piece {
  concept: string;
  object: T.Object3D;
  base: T.Vector3;
  delta: T.Vector3;
  extent: T.Vector3;
  center: T.Vector3;
}

export type ModelTools = {
  /** The desktop build configuration (used by machine.ts and mainboard.ts). */
  build: DesktopBuild;
  /** Register an object as one selectable piece of a named concept (a part id). */
  add: (concept: string, object: T.Object3D, pos: Vec3, delta?: Vec3, reveal?: number) => Piece;
  /** Register repeated identical pieces at given positions (used by desktop builders). */
  instances: (
    concept: string,
    positions: Vec3[],
    size: Vec3,
    reveal?: number,
    color?: string,
    customGeometry?: T.BufferGeometry,
  ) => Piece[];
  /** Build another level as one installed assembly: placed, not separately selectable. */
  assembly: (level: string, build?: DesktopBuild) => T.Group;
  /** Airflow chevrons: scenery PC Anatomy draws; Gadget Anatomy returns an empty group. */
  airflow: (streams: unknown[]) => T.Group;
  box: (size: Vec3, color: string, metal?: number, r?: number) => T.Mesh;
  /** A printed circuit board: routed faces, bare laminate on the cut edges. */
  pcb: (size: Vec3, variant?: BoardVariant) => T.Mesh;
  material: (color: string, metal?: number, rough?: number) => T.MeshStandardMaterial;
  /** Flat text on a part, sized to a width. */
  label: (parent: T.Group, text: string, pos: Vec3, width: number, color?: string) => void;
};
