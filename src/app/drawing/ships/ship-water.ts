/**
 * ship-water
 * L'eau autour d'un navire : reflet sombre et vaguelettes derrière la coque, puis écume à la flottaison,
 * moustache à l'étrave et sillage à la poupe. Et la brume du vaisseau fantôme.
 */
import { TAU } from '../../core/constants.js';
import { smoothCurve } from '../sea-waves/wave-brush.js';
import type { ShipPen } from './ship-pen.js';
import { type Point, pointsAround } from './ship-surfaces.js';
import { cssColor, mixColors, rgbOf } from './ship-tones.js';

/** Reflet : aplati à cette hauteur, un peu plus large que la coque. */
const REFLECTION_FLATNESS = 0.13;
const REFLECTION_REACH = 1.2;
/** Une vaguelette pour cette part de la demi-longueur du navire. */
const RIPPLE_SPACING = 1.7;
/** Une crête d'écume tous les `CREST_SPACING` le long de la coque. */
const CREST_SPACING = 2.6;
/** Vagues ouvertes par l'étrave, puis sillage de la poupe : décalage x, y et longueur. */
const BOW_WAVES = [
  [-2, 0.6, 10],
  [-7, 3, 11],
  [-16, 5, 9],
];
const WAKE_WAVES = [
  [0, 0.9, 11],
  [4, 3.2, 10],
];

/** Reflet et vaguelettes sous la coque, de `sternX` à `bowX`. À dessiner avant le navire. */
export function drawWaterUnderShip(pen: ShipPen, sternX: number, bowX: number) {
  const { context, style } = pen,
    middle = (sternX + bowX) / 2,
    half = (bowX - sternX) / 2,
    water = rgbOf(style.water);
  context.save();
  context.translate(middle + 2, 1.5);
  context.scale(1, REFLECTION_FLATNESS);
  const reflection = context.createRadialGradient(0, 0, half * 0.3, 0, 0, half * 1.18);
  reflection.addColorStop(0, cssColor(water, 0.85));
  reflection.addColorStop(0.7, cssColor(water, 0.5));
  reflection.addColorStop(1, cssColor(water, 0));
  context.fillStyle = reflection;
  context.beginPath();
  context.arc(0, 0, half * REFLECTION_REACH, 0, TAU);
  context.fill();
  context.restore();
  const darkRipple = cssColor(mixColors(water, rgbOf(style.ink), style.mode === 'paint' ? 0.25 : 0.5), 0.6),
    lightRipple = cssColor(rgbOf(style.foam), 0.85);
  for (let i = 0; i < half / RIPPLE_SPACING; i++) {
    const y = 2 + 6 * pen.nextFixed() ** 1.4,
      x = middle + (pen.nextFixed() * 2 - 1) * half * (1 - y / 22),
      length = 2.5 + pen.nextFixed() * 7;
    const ripple: Point[] = [
      [x - length, y],
      [x - length / 3, y - 0.5],
      [x + length / 3, y + 0.4],
      [x + length, y - 0.1],
    ];
    pen.taperedLine(ripple, 0.5, i % 3 ? darkRipple : lightRipple, 0.05, 4);
  }
}

/** Écume le long de la flottaison. `bowWave` règle la hauteur de la vague d'étrave. */
export function drawFoam(pen: ShipPen, sternX: number, bowX: number, bowWave = 1) {
  const crestCount = Math.round((bowX - sternX) / CREST_SPACING),
    white = rgbOf(pen.style.foam),
    contour = pen.ink(pen.style.mode === 'paint' ? 0.3 : 0.6),
    { crest, foot } = foamEdges(pen, sternX, bowX, bowWave, crestCount);
  pen.fill(smoothCurve([...crest, ...foot, crest[0]], 5), cssColor(white, 0.95));
  drawBrokenContour(pen, smoothCurve(crest, 5), contour);
  for (let i = 0; i < crestCount * 0.6; i++) {
    const x = sternX + (bowX - sternX) * pen.nextFixed(),
      half = 1 + pen.nextFixed() * 1.6,
      startY = 1 + pen.nextFixed() * 0.5,
      middleY = 0.5 + pen.nextFixed() * 0.5;
    pen.inkLine(`${x - half},${startY} ${x},${middleY} ${x + half},1.1`, 0.24, 0.35, 4);
  }
  for (const [dx, y, length] of BOW_WAVES) {
    const start: Point = [bowX + 1 + dx, y],
      crestLine = `0,0 ${length * 0.4},-1.1 ${length * 0.8},-0.2 ${length},0.5`;
    pen.taperedLine(pointsAround(start, crestLine), 1.1 * (0.5 + bowWave / 2), cssColor(white, 0.95), 0.05);
    pen.taperedLine(pointsAround(start, `1,0.8 ${length * 0.5},-0.2 ${length},1.2`), 0.4, contour, 0.05);
  }
  for (const [dx, y, length] of WAKE_WAVES) {
    const wake = pointsAround([sternX + dx, y], `0,0 ${-length * 0.5},0.8 ${-length},-0.1`);
    pen.taperedLine(wake, 0.9, cssColor(white, 0.9), 0.05);
  }
}

/** Bord haut (crêtes, plus fortes à l'étrave) et bord bas de l'écume. */
function foamEdges(pen: ShipPen, sternX: number, bowX: number, bowWave: number, crestCount: number) {
  const crest: Point[] = [],
    foot: Point[] = [];
  for (let i = 0; i <= crestCount; i++) {
    const t = i / crestCount,
      x = sternX - 2 + (bowX - sternX + 5) * t,
      thickness = Math.min(1, 9 * t, 7 * (1 - t)),
      swell = Math.exp(-(((t - 0.93) / 0.06) ** 2)) * 3.4 * bowWave + Math.exp(-(((t - 0.05) / 0.06) ** 2)) * 0.8;
    crest.push([x, 0.5 - thickness * (0.35 + 1.1 * pen.nextFixed() ** 2) - swell]);
    foot.unshift([x, 0.7 + thickness * (0.1 + 0.9 * pen.nextFixed() ** 1.5)]);
  }
  return { crest, foot };
}

/** Contour de l'écume par morceaux inégaux, avec des trous. */
function drawBrokenContour(pen: ShipPen, curve: Point[], color: string) {
  let start = 0;
  while (start < curve.length - 8) {
    const length = 8 + Math.floor(pen.nextFixed() * 22);
    pen.taperedLine(curve.slice(start, start + length), 0.5, color, 0.1, 1);
    start += length + Math.floor(pen.nextFixed() * 9);
  }
}

/** Halo de brume ou de lueur ; `flatness` l'aplatit sur l'eau. */
export function drawMist(pen: ShipPen, [x, y]: Point, radius: number, alpha: number, flatness = 1) {
  const { context, style } = pen,
    color = style.mode === 'wash' || style.mode === 'paint' ? [196, 240, 216] : [255, 253, 244],
    halo = context.createRadialGradient(0, 0, 0, 0, 0, radius);
  halo.addColorStop(0, cssColor(color, alpha));
  halo.addColorStop(0.5, cssColor(color, alpha * 0.45));
  halo.addColorStop(1, cssColor(color, 0));
  context.save();
  context.translate(x, y);
  context.scale(1, flatness);
  context.fillStyle = halo;
  context.fillRect(-radius, -radius, 2 * radius, 2 * radius);
  context.restore();
}
