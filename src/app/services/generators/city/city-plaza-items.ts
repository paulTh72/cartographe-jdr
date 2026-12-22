/**
 * city-plaza-items
 * Génération d'une ville : ce qu'on peut poser sur une place, avec sa place au sol et sa chance d'être tiré.
 */
import type { SettlementProfile } from './city-profiles.js';

/** Un élément de place : sa clé, son rayon au sol en unités de dessin, et sa chance d'être tiré parmi les autres. */
export interface PlazaItem {
  type: string;
  footprint: number;
  chance: number;
  /** Réglage du type de lieu qui le permet : pas de statue au village. */
  requires?: 'hasFountain' | 'hasStatue' | 'hasMarket';
  /** Plus long que large : il s'aligne sur le grand côté de la place. */
  isLong?: boolean;
  /** Se pose dans n'importe quel sens (les autres gardent leur ombre du bon côté). */
  turnsFreely?: boolean;
}

/** Pièces du milieu : une seule par place, et pas deux fois la même dans une ville tant qu'il en reste d'autres. */
export const CENTERPIECES: PlazaItem[] = [
  { type: 'grandefontaine', footprint: 20, chance: 2, requires: 'hasFountain' },
  { type: 'fontainelobes', footprint: 18, chance: 2, requires: 'hasFountain' },
  { type: 'miroirdeau', footprint: 28, chance: 1.5, requires: 'hasFountain', isLong: true },
  { type: 'puitscouvert', footprint: 14, chance: 1 },
  { type: 'statue', footprint: 7, chance: 1, requires: 'hasStatue' },
  { type: 'obelisque', footprint: 16, chance: 1.5, requires: 'hasStatue' },
  { type: 'cadransolaire', footprint: 19, chance: 1.5, requires: 'hasStatue' },
  { type: 'kiosque', footprint: 19, chance: 1.5, requires: 'hasStatue' },
  { type: 'jardinfleuri', footprint: 28, chance: 1.5, requires: 'hasStatue' },
  { type: 'tilleulbanc', footprint: 18, chance: 1.5 },
  { type: 'vieuxtilleul', footprint: 19, chance: 1.5 },
  { type: 'tilleulfleuri', footprint: 23, chance: 1.5 },
  { type: 'pierreslevees', footprint: 20, chance: 0.5 },
];
/** Pièces du milieu réservées aux places de marché. */
export const MARKET_CENTERPIECES: PlazaItem[] = [
  { type: 'halle', footprint: 33, chance: 5, requires: 'hasMarket', isLong: true },
  { type: 'estrade', footprint: 21, chance: 1.5, requires: 'hasMarket' },
];

/** Éléments en plus d'une place de marché, autour des stands. */
export const MARKET_EXTRAS: PlazaItem[] = [
  { type: 'tonneauxsacs', footprint: 9, chance: 3, turnsFreely: true },
  { type: 'charrettefoin', footprint: 15, chance: 2, turnsFreely: true },
  { type: 'caisses', footprint: 9, chance: 2, turnsFreely: true },
  { type: 'puits', footprint: 7, chance: 1 },
  { type: 'arbre', footprint: 9, chance: 1, turnsFreely: true },
];
/** Éléments en plus d'une place sans marché : de l'ombre, de l'eau et des fleurs. */
export const QUIET_EXTRAS: PlazaItem[] = [
  { type: 'arbre', footprint: 9, chance: 3, turnsFreely: true },
  { type: 'tilleulbanc', footprint: 18, chance: 2 },
  { type: 'vieuxtilleul', footprint: 19, chance: 1 },
  { type: 'puits', footprint: 7, chance: 1 },
  { type: 'statue', footprint: 7, chance: 1, requires: 'hasStatue' },
  { type: 'jardinfleuri', footprint: 28, chance: 1, requires: 'hasStatue' },
  { type: 'charrettefoin', footprint: 15, chance: 0.7, turnsFreely: true },
];

/** Stands du marché, posés un par un. */
export const STALL_TYPES = [
  'standfruits',
  'standpoisson',
  'standetoffes',
  'standpain',
  'standpoterie',
  'standarmes',
  'parasolmarche',
];

/** Tire un élément selon les chances de chacun, parmi ceux que ce type de lieu permet ; null s'il n'y en a pas. */
export function pickPlazaItem(items: PlazaItem[], profile: SettlementProfile, rand: () => number): PlazaItem | null {
  const allowed = items.filter(({ requires }) => !requires || profile[requires]);
  let draw = rand() * allowed.reduce((total, { chance }) => total + chance, 0);
  for (const item of allowed) {
    draw -= item.chance;
    if (draw <= 0) return item;
  }
  return null;
}
