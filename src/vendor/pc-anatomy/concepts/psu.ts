// Gadget Anatomy shim (not from PC Anatomy): holds only the SupplyModel data that power-supply.ts needs.
export interface SupplyModel {
  level: string;
  prefix: string;
  watts: number;
  efficiency: 'Gold' | 'Bronze';
  modular: boolean;
  installed?: boolean;
}

export const supplyModels = {
  psu650: { level: 'psu650', prefix: 'p650', watts: 650, efficiency: 'Bronze', modular: false },
  psubronze: { level: 'psubronze', prefix: 'pb', watts: 750, efficiency: 'Bronze', modular: false },
  psu: { level: 'psu', prefix: '', watts: 850, efficiency: 'Gold', modular: true },
  psu1000: { level: 'psu1000', prefix: 'p1000', watts: 1000, efficiency: 'Gold', modular: true, installed: true },
  psu1200: { level: 'psu1200', prefix: 'p1200', watts: 1200, efficiency: 'Gold', modular: true },
} satisfies Record<string, SupplyModel>;

export const supplyPartId = (model: SupplyModel, id: string) =>
  model.prefix + (!model.modular && id === 'psumodular' ? 'psuharness' : id);
