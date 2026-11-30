// Gadget Anatomy shim (not from PC Anatomy): airflow chevrons are omitted in Gadget Anatomy's stage.
import type { Vec3 } from './layout.ts';
export interface FlowStream { points: Vec3[]; color?: string }
export const cardAirflow = (..._args: unknown[]): FlowStream[] => [];
