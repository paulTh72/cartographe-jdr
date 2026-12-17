/**
 * city-layouts
 * Génération d'une ville : le plan de la ville (#121), choisi parmi plusieurs (planche validée par Paul) :
 * la ville organique d'avant (une tache autour de la place), la ville-rue étirée le long de la grande route,
 * la ville des deux rives (de chaque côté de la rivière, le port et les commerces au bord de l'eau),
 * le croissant autour d'une baie ou d'un lac, et la ville qui a débordé de son ancienne muraille.
 * Le plan décide aussi des côtés de la ville : où sont le château, le temple, et chaque quartier.
 * Étapes : choisir le plan (avec l'eau), puis choisir les côtés (après l'eau). Le reste du plan est appliqué
 * par les étapes du contour, des rues et des quartiers, qui lisent `c.layout`.
 */
import { TAU } from '../../../core/constants.js';
import { distToPolyline } from '../../../core/utils/math.util.js';
import type { CityGen, CityWater } from './city-context.js';

/** Plan d'une ville organique (la ville ronde garde son propre plan). */
export type CityLayout = 'organique' | 'rue' | 'rives' | 'croissant' | 'debordee';
export const ORGANIC_BLOB: CityLayout = 'organique';
export const STREET_TOWN: CityLayout = 'rue';
export const TWO_BANKS: CityLayout = 'rives';
export const CRESCENT: CityLayout = 'croissant';
export const OVERFLOWED: CityLayout = 'debordee';

/** Les plans qui demandent une eau donnée. */
const WATER_NEEDED: Partial<Record<CityLayout, CityWater[]>> = {
  [TWO_BANKS]: ['riviere'],
  [CRESCENT]: ['mer', 'lac'],
};

/** Les choix de forme dans la fenêtre « Nouvelle carte » : valeur, texte et bulle d'aide. */
export const CITY_SHAPE_CHOICES: [string, string, string][] = [
  ['hasard', 'Forme au hasard', "Un des plans ci-dessous, tiré selon l'eau"],
  [ORGANIC_BLOB, 'Organique', 'Contour irrégulier autour de la grande place'],
  ['ronde', 'Ronde', 'Ville circulaire, rempart rond'],
  [STREET_TOWN, 'Ville-rue', 'Étirée le long de la grande route'],
  [TWO_BANKS, 'Deux rives', "De chaque côté de la rivière, le port et les commerces au bord de l'eau"],
  [CRESCENT, 'Croissant', "En arc autour d'une baie ou d'un lac"],
  [OVERFLOWED, 'Débordée', 'La vieille muraille au milieu, une nouvelle autour'],
];

/** Les côtés de la ville : direction (vue du centre) du château, du temple, de l'eau, et de chaque quartier. */
export interface CitySides {
  castle: number;
  temple: number;
  /** Côté de l'eau, ou à l'opposé du château pour une ville sans eau (le quartier « est » d'avant). */
  water: number;
  /** Direction des deux autres quartiers (« sud » et « ouest » du profil). */
  south: number;
  west: number;
}

/** Ville-rue : longueur et largeur de la ville le long de la route (part du rayon). */
const STREET_TOWN_LENGTH = 1.75;
const STREET_TOWN_WIDTH = 0.58;
/** Deux rives et croissant : la ville s'étire le long de l'eau. */
const ALONG_WATER_LENGTH = 1.4;
const ALONG_WATER_WIDTH = 0.92;
/** Deux rives : la ville s'étend plus loin vers l'autre rive (à l'est), pour qu'elle y soit aussi grande. */
const FAR_BANK_REACH = 0.4;
/** Croissant : la ville s'avance vers l'eau de part et d'autre de la baie, ses deux pointes l'entourent. */
const CRESCENT_LENGTH = 1.45;
const CRESCENT_WIDTH = 1.15;
/** Bornes du contour (part du rayon) : celles d'avant pour la tache, plus larges pour les plans étirés. */
const OUTLINE_BOUNDS: Record<CityLayout, number[]> = {
  organique: [0.5, 1.3],
  rue: [0.32, 2],
  rives: [0.45, 2],
  croissant: [0.45, 1.8],
  debordee: [0.6, 1.35],
};
/** Écart au hasard (radians) du château autour de son côté, et du temple autour du côté opposé. */
const CASTLE_SPREAD = 1.8;
const TEMPLE_SPREAD = 1.6;
/** Le temple reste au moins à cet angle de l'eau. */
const TEMPLE_WATER_CLEARANCE = 0.8;
/** Ville qui a débordé : la vieille enceinte est à cette part du rayon de la nouvelle ; dedans, la vieille ville. */
export const OLD_WALL_SHARE = 0.55;
/** Ville-rue : les commerces bordent la grande route jusqu'à cette distance. */
const MERCHANT_ROAD_BAND = 55;
/** Deux rives : le port et les commerces bordent la rivière jusqu'à cette distance de la berge. */
const RIVERSIDE_BAND = 75;

/**
 * Le plan de la ville : celui demandé, ou au hasard parmi ceux qui vont avec l'eau de la ville (`drawnWater`).
 * Un plan demandé qui veut une eau la prend si l'eau est au hasard ; sinon, il redevient la ville organique.
 */
export function chooseLayout(
  requested: string | undefined,
  requestedWater: CityWater | 'hasard' | undefined,
  drawnWater: CityWater,
  rand: () => number,
): { layout: CityLayout; water: CityWater | null } {
  const layoutDraw = rand();
  if (requested === 'hasard') {
    const fits = (layout: CityLayout) => !WATER_NEEDED[layout] || WATER_NEEDED[layout].includes(drawnWater);
    const layouts = [ORGANIC_BLOB, STREET_TOWN, TWO_BANKS, CRESCENT, OVERFLOWED].filter(fits);
    requested = layouts[Math.floor(layoutDraw * layouts.length)];
  }
  const layout = [STREET_TOWN, TWO_BANKS, CRESCENT, OVERFLOWED].includes(requested as CityLayout)
    ? (requested as CityLayout)
    : ORGANIC_BLOB;
  const needed = WATER_NEEDED[layout];
  if (!needed) return { layout, water: null };
  if (!requestedWater || requestedWater === 'hasard') return { layout, water: needed[0] };
  return needed.includes(requestedWater) ? { layout, water: null } : { layout: ORGANIC_BLOB, water: null };
}

/** Direction de l'eau vue du centre de la ville, ou null sans eau. */
function waterDirection(c: CityGen): number | null {
  if (c.water === 'aucune') return null;
  if (c.water === 'lac') return Math.atan2(c.lake.y - c.centerY, c.lake.x - c.centerX);
  return 0;
}

/** Choisit les côtés de la ville : le château loin de l'eau (au bout de la route dans une ville-rue), le temple ailleurs. */
export function chooseSides(c: CityGen) {
  const { angleDiff, rand } = c,
    castleDraw = rand(),
    templeDraw = rand(),
    waterSide = waterDirection(c);
  let castle = waterSide === null ? castleDraw * TAU : waterSide + Math.PI + (castleDraw - 0.5) * CASTLE_SPREAD;
  // Ville-rue : le château garde un des deux bouts de la grande route.
  if (c.layout === STREET_TOWN) castle = c.axes[castleDraw < 0.5 ? 0 : 1] + (castleDraw - 0.5) * 0.6;
  const water = waterSide ?? castle + Math.PI + (castleDraw - 0.5) * 0.8;
  let temple = castle + Math.PI + (templeDraw - 0.5) * TEMPLE_SPREAD;
  if (angleDiff(temple, water) < TEMPLE_WATER_CLEARANCE)
    temple = water + (Math.sign(templeDraw - 0.5 || 1) * Math.PI) / 2;
  const [south, west] = middlesOfArcs(castle, water);
  c.sides = { castle, temple, water, south, west };
}

/** Les milieux des deux arcs de cercle entre deux directions (un de chaque côté). */
function middlesOfArcs(first: number, second: number): number[] {
  const arc = (((second - first) % TAU) + TAU) % TAU;
  return [first + arc / 2, first + arc / 2 + Math.PI];
}

/** Étirement du contour de la ville dans la direction `angle` (1 : la tache d'avant). */
export function layoutStretch(c: CityGen, angle: number): number {
  if (c.layout === STREET_TOWN) return ellipseRadius(angle - c.axes[0], STREET_TOWN_LENGTH, STREET_TOWN_WIDTH);
  // La rivière et la côte vont du nord au sud : la ville s'étire dans ce sens.
  if (c.layout === TWO_BANKS)
    return (
      ellipseRadius(angle - Math.PI / 2, ALONG_WATER_LENGTH, ALONG_WATER_WIDTH) *
      (1 + FAR_BANK_REACH * Math.max(0, Math.cos(angle)))
    );
  if (c.layout === CRESCENT) return ellipseRadius(angle - Math.PI / 2, CRESCENT_LENGTH, CRESCENT_WIDTH);
  return 1;
}

/** Rayon, dans la direction `angle` (depuis son grand axe), d'une ellipse de demi-axes `length` et `width`. */
function ellipseRadius(angle: number, length: number, width: number): number {
  return 1 / Math.hypot(Math.cos(angle) / length, Math.sin(angle) / width);
}

/** Bornes du contour de la ville (part du rayon), selon le plan. */
export function outlineBounds(c: CityGen): number[] {
  return OUTLINE_BOUNDS[c.layout];
}

/** Quartier d'un point (code de DISTRICTS) : selon la bande de la route ou de la rive, sinon le côté le plus proche. */
export function districtOfPoint(c: CityGen, x: number, y: number): string {
  const { angleDiff, centerX, centerY, profile, sides, wallRadius, water } = c,
    layout = profile.districts;
  if (!layout) return '';
  const angle = Math.atan2(y - centerY, x - centerX),
    waterCode = water === 'aucune' ? layout.eastWithoutWater : layout.east;
  if (c.layout === STREET_TOWN && c.streets.length >= 2) {
    const nearRoad = c.streets.slice(0, 2).some((street) => distToPolyline(x, y, street.pts) < MERCHANT_ROAD_BAND);
    if (nearRoad) return layout.center;
  } else {
    const centerShare = c.layout === OVERFLOWED ? OLD_WALL_SHARE : layout.centerShare;
    if (Math.hypot(x - centerX, y - centerY) < wallRadius(angle) * centerShare) return layout.center;
  }
  const sideCodes: [number, string][] = [
    [sides.castle, layout.north],
    [sides.south, layout.south],
    [sides.west, layout.west],
  ];
  if (c.layout === TWO_BANKS) {
    if (c.shoreDistance(x, y) < RIVERSIDE_BAND) return waterCode;
  } else sideCodes.push([sides.water, waterCode]);
  return sideCodes.reduce((best, side) => (angleDiff(angle, side[0]) < angleDiff(angle, best[0]) ? side : best))[1];
}
