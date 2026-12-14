/**
 * painted-mountain
 * Montagne du style « DnD · peint », dessinée sur une des silhouettes fixes, en touches pleines :
 * ombre portée, versant éclairé en dégradé rose-ocre, versant à l'ombre brun-rouge, facettes des
 * sommets secondaires, ravines claires côté soleil et sombres côté ombre, liseré brun sur la crête.
 */
import { TAU } from '../../core/constants.js';
import { taperedStroke } from '../sea-waves/wave-brush.js';
import { MountainOutline, Point, secondaryFacet, traceMassif, traceShadowSide } from './mountain-silhouettes.js';
import { taper } from './watercolor-mountain.js';

/** Tons peints de la roche et de la neige. */
interface PaintTones {
  litTop: string;
  litMiddle: string;
  litFoot: string;
  shadowTop: string;
  shadowFoot: string;
  sunStreak: string;
  shadowStreak: string;
}

const ROCK_PAINT: PaintTones = {
  litTop: '#ecc39a',
  litMiddle: '#c98658',
  litFoot: '#a5603a',
  shadowTop: '#7a3a24',
  shadowFoot: '#5a2818',
  sunStreak: 'rgba(255,225,190,.6)',
  shadowStreak: 'rgba(50,20,10,.45)',
};

const SNOW_PAINT: PaintTones = {
  litTop: '#ffffff',
  litMiddle: '#e6eaf0',
  litFoot: '#c9b7a6',
  shadowTop: '#b9c1cc',
  shadowFoot: '#8f8a8a',
  sunStreak: 'rgba(255,255,255,.75)',
  shadowStreak: 'rgba(60,50,60,.35)',
};

/** Liseré de la crête : brun, discret, il ne fait pas un contour noir. */
const CREST_LINE = 'rgba(60,25,10,.55)';
const CREST_WIDTH = 0.8;
/** Le bas d'une montagne enneigée reste rocheux : la neige s'arrête en franges vers cette part de la hauteur. */
const SNOW_LINE_LOW = 0.32;
const SNOW_LINE_HIGH = 0.42;
/** Nombre de franges de la limite des neiges. */
const SNOW_LINE_TEETH = 6;
/** Nombre de ravines sombres sur le versant à l'ombre. */
const SHADOW_STREAKS = 3;

/** Dessine une montagne peinte sur la silhouette `outline`. */
export function drawPaintedMountain(c: CanvasRenderingContext2D, outline: MountainOutline, snowy: boolean) {
  const tones = snowy ? SNOW_PAINT : ROCK_PAINT;
  const { centerX, base, halfWidth } = outline;
  c.fillStyle = 'rgba(70,35,15,.22)';
  c.beginPath();
  c.ellipse(centerX + halfWidth * 0.25, base, halfWidth * 1.05, halfWidth * 0.22, 0, 0, TAU);
  c.fill();
  paintSides(c, outline, tones);
  paintStreaks(c, outline, tones);
  if (snowy) paintRockBelowSnow(c, outline);
  const peakPosition = outline.peakIndex / (outline.points.length - 1);
  taperedStroke(c, outline.points, (t) => CREST_WIDTH * taper(t, peakPosition), CREST_LINE, 4);
}

/** Versant éclairé en dégradé sur tout le massif, puis versant à l'ombre et facettes par-dessus. */
function paintSides(c: CanvasRenderingContext2D, outline: MountainOutline, tones: PaintTones) {
  const { points, peakIndex, centerX, base, halfWidth } = outline,
    [peakX, peakY] = points[peakIndex];
  let gradient = c.createLinearGradient(peakX, peakY, centerX - halfWidth, base);
  gradient.addColorStop(0, tones.litTop);
  gradient.addColorStop(0.55, tones.litMiddle);
  gradient.addColorStop(1, tones.litFoot);
  c.fillStyle = gradient;
  c.beginPath();
  traceMassif(c, outline);
  c.fill();
  gradient = c.createLinearGradient(peakX, peakY, centerX + halfWidth, base);
  gradient.addColorStop(0, tones.shadowTop);
  gradient.addColorStop(1, tones.shadowFoot);
  c.fillStyle = gradient;
  c.beginPath();
  traceShadowSide(c, outline);
  c.fill();
  for (const index of outline.summitIndices) {
    c.beginPath();
    for (const [x, y] of secondaryFacet(outline, index)) c.lineTo(x, y);
    c.fill();
  }
}

/** Ravines : touches claires sous les creux du versant éclairé, touches sombres dans l'ombre. */
function paintStreaks(c: CanvasRenderingContext2D, outline: MountainOutline, tones: PaintTones) {
  const { points, peakIndex, spine, base, halfWidth } = outline;
  const sunStarts = [...outline.valleyIndices, ...outline.summitIndices].filter((i) => i < peakIndex);
  sunStarts.push(peakIndex);
  for (const index of sunStarts) {
    const [x, y] = points[index],
      depth = (base - y) * 0.5;
    if (depth < 2) continue;
    const streak: Point[] = [
      [x - 0.6, y + 1],
      [x - halfWidth * 0.06, y + depth * 0.5],
      [x - halfWidth * 0.1, y + depth],
    ];
    taperedStroke(c, streak, (t) => 0.9 * Math.sin(Math.PI * t), tones.sunStreak, 6);
  }
  const last = points[points.length - 1];
  for (let k = 1; k <= SHADOW_STREAKS; k++) {
    const t = k / (SHADOW_STREAKS + 1),
      x = spine[1][0] + (last[0] - spine[1][0]) * t * 0.8,
      y = spine[1][1] + (base - spine[1][1]) * t * 0.5;
    const streak: Point[] = [
      [x, y],
      [x + halfWidth * 0.04, y + (base - y) * 0.4],
      [x + halfWidth * 0.1, y + (base - y) * 0.75],
    ];
    taperedStroke(c, streak, (s) => 0.7 * Math.sin(Math.PI * s), tones.shadowStreak, 6);
  }
}

/** Roche au pied d'une montagne enneigée, sous une limite des neiges en dents. */
function paintRockBelowSnow(c: CanvasRenderingContext2D, outline: MountainOutline) {
  const { centerX, base, halfWidth, height } = outline;
  c.save();
  c.beginPath();
  traceMassif(c, outline);
  c.clip();
  c.fillStyle = 'rgba(150,90,60,.55)';
  c.beginPath();
  c.moveTo(centerX - halfWidth, base + 1);
  for (let k = 0; k <= SNOW_LINE_TEETH; k++) {
    const level = k % 2 ? SNOW_LINE_HIGH : SNOW_LINE_LOW;
    c.lineTo(centerX - halfWidth + (k * halfWidth * 2) / SNOW_LINE_TEETH, base - height * level);
  }
  c.lineTo(centerX + halfWidth, base + 1);
  c.closePath();
  c.fill();
  c.restore();
}
