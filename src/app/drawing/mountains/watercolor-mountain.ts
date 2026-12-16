/**
 * watercolor-mountain
 * Montagne du style aquarelle, dessinée sur une des silhouettes fixes, en couches :
 * ombre portée au pied, lavis du massif, versant à l'ombre et facettes des sommets secondaires,
 * ravines et hachures, neige dessinée (voir watercolor-snow), crête à la plume effilée, rehauts clairs.
 * Les pics enneigés sont de roche plus froide sous un manteau de neige ; les grands pics de roche ont une calotte.
 */
import { TAU } from '../../core/constants.js';
import { taperedStroke } from '../sea-waves/wave-brush.js';
import { MountainOutline, Point, secondaryFacet, traceMassif, traceShadowSide } from './mountain-silhouettes.js';
import { paintSnowMantle } from './watercolor-snow.js';

/** Tons de la roche et de la neige : rehaut, lavis clair, lavis du pied, ombre, ombre du pied, trait. */
interface WashTones {
  highlight: string;
  top: string;
  foot: string;
  shadowTop: string;
  shadowFoot: string;
  ravine: string;
  hatch: string;
}

const ROCK_TONES: WashTones = {
  highlight: 'rgba(255,250,236,.75)',
  top: '#f1e7d0',
  foot: '#d6c4a0',
  shadowTop: '#a89275',
  shadowFoot: '#bfa985',
  ravine: 'rgba(118,96,70,.55)',
  hatch: 'rgba(70,52,36,.3)',
};

/** Roche des pics enneigés, plus froide et plus grise : elle se voit sous la neige. */
export const HIGH_ROCK_TONES: WashTones = {
  highlight: 'rgba(255,255,255,.9)',
  top: '#e2dccf',
  foot: '#c4b69c',
  shadowTop: '#988b7a',
  shadowFoot: '#b0a28c',
  ravine: 'rgba(104,88,70,.55)',
  hatch: 'rgba(64,50,38,.32)',
};

/** Encre de la crête : celle des icônes aquarelle, un peu plus franche. */
const CREST_INK = 'rgba(72,48,32,.78)';
/** Au-dessus de cette hauteur, un pic de roche porte une calotte de neige. */
export const SNOW_CAP_MIN_HEIGHT = 15;
/** Limite de la neige, en part de la hauteur sous le sommet : calotte des grands pics, manteau des pics enneigés. */
export const SNOW_CAP_DEPTH = 0.3;
export const SNOW_MANTLE_DEPTH = 0.52;
/** Écart entre deux hachures du versant à l'ombre, en unités de décor. */
const HATCH_GAP = 1.6;
/** Longueur des hachures successives, en part de la hauteur sous le sommet : elles ne vont pas toutes au pied. */
const HATCH_LENGTHS = [0.9, 0.55, 0.75, 0.45, 0.65];
/** Épaisseur de la crête au milieu, et de l'arête d'ombre. */
const CREST_WIDTH = 1.05;
const SPINE_WIDTH = 0.6;

/** Dessine une montagne aquarelle sur la silhouette `outline`. */
export function drawWatercolorMountain(c: CanvasRenderingContext2D, outline: MountainOutline, snowy: boolean) {
  const tones = snowy ? HIGH_ROCK_TONES : ROCK_TONES;
  drawFootShadow(c, outline);
  washMassif(c, outline, tones);
  drawRavines(c, outline, tones);
  hatchShadowSide(c, outline, tones);
  if (snowy) paintSnowMantle(c, outline, SNOW_MANTLE_DEPTH);
  else if (outline.height > SNOW_CAP_MIN_HEIGHT) paintSnowMantle(c, outline, SNOW_CAP_DEPTH);
  inkCrest(c, outline);
  drawHighlights(c, outline, tones);
}

/** Ombre douce au pied, décalée à droite (la lumière vient de la gauche). */
function drawFootShadow(c: CanvasRenderingContext2D, outline: MountainOutline) {
  const { centerX, base, halfWidth } = outline;
  c.fillStyle = 'rgba(92,72,52,.16)';
  c.beginPath();
  c.ellipse(centerX + halfWidth * 0.22, base - 0.4, halfWidth * 1.08, Math.max(1.2, halfWidth * 0.2), 0, 0, TAU);
  c.fill();
}

/** Lavis du massif en dégradé vertical, puis versant à l'ombre et facettes des sommets secondaires. */
function washMassif(c: CanvasRenderingContext2D, outline: MountainOutline, tones: WashTones) {
  const { base, height, centerX, halfWidth, spine } = outline;
  let gradient = c.createLinearGradient(0, base - height, 0, base);
  gradient.addColorStop(0, tones.top);
  gradient.addColorStop(1, tones.foot);
  c.fillStyle = gradient;
  c.beginPath();
  traceMassif(c, outline, 1.4);
  c.fill();
  gradient = c.createLinearGradient(spine[0][0], 0, centerX + halfWidth, 0);
  gradient.addColorStop(0, tones.shadowTop);
  gradient.addColorStop(1, tones.shadowFoot);
  c.fillStyle = gradient;
  c.beginPath();
  traceShadowSide(c, outline);
  c.fill();
  c.globalAlpha = 0.7;
  c.fillStyle = tones.shadowTop;
  for (const index of outline.summitIndices) {
    c.beginPath();
    for (const [x, y] of secondaryFacet(outline, index)) c.lineTo(x, y);
    c.fill();
  }
  c.globalAlpha = 1;
}

/** Ravines du versant éclairé : un trait courbe sous chaque creux et sous les sommets de gauche. */
function drawRavines(c: CanvasRenderingContext2D, outline: MountainOutline, tones: WashTones) {
  const { points, peakIndex, base, halfWidth } = outline;
  const starts = [...outline.valleyIndices, ...outline.summitIndices].filter((i) => i < peakIndex);
  starts.push(peakIndex);
  for (const index of starts) {
    const [x, y] = points[index],
      depth = (base - y) * (index === peakIndex ? 0.55 : 0.45);
    if (depth < 2) continue;
    const ravine: Point[] = [
      [x - 0.3, y + 0.8],
      [x - halfWidth * 0.05, y + depth * 0.5],
      [x - halfWidth * 0.12, y + depth],
    ];
    taperedStroke(c, ravine, (t) => 0.75 * Math.sin(Math.PI * Math.min(1, t * 1.2 + 0.1)), tones.ravine, 6);
  }
}

/** Hachures du versant à l'ombre, parallèles à la pente, plus serrées près de l'arête. */
function hatchShadowSide(c: CanvasRenderingContext2D, outline: MountainOutline, tones: WashTones) {
  const { spine, points, peakIndex, base, halfWidth } = outline;
  const left = spine[0][0],
    right = points[points.length - 1][0],
    peakY = points[peakIndex][1],
    count = Math.max(3, Math.round((right - left) / HATCH_GAP));
  c.save();
  c.beginPath();
  traceShadowSide(c, outline);
  c.clip();
  c.strokeStyle = tones.hatch;
  c.lineCap = 'round';
  for (let k = 0; k <= count; k++) {
    // puissance de t : les hachures se serrent du côté de l'arête, au plus sombre
    const t = (k / count) ** 1.4,
      x = left + (right - left) * t,
      end = peakY + (base - peakY) * HATCH_LENGTHS[k % HATCH_LENGTHS.length];
    c.lineWidth = 0.45 - t * 0.2;
    c.beginPath();
    c.moveTo(x - halfWidth * 0.04, peakY - 1);
    c.quadraticCurveTo(x + halfWidth * 0.03, (peakY + end) / 2, x + halfWidth * 0.12, end);
    c.stroke();
  }
  c.restore();
}

/** Crête à la plume, épaisse au milieu et fine aux pieds, et arête d'ombre plus légère. */
function inkCrest(c: CanvasRenderingContext2D, outline: MountainOutline) {
  const pointCount = outline.points.length - 1;
  const peakPosition = outline.peakIndex / pointCount;
  taperedStroke(c, outline.points, (t) => CREST_WIDTH * taper(t, peakPosition), CREST_INK, 4);
  taperedStroke(c, outline.spine.slice(0, 3), (t) => SPINE_WIDTH * (1 - t * 0.8), CREST_INK, 6);
}

/** Largeur relative d'un trait effilé : 1 près du sommet, presque 0 aux deux bouts. */
export function taper(t: number, peakPosition: number) {
  const distance = t < peakPosition ? (peakPosition - t) / peakPosition : (t - peakPosition) / (1 - peakPosition);
  return 0.25 + 0.75 * Math.cos((Math.min(1, distance) * Math.PI) / 2);
}

/** Rehauts : touches claires le long de la crête, côté éclairé, juste sous le trait. */
function drawHighlights(c: CanvasRenderingContext2D, outline: MountainOutline, tones: WashTones) {
  const { points, peakIndex } = outline;
  for (let i = 1; i < peakIndex; i++) {
    const [x0, y0] = points[i],
      [x1, y1] = points[i + 1];
    if (y1 > y0) continue;
    const highlight: Point[] = [
      [x0 + 0.5, y0 + 0.9],
      [(x0 + x1) / 2 + 0.6, (y0 + y1) / 2 + 1],
      [x1 + 0.3, y1 + 1.2],
    ];
    taperedStroke(c, highlight, (t) => 0.7 * Math.sin(Math.PI * t), tones.highlight, 4);
  }
}
