/**
 * sundial
 * Le grand cadran solaire : anneau de pierre, douze heures gravées dans l'ardoise, soleil au milieu, et l'aiguille
 * avec son ombre.
 */
import { TAU } from '../../core/constants.js';
import type { MaterialTones } from '../countryside/countryside-tones.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { goldTones, vividOrPlain } from './plaza-colors.js';
import { polarPoint, polygonShape } from './plaza-geometry.js';
import { PlazaPen } from './plaza-pen.js';

/** Un losange par heure, un petit trait par demi-heure ; quatre heures sont plus grandes et dorées. */
const HALF_HOURS = 24;
const HALF_HOURS_PER_MAIN_HOUR = 6;
const MAIN_HOUR_WIDTH = 1.5;
const HOUR_WIDTH = 0.8;
/** Rayons du soleil : un droit et long, un courbé et court, en alternance. */
const SUN_RAYS = 16;
const LONG_RAY = 9;
const SHORT_RAY = 6.6;
const SHORT_RAY_LEAN = 0.16;

/** Grand cadran solaire. */
export function drawSundial(pen: PlazaPen) {
  const { stone, hatch } = pen.tones,
    gold = goldTones(pen.tones),
    slate: MaterialTones = vividOrPlain(pen.tones, ['#b9c4c6', '#93a4a8', '#647579'], stone);
  pen.drum(0, 0, 19, stone, 0.55, 1.6);
  pen.radialJoints({ inner: 15.8, outer: 19, count: 28 });
  pen.drum(0, 0, 15.6, slate, 0.55);
  pen.drum(0, 0, 10.4, [stone[0], stone[0], stone[1]], 0.45);
  for (let i = 0; i < HALF_HOURS; i++) drawHourMark(pen, i, gold);
  for (let i = 0; i < SUN_RAYS; i++) drawSunRay(pen, i, gold);
  pen.drum(0, 0, 4.4, gold, 0.5);
  pen.ring(0, 0, 3.4, 0.24, hatch);
  drawNeedle(pen, gold);
}

/** Le repère d'une heure (losange) ou d'une demi-heure (trait). */
function drawHourMark(pen: PlazaPen, index: number, gold: MaterialTones) {
  const angle = (index * TAU) / HALF_HOURS,
    [x, y] = polarPoint(angle, 1);
  if (index % 2) {
    pen.line(polarPoint(angle, 13.6), polarPoint(angle, 15.2), 0.4);
    return;
  }
  const isMainHour = index % HALF_HOURS_PER_MAIN_HOUR === 0,
    half = isMainHour ? MAIN_HOUR_WIDTH : HOUR_WIDTH,
    diamond: Point[] = [
      polarPoint(angle, 10.9),
      [x * 13 - y * half, y * 13 + x * half],
      polarPoint(angle, 15.2),
      [x * 13 + y * half, y * 13 - x * half],
    ];
  pen.fillPolygon(diamond, isMainHour ? gold[1] : pen.tones.stone[0]);
  pen.outline(diamond, 0.32);
}

/** Un rayon du soleil gravé au milieu. */
function drawSunRay(pen: PlazaPen, index: number, gold: MaterialTones) {
  const angle = (index * TAU) / SUN_RAYS + 0.1,
    isShort = index % 2 === 1,
    left = polarPoint(angle - 0.2, 4),
    tip = polarPoint(angle + (isShort ? SHORT_RAY_LEAN : 0), isShort ? SHORT_RAY : LONG_RAY),
    right = polarPoint(angle + 0.2, 4);
  pen.fillPolygon([left, tip, right], isShort ? gold[0] : gold[1]);
  pen.line(left, tip, 0.32);
  pen.line(right, tip, 0.42);
}

/** L'aiguille dressée, et l'heure qu'elle marque de son ombre. */
function drawNeedle(pen: PlazaPen, gold: MaterialTones) {
  const foot: Point = [0, 0.9],
    left: Point = [-1.6, 1.1],
    tip: Point = [0.2, -10.6],
    right: Point = [1.3, 0.7];
  pen.fillPolygon(
    [
      [-1, 0.8],
      [1, -0.8],
      [13.6, 7.4],
    ],
    pen.tones.groundShadow,
  );
  pen.castShadow(polygonShape([left, tip, right]), 1.4);
  pen.fillPolygon([left, tip, foot], gold[0]);
  pen.fillPolygon([foot, tip, right], gold[2]);
  pen.outline([left, tip, right], 0.48);
  pen.line(foot, tip, 0.32);
}
