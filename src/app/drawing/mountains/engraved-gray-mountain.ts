/**
 * engraved-gray-mountain
 * Montagne du style Brigandine (noir et blanc gravé), dessinée sur une des silhouettes fixes, en couches :
 * massif gris clair, versant à l'ombre gris foncé hachuré, facettes des sommets secondaires,
 * contreforts du versant éclairé, contour à la plume effilé, rehauts blancs sur la crête éclairée.
 */
import { taperedStroke } from '../sea-waves/wave-brush.js';
import { MountainOutline, Point, secondaryFacet, traceMassif, traceShadowSide } from './mountain-silhouettes.js';
import { taper } from './watercolor-mountain.js';

/** Gris de la roche et de la neige : clair, ombre, hachures. */
interface GrayTones {
  light: string;
  shadow: string;
  hatch: string;
  highlight: string;
}

const ROCK_GRAYS: GrayTones = {
  light: '#cfcfcb',
  shadow: '#6b6b68',
  hatch: 'rgba(20,20,20,.55)',
  highlight: 'rgba(250,250,248,.8)',
};
const SNOW_GRAYS: GrayTones = { light: '#f2f2f0', shadow: '#b4b4b0', hatch: 'rgba(20,20,20,.3)', highlight: '#ffffff' };

const INK = '#1c1c1c';
/** Écart entre deux hachures du versant à l'ombre. */
const HATCH_GAP = 1.15;
/** Épaisseur du contour au sommet, et du pied du massif. */
const CREST_WIDTH = 1.1;
const FOOT_WIDTH = 0.45;

/** Dessine une montagne gravée en gris sur la silhouette `outline`. */
export function drawEngravedGrayMountain(c: CanvasRenderingContext2D, outline: MountainOutline, snowy: boolean) {
  const tones = snowy ? SNOW_GRAYS : ROCK_GRAYS;
  c.fillStyle = tones.light;
  c.beginPath();
  traceMassif(c, outline);
  c.fill();
  c.fillStyle = tones.shadow;
  c.beginPath();
  traceShadowSide(c, outline);
  c.fill();
  for (const index of outline.summitIndices) {
    c.beginPath();
    for (const [x, y] of secondaryFacet(outline, index)) c.lineTo(x, y);
    c.fill();
  }
  hatchShadowSide(c, outline, tones);
  drawSpurs(c, outline);
  inkOutline(c, outline);
  drawCrestHighlights(c, outline, tones);
}

/** Hachures obliques serrées dans le versant à l'ombre, qui suivent la pente. */
function hatchShadowSide(c: CanvasRenderingContext2D, outline: MountainOutline, tones: GrayTones) {
  const { spine, points, base, height, halfWidth } = outline,
    left = spine[0][0] - halfWidth * 0.3,
    right = points[points.length - 1][0];
  c.save();
  c.beginPath();
  traceShadowSide(c, outline);
  c.clip();
  c.strokeStyle = tones.hatch;
  c.lineWidth = 0.35;
  c.beginPath();
  for (let x = left; x <= right + halfWidth * 0.3; x += HATCH_GAP) {
    c.moveTo(x, base - height * 1.05);
    c.quadraticCurveTo(x + halfWidth * 0.08, base - height * 0.5, x + halfWidth * 0.28, base + 1);
  }
  c.stroke();
  c.restore();
}

/** Contreforts : sous chaque creux et sommet du versant éclairé, un trait qui descend en s'effilant. */
function drawSpurs(c: CanvasRenderingContext2D, outline: MountainOutline) {
  const { points, peakIndex, base, halfWidth } = outline;
  const starts = [...outline.valleyIndices, ...outline.summitIndices].filter((i) => i < peakIndex);
  for (const index of starts) {
    const [x, y] = points[index],
      depth = (base - y) * 0.5;
    if (depth < 2) continue;
    const spur: Point[] = [
      [x, y + 0.4],
      [x + halfWidth * 0.03, y + depth * 0.55],
      [x + halfWidth * 0.1, y + depth],
    ];
    taperedStroke(c, spur, (t) => 0.55 * (1 - t), INK, 6);
  }
  taperedStroke(c, outline.spine.slice(0, 3), (t) => 0.7 * (1 - t * 0.7), INK, 6);
}

/** Contour : crête effilée et franche, pied fin. */
function inkOutline(c: CanvasRenderingContext2D, outline: MountainOutline) {
  const { points, peakIndex, centerX, base } = outline;
  c.strokeStyle = INK;
  c.lineWidth = FOOT_WIDTH;
  c.beginPath();
  c.moveTo(points[points.length - 1][0], base);
  c.quadraticCurveTo(centerX, base + 0.6, points[0][0], base);
  c.stroke();
  const peakPosition = peakIndex / (points.length - 1);
  taperedStroke(c, points, (t) => CREST_WIDTH * taper(t, peakPosition), INK, 4);
}

/** Rehauts blancs juste sous la crête éclairée, sur les pentes qui montent vers le sommet. */
function drawCrestHighlights(c: CanvasRenderingContext2D, outline: MountainOutline, tones: GrayTones) {
  const { points, peakIndex } = outline;
  for (let i = 1; i < peakIndex; i++) {
    const [x0, y0] = points[i],
      [x1, y1] = points[i + 1];
    if (y1 > y0) continue;
    const highlight: Point[] = [
      [x0 + 0.6, y0 + 1],
      [x1 + 0.4, y1 + 1.2],
    ];
    taperedStroke(c, highlight, (t) => 0.6 * Math.sin(Math.PI * t), tones.highlight, 4);
  }
}
