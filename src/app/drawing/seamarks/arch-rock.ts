/**
 * arch-rock
 * Le rocher percé des arches : une paroi à arêtes, une ou plusieurs ouvertures par où l'on voit la mer, et l'épaisseur
 * de la roche à l'ombre sur leur bord droit et leur plafond.
 */
import { smoothCurve } from '../sea-waves/wave-brush.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { drawTuft } from '../settlements/buildings/greenery.js';
import { boundsOf } from '../ships/ship-pen.js';
import { interpolate, type Point, type PointList, readPoints } from '../ships/ship-surfaces.js';
import { drawCracks, drawRidgeLine, drawRidgePlanes, footOf, ROCK_COLOR, roughen } from '../wild-places/rocks.js';

/** Un rocher percé : contours écrits du pied gauche au pied droit, ouvertures rangées de gauche à droite. */
export interface ArchRock {
  outline: PointList;
  openings: PointList[];
  ridges: PointList[];
  /** Lits de la roche, de gauche à droite. */
  strata?: PointList[];
  color?: string;
}

/** Épaisseur de roche visible dans une ouverture, en part de sa largeur et de sa hauteur. */
const SIDE_THICKNESS = 0.2;
const CEILING_THICKNESS = 0.12;
/** Ombre de cette épaisseur. */
const THICKNESS_SHADE = 1.5;

/** Dessine un rocher percé ; la mer se voit par ses ouvertures. */
export function drawArchRock(pen: SettlementPen, rock: ArchRock) {
  const { outline, ridges, strata = [], color = ROCK_COLOR } = rock,
    silhouette = roughen(pen, readPoints(outline)),
    openings = rock.openings.map((opening) => roughen(pen, readPoints(opening)));
  for (const opening of openings) drawThickness(pen, opening, color);
  pen.face(pierce(pen, silhouette, openings), color, {
    shadeStart: 0.4,
    shade: 0.8,
    drawTexture: () => {
      for (const ridge of ridges) drawRidgePlanes(pen, readPoints(ridge));
      drawCracks(pen, silhouette);
      for (const layer of strata) pen.line(layer, 0.7, 0.6, 5);
    },
  });
  for (const ridge of ridges) drawRidgeLine(pen, readPoints(ridge));
  pen.line(silhouette, 1.5, 1, 1);
  for (const opening of openings) pen.line(opening, 1.4, 1, 1);
}

/** Contour fermé du rocher : la silhouette, puis retour par le pied en faisant le tour de chaque ouverture. */
function pierce(pen: SettlementPen, silhouette: Point[], openings: Point[][]): Point[] {
  const path = [...silhouette];
  for (const opening of [...openings].reverse()) {
    path.push(...footOf(pen, [opening[opening.length - 1], path[path.length - 1]]), ...[...opening].reverse());
  }
  return [...path, ...footOf(pen, [silhouette[0], path[path.length - 1]])];
}

/** Le dedans de l'ouverture : plafond et flanc droit, à l'ombre, avec quelques hachures. */
function drawThickness(pen: SettlementPen, opening: Point[], color: string) {
  const { left, right, top, bottom } = boundsOf(opening),
    inner = opening.map(
      ([x, y]): Point => [interpolate(left, x, 1 - SIDE_THICKNESS), interpolate(bottom, y, 1 - CEILING_THICKNESS)],
    ),
    band = [...opening, ...[...inner].reverse()];
  pen.fill(band, pen.color(color));
  pen.fill(band, pen.shadeColor(THICKNESS_SHADE));
  pen.clipTo(band, () => {
    for (let i = 0; i < 9; i++) {
      const y = interpolate(top, bottom, (i + pen.random()) / 9);
      pen.line(
        [
          [right, y],
          [interpolate(right, left, 0.12), y + 1.2],
          [interpolate(right, left, 0.24), y + 0.4],
        ],
        0.55,
        0.6,
        3,
      );
    }
  });
  pen.line(inner, 0.95, 0.95, 1);
}

/** Herbe qui coiffe un rocher et retombe sur la paroi ; `tufts` donne la place des touffes. */
export function drawGrassCap(pen: SettlementPen, outline: string, tufts: string) {
  const cap = smoothCurve(readPoints(outline), 4);
  pen.face(cap, SETTLEMENT_COLORS.grass, { shade: 0.8 });
  pen.line(cap, 0.95, 1, 1);
  for (const [x, y] of readPoints(tufts)) drawTuft(pen, x, y);
}
