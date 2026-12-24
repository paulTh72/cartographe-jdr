/**
 * seized-ship
 * Le navire que serre le kraken des « bêtes de carte marine » : mât et haubans, deux voiles gonflées, pavillon,
 * coque à sabords. Il penche, et garde ses couleurs quelle que soit celle du kraken.
 */
import { smoothCurve } from '../../../sea-waves/wave-brush.js';
import { closedOutline, fillOutline, pointPairs, swellingLine } from '../outline-brush.js';
import { INK, engraveShape } from './sea-chart-brush.js';

const SHIP_COLOR = '#ead5a2';
const PENNANT_COLOR = '#8a5a30';
/** Place du pied du mât, et inclinaison du navire (en radians). */
const SHIP_X = 25;
const SHIP_Y = 3;
const SHIP_TILT = 0.24;
const MAST = pointPairs([1, -3, 1.3, -22, 1, -41]);
const SHROUDS = [pointPairs([1, -39, -12, -7]), pointPairs([1, -39, 14, -8])];
/** Voiles : haut, bas, demi-largeur. */
const SAILS = [
  [-37, -25, 7],
  [-23, -9.5, 9.6],
];
const PENNANT = smoothCurve(pointPairs([1, -41, 5, -43.6, 9, -41.5, 14, -43.4, 9.4, -39.6, 5, -40.6, 1, -38.4]), 5);
const HULL = closedOutline([-16, -10, -13, -5, 9, -4.4, 14, -10.5, 19.5, -11, 16, 1, 9, 8, -8, 8, -14, 1]);
const PLANKS_Y = [-1.8, 1, 3.8];
const GUN_PORTS = 5;
const BOWSPRIT = pointPairs([18, -11, 28, -17]);

/** Le navire penché, à droite du kraken. */
export function engraveSeizedShip(c: CanvasRenderingContext2D) {
  c.save();
  c.translate(SHIP_X, SHIP_Y);
  c.rotate(SHIP_TILT);
  swellingLine(c, MAST, 1.3, INK, 0.6);
  for (const shroud of SHROUDS) swellingLine(c, shroud, 0.35, INK, 1);
  for (const [top, bottom, halfWidth] of SAILS) engraveSail(c, top, bottom, halfWidth);
  fillOutline(c, PENNANT, PENNANT_COLOR);
  engraveShape(c, HULL, SHIP_COLOR, { lineWidth: 1 });
  for (const y of PLANKS_Y)
    swellingLine(c, pointPairs([-13.6, y - 1, 0, y + 1, 15 - Math.max(0, y) * 0.8, y - 1.8]), 0.4, INK);
  c.fillStyle = INK;
  for (let port = 0; port < GUN_PORTS; port++) c.fillRect(-8 + port * 4.4, -1.2, 1.5, 1.4);
  swellingLine(c, BOWSPRIT, 1, INK, 0.4);
  c.restore();
}

/** Une voile gonflée sous sa vergue, avec trois plis. */
function engraveSail(c: CanvasRenderingContext2D, top: number, bottom: number, halfWidth: number) {
  const middle = (top + bottom) / 2,
    sail = pointPairs([
      -halfWidth + 1.5,
      top,
      1,
      top - 0.8,
      halfWidth,
      top,
      halfWidth + 3.4,
      middle,
      halfWidth + 0.6,
      bottom,
      1,
      bottom - 2,
      -halfWidth,
      bottom,
      -halfWidth + 2.6,
      middle,
      -halfWidth + 1.5,
      top,
    ]);
  engraveShape(c, smoothCurve(sail, 5), SHIP_COLOR, { lineWidth: 0.65, shade: 0.2, hatchGap: 1 });
  swellingLine(c, pointPairs([-halfWidth - 1, top - 0.3, halfWidth + 2, top - 0.3]), 0.95, INK, 0.5);
  for (const fold of [-0.45, -0.05, 0.4]) {
    const x = fold * halfWidth;
    swellingLine(c, pointPairs([x, top + 1, x + 2.6, middle, x, bottom - 1.6]), 0.32, INK);
  }
}
