// Gadget Anatomy shim (not from PC Anatomy): compact card mount stubs for machine.ts's cardMounts table.
import type { Vec3 } from './layout.ts';
export const dual5060ti = { length: 227, edge: [-30, 55] as [number, number], socket: [10, 8, -50] as Vec3, faces: 'edge' as const, fan: 32 };
export const inspire5060 = { length: 145, edge: [-10, 55] as [number, number], socket: [10, 8, -50] as Vec3, faces: 'edge' as const, fan: 32 };
export const compactMount = (spec: typeof dual5060ti) => spec;
