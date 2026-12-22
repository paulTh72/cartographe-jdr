/**
 * sacred-shadows
 * Les ombres portées : celle de tout le bâtiment sur le sol, puis celle de chaque morceau sur ceux déjà dessinés
 * (un clocher assombrit le toit de la nef). Chaque ombre est remplie d'un coup : elle ne se superpose pas à elle-même.
 */
import type { HousePen, Point } from '../city-houses/house-pen.js';
import { cssColor } from '../ships/ship-tones.js';
import { outlinesOf } from './sacred-outlines.js';
import type { SacredPart } from './sacred-parts.js';

/** Écart entre deux copies du contour, le long de l'ombre. */
const COPY_STEP = 0.15;
/** Une aile est à la hauteur de la nef : elle ne lui fait pas d'ombre, mais elle en fait au sol. */
const WING_GROUND_RISE = 2.6;

/** Ombre de tout le bâtiment sur le sol. */
export function drawGroundShadow(pen: HousePen, parts: SacredPart[]) {
  const shadow = new Path2D();
  for (const part of parts) addShadow(shadow, pen.light, part, isWing(part) ? WING_GROUND_RISE : part.rise);
  fillShadow(pen, shadow);
}

/** Ombre d'un morceau sur ceux de dessous, dont `covered` réunit les contours. */
export function drawShadowOnParts(pen: HousePen, part: SacredPart, covered: Path2D) {
  if (!part.rise || isWing(part)) return;
  const shadow = new Path2D();
  addShadow(shadow, pen.light, part, part.rise);
  pen.context.save();
  pen.context.clip(covered, 'nonzero');
  fillShadow(pen, shadow);
  pen.context.restore();
}

/** Ajoute un contour à un tracé, toujours dans le même sens : deux contours qui se croisent ne se trouent pas. */
export function addOutline(path: Path2D, points: Point[]) {
  const doubleArea = points.reduce((sum, [x, y], i) => {
      const [nextX, nextY] = points[(i + 1) % points.length];
      return sum + x * nextY - nextX * y;
    }, 0),
    ordered = doubleArea < 0 ? [...points].reverse() : points;
  ordered.forEach(([x, y], i) => path[i ? 'lineTo' : 'moveTo'](x, y));
  path.closePath();
}

const isWing = (part: SacredPart): boolean => part.kind === 'roof' && part.start === 'valley';

function fillShadow({ context, look }: HousePen, shadow: Path2D) {
  context.fillStyle = cssColor(look.groundShadow, look.groundShadowAlpha);
  context.fill(shadow, 'nonzero');
}

/** Le contour étiré à l'opposé de la lumière ; une flèche finit en pointe. */
function addShadow(shadow: Path2D, light: Point, part: SacredPart, rise: number) {
  const tip = part.kind === 'spire' ? part.tip : part.kind === 'dome' ? part.radius / 2 : 0;
  if (!rise) return;
  for (const outline of outlinesOf(part)) {
    const centerX = outline.reduce((sum, [x]) => sum + x, 0) / outline.length,
      centerY = outline.reduce((sum, [, y]) => sum + y, 0) / outline.length;
    for (let reach = 0; reach < rise + tip; reach += COPY_STEP) {
      const size = reach <= rise ? 1 : 1 - (reach - rise) / tip;
      addOutline(
        shadow,
        outline.map(
          ([x, y]): Point => [
            centerX + (x - centerX) * size - light[0] * reach,
            centerY + (y - centerY) * size - light[1] * reach,
          ],
        ),
      );
    }
  }
}
