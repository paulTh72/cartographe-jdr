/**
 * city-square-pavings
 * Génération d'une ville : le sol de chaque place. Un pavage déjà pris par une autre place de la ville ne revient que
 * quand tous ceux qui conviennent ont servi.
 */
import { PAVINGS } from '../../../models/terrain.model.js';
import type { CityGen } from './city-context.js';

/** Sorte de place, pour choisir son sol : la grande place, ou une place posée sur les rues (city-squares). */
export type PavedSquareKind = 'main' | 'parvis' | 'market' | 'small';

/** Lettre enregistrée de la terre battue (voir CITY_TERRAINS). */
const BEATEN_EARTH = 'd';
/** Pavages possibles de chaque sorte de place : nobles pour la grande place et le parvis, simples pour les petites. */
const TOWN_PAVINGS: Record<PavedSquareKind, string[]> = {
  main: [
    PAVINGS.irregularFlagstones,
    PAVINGS.fanCobbles,
    PAVINGS.lozengeCheckerboard,
    PAVINGS.rosette,
    PAVINGS.herringboneBricks,
  ],
  parvis: [PAVINGS.rosette, PAVINGS.lozengeCheckerboard, PAVINGS.fanCobbles],
  market: [PAVINGS.fanCobbles, PAVINGS.riverPebbles, PAVINGS.herringboneBricks, PAVINGS.irregularFlagstones],
  small: [
    PAVINGS.riverPebbles,
    PAVINGS.herringboneBricks,
    PAVINGS.irregularFlagstones,
    PAVINGS.fanCobbles,
    PAVINGS.rosette,
    BEATEN_EARTH,
  ],
};
/** Dans un hameau, un village ou un bourg : pas de pierre taillée. */
const COUNTRY_PAVINGS = [PAVINGS.riverPebbles, PAVINGS.irregularFlagstones, PAVINGS.herringboneBricks, BEATEN_EARTH];

/** Tire le sol d'une place, de préférence un que la ville n'a pas encore. */
export function chooseSquarePaving(c: CityGen, kind: PavedSquareKind, rand: () => number): string {
  const suitable = c.profile.hasStatue
      ? TOWN_PAVINGS[kind]
      : COUNTRY_PAVINGS.filter((paving) => kind !== 'main' || paving !== BEATEN_EARTH),
    unused = suitable.filter((paving) => !c.usedPavings.has(paving)),
    choices = unused.length ? unused : suitable,
    paving = choices[Math.floor(rand() * choices.length)];
  c.usedPavings.add(paving);
  return paving;
}
