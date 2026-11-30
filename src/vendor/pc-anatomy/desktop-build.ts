// Gadget Anatomy shim (not from PC Anatomy): holds only the default desktop build config and option tables
// that PC Anatomy's machine.ts and mainboard.ts read, without pulling in PC Anatomy's comparison catalogue.
export type ProcessorChoice = 'ryzen' | 'corei9';
export type CoolerChoice = 'cooler' | 'liquid';
export type BoardChoice = 'motherboard' | 'z890' | 'b650m' | 'tomahawk' | 'aorus' | 'b850m';
export type MemoryChoice = 'dimm' | 'dimm4' | 'ddr4';
export type GraphicsChoice = 'card' | 'rx9070' | 'arcb580' | 'rtx5060ti' | 'rtx5060';
export type StorageChoice = 'nvmesata' | 'nvme';
export type PowerChoice = 'psu650' | 'psubronze' | 'psu' | 'psu1000' | 'psu1200';

export interface DesktopBuild {
  processor: ProcessorChoice;
  cooler: CoolerChoice;
  board: BoardChoice;
  memory: MemoryChoice;
  storage: StorageChoice;
  graphics: GraphicsChoice;
  power: PowerChoice;
}

export const defaultBuild: DesktopBuild = {
  processor: 'ryzen',
  cooler: 'cooler',
  board: 'motherboard',
  memory: 'dimm',
  storage: 'nvmesata',
  graphics: 'card',
  power: 'psu1000',
};

export const radiator360 = { length: 394, thickness: 27, fans: 3 };

export const boardOptions: Record<BoardChoice, { socket: 'AM5' | 'LGA 1851'; formFactor: 'ATX' | 'Micro-ATX'; memory: 'DDR5' }> = {
  motherboard: { socket: 'AM5', formFactor: 'ATX', memory: 'DDR5' },
  z890: { socket: 'LGA 1851', formFactor: 'ATX', memory: 'DDR5' },
  b650m: { socket: 'AM5', formFactor: 'Micro-ATX', memory: 'DDR5' },
  tomahawk: { socket: 'AM5', formFactor: 'ATX', memory: 'DDR5' },
  aorus: { socket: 'AM5', formFactor: 'ATX', memory: 'DDR5' },
  b850m: { socket: 'AM5', formFactor: 'Micro-ATX', memory: 'DDR5' },
};

export const coolerOptions: Record<CoolerChoice, { height?: number; radiator?: typeof radiator360 }> = {
  cooler: { height: 158 },
  liquid: { radiator: radiator360 },
};

export const storageOptions: Record<StorageChoice, { sata: boolean }> = {
  nvmesata: { sata: true },
  nvme: { sata: false },
};

export const powerOptions: Record<PowerChoice, { name: string; watts: number; modular: boolean; sixteenPin: boolean; eightPin: number; sata: number }> = {
  psu650: { name: '650W Bronze', watts: 650, modular: false, sixteenPin: false, eightPin: 2, sata: 4 },
  psubronze: { name: '750W Bronze', watts: 750, modular: false, sixteenPin: false, eightPin: 2, sata: 4 },
  psu: { name: '850W Gold', watts: 850, modular: true, sixteenPin: true, eightPin: 3, sata: 5 },
  psu1000: { name: '1000W Gold', watts: 1000, modular: true, sixteenPin: true, eightPin: 4, sata: 5 },
  psu1200: { name: '1200W Gold', watts: 1200, modular: true, sixteenPin: true, eightPin: 3, sata: 5 },
};

export function fittedParts(build: DesktopBuild) {
  return { processor: build.processor, memory: build.memory };
}
