/**
 * smoke-scrolls
 * « Volutes gravées » : des rouleaux de fumée sombre qui se recouvrent, chacun enroulé à la plume claire.
 * Ordre : les rouleaux sont semés, puis dessinés du haut vers le bas (corps, volute, hachures, contour).
 */
import { TAU } from '../../core/constants.js';
import { type VariantRandom, createVariantRandom, randomBetween } from '../grass/grass-brush.js';
import { type Point, taperedStroke } from '../sea-waves/wave-brush.js';
import { paperRgba } from '../worn-paper/worn-paper-tones.js';
import {
  FOG_TILE_HEIGHT,
  FOG_TILE_WIDTH,
  type FogMotif,
  tileNoise,
  withWrappedCopies,
  wrappedDistance,
} from './fog-tile.js';
import { blendTones, type FogTones } from './fog-tones.js';

/** Nombre d'essais pour semer les rouleaux : au-delà, il n'y a presque plus de place libre. */
const PLACING_ATTEMPTS = 24000;
/** Part de leurs rayons que deux rouleaux voisins gardent entre eux : plus petite, ils se recouvrent plus. */
const SCROLL_SPACING = 0.46;
/** Rayon du plus petit rouleau, et ce que les plus grands ont en plus. */
const SMALLEST_SCROLL = 9;
const SCROLL_GROWTH = 21;
const SEED = 96;

/** Les rouleaux semés, les mêmes pour tous les styles : les chercher prend plus de temps que les dessiner. */
let placedScrolls: FogMotif[] | undefined;

/** Sème les rouleaux, petits et grands mêlés, et les range du haut vers le bas. */
function placeScrolls(): FogMotif[] {
  const random = createVariantRandom(SEED),
    scrolls: FogMotif[] = [];
  for (let attempt = 0; attempt < PLACING_ATTEMPTS; attempt++) {
    const scroll = {
      x: random() * FOG_TILE_WIDTH,
      y: random() * FOG_TILE_HEIGHT,
      size: SMALLEST_SCROLL + random() ** 1.7 * SCROLL_GROWTH,
      seed: attempt + 1,
    };
    if (scrolls.every((other) => wrappedDistance(scroll, other) > (scroll.size + other.size) * SCROLL_SPACING))
      scrolls.push(scroll);
  }
  return withWrappedCopies(scrolls, 1.8).sort((a, b) => a.y + a.size - b.y - b.size);
}

/** La forme d'un rouleau : `at(angle, share)` donne un point à `share` de son rayon ; retourné une fois sur deux. */
function scrollShape({ x, y, size }: FogMotif, side: number, wobble: number) {
  const radiusAt = (angle: number) =>
    size * (1 + 0.045 * Math.sin(angle * 3 + wobble * 9) + 0.03 * Math.sin(angle * 5 + wobble * 20));
  return (angle: number, share: number): Point => [
    x + side * Math.cos(angle) * radiusAt(angle) * share * 1.1,
    y + Math.sin(angle) * radiusAt(angle) * share,
  ];
}

/** Le corps d'un rouleau : son ombre sur ceux de derrière, puis sa rondeur, plus sombre dans les creux. */
function drawScrollBody(c: CanvasRenderingContext2D, { x, y, size }: FogMotif, outline: Path2D, tones: FogTones) {
  const relief = (tileNoise(x, y, 8, 8, 97) - 0.47) * 0.9,
    body = c.createRadialGradient(x - size * 0.4, y - size * 0.5, size * 0.05, x, y, size * 1.25);
  body.addColorStop(0, paperRgba(blendTones(tones.middle, tones.light, 0.1 + relief * 0.3), 1));
  body.addColorStop(0.5, paperRgba(blendTones(tones.shade, tones.middle, 0.55 + relief), 1));
  body.addColorStop(1, paperRgba(blendTones(tones.dark, tones.shade, 0.5 + relief * 0.5), 1));
  c.save();
  c.shadowColor = paperRgba(tones.dark, 0.9);
  // le flou des ombres se compte en pixels, pas en unités de dessin
  c.shadowBlur = size * 0.4 * c.getTransform().a;
  c.fillStyle = body;
  c.fill(outline);
  c.restore();
}

/** Trait clair d'un rouleau : ses points, sa largeur et son opacité. */
type ScrollStroke = (points: Point[], width: number, alpha: number) => void;

/** Hachures courtes et inégales, du seul côté à l'ombre. */
function drawScrollHatching(
  at: (angle: number, share: number) => Point,
  side: number,
  size: number,
  random: VariantRandom,
  stroke: ScrollStroke,
) {
  // la lumière vient d'en haut à gauche : les hachures restent en bas à droite, même sur un rouleau retourné
  const shadeStart = side > 0 ? 0.05 : Math.PI - 1.6;
  for (let i = 0; i < 8 + size * 0.35; i++) {
    const angle = shadeStart + random() * 1.55,
      share = 0.97 - random() * 0.03,
      length = randomBetween(random, 0.08, 0.21);
    stroke([at(angle, share), at(angle + 0.05, share - length / 2), at(angle + 0.13, share - length)], 0.42, 0.5);
  }
}

/** Un rouleau : son corps, la volute doublée de deux traits plus fins, des hachures à l'ombre et son contour. */
function drawScroll(c: CanvasRenderingContext2D, scroll: FogMotif, tones: FogTones) {
  const random = createVariantRandom(scroll.seed * 7919),
    side = random() < 0.5 ? -1 : 1,
    wobble = random(),
    at = scrollShape(scroll, side, wobble),
    light = blendTones(tones.middle, tones.light, 0.45 + 0.35 * wobble),
    outline = new Path2D(),
    width = 0.5 + scroll.size * 0.028,
    stroke: ScrollStroke = (points, strokeWidth, alpha) =>
      taperedStroke(
        c,
        points,
        (t) => strokeWidth * (0.12 + 0.88 * Math.sin(Math.PI * t) ** 0.85),
        paperRgba(light, alpha),
        3,
      ),
    turn = (from: number, to: number, start: number, span: number) =>
      Array.from({ length: 25 }, (_, i) => at(start + (i / 24) * span, from + ((to - from) * i) / 24));
  for (let i = 0; i <= 40; i++) outline.lineTo(...at((i / 40) * TAU, 1));
  drawScrollBody(c, scroll, outline, tones);
  stroke(turn(0.8, 0.1, 2.7 + wobble * 0.5, TAU * 1.42), width, 0.92);
  stroke(turn(0.67, 0.3, 3 + wobble * 0.5, TAU * 0.7), width * 0.42, 0.7);
  stroke(turn(0.9, 0.72, -0.5, 2.3), width * 0.45, 0.62);
  drawScrollHatching(at, side, scroll.size, random, stroke);
  stroke(turn(1, 1, -Math.PI - 0.35, Math.PI + 0.7), width * 1.15, 0.95);
}

/** Peint les volutes sur tout le carré. */
export function paintSmokeScrolls(c: CanvasRenderingContext2D, tones: FogTones) {
  c.fillStyle = paperRgba(tones.dark, 1);
  c.fillRect(0, 0, FOG_TILE_WIDTH, FOG_TILE_HEIGHT);
  for (const scroll of (placedScrolls ??= placeScrolls())) drawScroll(c, scroll, tones);
}
