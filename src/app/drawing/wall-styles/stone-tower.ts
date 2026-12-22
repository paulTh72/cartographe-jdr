/**
 * stone-tower
 * Tour d'une muraille de pierre, vue du dessus : couronne d'assises rayonnantes, plateforme dallée comme le mur,
 * trappe de bois et créneaux tout autour. Elle est ronde, carrée ou à huit pans.
 */
import { TAU } from '../../core/constants.js';
import { shadeColor } from '../plazas/plaza-colors.js';
import { polarPoint, polygonShape, rectangleAt, regularPolygon } from '../plazas/plaza-geometry.js';
import type { PlazaPen } from '../plazas/plaza-pen.js';
import { quayMaterial } from '../quays/quay-tones.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { drawMerlon } from './merlons.js';
import type { StoneLook } from './stone-look.js';
import { SHADOW_LENGTH, straightStrip } from './wall-design.js';

/** Largeur de la couronne qui porte les créneaux, et retrait des créneaux depuis le bord. */
const CROWN_WIDTH = 3.5;
const MERLON_INSET = 1.65;
/** Taille d'une tour carrée et d'une tour à huit pans, par rapport au rayon d'une tour ronde. */
const SQUARE_SIDE = 1.86;
const OCTAGON_RADIUS = 1.06;
/** Côtés du polygone qui remplit une tour ronde. */
const ROUND_SIDES = 40;
/** Joints rayonnants de la couronne, par unité de rayon. */
const CROWN_JOINTS = 2;
/** La couronne est plus sombre que le parapet : les créneaux s'en détachent. */
const CROWN_SHADE = -0.14;
/** Trappe : côté, et place en part du rayon. */
const HATCH_SIDE = 3.4;
const HATCH_PLACE = [0.16, 0.06];
/** Créneaux tombés d'une vieille tour : ces numéros, tous les OLD_CYCLE. */
const OLD_MISSING = [1, 5];
const OLD_CYCLE = 9;

/** Contour d'une tour de ce rayon. */
function towerOutline(shape: StoneLook['towerShape'], radius: number): Point[] {
  if (shape === 'square') return rectangleAt(0, 0, radius * SQUARE_SIDE, radius * SQUARE_SIDE);
  if (shape === 'octagon') return regularPolygon(0, 0, radius * OCTAGON_RADIUS, 8, TAU / 16);
  return regularPolygon(0, 0, radius, ROUND_SIDES);
}

/** Dessine une tour de pierre centrée sur l'origine. */
export function drawStoneTower(pen: PlazaPen, look: StoneLook, radius: number) {
  const outer = towerOutline(look.towerShape, radius),
    inner = towerOutline(look.towerShape, radius - CROWN_WIDTH),
    outerShape = polygonShape(outer),
    innerShape = polygonShape(inner),
    cover = straightStrip(pen, 2 * radius + 2, 2 * radius + 2);
  pen.castShadow(outerShape, SHADOW_LENGTH);
  pen.fillShape(outerShape, cover.tone(shadeColor(look.parapetColors[1], CROWN_SHADE)));
  pen.radialJoints({ inner: radius - CROWN_WIDTH, outer: radius * 0.99, count: Math.round(radius * CROWN_JOINTS) });
  pen.inside(innerShape, () => {
    cover.fillGround(look.ground);
    look.pave(cover, 0, cover.width);
  });
  pen.shade(innerShape, pen.tones.ink, 0.25);
  drawHatch(pen, radius, cover.tone('#8a6845'));
  outlineTower(pen, look, inner, radius - CROWN_WIDTH, 0.5);
  outlineTower(pen, look, outer, radius, 0.95);
  merlonPlaces(look, radius).forEach(([x, y, angle], i) => {
    if (!look.isOld || !OLD_MISSING.includes(i % OLD_CYCLE)) drawMerlon(pen, look.merlon, x, y, angle);
  });
  if (look.overgrow) pen.inside(outerShape, () => look.overgrow(cover));
}

/** Trappe de bois par où l'on monte sur la tour. */
function drawHatch(pen: PlazaPen, radius: number, color: string) {
  const [x, y] = HATCH_PLACE.map((share) => share * radius);
  pen.block(rectangleAt(x, y, HATCH_SIDE, HATCH_SIDE), quayMaterial(color), 0.3, 0.5);
  for (const plank of [-0.6, 0.6]) pen.line([x + plank, y - 1.5], [x + plank, y + 1.5], 0.22, pen.tones.hatch);
}

function outlineTower(pen: PlazaPen, look: StoneLook, outline: Point[], radius: number, width: number) {
  if (look.towerShape === 'round') pen.ring(0, 0, radius, width);
  else pen.outline(outline, width);
}

/** Où poser les créneaux : [x, y, angle], la pointe tournée vers le dehors. */
function merlonPlaces(look: StoneLook, radius: number): [number, number, number][] {
  const crownRadius = radius - MERLON_INSET,
    spacing = look.merlon.length + look.merlon.gap;
  if (look.towerShape === 'round') {
    const count = Math.round((TAU * crownRadius) / spacing);
    return Array.from({ length: count }, (_, i) => {
      const angle = ((i + 0.5) / count) * TAU;
      return [...polarPoint(angle, crownRadius), angle - Math.PI / 2] as [number, number, number];
    });
  }
  const corners = towerOutline(look.towerShape, crownRadius);
  return corners.flatMap((corner, side) => {
    const next = corners[(side + 1) % corners.length],
      [dx, dy] = [next[0] - corner[0], next[1] - corner[1]],
      count = Math.max(1, Math.round(Math.hypot(dx, dy) / spacing));
    return Array.from({ length: count }, (_, i): [number, number, number] => {
      const share = (i + 0.5) / count;
      return [corner[0] + dx * share, corner[1] + dy * share, Math.atan2(dy, dx) + Math.PI];
    });
  });
}
