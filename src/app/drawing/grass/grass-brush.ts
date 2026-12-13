/**
 * grass-brush
 * Outils de dessin des herbes : un tirage figé pour les variantes, le brin effilé, l'ombre au pied d'une touffe
 * et l'éventail de brins qui forme une touffe (brins foncés derrière, clairs à gauche, sombres à droite).
 */
import { TAU } from '../../core/constants.js';
import type { GrassTones } from './grass-tones.js';

/** Tirage pseudo-aléatoire fixé par une graine : une variante se dessine toujours de la même façon. */
export type VariantRandom = () => number;

/** Les tons dont ont besoin les brins et l'ombre au sol (l'herbe des prairies, mais aussi la toundra). */
export type BladeTones = Pick<GrassTones, 'light' | 'mid' | 'dark' | 'ink' | 'ground'>;

/** Part des brins rejetés à l'arrière de la touffe, plus foncés. */
const BACK_BLADE_SHARE = 0.45;
/** Demi-largeur au pied d'un brin d'arrière, puis d'avant. */
const BACK_BLADE_WIDTH = 0.45;
const FRONT_BLADE_WIDTH = 0.5;
/** Les brins d'avant sont un peu plus courts, pour que l'arrière dépasse. */
const FRONT_BLADE_SHORTENING = 0.9;
/** Au-delà de cet écart du centre (de -0.5 à 0.5), un brin d'avant est éclairé (à gauche) ou à l'ombre (à droite). */
const LIT_SIDE = -0.1;
const SHADED_SIDE = 0.15;

/** Un tirage figé à partir de `seed` (même suite de nombres à chaque appel). */
export function createVariantRandom(seed: number): VariantRandom {
  let current = seed;
  return () => {
    current = (current * 16807) % 2147483647;
    return current / 2147483647;
  };
}

/** Nombre tiré entre `low` et `high`. */
export function randomBetween(random: VariantRandom, low: number, high: number) {
  return low + random() * (high - low);
}

/** Brin effilé : large au pied, pointe fine, penché de `lean` et courbé de `bend` ; `edge` souligne son côté droit. */
export function drawBlade(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  bladeLength: number,
  lean: number,
  bend: number,
  halfWidth: number,
  fill: string,
  edge?: string,
) {
  const tipX = x + lean * bladeLength,
    tipY = y - bladeLength * (1 - Math.abs(lean) * 0.3),
    middleX = x + lean * bladeLength * 0.45 + bend * bladeLength * 0.25,
    middleY = y - bladeLength * 0.55;
  c.beginPath();
  c.moveTo(x - halfWidth, y);
  c.quadraticCurveTo(middleX - halfWidth * 0.6, middleY, tipX, tipY);
  c.quadraticCurveTo(middleX + halfWidth * 0.6, middleY, x + halfWidth, y);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (!edge) return;
  c.strokeStyle = edge;
  c.lineWidth = halfWidth * 0.35;
  c.beginPath();
  c.moveTo(x + halfWidth * 0.6, y);
  c.quadraticCurveTo(middleX + halfWidth * 0.5, middleY, tipX, tipY);
  c.stroke();
}

/** Tige fine en courbe, du pied (x, y) jusqu'à (tipX, tipY). */
export function drawStem(c: CanvasRenderingContext2D, color: string, width: number, points: number[]) {
  const [x, y, controlX, controlY, tipX, tipY] = points;
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(controlX, controlY, tipX, tipY);
  c.stroke();
}

/** Ombre douce au pied d'une touffe, décalée vers la droite (la lumière vient d'en haut à gauche). */
export function drawGroundShadow(c: CanvasRenderingContext2D, x: number, y: number, radius: number, tones: BladeTones) {
  c.fillStyle = tones.ground;
  c.beginPath();
  c.ellipse(x + radius * 0.15, y + 0.3, radius, radius * 0.32, 0, 0, TAU);
  c.fill();
}

/** Éventail de `count` brins de hauteur `height` sur une largeur `spread`, penché de `windLean`. */
export function drawTuftBlades(
  c: CanvasRenderingContext2D,
  random: VariantRandom,
  x: number,
  y: number,
  tones: BladeTones,
  count: number,
  height: number,
  spread: number,
  windLean: number,
) {
  const blades = [];
  for (let i = 0; i < count; i++) {
    const offset = i / (count - 1) - 0.5;
    blades.push({
      x: x + offset * spread + randomBetween(random, -0.4, 0.4),
      lean: offset * 1.2 + windLean + randomBetween(random, -0.15, 0.15),
      bladeLength: height * (1 - Math.abs(offset) * 0.7) * randomBetween(random, 0.8, 1.15),
      bend: randomBetween(random, -0.5, 0.5) + windLean,
      back: random() < BACK_BLADE_SHARE,
      offset,
    });
  }
  for (const blade of blades.filter((blade) => blade.back))
    drawBlade(c, blade.x, y - 0.2, blade.bladeLength, blade.lean, blade.bend, BACK_BLADE_WIDTH, tones.dark);
  for (const blade of blades.filter((blade) => !blade.back)) {
    const fill = blade.offset < LIT_SIDE ? tones.light : blade.offset > SHADED_SIDE ? tones.dark : tones.mid;
    const frontLength = blade.bladeLength * FRONT_BLADE_SHORTENING;
    drawBlade(c, blade.x, y, frontLength, blade.lean, blade.bend, FRONT_BLADE_WIDTH, fill, tones.ink);
  }
}
