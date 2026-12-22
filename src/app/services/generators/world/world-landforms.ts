/**
 * world-landforms
 * Génération du monde, la forme des terres choisie dans la fenêtre « Nouvelle carte » : une grande île, des îlots,
 * des continents (world-continents), ou une région dont les terres continuent hors de la carte. Chaque forme part du
 * même bruit et abaisse le relief là où elle veut de la mer ; world-coast remodèle ensuite la côte de la même façon pour toutes.
 * Tout dépend de la graine du relief : aucun tirage au hasard en plus.
 */
import { randomAt } from '../../../core/utils/math.util.js';
import type { WorldGen } from './world-context.js';
import { prepareContinents } from './world-continents.js';
import {
  beyondEdgeLimit,
  contrastedRelief,
  fromCenter,
  NOISE_SCALE,
  reliefNoise,
  type LandformElevation,
} from './world-relief-noise.js';

/** Forme des terres d'un monde généré. */
export type WorldLandform = 'ile' | 'ilots' | 'continents' | 'region';

/** Formes proposées pour un monde généré : valeur, nom affiché et explication. La première est celle par défaut. */
export const WORLD_LANDFORM_CHOICES: [WorldLandform, string, string][] = [
  ['ile', 'Grande île', 'Une grande terre au milieu de la mer'],
  ['ilots', 'Îlots', "Un archipel : beaucoup d'îles, petites et moyennes"],
  ['continents', 'Continents', "Deux ou trois grandes terres séparées par l'océan"],
  ['region', 'Région', "Des terres jusqu'aux bords de la carte, avec la mer d'un seul côté"],
];

/** Début du nom de la carte, suivi du nom du royaume. */
export const MAP_NAME_PREFIX: Record<WorldLandform, string> = {
  ile: 'Royaume ',
  ilots: 'Archipel ',
  continents: 'Terres ',
  region: 'Région ',
};
/** Début du nom d'une grande île sans royaume : les autres formes ne parlent déjà pas de royaume. */
export const ISLAND_NAME_PREFIX_WITHOUT_KINGDOM = 'Île ';

/** Îlots : taille des reliefs du bruit, en cases de référence ; plus petite, des îles plus petites. */
const ISLETS_NOISE_SCALE = 5;

/** Grande île : plus ce nombre est grand, plus les terres se resserrent au centre de la carte. */
const ISLAND_EDGE_SINKING = 0.46;
/** Poids de la largeur dans la distance au centre : sous 1, l'île s'étire vers la gauche et la droite. */
const ISLAND_WIDTH_WEIGHT = 0.9;
/** Monte ou descend toute la carte : plus grand, plus de terres. */
const ISLAND_LAND_RAISE = 0.13;
const ISLETS_LAND_RAISE = -0.06;
const REGION_LAND_RAISE = 0.13;
/** Écarts du relief autour de sa moyenne : à 1, ceux du bruit ; plus petit, moins de montagnes et de mers intérieures. */
const REGION_CONTRAST = 0.65;

/** Îlots : la mer gagne à partir de cette distance du centre (1 = le bord de la carte), de plus en plus vite. */
const ISLETS_OPEN_SEA_FROM = 0.7;
const ISLETS_EDGE_SINKING = 0.7;

/** Région : distance du centre à la côte, au moins et au plus (1 = le bord de la carte). */
const REGION_COAST_NEAREST = 0.35;
const REGION_COAST_FARTHEST = 0.7;
/** Région : pente du fond marin après la côte ; plus grande, moins d'îles au large. */
const REGION_SEA_SLOPE = 1.1;

/** Graine des choix de la région, distincte de celles des bruits. */
const SEED_REGION = 512;

/** Prépare la forme des terres du monde `c` : renvoie l'altitude de chaque case, avant le dessin fin des côtes. */
export function prepareLandform(c: WorldGen): LandformElevation {
  if (c.landform === 'ilots') return prepareIslets(c);
  if (c.landform === 'continents') return prepareContinents(c);
  if (c.landform === 'region') return prepareRegion(c);
  return prepareGreatIsland(c);
}

/** Une grande île : le relief s'abaisse en s'éloignant du centre. */
function prepareGreatIsland(c: WorldGen): LandformElevation {
  return (x, y) => {
    const distanceFromCenter = Math.hypot(fromCenter(x, c.width) * ISLAND_WIDTH_WEIGHT, fromCenter(y, c.height));
    return (
      reliefNoise(c, x, y, NOISE_SCALE) +
      ISLAND_LAND_RAISE -
      ISLAND_EDGE_SINKING * distanceFromCenter * distanceFromCenter
    );
  };
}

/** Des îlots : un bruit plus fin, dont seuls les sommets sortent de l'eau, et la mer libre près des bords. */
function prepareIslets(c: WorldGen): LandformElevation {
  return (x, y) =>
    reliefNoise(c, x, y, ISLETS_NOISE_SCALE) +
    ISLETS_LAND_RAISE -
    ISLETS_EDGE_SINKING * beyondEdgeLimit(c, x, y, ISLETS_OPEN_SEA_FROM);
}

/** Une région : des terres jusqu'aux bords, sauf du côté de la mer, tiré avec la graine. */
function prepareRegion(c: WorldGen): LandformElevation {
  const chance = (use: number) => randomAt(use, 0, c.seed + SEED_REGION),
    seaDirection = chance(0) * 2 * Math.PI,
    coastDistance = REGION_COAST_NEAREST + chance(1) * (REGION_COAST_FARTHEST - REGION_COAST_NEAREST);
  return (x, y) => {
    const towardSea =
        fromCenter(x, c.width) * Math.cos(seaDirection) + fromCenter(y, c.height) * Math.sin(seaDirection),
      beyondCoast = Math.max(0, towardSea - coastDistance);
    return contrastedRelief(c, x, y, REGION_CONTRAST) + REGION_LAND_RAISE - REGION_SEA_SLOPE * beyondCoast;
  };
}
