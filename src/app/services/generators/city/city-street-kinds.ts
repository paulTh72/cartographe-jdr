/**
 * city-street-kinds
 * Génération d'une ville : le modèle de ses rues et celui de ses ruelles, les mêmes dans toute la ville.
 *
 * C'est la dernière étape qui tire au hasard, après la matière du port : ses deux tirages ne déplacent rien dans les
 * villes déjà générées, ils ne changent que le dessin des rues.
 */
import type { AlleyKind, MainStreetKind } from '../../../models/street-kind.model.js';
import type { CityGen } from './city-context.js';
import type { SettlementType } from './city-profiles.js';

/** Modèles possibles, à chances égales : rustiques dans les petits lieux, pavés dans les grands. */
const MAIN_STREET_KINDS: Record<SettlementType, MainStreetKind[]> = {
  hameau: ['cobbled', 'logs'],
  village: ['cobbled', 'logs', 'flagged'],
  bourg: ['cobbled', 'logs', 'flagged', 'arched'],
  ville: ['cobbled', 'flagged', 'arched', 'brick'],
  grandeville: ['flagged', 'arched', 'brick'],
  capitale: ['flagged', 'arched', 'brick'],
};
const ALLEY_KINDS: Record<SettlementType, AlleyKind[]> = {
  hameau: ['rutted', 'gravel'],
  village: ['rutted', 'gravel', 'grassy', 'planks'],
  bourg: ['rutted', 'gravel', 'grassy', 'planks', 'gutter'],
  ville: ['rutted', 'gravel', 'grassy', 'planks', 'gutter'],
  grandeville: ['gravel', 'grassy', 'gutter'],
  capitale: ['gravel', 'grassy', 'gutter'],
};

/** Donne leur modèle aux rues et aux ruelles de la ville. */
export function chooseStreetKinds({ cityMap, opts, rand }: CityGen) {
  const settlement = opts.settlement || 'ville',
    pick = <Kind>(kinds: Kind[]) => kinds[Math.floor(rand() * kinds.length)],
    mainStreetKind = pick(MAIN_STREET_KINDS[settlement]),
    alleyKind = pick(ALLEY_KINDS[settlement]);
  for (const path of cityMap.paths) {
    if (path.t === 'rue') path.streetKind = mainStreetKind;
    if (path.t === 'ruelle') path.streetKind = alleyKind;
  }
}
