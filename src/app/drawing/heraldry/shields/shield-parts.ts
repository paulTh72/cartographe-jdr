/**
 * shield-parts
 * Pièces communes aux écus : pose du bord et du champ, rivets, planches, entailles et étoiles.
 */
import { TAU } from '../../../core/constants.js';
import { type HeraldryBrush, type ShapeLook } from '../tools/heraldry-brush.js';
import { toned } from '../tools/heraldry-colors.js';
import { insetOutline, moved, type Point, smoothPath } from '../tools/heraldry-shapes.js';
import { repeatAlong } from '../tools/trimmings.js';

/** Pose le signe ou l'emblème au milieu de l'écu : sa place et sa taille dépendent du modèle. */
export type PlaceSign = (x: number, y: number, scale: number) => void;
/** Peint la partition d'un champ. */
export type PaintDivision = (brush: HeraldryBrush, dye: string) => void;

/** Champ de l'écu, à la couleur du royaume. */
export function paintField(
  brush: HeraldryBrush,
  outline: Point[],
  color: string,
  drawInside: () => void,
  look: ShapeLook = {},
) {
  return brush.shape(outline, color, { shade: 0.6, hatches: 8, outline: 1.2, ...look, drawInside: drawInside });
}

/** Étoile à cinq branches. */
export function drawStar(brush: HeraldryBrush, x: number, y: number, radius: number, color: string) {
  return brush.shape(
    Array.from({ length: 10 }, (_, i) => {
      const angle = (i / 10) * TAU - TAU / 4,
        reach = i % 2 ? radius * 0.45 : radius;
      return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach];
    }),
    color,
    { outline: 0.7, isMatte: true },
  );
}

/** Rang de rivets le long d'un bord. */
export function drawRivets(
  brush: HeraldryBrush,
  outline: Point[],
  depth: number,
  gap: number,
  color: string,
  radius = 1.5,
) {
  return repeatAlong(outline, depth, gap, (x, y) => brush.bead(x, y, radius, color, 0.65));
}

/** Planches verticales, chacune dans sa teinte, avec ses veines. */
export function drawPlanks(
  brush: HeraldryBrush,
  left: number,
  right: number,
  count: number,
  color: string,
  top = -70,
  bottom = 70,
) {
  for (let i = 0; i < count; i++) {
    const plankLeft = left + ((right - left) * i) / count,
      plankRight = left + ((right - left) * (i + 1)) / count;
    brush.flatFill(
      [
        [plankLeft, top],
        [plankRight, top],
        [plankRight, bottom],
        [plankLeft, bottom],
      ],
      toned(color, brush.random(-0.13, 0.12)),
    );
    if (i)
      brush.line(
        [
          [plankLeft, top],
          [plankLeft + brush.random(-0.4, 0.4), 0],
          [plankLeft, bottom],
        ],
        1.1,
        0.9,
      );
    for (let vein = 0; vein < 3; vein++) {
      const x = plankLeft + (plankRight - plankLeft) * brush.random(0.2, 0.8),
        y = top + (bottom - top) * brush.random(0.12, 0.8),
        length = brush.random(7, 18);
      brush.line(smoothPath(`${x},${y} ${x + 0.8},${y + length / 2} ${x - 0.2},${y + length}`), 0.6, 0.5);
    }
  }
}

/** Entailles de combat : place, angle et longueur de chacune. */
export function drawNicks(brush: HeraldryBrush, nicks: number[][]) {
  for (const [x, y, angle, length] of nicks) {
    const nick = moved(smoothPath(`0,0 ${length / 2},.8 ${length},0`), x, y, 1, angle);
    brush.line(nick, 1.2, 0.8);
    brush.line(moved(nick, 0.5, 0.9), 0.7, 1, '#f6efdf');
  }
}

/** Pose un écu : bord, champ avec sa partition, puis bordure par-dessus. */
export function layShield(
  brush: HeraldryBrush,
  outer: Point[],
  frameColor: string,
  coat: string,
  paintDivision: PaintDivision,
  rimWidth = 6,
) {
  brush.shape(outer, frameColor, { outline: 2, isMatte: true });
  paintField(brush, insetOutline(outer, rimWidth), coat, () => paintDivision(brush, coat));
  brush.border(outer, 0, rimWidth, frameColor, 1.2, 2);
}
