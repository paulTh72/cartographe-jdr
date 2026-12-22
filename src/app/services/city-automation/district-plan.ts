/**
 * district-plan
 * Quels quartiers une ville existante reçoit, et de quel côté : le marchand au centre, le noble autour du château,
 * le religieux autour du temple ou de l'église, le port vers l'eau, et les autres dans les plus grands vides.
 */
import { TAU } from '../../core/constants.js';
import type { MapData, MapItem } from '../../models/map.model.js';
import type { CityGen } from '../generators/city/city-context.js';
import { groundRadiusOf } from './city-draft.js';
import { readLakeDistance, readShoreDistance } from './city-surroundings.js';

/** Codes des quartiers (voir DISTRICTS : valeurs enregistrées dans les cartes). */
const NOBLE = '1';
const MERCHANT = '2';
const CRAFTSMEN = '3';
const WORKING_CLASS = '4';
const RELIGIOUS = '5';
const HARBOR = '6';
const MILITARY = '7';

/** Le quartier marchand occupe le centre jusqu'à cette part du rayon de la ville. */
const CENTER_SHARE = 0.3;
/** Il entoure aussi la grande place jusqu'à cette distance : une très grande place ne le cache pas. */
const PLAZA_SURROUNDINGS = 40;
/** Un monument garde son quartier tout autour de lui, jusqu'à cette distance de ses murs. */
const LANDMARK_SURROUNDINGS = 32;
/** Deux quartiers sont séparés d'au moins cet angle (radians), pour que chacun ait de la place. */
const SMALLEST_SECTOR = 0.7;
/** Sans château, le quartier noble est à l'opposé de l'eau, à cet écart près (radians). */
const NOBLE_SPREAD = 0.9;
/** L'eau est cherchée dans ce nombre de directions, jusqu'à cette distance des limites de la ville. */
const WATER_DIRECTIONS = 36;
const WATER_REACH = 70;

/** Un quartier et la direction de son milieu, vue du centre de la ville. */
interface DistrictSector {
  code: string;
  angle: number;
}

/** La répartition des quartiers dans la ville. */
export interface DistrictPlan {
  /** Quartier du centre, ou null s'il n'y en a pas à part. */
  centerCode: string | null;
  sectors: DistrictSector[];
  /** Monuments qui gardent leur quartier autour d'eux. */
  landmarks: { x: number; y: number; reach: number; code: string }[];
}

/** Choisit au plus `count` quartiers. Ceux déjà peints à la main (`handmade`) comptent, et gardent leur côté. */
export function chooseDistrictPlan(
  c: CityGen,
  cityMap: MapData,
  count: number,
  handmade: DistrictSector[],
): DistrictPlan {
  const castle = cityMap.objs.find((item) => item.t === 'chateau'),
    temple = cityMap.objs.find((item) => item.t === 'temple') || cityMap.objs.find((item) => item.t === 'eglise'),
    waterAngle = findWaterAngle(c, cityMap),
    handmadeCodes = handmade.map((sector) => sector.code),
    codes = districtsByImportance(waterAngle !== null, !!temple)
      .filter((code) => !handmadeCodes.includes(code))
      .slice(0, Math.max(0, count - handmade.length)),
    angleOf = (item: MapItem | undefined) => (item ? c.angleFromCenter(item.x, item.y) : null),
    nobleAngle =
      angleOf(castle) ?? (waterAngle === null ? null : waterAngle + Math.PI + (c.rand() - 0.5) * NOBLE_SPREAD),
    knownAngles: Record<string, number | null> = {
      [HARBOR]: waterAngle,
      [NOBLE]: nobleAngle,
      [RELIGIOUS]: angleOf(temple),
    };
  return {
    centerCode: codes.includes(MERCHANT) ? MERCHANT : null,
    sectors: placeSectors(
      c,
      codes.filter((code) => code !== MERCHANT),
      knownAngles,
      handmade,
    ),
    landmarks: [
      { item: castle, code: NOBLE },
      { item: temple, code: RELIGIOUS },
    ]
      .filter(({ item, code }) => item && codes.includes(code))
      .map(({ item, code }) => ({ x: item.x, y: item.y, reach: groundRadiusOf(item) + LANDMARK_SURROUNDINGS, code })),
  };
}

/** Les quartiers possibles, du plus utile au moins utile dans cette ville. */
function districtsByImportance(hasWater: boolean, hasTemple: boolean): string[] {
  return [
    MERCHANT,
    NOBLE,
    ...(hasWater ? [HARBOR] : []),
    ...(hasTemple ? [RELIGIOUS] : []),
    CRAFTSMEN,
    WORKING_CLASS,
    ...(hasTemple ? [] : [RELIGIOUS]),
    MILITARY,
  ];
}

/** Donne un côté à chaque quartier : d'abord ceux qu'un monument ou l'eau attire, puis les autres dans les vides. */
function placeSectors(
  c: CityGen,
  codes: string[],
  knownAngles: Record<string, number | null>,
  handmade: DistrictSector[],
): DistrictSector[] {
  const sectors: DistrictSector[] = [],
    takenAngles = handmade.map((sector) => sector.angle),
    isAttracted = (code: string) => (knownAngles[code] ?? null) !== null;
  for (const code of [...codes.filter(isAttracted), ...codes.filter((code) => !isAttracted(code))]) {
    const angle = isAttracted(code) ? keepApart(c, knownAngles[code], takenAngles) : middleOfWidestGap(c, takenAngles);
    takenAngles.push(angle);
    sectors.push({ code, angle });
  }
  return sectors;
}

/** Écarte une direction de la plus proche déjà prise, si elles se touchent presque. */
function keepApart(c: CityGen, angle: number, takenAngles: number[]): number {
  const nearest = takenAngles.reduce(
    (best, taken) => (best === null || c.angleDiff(angle, taken) < c.angleDiff(angle, best) ? taken : best),
    null as number | null,
  );
  if (nearest === null || c.angleDiff(angle, nearest) >= SMALLEST_SECTOR) return angle;
  const side = Math.sin(angle - nearest) < 0 ? -1 : 1;
  return nearest + side * SMALLEST_SECTOR;
}

/** Le milieu du plus grand angle libre entre les directions prises ; au hasard si aucune ne l'est. */
function middleOfWidestGap(c: CityGen, takenAngles: number[]): number {
  if (!takenAngles.length) return c.rand() * TAU;
  const sorted = takenAngles.map((angle) => ((angle % TAU) + TAU) % TAU).sort((a, b) => a - b),
    gaps = sorted.map((start, index) => ({
      start,
      width: index + 1 < sorted.length ? sorted[index + 1] - start : sorted[0] + TAU - start,
    })),
    widest = gaps.reduce((a, b) => (b.width > a.width ? b : a));
  return widest.start + widest.width / 2;
}

/** Direction de l'eau au bord de la ville : celle des quais s'il y en a, sinon de l'eau proche ; null sans eau. */
export function findWaterAngle(c: CityGen, cityMap: MapData): number | null {
  const quayPoints = cityMap.paths.filter((path) => path.t === 'quai').flatMap((path) => path.pts);
  if (quayPoints.length) return meanAngle(quayPoints.map(([x, y]) => c.angleFromCenter(x, y)));
  // le ravin n'est pas de l'eau : la carte est lue sans son relief
  const waterDistance = readShoreDistance({ ...cityMap, cityRelief: undefined }, readLakeDistance(cityMap)),
    angles = Array.from({ length: WATER_DIRECTIONS }, (_, i) => (i * TAU) / WATER_DIRECTIONS).filter((angle) => {
      const radius = c.wallRadius(angle);
      return waterDistance(c.centerX + Math.cos(angle) * radius, c.centerY + Math.sin(angle) * radius) < WATER_REACH;
    });
  return angles.length ? meanAngle(angles) : null;
}

/** La direction moyenne de plusieurs directions. */
export const meanAngle = (angles: number[]) =>
  Math.atan2(
    angles.reduce((sum, angle) => sum + Math.sin(angle), 0),
    angles.reduce((sum, angle) => sum + Math.cos(angle), 0),
  );

/** Quartier d'un point de la ville : celui du monument voisin, du centre, ou du côté le plus proche. */
export function plannedDistrictAt(c: CityGen, plan: DistrictPlan, x: number, y: number): string | null {
  const landmark = plan.landmarks.find((place) => Math.hypot(x - place.x, y - place.y) < place.reach);
  if (landmark) return landmark.code;
  const angle = c.angleFromCenter(x, y),
    isCentral =
      Math.hypot(x - c.centerX, y - c.centerY) < c.wallRadius(angle) * CENTER_SHARE ||
      distanceToPlaza(c, x, y) < PLAZA_SURROUNDINGS;
  if (plan.centerCode && (isCentral || !plan.sectors.length)) return plan.centerCode;
  if (!plan.sectors.length) return null;
  return plan.sectors.reduce((best, sector) =>
    c.angleDiff(angle, sector.angle) < c.angleDiff(angle, best.angle) ? sector : best,
  ).code;
}

/** Distance d'un point au rectangle de la grande place. */
const distanceToPlaza = ({ plaza }: CityGen, x: number, y: number) =>
  Math.hypot(Math.max(plaza.x0 - x, 0, x - plaza.x1), Math.max(plaza.y0 - y, 0, y - plaza.y1));
