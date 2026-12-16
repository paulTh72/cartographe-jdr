/**
 * city-vessels
 * Génération d'une ville : où un bateau peut se poser. Un navire ou une barque doit être tout entier dans l'eau
 * (une barque échouée, sur le sable), et ne toucher ni un ponton, ni un quai, ni un pont (une rue qui franchit
 * l'eau), ni un autre bateau, ni un autre élément déjà posé.
 */
import { distToPolyline } from '../../../core/utils/math.util.js';
import type { MapItem } from '../../../models/map.model.js';
import { PIER_WIDTH } from '../../../drawing/city-harbor/pier.js';
import { shipHalfSize, shipVariantOf, valueOfShipVariant } from '../../../drawing/city-harbor/ships.js';
import {
  BEACHED_BOAT,
  ROWBOAT,
  rowboatHalfSize,
  rowboatVariantOf,
  valueOfRowboatVariant,
} from '../../../drawing/city-harbor/small-boats.js';
import type { CityGen } from './city-context.js';

/** Types enregistrés des bateaux (ne pas renommer). */
export const SHIP = 'voilier';
export const BOAT = 'bateau';
export const BEACHED = 'barque_echouee';
const VESSEL_TYPES = [SHIP, BOAT, BEACHED];

/** Écart gardé entre un bateau et ce qui l'entoure. */
const VESSEL_GAP = 2.5;
/** Les rames d'une barque dépassent de ses bords : on lui réserve ce supplément de largeur. */
const OAR_CLEARANCE = 3;
/** Un bateau à flot garde cette marge d'eau sous sa coque. */
const WATER_MARGIN = 2;
/** Le sable de la plage (côté terre) va de la rive jusqu'à cette distance. */
const SAND_WIDTH = 13;
/**
 * Demi-largeur dessinée du quai et d'un ponton (avec ses pieux) : plus large que celle que gardent les maisons,
 * qui peuvent mordre un peu sur le bord du quai.
 */
const DRAWN_HALF_WIDTH: Record<string, number> = { quai: 9, ponton: PIER_WIDTH / 2 + 2.3 };
/** Demi-largeur des tracés qui n'en ont pas dans la table des rues (routes, chemins…). */
const OTHER_PATH_HALF_WIDTH = 4;
/** Les éléments ronds déjà posés comptent pour cette part de leur rayon (comme pour les bâtiments). */
const FOOTPRINT_SHARE = 0.8;

/** Un bateau à poser : son type, sa variante de dessin, sa place et sa direction (proue). */
export interface VesselSpot {
  type: string;
  variant: number;
  x: number;
  y: number;
  angle: number;
}

/** Demi-longueur et demi-largeur dessinées d'un bateau. */
export function vesselHalfSize(spot: Pick<VesselSpot, 'type' | 'variant'>): [number, number] {
  return spot.type === SHIP ? shipHalfSize(spot.variant) : rowboatHalfSize(spot.variant);
}

/** Cercles qui couvrent la coque, de la poupe à la proue : [x, y, rayon]. */
function hullCircles(spot: VesselSpot): number[][] {
  const [halfLength, hullHalfBeam] = vesselHalfSize(spot),
    halfBeam = hullHalfBeam + (spot.type === BOAT && spot.variant === ROWBOAT ? OAR_CLEARANCE : 0),
    count = Math.max(1, Math.ceil(halfLength / hullHalfBeam)),
    circles: number[][] = [];
  for (let i = 0; i < count; i++) {
    const along = count === 1 ? 0 : -halfLength + hullHalfBeam + (2 * (halfLength - hullHalfBeam) * i) / (count - 1);
    circles.push([spot.x + Math.cos(spot.angle) * along, spot.y + Math.sin(spot.angle) * along, halfBeam]);
  }
  return circles;
}

/** Le bateau déjà posé, vu comme une place de bateau. */
function spotOf(item: MapItem): VesselSpot {
  const variant =
    item.t === SHIP ? shipVariantOf(item.v) : item.t === BEACHED ? BEACHED_BOAT : rowboatVariantOf(item.v);
  return { type: item.t, variant, x: item.x, y: item.y, angle: item.r || 0 };
}

/** La coque est-elle dans la carte, et dans l'eau (ou sur le sable pour une barque échouée) ? */
function isOnItsGround(c: CityGen, spot: VesselSpot, circles: number[][]): boolean {
  return circles.every(([x, y, r]) => {
    if (x < r || y < r || x > c.widthPx - r || y > c.heightPx - r) return false;
    const shoreDistance = c.shoreDistance(x, y);
    return spot.type === BEACHED ? shoreDistance > 0 && shoreDistance < SAND_WIDTH : shoreDistance < -r - WATER_MARGIN;
  });
}

/** Demi-largeur dessinée d'un tracé (rue, quai, ponton…) d'épaisseur `width`. */
export function drawnHalfWidthOf(c: CityGen, type: string, width: number): number {
  return (DRAWN_HALF_WIDTH[type] || c.STREET_HALF_WIDTH[type] || OTHER_PATH_HALF_WIDTH) * width;
}

/** La coque touche-t-elle un tracé (hors rivière), un autre bateau ou un autre élément ? */
function touchesSomething(c: CityGen, circles: number[][]): boolean {
  const touchesPath = c.paths.some(
    (path) =>
      path.t !== 'riviere' &&
      circles.some(
        ([x, y, r]) => distToPolyline(x, y, path.pts) < r + drawnHalfWidthOf(c, path.t, path.w || 1) + VESSEL_GAP,
      ),
  );
  if (touchesPath) return true;
  return c.items.some((item, i) => {
    const others = VESSEL_TYPES.includes(item.t) ? hullCircles(spotOf(item)) : [c.footprints[i]];
    return others.some(([otherX, otherY, otherRadius]) =>
      circles.some(([x, y, r]) => Math.hypot(x - otherX, y - otherY) < r + otherRadius * FOOTPRINT_SHARE + VESSEL_GAP),
    );
  });
}

/** Pose le bateau s'il tient à cette place ; renvoie s'il a été posé. */
export function placeVesselIfItFits(c: CityGen, spot: VesselSpot): boolean {
  const circles = hullCircles(spot);
  if (!isOnItsGround(c, spot, circles) || touchesSomething(c, circles)) return false;
  const [halfLength] = vesselHalfSize(spot),
    item = c.addItem(spot.type, spot.x, spot.y, spot.angle, 1, halfLength);
  // La variante choisie est enregistrée dans `v`, que le dessin relit.
  if (spot.type === SHIP) item.v = valueOfShipVariant(spot.variant);
  else if (spot.type === BOAT) item.v = valueOfRowboatVariant(spot.variant);
  return true;
}
