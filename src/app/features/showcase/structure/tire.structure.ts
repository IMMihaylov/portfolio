export type TireSeason = 'Summer' | 'Winter' | 'All-season';
export type TirePosition =
  | 'Left outer'
  | 'Left inner'
  | 'Right inner'
  | 'Right outer'
  | 'Spare'
  | 'Additional';

export interface TireSpecification {
  manufacturer: string;
  size: string;
  season: TireSeason;
}

export interface TireDetails extends TireSpecification {
  treadDepth: number | null;
}

export interface Tire {
  id: string;
  position: TirePosition;
  details: TireDetails | null;
}

export interface Axle {
  id: number;
  tires: readonly Tire[];
}

export interface TireInventory {
  axles: readonly Axle[];
  extras: readonly Tire[];
  modified: boolean;
  pending: boolean;
}

export const TIRE_PRESETS: readonly TireSpecification[] = [
  { manufacturer: 'Pirelli', size: '205/55 R16 91V', season: 'Summer' },
  { manufacturer: 'Continental', size: '225/45 R17 94W', season: 'Winter' },
];

export const TIRE_SEASONS: readonly TireSeason[] = ['Summer', 'Winter', 'All-season'];

export function createTire(axle: number, position: TirePosition): Tire {
  return { id: `${axle}-${position}`, position, details: null };
}

export function createAxle(id: number): Axle {
  return { id, tires: [createTire(id, 'Left outer'), createTire(id, 'Right outer')] };
}

export function createTireInventory(): TireInventory {
  const first = createAxle(1);
  return {
    axles: [
      {
        ...first,
        tires: first.tires.map((tire, index) => ({
          ...tire,
          details: { ...TIRE_PRESETS[0], treadDepth: index === 0 ? 6.5 : 6 },
        })),
      },
      createAxle(2),
    ],
    extras: [],
    modified: false,
    pending: false,
  };
}
