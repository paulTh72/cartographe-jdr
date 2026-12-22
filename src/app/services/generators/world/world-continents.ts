/**
 * world-continents
 * Génération du monde, la forme « Continents » :
 *  1. chooseSites      deux ou trois emplacements, de tailles différentes, retournés d'une carte à l'autre
 *  2. shapeContinent   chaque continent est fait d'un cœur et de plusieurs avancées inégales
 *  3. bendOutline      un bruit tord le tout : les avancées deviennent des péninsules, les creux des golfes
 * L'océan se creuse entre deux continents, pour qu'ils restent séparés, et au bord de la carte.
 * Tout dépend de la graine du relief : aucun tirage au hasard en plus.
 */
import { fractalNoise, randomAt } from '../../../core/utils/math.util.js';
import type { WorldGen } from './world-context.js';
import { beyondEdgeLimit, contrastedRelief, type LandformElevation } from './world-relief-noise.js';

/** Monte ou descend tout le relief : plus grand, des continents plus larges. */
const LAND_RAISE = 0.17;
/** Écarts du relief autour de sa moyenne : à 1, ceux du bruit ; plus petit, moins de montagnes. */
const RELIEF_CONTRAST = 0.7;
/** Profondeur de la mer au bout d'une avancée, et vitesse à laquelle le relief y descend. */
const COAST_SINKING = 0.32;
const COAST_POWER = 3;
/** Au-delà de cette distance, la mer ne se creuse plus. */
const FARTHEST_DISTANCE = 1.6;

/** Océan entre deux continents : sa profondeur, et sa largeur (en écart de distance aux deux continents). */
const CHANNEL_DEPTH = 0.4;
const CHANNEL_WIDTH = 0.5;
/** La mer gagne à partir de cette distance du centre de la carte (1 = le bord), de plus en plus vite. */
const OPEN_SEA_FROM = 0.86;
const EDGE_SINKING = 1.6;

/** Avancées d'un continent : nombre au moins, et nombre possible en plus. */
const FEWEST_LOBES = 4;
const EXTRA_LOBES = 3;
/** Rayon du cœur, puis rayon et éloignement des avancées, au moins et au plus, en part de l'emplacement. */
const CORE_RADIUS = 0.68;
const LOBE_SMALLEST = 0.28;
const LOBE_LARGEST = 0.55;
const LOBE_NEAREST = 0.45;
const LOBE_FARTHEST = 0.95;

/** Torsion du contour : taille des plis et décalage, en parts de la hauteur de la carte, du plus large au plus fin. */
const LARGE_BENDS = { size: 0.25, shift: 0.38 };
const SMALL_BENDS = { size: 0.1, shift: 0.14 };

/** Graines des choix et de la torsion, distinctes de celles des autres bruits. */
const SEED_CHOICES = 511;
const SEED_BENDS = 520;

/** L'emplacement d'un continent : son centre et ses demi-tailles, en parts de la carte (de 0 à 1). */
interface ContinentSite {
  centerX: number;
  centerY: number;
  radiusX: number;
  radiusY: number;
}

/** Les dispositions possibles : jamais des colonnes égales, toujours un grand continent et de plus petits. */
const SITE_LAYOUTS: ContinentSite[][] = [
  [
    { centerX: 0.3, centerY: 0.46, radiusX: 0.27, radiusY: 0.42 },
    { centerX: 0.78, centerY: 0.56, radiusX: 0.19, radiusY: 0.38 },
  ],
  [
    { centerX: 0.31, centerY: 0.3, radiusX: 0.27, radiusY: 0.26 },
    { centerX: 0.33, centerY: 0.79, radiusX: 0.18, radiusY: 0.18 },
    { centerX: 0.78, centerY: 0.5, radiusX: 0.19, radiusY: 0.42 },
  ],
  [
    { centerX: 0.18, centerY: 0.55, radiusX: 0.16, radiusY: 0.38 },
    { centerX: 0.62, centerY: 0.28, radiusX: 0.29, radiusY: 0.25 },
    { centerX: 0.7, centerY: 0.77, radiusX: 0.22, radiusY: 0.2 },
  ],
];

/** Un morceau de continent : un ovale, en parts de la carte. */
type Lobe = ContinentSite;

/** Tirage fixé par la graine : le même `rank` et le même `use` donnent toujours le même nombre, de 0 à 1. */
type SeededChance = (rank: number, use: number) => number;

/** Des continents : le relief s'abaisse en s'éloignant de leurs morceaux, et entre deux continents. */
export function prepareContinents(c: WorldGen): LandformElevation {
  const chance: SeededChance = (rank, use) => randomAt(rank, use, c.seed + SEED_CHOICES),
    continents = chooseSites(chance).map((site, rank) => shapeContinent(site, rank, chance));
  return (x, y) => {
    const [bentX, bentY] = bendOutline(c, x, y),
      [nearest, second] = continents
        .map((lobes) => distanceToContinent(lobes, bentX / c.width, bentY / c.height))
        .sort((first, other) => first - other),
      channel = Math.max(0, 1 - (second - nearest) / CHANNEL_WIDTH);
    return (
      contrastedRelief(c, x, y, RELIEF_CONTRAST) +
      LAND_RAISE -
      COAST_SINKING * Math.min(nearest, FARTHEST_DISTANCE) ** COAST_POWER -
      CHANNEL_DEPTH * channel -
      EDGE_SINKING * beyondEdgeLimit(c, x, y, OPEN_SEA_FROM)
    );
  };
}

/** 1. Une des dispositions, retournée ou non de gauche à droite et de haut en bas. */
function chooseSites(chance: SeededChance): ContinentSite[] {
  const layout = SITE_LAYOUTS[Math.floor(chance(0, 0) * SITE_LAYOUTS.length)],
    flipX = chance(0, 1) < 0.5,
    flipY = chance(0, 2) < 0.5;
  return layout.map((site) => ({
    ...site,
    centerX: flipX ? 1 - site.centerX : site.centerX,
    centerY: flipY ? 1 - site.centerY : site.centerY,
  }));
}

/** 2. Un cœur, et des avancées tout autour, de tailles et de longueurs inégales. */
function shapeContinent(site: ContinentSite, rank: number, chance: SeededChance): Lobe[] {
  const { centerX, centerY, radiusX, radiusY } = site,
    use = (lobe: number, choice: number) => chance(rank + 1, 10 + lobe * 4 + choice),
    lobeCount = FEWEST_LOBES + Math.floor(chance(rank + 1, 0) * EXTRA_LOBES),
    core = { centerX, centerY, radiusX: radiusX * CORE_RADIUS, radiusY: radiusY * CORE_RADIUS },
    lobes = Array.from({ length: lobeCount }, (_, lobe) => {
      const angle = ((lobe + use(lobe, 0)) / lobeCount) * 2 * Math.PI,
        distance = LOBE_NEAREST + use(lobe, 1) * (LOBE_FARTHEST - LOBE_NEAREST),
        size = LOBE_SMALLEST + use(lobe, 2) * (LOBE_LARGEST - LOBE_SMALLEST);
      return {
        centerX: centerX + Math.cos(angle) * distance * radiusX,
        centerY: centerY + Math.sin(angle) * distance * radiusY,
        radiusX: size * radiusX,
        radiusY: size * radiusY,
      };
    });
  return [core, ...lobes];
}

/** Distance au continent : 0 au milieu d'un de ses morceaux, 1 au bord du plus proche. */
function distanceToContinent(lobes: Lobe[], x: number, y: number): number {
  return Math.min(
    ...lobes.map((lobe) => Math.hypot((x - lobe.centerX) / lobe.radiusX, (y - lobe.centerY) / lobe.radiusY)),
  );
}

/** 3. Décale la case d'après un bruit large et un bruit fin : le contour se plie au lieu de rester rond. */
function bendOutline(c: WorldGen, x: number, y: number): [number, number] {
  let bentX = x,
    bentY = y;
  [LARGE_BENDS, SMALL_BENDS].forEach(({ size, shift }, rank) => {
    const noiseX = x / (size * c.height),
      noiseY = y / (size * c.height),
      seed = c.seed + SEED_BENDS + rank * 2;
    bentX += (fractalNoise(noiseX, noiseY, seed) - 0.5) * shift * c.height;
    bentY += (fractalNoise(noiseX, noiseY, seed + 1) - 0.5) * shift * c.height;
  });
  return [bentX, bentY];
}
