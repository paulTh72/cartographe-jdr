/**
 * trail-halts
 * Les signes d'une étape du groupe : feu de camp, croix, tente, épingle et cairn.
 */
import { TAU } from '../../core/constants.js';
import { drawRidgeTent } from '../border-posts/pieces/camp-pieces.js';
import { penStroke } from '../sea-crossings/crossing-marks.js';
import { type Point, smoothCurve } from '../sea-waves/wave-brush.js';
import { SETTLEMENT_COLORS } from '../settlements/tools/settlement-colors.js';
import { pointsAround } from '../ships/ship-surfaces.js';
import { drawFlame } from '../wild-places/camp-props.js';
import { drawBoulder } from '../wild-places/rocks.js';
import type { TrailDrawing } from './trail-marks.js';

/** Feu de camp : bûches croisées, flamme et cercle de pierres. */
export function drawCampfireHalt({ pen }: TrailDrawing, place: Point) {
  pen.drawAt(...place, 0.42, () => {
    for (const side of [-1, 1]) pen.post([-side * 6.4, 4.4], [side * 5.4, -0.6], 3.6, 2, SETTLEMENT_COLORS.wood);
    drawFlame(pen, 0, 2, 12.5);
    for (const [x, y] of [
      [-6.8, 4],
      [-3.4, 6.2],
      [0.8, 6.8],
      [4.6, 5.8],
      [7.4, 3.6],
    ])
      drawBoulder(pen, x, y, 2.4);
  });
}

/** Croix à la plume. */
export function drawCrossHalt({ c, tones }: TrailDrawing, [x, y]: Point) {
  const strokes = ['-3.2,-3 -0.4,0.2 3.4,3', '3,-3.3 0.2,-0.2 -3.4,3.2'].map((points) => pointsAround([x, y], points));
  for (const stroke of strokes) penStroke(c, stroke, 3.6, tones.veil, 0.4);
  for (const stroke of strokes) penStroke(c, stroke, 2, tones.ink, 0.35);
  penStroke(c, pointsAround([x, y], '0.4,0.9 1.8,2.2 3,2.9'), 0.6, tones.shade);
  penStroke(c, pointsAround([x, y], '-2.6,-2.7 -1.4,-1.5 -0.6,-0.7'), 0.45, tones.light);
  penStroke(c, pointsAround([x, y], '2.4,-3 1.4,-1.9 0.6,-1'), 0.45, tones.light);
  penStroke(c, pointsAround([x, y], '-3.8,2.4 -3.2,1.9 -2.6,1.2'), 0.35, tones.ink);
}

/** Petite tente. */
export function drawTentHalt({ pen, tones }: TrailDrawing, place: Point) {
  pen.drawAt(...place, 0.4, () => drawRidgeTent(pen, { x: -13, y: 7, width: 14, height: 16 }, tones.light, false));
}

/** Épingle à tête ronde plantée dans la carte. */
export function drawPinHalt({ c, tones }: TrailDrawing, [x, y]: Point) {
  penStroke(c, pointsAround([x, y], '0,0 3,-0.6 6,-1.8'), 1.4, 'rgba(40,28,18,.3)');
  penStroke(c, pointsAround([x, y], '0,0.4 0.7,-3 1.5,-6'), 1.1, tones.darkWood, 0.4);
  penStroke(c, pointsAround([x, y], '0.1,-0.4 0.65,-3 1.35,-5.6'), 0.4, '#e9e6dc', 0.4);
  const disc = (dx: number, dy: number, radius: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x + 1.8 + dx, y - 7.6 + dy, radius, 0, TAU);
    c.fill();
  };
  disc(0, 0, 3.05, tones.shade);
  disc(-0.15, -0.15, 2.6, tones.ink);
  c.save();
  c.globalAlpha = 0.55;
  disc(-0.7, -0.7, 1.4, tones.light);
  c.restore();
  penStroke(c, pointsAround([x + 1.8, y - 7.6], '-1.9,0 -1.4,-1.3 -0.2,-1.95'), 0.45, tones.veil);
}

/** Pierres du cairn, de bas en haut : milieu du pied, demi-largeur et hauteur. */
const CAIRN_STONES = [
  [-0.5, 6, 9.4, 5],
  [0.8, 1.6, 7.2, 4.4],
  [-0.4, -2.4, 5.4, 3.8],
  [0.5, -5.8, 3.4, 3.2],
];

/** Cairn : pierres plates empilées de la plus large à la plus petite. */
export function drawCairnHalt({ pen }: TrailDrawing, place: Point) {
  pen.drawAt(...place, 0.42, () => {
    for (const [x, y, half, height] of CAIRN_STONES) {
      const corners: Point[] = [
          [x - half, y - height * 0.3],
          [x - half * 0.7, y - height],
          [x + half * 0.55, y - height * 1.05],
          [x + half, y - height * 0.45],
          [x + half * 0.75, y + 0.2],
          [x - half * 0.7, y + 0.3],
        ],
        stone = smoothCurve([...corners, corners[0]], 4);
      pen.face(stone, SETTLEMENT_COLORS.stone, { shade: 0.8 });
      pen.line(stone, 1.1, 1, 1);
      pen.line(
        [
          [x - half * 0.3, y - height * 0.8],
          [x - half * 0.1, y - height * 0.45],
          [x - half * 0.25, y - height * 0.15],
        ],
        0.5,
        0.7,
      );
    }
  });
}
