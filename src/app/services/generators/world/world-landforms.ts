/**
 * world-landforms
 * Génération du monde, la forme des terres choisie dans la fenêtre « Nouvelle carte » : une grande île, des îlots,
 * des continents, ou une région dont les terres continuent hors de la carte. Chaque forme part du même bruit et
 * abaisse le relief là où elle veut de la mer ; world-coast remodèle ensuite la côte de la même façon pour toutes.
 * Tout dépend de la graine du relief : aucun tirage au hasard en plus.
 */
import { fractalNoise, randomAt } from '../../../core/utils/math.util.js';
import type { WorldGen } from './world-context.js';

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

/** Taille des reliefs du bruit, en cases de référence : plus petite, des terres plus morcelées. */
const NOISE_SCALE = 15;
const ISLETS_NOISE_SCALE = 5;

/** Grande île : plus ce nombre est grand, plus les terres se resserrent au centre de la carte. */
const ISLAND_EDGE_SINKING = 0.46;
/** Poids de la largeur dans la distance au centre : sous 1, l'île s'étire vers la gauche et la droite. */
const ISLAND_WIDTH_WEIGHT = 0.9;
/** Monte ou descend toute la carte : plus grand, plus de terres. */
const ISLAND_LAND_RAISE = 0.13;
const ISLETS_LAND_RAISE = -0.06;
const CONTINENTS_LAND_RAISE = 0.13;
const REGION_LAND_RAISE = 0.13;
/** Écarts du relief autour de sa moyenne : à 1, ceux du bruit ; plus petit, moins de montagnes et de mers intérieures. */
const CONTINENTS_CONTRAST = 0.85;
const REGION_CONTRAST = 0.65;

/** Îlots : la mer gagne à partir de cette distance du centre (1 = le bord de la carte), de plus en plus vite. */
const ISLETS_OPEN_SEA_FROM = 0.7;
const ISLETS_EDGE_SINKING = 0.7;

/** Continents : profondeur de l'océan entre deux continents et au bord de la carte. */
const CONTINENT_EDGE_SINKING = 0.5;
/** Plus grand, un continent plus plat au milieu et des côtes plus proches de l'océan qui le borde. */
const CONTINENT_EDGE_POWER = 3;
/** Contour des continents : à 0, des ovales ; plus grand, des péninsules et des golfes plus marqués. */
const CONTINENT_IRREGULARITY = 0.9;
/** Taille de ces péninsules et de ces golfes, en cases de référence. */
const CONTINENT_OUTLINE_SCALE = 20;
/** Chance d'avoir trois continents plutôt que deux. */
const THREE_CONTINENTS_CHANCE = 0.5;
/** Décalage d'un continent, en part de sa colonne puis de la hauteur de la carte. */
const CONTINENT_SHIFT_X = 0.12;
const CONTINENT_SHIFT_Y = 0.1;
/** Demi-hauteur d'un continent, au moins et au plus, en part de la hauteur de la carte. */
const CONTINENT_SHORTEST = 0.38;
const CONTINENT_TALLEST = 0.52;

/** Région : distance du centre à la côte, au moins et au plus (1 = le bord de la carte). */
const REGION_COAST_NEAREST = 0.35;
const REGION_COAST_FARTHEST = 0.7;
/** Région : pente du fond marin après la côte ; plus grande, moins d'îles au large. */
const REGION_SEA_SLOPE = 1.1;

/** Graines des choix d'une forme, distinctes de celles des bruits. */
const SEED_CONTINENTS = 511;
const SEED_REGION = 512;
const SEED_CONTINENT_OUTLINE = 513;

/** Un continent : son centre et ses demi-largeurs, en parts de la carte (de 0 à 1). */
interface Continent {
  centerX: number;
  centerY: number;
  radiusX: number;
  radiusY: number;
}

/** Altitude d'une case, d'après la forme des terres. */
type LandformElevation = (x: number, y: number) => number;

/** Prépare la forme des terres du monde `c` : renvoie l'altitude de chaque case, avant le dessin fin des côtes. */
export function prepareLandform(c: WorldGen): LandformElevation {
  if (c.landform === 'ilots') return prepareIslets(c);
  if (c.landform === 'continents') return prepareContinents(c);
  if (c.landform === 'region') return prepareRegion(c);
  return prepareGreatIsland(c);
}

/** Le bruit du relief, commun à toutes les formes. */
function reliefNoise(c: WorldGen, x: number, y: number, noiseScale: number): number {
  return fractalNoise(x / c.scale / noiseScale, y / c.scale / noiseScale, c.seed);
}

/** Le même bruit, aux écarts réduits (ou agrandis) par `contrast` autour de sa moyenne. */
const contrastedRelief = (c: WorldGen, x: number, y: number, contrast: number) =>
  0.5 + (reliefNoise(c, x, y, NOISE_SCALE) - 0.5) * contrast;

/** Position de la case depuis le centre de la carte : -1 et 1 aux bords. */
const fromCenter = (position: number, size: number) => (position / size - 0.5) * 2;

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
  return (x, y) => {
    const distanceToEdge = Math.max(Math.abs(fromCenter(x, c.width)), Math.abs(fromCenter(y, c.height))),
      beyond = Math.max(0, distanceToEdge - ISLETS_OPEN_SEA_FROM);
    return reliefNoise(c, x, y, ISLETS_NOISE_SCALE) + ISLETS_LAND_RAISE - ISLETS_EDGE_SINKING * beyond;
  };
}

/** Des continents : le relief s'abaisse en s'éloignant du continent le plus proche. */
function prepareContinents(c: WorldGen): LandformElevation {
  const continents = chooseContinents(c),
    outlineSize = CONTINENT_OUTLINE_SCALE * c.scale;
  return (x, y) => {
    const distanceToNearest = Math.min(
        ...continents.map(({ centerX, centerY, radiusX, radiusY }) =>
          Math.hypot((x / c.width - centerX) / radiusX, (y / c.height - centerY) / radiusY),
        ),
      ),
      outlineNoise = fractalNoise(x / outlineSize, y / outlineSize, c.seed + SEED_CONTINENT_OUTLINE) - 0.5,
      // au cœur d'un continent, le contour ne compte pas : la distance reste celle du centre
      distance = distanceToNearest * (1 + outlineNoise * CONTINENT_IRREGULARITY);
    return (
      contrastedRelief(c, x, y, CONTINENTS_CONTRAST) +
      CONTINENTS_LAND_RAISE -
      CONTINENT_EDGE_SINKING * distance ** CONTINENT_EDGE_POWER
    );
  };
}

/** Deux ou trois continents côte à côte, décalés tour à tour vers le haut et vers le bas. */
function chooseContinents(c: WorldGen): Continent[] {
  const chance = (rank: number, use: number) => randomAt(rank, use, c.seed + SEED_CONTINENTS),
    count = chance(0, 0) < THREE_CONTINENTS_CHANCE ? 3 : 2,
    firstSide = chance(0, 1) < 0.5 ? -1 : 1,
    columnWidth = 1 / count;
  return Array.from({ length: count }, (_, rank) => ({
    centerX: (rank + 0.5 + (chance(rank, 2) - 0.5) * 2 * CONTINENT_SHIFT_X) * columnWidth,
    centerY: 0.5 + firstSide * (rank % 2 ? 1 : -1) * chance(rank, 3) * CONTINENT_SHIFT_Y,
    radiusX: columnWidth / 2,
    radiusY: CONTINENT_SHORTEST + chance(rank, 4) * (CONTINENT_TALLEST - CONTINENT_SHORTEST),
  }));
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
