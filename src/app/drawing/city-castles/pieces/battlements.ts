/**
 * battlements
 * Les créneaux d'un château, vus du dessus : posés un par un le long d'un contour ou autour d'une tour ronde.
 */
import { TAU } from '../../../core/constants.js';
import { boxPoints, type Point } from '../../city-houses/house-pen.js';
import { distanceBetween, insetPolygon, pointBetween, signedArea } from '../castle-geometry.js';
import { type CastleScene, shiftHex } from '../castle-scene.js';

/** Créneau carré, de pierre brute, ou taillé en pointe vers le dehors. */
export type MerlonShape = 'square' | 'rough' | 'pointed';

export interface MerlonLook {
  shape: MerlonShape;
  length: number;
  depth: number;
  /** Écart jusqu'au créneau suivant. */
  gap: number;
}

export const SQUARE_MERLON: MerlonLook = { shape: 'square', length: 1.9, depth: 1.5, gap: 1.15 };

/** Irrégularité des coins d'un créneau brut, et des autres. */
const ROUGH_WOBBLE = 0.22;
const CUT_WOBBLE = 0.05;
/** Longueur de l'ombre d'un créneau. */
const MERLON_SHADOW = 0.8;
/** Le dessus éclairé d'un créneau, en part de sa taille. */
const LIT_TOP_SHARE = 0.62;
/** Distance du milieu des créneaux au bord du mur. */
const MERLON_INSET = 0.85;
/** Même distance, au bord d'une tour ronde. */
const ROUND_MERLON_INSET = 0.75;

/** Un créneau centré en (x, y) ; tourné de `angle`, son dehors est vers le bas de son propre repère. */
export function drawMerlon(scene: CastleScene, x: number, y: number, angle: number, merlon: MerlonLook) {
  const { pen, look } = scene,
    { shape, length, depth } = merlon,
    wobble = shape === 'rough' ? ROUGH_WOBBLE : CUT_WOBBLE;
  pen.placed(x, y, angle, () => {
    const corners: Point[] = shape === 'pointed' ? pointedOutline(length, depth) : boxPoints(0, 0, length, depth),
      outline = corners.map(
        ([along, across]): Point => [along + pen.random(-wobble, wobble), across + pen.random(-wobble, wobble)],
      );
    pen.castShadow(outline, MERLON_SHADOW, 1.2);
    pen.fill(outline, shiftHex(look.wall, pen.random(0.12, 0.34)));
    pen.fill(
      outline.map(
        ([along, across]): Point => [
          along * LIT_TOP_SHARE + pen.light[0] * 0.12,
          across * LIT_TOP_SHARE + pen.light[1] * 0.12,
        ],
      ),
      shiftHex(look.wall, 0.5),
    );
    scene.thinOutline(outline, 0.52);
  });
}

const pointedOutline = (length: number, depth: number): Point[] => [
  [-length / 2, -depth / 2],
  [length / 2, -depth / 2],
  [length / 2, depth * 0.25],
  [0, depth * 0.75],
  [-length / 2, depth * 0.25],
];

/** Des créneaux le long de chaque bord d'un contour fermé. */
export function crownPolygon(scene: CastleScene, outline: Point[], merlon: MerlonLook) {
  const line = insetPolygon(outline, MERLON_INSET),
    outward = signedArea(outline) > 0 ? Math.PI : 0;
  line.forEach((from, i) => {
    const to = line[(i + 1) % line.length],
      count = Math.max(1, Math.floor((distanceBetween(from, to) + merlon.gap * 0.6) / (merlon.length + merlon.gap))),
      angle = Math.atan2(to[1] - from[1], to[0] - from[0]) + outward;
    for (let rank = 0; rank < count; rank++) {
      const [x, y] = pointBetween(from, to, (rank + 0.5) / count);
      drawMerlon(scene, x, y, angle, merlon);
    }
  });
}

/** Des créneaux tout autour d'une tour ronde. */
export function crownCircle(scene: CastleScene, [x, y]: Point, radius: number, merlon: MerlonLook) {
  const crownRadius = radius - ROUND_MERLON_INSET,
    count = Math.round((TAU * crownRadius) / (merlon.length + merlon.gap));
  for (let rank = 0; rank < count; rank++) {
    const angle = ((rank + 0.5) / count) * TAU;
    drawMerlon(
      scene,
      x + Math.cos(angle) * crownRadius,
      y + Math.sin(angle) * crownRadius,
      angle - Math.PI / 2,
      merlon,
    );
  }
}
