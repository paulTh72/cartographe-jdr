/**
 * tundra-snow
 * Les amas de neige de la toundra : une congère basse et bosselée, ombrée en bleu à droite et dessous,
 * des hachures qui suivent sa pente, des brins secs qui la percent, parfois une pierre prise dedans.
 * Un amas fait environ 9 unités de large, pied en (x, y).
 */
import { VariantRandom, drawBlade, drawGroundShadow, randomBetween } from '../grass/grass-brush.js';
import { drawTaperedCurve } from './tundra-brush.js';
import { drawStone } from './tundra-stones.js';
import type { TundraTones } from './tundra-tones.js';

/** Points du dessus de la congère, et d'un trait du contour ou d'une hachure. */
const SNOW_OUTLINE_STEPS = 24;
const SNOW_STROKE_STEPS = 12;
/** Hachures sur la pente à l'ombre. */
const SNOW_HATCHES = 5;
/** Brins secs qui percent la neige. */
const BLADES_THROUGH_SNOW = 7;
/** Part des amas qui ont une pierre prise dans la neige. */
const STONE_IN_SNOW_SHARE = 0.5;
/** Morceaux du contour du dessus : début, fin (0 à 1) et épaisseur ; les trous laissent la lumière passer. */
const SNOW_TOP_STROKES = [
  [0.02, 0.22, 0.08],
  [0.3, 0.5, 0.1],
  [0.56, 0.98, 0.15],
];

/** La forme d'une congère : sa demi-largeur, le creux de son dessous, la hauteur de son dessus selon `along` (0 à 1). */
interface SnowDrift {
  x: number;
  y: number;
  halfWidth: number;
  sag: number;
  heightAt: (along: number) => number;
}

/** Hauteur du dessus : nulle aux deux bouts, avec deux ou trois bosses douces. */
function createSnowProfile(random: VariantRandom, height: number) {
  const swells = 2 + Math.floor(random() * 2),
    phase = randomBetween(random, 0, Math.PI),
    peak = randomBetween(random, 0.35, 0.55);
  return (along: number) => {
    const envelope =
      along < peak ? Math.sin(((along / peak) * Math.PI) / 2) : Math.cos((((along - peak) / (1 - peak)) * Math.PI) / 2);
    return (
      height * Math.pow(Math.max(0, envelope), 0.8) * (0.82 + 0.18 * Math.sin(along * swells * Math.PI * 2 + phase))
    );
  };
}

/** Trace la congère : le dessus point par point, puis le dessous bombé de `sag`. */
function traceSnow(c: CanvasRenderingContext2D, drift: SnowDrift, halfWidth: number, sag: number) {
  const { x, y, heightAt } = drift;
  c.beginPath();
  c.moveTo(x - halfWidth, y);
  for (let i = 1; i <= SNOW_OUTLINE_STEPS; i++) {
    const along = i / SNOW_OUTLINE_STEPS;
    c.lineTo(x - halfWidth + along * halfWidth * 2, y - heightAt(along));
  }
  c.quadraticCurveTo(x, y + sag, x - halfWidth, y);
  c.closePath();
}

/** Trait qui suit le dessus de la congère entre `from` et `to`, abaissé de `offsetY`, creusé de `dip` au milieu. */
function strokeAlongTop(
  c: CanvasRenderingContext2D,
  drift: SnowDrift,
  from: number,
  to: number,
  offsetY: number,
  dip: number,
) {
  c.beginPath();
  for (let i = 0; i <= SNOW_STROKE_STEPS; i++) {
    const along = from + ((to - from) * i) / SNOW_STROKE_STEPS,
      pointX = drift.x - drift.halfWidth + along * drift.halfWidth * 2,
      pointY = drift.y + offsetY - drift.heightAt(along) + dip * Math.sin((Math.PI * i) / SNOW_STROKE_STEPS);
    if (i) c.lineTo(pointX, pointY);
    else c.moveTo(pointX, pointY);
  }
  c.stroke();
}

/** Intérieur : la lumière vient d'en haut à gauche, le blanc couvre tout sauf un liseré à droite et dessous. */
function paintSnowInside(c: CanvasRenderingContext2D, drift: SnowDrift, tones: TundraTones) {
  traceSnow(c, drift, drift.halfWidth, drift.sag);
  c.fillStyle = tones.snowShade;
  c.fill();
  c.save();
  traceSnow(c, drift, drift.halfWidth, drift.sag);
  c.clip();
  c.fillStyle = tones.snow;
  c.save();
  c.translate(-drift.halfWidth * 0.12, -0.25);
  traceSnow(c, drift, drift.halfWidth * 0.95, drift.sag * 0.3);
  c.fill();
  c.restore();
  // hachures parallèles au dessus, sur la pente à l'ombre, plus serrées vers le bas
  c.strokeStyle = tones.snowDeep;
  c.lineCap = 'round';
  for (let i = 0; i < SNOW_HATCHES; i++) {
    c.lineWidth = 0.07 + i * 0.025;
    strokeAlongTop(c, drift, 0.55 + i * 0.03, 0.98, 0.35 + i * 0.3 - i * i * 0.02, 0.15);
  }
  c.restore();
}

/** Contour : trait fin et interrompu sur le dessus éclairé, effilé et plus épais dessous à droite. */
function inkSnowOutline(c: CanvasRenderingContext2D, random: VariantRandom, drift: SnowDrift, tones: TundraTones) {
  const { x, y, halfWidth, sag } = drift;
  c.strokeStyle = tones.snowInk;
  c.lineCap = 'round';
  for (const [from, to, width] of SNOW_TOP_STROKES) {
    c.lineWidth = width + randomBetween(random, 0, 0.03);
    strokeAlongTop(c, drift, from, to, 0, -0.05);
  }
  const underside = [
    x + halfWidth * 0.98,
    y - 0.05,
    x + halfWidth * 0.3,
    y + sag * 1.05,
    x - halfWidth * 0.55,
    y + sag * 0.4,
  ];
  drawTaperedCurve(c, underside, 0.13, tones.snowInk);
}

/** Amas de neige : congère bosselée, parfois une pierre prise dedans, des brins secs qui la percent. */
export function drawSnowPatch(
  c: CanvasRenderingContext2D,
  random: VariantRandom,
  x: number,
  y: number,
  tones: TundraTones,
) {
  const halfWidth = randomBetween(random, 3.8, 4.8),
    height = randomBetween(random, 1.7, 2.3),
    sag = randomBetween(random, 0.6, 0.9),
    heightAt = createSnowProfile(random, height),
    drift: SnowDrift = { x, y, halfWidth, sag, heightAt },
    stoneAlong = random() < STONE_IN_SNOW_SHARE ? randomBetween(random, 0.2, 0.75) : -1;
  drawGroundShadow(c, x + 0.4, y + 0.2, halfWidth * 0.9, tones);
  // la pierre est dessinée avant : son pied disparaît sous la congère
  if (stoneAlong >= 0) {
    const stoneX = x - halfWidth + stoneAlong * halfWidth * 2,
      stoneY = y - heightAt(stoneAlong) * 0.75;
    drawStone(c, random, stoneX, stoneY, randomBetween(random, 1.2, 1.6), randomBetween(random, 1.4, 1.9), tones);
  }
  paintSnowInside(c, drift, tones);
  inkSnowOutline(c, random, drift, tones);
  for (let i = 0; i < BLADES_THROUGH_SNOW; i++) {
    const along = randomBetween(random, 0.08, 0.9),
      bladeX = x - halfWidth + along * halfWidth * 2,
      bladeY = y - heightAt(along) * randomBetween(random, 0.15, 0.6);
    drawBlade(
      c,
      bladeX,
      bladeY,
      randomBetween(random, 0.8, 1.6),
      randomBetween(random, -0.4, 0.5),
      0.2,
      0.1,
      i % 2 ? tones.dark : tones.mid,
    );
  }
}
