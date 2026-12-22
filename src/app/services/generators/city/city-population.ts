/**
 * city-population
 * À quel point une ville est peuplée, en plus de sa taille (hameau… capitale).
 * Une ville peuplée a des maisons plus serrées, déborde davantage de ses murs le long des routes
 * et a plus de faubourgs, plus grands ; une ville clairsemée garde des jardins entre ses maisons
 * et reste dans ses murs.
 *
 * La population « normale » donne exactement la ville d'avant (le test au pixel la vérifie) :
 * tous ses réglages valent 1 ou 0, et elle ne tire aucun nombre de plus.
 */

/** Population d'une ville (valeur enregistrée sur le lieu de la carte du monde : ne pas renommer). */
export type CityPopulation = 'depeuplee' | 'clairsemee' | 'normale' | 'peuplee' | 'surpeuplee';

/** Ce que la population change dans la génération d'une ville. */
export interface PopulationSettings {
  /** Multiplie les essais pour remplir les îlots de maisons à l'intérieur des murs. */
  houseFillFactor: number;
  /** Écart entre deux maisons le long d'une rue, en unités de dessin. */
  streetHouseSpacing: number;
  /** Multiplie l'emprise gardée libre autour de chaque maison : moins de place perdue entre elles. */
  houseGapFactor: number;
  /** Taille des maisons qui remplissent les îlots : plus petites dans une ville peuplée, plus serrée. */
  fillHouseScale: number;
  /** Maisons mitoyennes ajoutées de chaque côté d'une maison des îlots, en rangée. */
  terraceLength: number;
  /** Part des îlots laissés vides, dans une ville bâtie en îlots serrés. */
  emptyBlockShare: number;
  /** Multiplie la chance de garder une maison bâtie hors des murs le long d'une grande rue. */
  outsideWallsHouseFactor: number;
  /** Multiplie le débordement de la ville hors des murs le long des grandes routes. */
  roadsideSprawlFactor: number;
  /** Faubourgs en plus (ou en moins) de ceux tirés au hasard. */
  extraFaubourgs: number;
  /** Multiplie la taille des faubourgs (et le nombre de leurs masures). */
  faubourgSizeFactor: number;
  /** Des faubourgs même autour d'un lieu qui n'en a pas d'habitude (village sans enceinte). */
  forcesFaubourgs: boolean;
}

/** Réglages de chaque niveau de population. */
export const POPULATION_SETTINGS: Record<CityPopulation, PopulationSettings> = {
  depeuplee: {
    houseFillFactor: 0.2,
    streetHouseSpacing: 34,
    houseGapFactor: 1.3,
    fillHouseScale: 1,
    terraceLength: 0,
    emptyBlockShare: 0.5,
    outsideWallsHouseFactor: 0,
    roadsideSprawlFactor: 0.3,
    extraFaubourgs: -9,
    faubourgSizeFactor: 1,
    forcesFaubourgs: false,
  },
  clairsemee: {
    houseFillFactor: 0.5,
    streetHouseSpacing: 26,
    houseGapFactor: 1.12,
    fillHouseScale: 1,
    terraceLength: 0,
    emptyBlockShare: 0.25,
    outsideWallsHouseFactor: 0.4,
    roadsideSprawlFactor: 0.65,
    extraFaubourgs: -1,
    faubourgSizeFactor: 0.8,
    forcesFaubourgs: false,
  },
  normale: {
    houseFillFactor: 1,
    streetHouseSpacing: 21,
    houseGapFactor: 1,
    fillHouseScale: 1,
    terraceLength: 1,
    emptyBlockShare: 0,
    outsideWallsHouseFactor: 1,
    roadsideSprawlFactor: 1,
    extraFaubourgs: 0,
    faubourgSizeFactor: 1,
    forcesFaubourgs: false,
  },
  peuplee: {
    houseFillFactor: 3,
    streetHouseSpacing: 17,
    houseGapFactor: 0.84,
    fillHouseScale: 0.85,
    terraceLength: 2,
    emptyBlockShare: 0,
    outsideWallsHouseFactor: 3,
    roadsideSprawlFactor: 2,
    extraFaubourgs: 2,
    faubourgSizeFactor: 1.5,
    forcesFaubourgs: true,
  },
  surpeuplee: {
    houseFillFactor: 3.5,
    streetHouseSpacing: 16,
    houseGapFactor: 0.8,
    fillHouseScale: 0.75,
    terraceLength: 3,
    emptyBlockShare: 0,
    outsideWallsHouseFactor: 4,
    roadsideSprawlFactor: 3,
    extraFaubourgs: 5,
    faubourgSizeFactor: 2,
    forcesFaubourgs: true,
  },
};

/** Niveaux de population dans l'ordre, avec leur nom affiché. */
export const POPULATION_CHOICES: [CityPopulation, string][] = [
  ['depeuplee', 'Dépeuplée'],
  ['clairsemee', 'Clairsemée'],
  ['normale', 'Normale'],
  ['peuplee', 'Peuplée'],
  ['surpeuplee', 'Surpeuplée'],
];
