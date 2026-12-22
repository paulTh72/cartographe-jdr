/**
 * frond-painters
 * Les cinq manières de peindre une palme ou une fronde : folioles au pinceau (aquarelle), folioles à la plume
 * (DnD encre), lame dentelée cernée (Brigandine et palmier pirate), touches de peinture (DnD peint) et bord festonné
 * (fougère pirate).
 */
import { blendColors } from '../../../plazas/plaza-colors.js';
import type { Point } from '../../../sea-waves/wave-brush.js';
import { leafTone, type LeafTones, type TreePen } from '../tree-pen.js';
import {
  besideAxis,
  directionsAt,
  type FrondTeeth,
  frondWidthAt,
  leafletLine,
  type LeafletShape,
  scallopedOutline,
  toothedOutline,
} from './frond-shapes.js';

const BRUSHED_LEAFLET: LeafletShape = { middle: [0.45, 0.55], tip: [0.7, 1], drop: 0.25 };
const INK_LEAFLET: LeafletShape = { middle: [0.4, 0.6], tip: [0.8, 1], drop: 0.12 };
const VEIN_LEAFLET: LeafletShape = { middle: [0.5, 0.55], tip: [0.9, 1] };
const PAINTED_LEAFLET: LeafletShape = { middle: [0.5, 0.55], tip: [1, 1.1] };
/** Part des nervures oubliées dans une lame dentelée, pour casser la régularité. */
const MISSING_VEIN_CHANCE = 0.15;

/** Les deux côtés d'une nervure. */
const SIDES = [-1, 1];

/** Place d'un point de la nervure, de 0 au tronc à 1 au bout. */
const shareAt = (axis: Point[], index: number) => index / (axis.length - 1);

/** Trait de la nervure, du tronc jusqu'au point `last`. */
function strokeAxis(pen: TreePen, axis: Point[], last: number, width: number, color: string, ends: number) {
  pen.stroke([axis[0], axis[axis.length >> 1], axis[last]], width, color, ends);
}

/** Dégradé d'une palme : sombre au cœur de la couronne, clair au milieu (sauf à l'ombre), plus foncé au bout. */
function fillFrond(pen: TreePen, axis: Point[], tones: LeafTones, isShaded: boolean, middle: number) {
  pen.fillGradient(axis[0], axis[axis.length - 1], [
    [0, tones.dark],
    [middle, isShaded ? tones.mid : tones.light],
    [1, isShaded ? tones.dark : tones.mid],
  ]);
}

/** Aquarelle : folioles en coups de pinceau transparents ; `light` est la lumière de toute la palme. */
export function brushFrond(pen: TreePen, axis: Point[], width: number, tones: LeafTones, light: number) {
  strokeAxis(pen, axis, axis.length - 1, 1.7, leafTone(tones, light - 0.2), 0.3);
  pen.context.globalAlpha = 0.72;
  for (let i = 1; i < axis.length; i++)
    for (const side of SIDES) {
      const leafletWidth = width * frondWidthAt(shareAt(axis, i)) * (0.85 + pen.random() * 0.3),
        [root, [middleX, middleY], tip] = leafletLine(axis, i, side, leafletWidth, BRUSHED_LEAFLET),
        color = leafTone(tones, light + (pen.random() - 0.5) * 0.35);
      const widthAt = (t: number) => 2.7 * Math.sin(Math.PI * (0.12 + t * 0.85));
      pen.ribbon([root, [middleX, middleY + 0.6], tip], widthAt, color);
    }
  pen.context.globalAlpha = 1;
}

/** DnD encre : lame claire cernée, folioles tracées une par une. */
export function inkFrond(
  pen: TreePen,
  axis: Point[],
  width: number,
  tones: LeafTones,
  { ink, isShaded }: { ink: string; isShaded: boolean },
) {
  pen.traceOutline(toothedOutline(axis, width * 1.05, { count: 11, depth: 0.4 }, pen.random));
  pen.outlinePath(ink, 1.5);
  fillFrond(pen, axis, tones, isShaded, 0.35);
  strokeAxis(pen, axis, axis.length - 1, 2.1, ink, 0.35);
  for (let i = 2; i < axis.length; i += 2)
    for (const side of SIDES) {
      const leafletWidth = width * frondWidthAt(shareAt(axis, i)) * (0.9 + pen.random() * 0.3);
      pen.stroke(leafletLine(axis, i, side, leafletWidth, INK_LEAFLET), isShaded ? 1.35 : 1, ink, 0.2);
    }
}

/** Réglages d'une lame dentelée : ses dents, son contour, son ombre et la couleur des nervures du côté éclairé. */
export interface ToothedLook {
  teeth: FrondTeeth;
  outline: number;
  ink: string;
  isShaded: boolean;
  litVein?: string;
}

/** Brigandine et pirate : lame dentelée, cernée et dégradée, avec ses nervures. */
export function drawToothedFrond(pen: TreePen, axis: Point[], width: number, tones: LeafTones, look: ToothedLook) {
  const { teeth, outline, ink, isShaded, litVein = ink } = look;
  pen.traceOutline(toothedOutline(axis, width, teeth, pen.random));
  pen.outlinePath(ink, outline);
  fillFrond(pen, axis, tones, isShaded, 0.4);
  strokeAxis(pen, axis, axis.length - 2, 1.5, ink, 0.3);
  for (let i = 3; i < axis.length - 2; i += 2)
    for (const side of SIDES) {
      if (pen.random() < MISSING_VEIN_CHANCE) continue;
      const vein = leafletLine(axis, i, side, width * frondWidthAt(shareAt(axis, i)) * 0.62, VEIN_LEAFLET);
      pen.stroke(vein, 1.1, side > 0 ? ink : litVein);
    }
}

/** DnD peint : lame pleine cernée, une touche de peinture par foliole, plus claire sur le dessus. */
export function paintFrond(
  pen: TreePen,
  axis: Point[],
  width: number,
  tones: LeafTones,
  { ink, isShaded }: { ink: string; isShaded: boolean },
) {
  const context = pen.context;
  pen.traceOutline(toothedOutline(axis, width, { count: 7, depth: 0.38 }, pen.random));
  pen.outlinePath(ink, 2.8);
  context.fillStyle = leafTone(tones, isShaded ? 0.1 : 0.3);
  context.fill();
  context.save();
  context.clip();
  for (let i = 1; i < axis.length; i++)
    for (const side of [1, -1]) {
      const isTopSide = directionsAt(axis, i).across[1] * side < 0,
        light = (isTopSide ? 0.85 : 0.35) - (isShaded ? 0.25 : 0) + (pen.random() - 0.5) * 0.2,
        leaflet = leafletLine(axis, i, side, width * frondWidthAt(shareAt(axis, i)), PAINTED_LEAFLET);
      pen.stroke(leaflet, 2.7, leafTone(tones, light), 0.35);
    }
  context.restore();
  strokeAxis(pen, axis, axis.length - 2, 1.5, blendColors(tones.light, '#ffffff', 0.15), 0.3);
}

/** Pirate : fronde au bord festonné, avec de petites nervures. */
export function drawScallopedFrond(
  pen: TreePen,
  axis: Point[],
  width: number,
  tones: LeafTones,
  { ink, isShaded }: { ink: string; isShaded: boolean },
) {
  pen.traceOutline(scallopedOutline(axis, width));
  pen.outlinePath(ink, 2.1);
  fillFrond(pen, axis, tones, isShaded, 0.4);
  strokeAxis(pen, axis, axis.length - 1, 1.7, ink, 0.35);
  for (let i = 3; i < axis.length - 1; i += 2)
    for (const side of SIDES) {
      const reach = side * width * frondWidthAt(shareAt(axis, i)) * 0.8;
      pen.stroke([axis[i], besideAxis(axis, i, reach * 0.5, 1.4), besideAxis(axis, i, reach, 1.8)], 1.15, ink, 0.2);
    }
}
