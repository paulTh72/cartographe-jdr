/**
 * gem
 * Pierre taillée à facettes, sertie sur les écus et les coiffes.
 */
import { type HeraldryBrush } from './heraldry-brush.js';
import { toned } from './heraldry-colors.js';
import { type Point } from './heraldry-shapes.js';

/** Dessine une pierre à six pans. */
export function drawGem(brush: HeraldryBrush, x: number, y: number, width: number, height: number, color: string) {
  const outline: Point[] = [
    [x, y - height],
    [x + width, y - height * 0.35],
    [x + width, y + height * 0.35],
    [x, y + height],
    [x - width, y + height * 0.35],
    [x - width, y - height * 0.35],
  ];
  brush.shape(outline, color, { outline: 1.1 });
  brush.flatFill(
    [
      [x, y - height],
      [x - width, y - height * 0.35],
      [x - width * 0.4, y - height * 0.1],
    ],
    toned(color, 0.55),
  );
  brush.line(
    [
      [x - width, y - height * 0.35],
      [x, y - height * 0.05],
      [x + width, y - height * 0.35],
    ],
    0.55,
    0.6,
  );
  brush.segment([x, y - height * 0.05], [x, y + height], 0.5, 0.5);
  brush.outline(outline, 0.8);
}
