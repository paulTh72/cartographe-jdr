/**
 * ice-levels
 * Où il y a de la glace, pour chacune des cinq banquises : un « niveau de glace » en tout point, positif sur la glace
 * et négatif sur l'eau. Les crêpes sont des ronds de quatre tailles ; les autres banquises sont des plaques cassées,
 * soudées ou non en leur cœur, avec de petits morceaux détachés vers le large.
 */
import {
  CRACKED_ICE,
  ICE_CLIFF,
  ICE_FLOES,
  PANCAKE_ICE,
  type PackIceLetter,
  RIDGED_ICE,
} from '../../models/terrain.model.js';
import type { UnitBox } from '../marshes/marsh-ground.js';
import { smoothNoise, smoothStep } from '../marshes/marsh-water.js';
import { cellAt, FLATTENING, type IceSite, indexSites, scatterSites } from './ice-sites.js';

/** Niveau de glace en un point (x, y), en unités de décor. */
export type IceLevel = (x: number, y: number) => number;

/** La façon dont une banquise se casse. Les longueurs sont en unités de décor. */
interface BreakUp {
  /** Écart entre les centres des plaques au cœur, puis au bord : plus grand, plaques plus grandes. */
  heartSpacing: number;
  rimSpacing: number;
  /** Distance au large où commence le cœur. */
  heartDepth: number;
  /** Largeur des grands morceaux du cœur ; sans elle, chaque plaque est à part ; Infinity : un seul morceau. */
  sheetSpacing?: number;
  /** Part des plaques qui manquent tout au bord : plus grand, le bord s'émiette davantage. */
  rimMissing: number;
  /** Demi-largeur des chenaux d'eau, au cœur puis au bord, et ce qu'un bruit y ajoute au plus. */
  heartLead: number;
  rimLead: number;
  leadVariation: number;
}

const BREAK_UPS: Record<Exclude<PackIceLetter, typeof PANCAKE_ICE>, BreakUp> = {
  [ICE_FLOES]: {
    heartSpacing: 16,
    rimSpacing: 7,
    heartDepth: 10,
    rimMissing: 0.45,
    heartLead: 0.55,
    rimLead: 1.3,
    leadVariation: 1.3,
  },
  [CRACKED_ICE]: {
    heartSpacing: 9,
    rimSpacing: 6.5,
    heartDepth: 7,
    sheetSpacing: 44,
    rimMissing: 0.4,
    // négatif : par endroits le chenal se referme, et la fissure s'arrête
    heartLead: -0.8,
    rimLead: 0.8,
    leadVariation: 3.2,
  },
  [RIDGED_ICE]: {
    heartSpacing: 9,
    rimSpacing: 6.5,
    heartDepth: 6,
    sheetSpacing: Infinity,
    rimMissing: 0.4,
    heartLead: 0.6,
    rimLead: 0.8,
    leadVariation: 1,
  },
  [ICE_CLIFF]: {
    heartSpacing: 8,
    rimSpacing: 9,
    heartDepth: 9,
    sheetSpacing: Infinity,
    rimMissing: 0.72,
    heartLead: 0.6,
    rimLead: 1.3,
    leadVariation: 0.4,
  },
};
/** Aucune plaque dont le centre est plus près du large : elle serait coupée net par le bord de la zone. */
const PLATE_MARGIN = 2.6;
/** Au bord, il ne manque plus de plaques à partir de cette distance au large. */
const FULL_ICE_DEPTH = 9;
/** Épaisseur visible de la glace, en unités de décor : la falaise domine la mer. */
export const ICE_THICKNESS: Record<PackIceLetter, number> = {
  [ICE_FLOES]: 1.5,
  [PANCAKE_ICE]: 0.8,
  [CRACKED_ICE]: 1.2,
  [RIDGED_ICE]: 1.7,
  [ICE_CLIFF]: 6.4,
};
/** Eau laissée entre le pied de la falaise et un iceberg. */
const BERG_CLEARANCE = 1.2;
/** Taille des chenaux larges et étroits, dans un sens et dans l'autre. */
const LEAD_NOISE_SIZE = 12;
const OPEN_WATER = -2;

/** Les tailles de crêpes, de la plus grande à la plus petite : écart entre deux, rayons, et distance au large. */
const PANCAKE_SIZES = [
  { spacing: 22, smallest: 5.6, largest: 7.8, depth: 9 },
  { spacing: 10.5, smallest: 3.1, largest: 4.7, depth: 4 },
  { spacing: 6.2, smallest: 1.8, largest: 2.8, depth: 1 },
  { spacing: 3.7, smallest: 0.95, largest: 1.5, depth: 0 },
];
/** Eau entre deux crêpes, au moins. */
const PANCAKE_GAP = 0.45;
/** Part des crêpes qui manquent partout, puis tout au bord. */
const PANCAKE_MISSING = 0.1;
const PANCAKE_RIM_MISSING = 0.5;
const SEEDS = { heart: 1301, rim: 1311, sheet: 1321, lead: 1331, pancake: 1341 };

/** Prépare le niveau de glace de la banquise `letter` ; `depthAt` donne la distance au large. */
export function iceLevelFor(letter: PackIceLetter, box: UnitBox, depthAt: IceLevel): IceLevel {
  if (letter === PANCAKE_ICE) return pancakeLevel(box, depthAt);
  const breakUp = BREAK_UPS[letter],
    level = brokenSheetLevel(breakUp, box, depthAt);
  return letter === ICE_CLIFF ? keepBergsClear(level) : (x, y) => level(x, y).level;
}

/** Le niveau de glace d'un point, et le groupe de sa plaque. */
type GroupedLevel = (x: number, y: number) => { level: number; group: string };

/** Des plaques cassées : le bord est fait de petites plaques à part, le cœur de plaques plus grandes ou soudées. */
function brokenSheetLevel(breakUp: BreakUp, box: UnitBox, depthAt: IceLevel): GroupedLevel {
  const { heartSpacing, rimSpacing, heartDepth, rimMissing, heartLead, rimLead, leadVariation } = breakUp,
    spacing = Math.max(heartSpacing, rimSpacing),
    sites = [
      ...scatterSites(box, heartSpacing, SEEDS.heart, 0.12).filter((site) => depthAt(site.x, site.y) > heartDepth),
      ...scatterSites(box, rimSpacing, SEEDS.rim).filter((site) => depthAt(site.x, site.y) <= heartDepth),
    ],
    hearts = new Set(sites.filter((site) => depthAt(site.x, site.y) > heartDepth));
  weldHeart([...hearts], breakUp.sheetSpacing, box);
  const sitesNear = indexSites(sites, spacing),
    isMissing = new Set(
      sites.filter((site) => {
        const depth = depthAt(site.x, site.y);
        return depth < PLATE_MARGIN || site.chance < rimMissing * (1 - smoothStep(0, FULL_ICE_DEPTH, depth));
      }),
    );
  // au milieu d'un grand morceau, toutes les plaques voisines sont soudées : pas de bord à chercher
  const isWelded = rememberPerList(
    (nearby) => nearby.length > 0 && nearby.every((site) => site.group === nearby[0].group && !isMissing.has(site)),
  );
  return (x, y) => {
    const nearby = sitesNear(x, y);
    if (isWelded(nearby)) return { level: Infinity, group: nearby[0].group };
    const cell = cellAt(nearby, x, y);
    if (!cell || isMissing.has(cell.site)) return { level: OPEN_WATER, group: '' };
    const noise = smoothNoise(x / LEAD_NOISE_SIZE, y / LEAD_NOISE_SIZE, SEEDS.lead),
      lead = (hearts.has(cell.site) ? heartLead : rimLead) + noise * leadVariation;
    return { level: cell.edgeDistance - lead, group: cell.site.group };
  };
}

/** Garde la réponse de `check` pour chaque liste de plaques : la recherche redonne toujours les mêmes listes. */
function rememberPerList(check: (sites: IceSite[]) => boolean) {
  const answers = new Map<IceSite[], boolean>();
  return (sites: IceSite[]) => {
    if (!answers.has(sites)) answers.set(sites, check(sites));
    return answers.get(sites);
  };
}

/** Soude les plaques du cœur en grands morceaux de largeur `sheetSpacing`, ou en un seul s'il est infini. */
function weldHeart(hearts: IceSite[], sheetSpacing: number | undefined, box: UnitBox) {
  if (!sheetSpacing) return;
  if (sheetSpacing === Infinity) {
    for (const site of hearts) site.group = 'sheet';
    return;
  }
  const sheetsNear = indexSites(scatterSites(box, sheetSpacing, SEEDS.sheet), sheetSpacing);
  for (const site of hearts) site.group = cellAt(sheetsNear(site.x, site.y), site.x, site.y).site.group;
}

/** Écarte les icebergs de la falaise qui est juste au-dessus d'eux : sans cela, ils toucheraient son pied. */
function keepBergsClear(sheet: GroupedLevel): IceLevel {
  const reach = ICE_THICKNESS[ICE_CLIFF] + BERG_CLEARANCE;
  return (x, y) => {
    const { level, group } = sheet(x, y);
    if (level <= 0) return level;
    const above = sheet(x, y - reach);
    return above.level > 0 && above.group !== group ? Math.min(level, -above.level) : level;
  };
}

/** Une crêpe : son centre et son rayon. */
interface Pancake extends IceSite {
  radius: number;
}

/** Des ronds de toutes tailles qui se touchent presque. */
function pancakeLevel(box: UnitBox, depthAt: IceLevel): IceLevel {
  const pancakes = placePancakes(box, depthAt),
    pancakesNear = indexSites(pancakes, PANCAKE_SIZES[0].spacing / 2);
  return (x, y) => {
    let best = OPEN_WATER;
    for (const pancake of pancakesNear(x, y) as Pancake[])
      best = Math.max(best, pancake.radius - Math.hypot(pancake.x - x, (pancake.y - y) * FLATTENING));
    return best;
  };
}

/** Les plus grandes crêpes d'abord ; une plus petite ne se pose que dans l'eau restée libre. */
function placePancakes(box: UnitBox, depthAt: IceLevel): Pancake[] {
  let placed: Pancake[] = [];
  PANCAKE_SIZES.forEach(({ spacing, smallest, largest, depth }, rank) => {
    const larger = indexSites(placed, PANCAKE_SIZES[0].spacing / 2),
      candidates = scatterSites(box, spacing, SEEDS.pancake + rank * 10).map(
        (site): Pancake => ({
          ...site,
          radius: smallest + (largest - smallest) * site.chance,
        }),
      ),
      candidatesNear = indexSites(candidates, spacing),
      accepted = candidates.filter((pancake) => {
        const missing =
          PANCAKE_MISSING + PANCAKE_RIM_MISSING * (1 - smoothStep(1, FULL_ICE_DEPTH, depthAt(pancake.x, pancake.y)));
        // le hasard qui retire une crêpe est indépendant de sa taille
        if (depthAt(pancake.x, pancake.y) < depth || (pancake.chance * 97) % 1 < missing) return false;
        if ((larger(pancake.x, pancake.y) as Pancake[]).some((other) => isTouching(pancake, other))) return false;
        // entre deux crêpes de même rang, la plus grande gagne
        return !(candidatesNear(pancake.x, pancake.y) as Pancake[]).some(
          (other) => other.radius > pancake.radius && isTouching(pancake, other),
        );
      });
    placed = [...placed, ...accepted];
  });
  return placed;
}

const isTouching = (first: Pancake, second: Pancake) =>
  Math.hypot(first.x - second.x, (first.y - second.y) * FLATTENING) < first.radius + second.radius + PANCAKE_GAP;
