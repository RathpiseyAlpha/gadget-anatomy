// The realistic things drawn on the journey and network boards (SPEC decision 20). Each is built in code in
// three/props.ts, at a typical real size in centimetres (approximate: design/SOURCES.md). The list lives here, apart
// from the 3D code, so the content tests can check that every board names things that exist.

/** Things that stand on a board and can be a step's node. */
export const PROP_KINDS = [
  // devices
  'pc', 'laptop', 'phone', 'tv', 'printer', 'router', 'ont', 'net-cabinet', 'core-router', 'rack', 'storage', 'tower-server',
  'earbuds', 'watch', 'speaker', 'card-reader', 'rfid-reader', 'test-gear',
  // parts inside devices
  'keyboard', 'screen', 'camera', 'chip', 'soc', 'gpu', 'ram', 'flash', 'wifi-card', 'coil', 'rfid-tag',
  // buildings and outdoors
  'mast', 'office', 'exchange', 'datacentre', 'landing',
  // the sea
  'ship', 'sea-cable', 'repeater', 'grapnel', 'cable-drum', 'break',
] as const;
export type PropKind = (typeof PROP_KINDS)[number];

/** Furniture and the like: part of the picture, never a step. */
export const SCENERY_KINDS = ['desk', 'chair', 'side-table', 'coffee-table', 'sofa', 'tv-cabinet', 'whiteboard', 'projector-screen', 'plant', 'shelf', 'teacher-desk', 'window'] as const;
export type SceneryKind = (typeof SCENERY_KINDS)[number];

/** How a thing is placed on a board, shared by journey and scene nodes. */
export interface Placed {
  /** What is drawn. */
  prop: PropKind;
  /** Which way its front faces, in quarter turns from facing the viewer (+z): 1 faces +x, 2 faces away, 3 faces -x. */
  turn?: number;
  /** Height it stands at (on a desk, a table, a wall), in the board's units; the furniture is scenery. */
  y?: number;
  /** Drawn this many times larger than its real size, so a small thing can still be seen in a room (rooms only). */
  enlarge?: number;
}

/** A room (network scenes at real size, in centimetres): a floor, and walls the view can see past. */
export interface Room {
  x0: number; z0: number; x1: number; z1: number;
  floor: 'tiles' | 'wood';
  /** Wall height; the two walls nearest the viewer are hidden so the room stays open. */
  wall: number;
}

/** A piece of furniture in a room. */
export interface Scenery {
  kind: SceneryKind;
  x: number;
  z: number;
  turn?: number;
}
