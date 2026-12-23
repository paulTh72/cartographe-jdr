/**
 * surf
 * L'eau au pied d'une balise ou d'un rocher : ombre sur la mer, collerette d'écume et rides autour.
 */
import { drawWaterUnderShip } from '../ships/ship-water.js';
import { cssColor, rgbOf } from '../ships/ship-tones.js';
import type { SettlementPen } from '../settlements/tools/settlement-pen.js';
import { interpolate, type Point, pointsAround } from '../ships/ship-surfaces.js';
import { smoothCurve } from '../sea-waves/wave-brush.js';

/** Largeur moyenne d'un bourrelet d'écume, bourrelets au moins, et écart de leurs bouts (0 : tous pareils). */
const CURL_WIDTH = 6;
const MINIMUM_CURLS = 3;
const CURL_UNEVENNESS = 0.3;
/** Points le long d'un bourrelet. */
const CURL_STEPS = 6;
/** Avancée de l'écume vers nous : part de sa demi-largeur, et au plus. */
const SURF_DEPTH_SHARE = 0.2;
const MAX_SURF_DEPTH = 4.4;
/** L'écume déborde de cette distance de chaque côté du pied. */
const SURF_OVERHANG = 2.6;

/** Ombre et reflets sur la mer, entre `left` et `right`. À dessiner avant ce qui sort de l'eau. */
export function drawSeaShade(pen: SettlementPen, left: number, right: number) {
  drawWaterUnderShip(pen, left, right);
}

/** Écume au pied d'un rocher ou d'une balise, dont la ligne d'eau est à `y` : des bourrelets ronds, tous différents. */
export function drawSurf(pen: SettlementPen, left: number, right: number, y = 0) {
  const middle = (left + right) / 2,
    half = (right - left) / 2 + SURF_OVERHANG,
    depth = Math.min(MAX_SURF_DEPTH, half * SURF_DEPTH_SHARE),
    crests = surfCurls(pen, half, (roundness) => -0.5 - roundness * pen.random(0.8, 2.6)),
    fronts = surfCurls(pen, half, (roundness) => 0.6 + roundness * depth * pen.random(0.3, 0.6)),
    place = (points: Point[], sag: number) =>
      points.map(([x, dy]): Point => [middle + x, y + 0.6 + dy + sag * Math.sqrt(Math.max(0, 1 - (x / half) ** 2))]),
    crestLines = crests.map((curl) => place(curl, 0)),
    frontLines = fronts.map((curl) => place(curl, depth));
  pen.fill([...crestLines.flat(), ...frontLines.flat().reverse()], cssColor(rgbOf(pen.style.foam), 0.95));
  for (const curl of crestLines) pen.line(curl, 0.6, 0.75, 2);
  for (const curl of frontLines) if (pen.random() < 0.65) pen.line(curl, 0.5, 0.5, 2);
  drawRipplesAround(pen, middle, y, half, depth);
}

/** Bourrelets posés côte à côte de `-half` à `half` ; `heightOf` donne la bosse de chacun, plus forte au milieu. */
function surfCurls(pen: SettlementPen, half: number, heightOf: (roundness: number) => number): Point[][] {
  const count = Math.max(MINIMUM_CURLS, Math.round((half * 2) / CURL_WIDTH)),
    ends = Array.from({ length: count + 1 }, (_, i) => {
      const isInside = i > 0 && i < count;
      return -half + (half * 2 * (i + (isInside ? pen.random(-CURL_UNEVENNESS, CURL_UNEVENNESS) : 0))) / count;
    });
  return ends.slice(1).map((end, i) => {
    const start = ends[i],
      height = heightOf(Math.sqrt(Math.max(0.1, 1 - ((start + end) / 2 / half) ** 2)));
    return Array.from({ length: CURL_STEPS + 1 }, (_, step): Point => {
      const share = step / CURL_STEPS;
      return [interpolate(start, end, share), height * Math.sin(Math.PI * share)];
    });
  });
}

/** Rides claires et sombres autour de l'écume. */
function drawRipplesAround(pen: SettlementPen, x: number, y: number, half: number, depth: number) {
  for (const [side, drop, length] of [
    [-1.04, 1.8, 0.34],
    [-0.45, 2.6, 0.4],
    [0.3, 3.1, 0.46],
    [0.98, 2, 0.36],
  ]) {
    const from: Point = [x + side * half, y + depth * 0.7 + drop],
      ripple = pointsAround(from, '-1,0.1 -0.45,-0.12 0.1,0.05 0.6,-0.1 1,0.04', Math.max(3.2, half * length));
    pen.line(ripple, 0.55, 0.5, 5);
    pen.taperedLine(pointsAround([0, 0.9], ripple), 0.7, cssColor(rgbOf(pen.style.foam), 0.8), 0.1, 5);
  }
}

/** Mouette en vol, au loin. */
export function drawFlyingGull(pen: SettlementPen, x: number, y: number, size: number) {
  pen.line(pointsAround([x, y], '-1,-0.15 -0.55,-0.5 -0.12,0 0.35,-0.55 1,-0.35', size), 1.05, 1, 5);
}

/** Mouette posée, tournée vers la gauche, ses pattes en (x, y). */
export function drawPerchedGull(pen: SettlementPen, x: number, y: number, size: number) {
  const at = (points: string) => pointsAround([x, y], points, size),
    body = smoothCurve(
      at(
        '-1.15,-1.5 -0.95,-1.85 -0.6,-1.8 -0.45,-1.35 0.4,-1.05 1.3,-0.55 0.4,-0.35 -0.4,-0.45 -0.75,-0.95 -1.15,-1.5',
      ),
      5,
    );
  pen.segment([x - size * 0.1, y], [x - size * 0.1, y - size * 0.4], 0.6);
  pen.face(body, '#f6f2e6', { shade: 0.4 });
  pen.fill(smoothCurve(at('-0.2,-1.05 0.5,-0.95 1.3,-0.55 0.3,-0.6 -0.2,-1.05'), 5), pen.color('#8d949a'));
  pen.line(body, 0.7, 1, 1);
  pen.line(at('-1.1,-1.5 -1.55,-1.36'), 0.9, 1, 1);
}
