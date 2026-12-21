/**
 * damage-marks
 * Ce qui a abîmé la carte sans qu'on y renverse rien : une brûlure de bougie, des traces de doigts,
 * de la moisissure, des trous de vers et un trou de punaise. Chaque marque est dessinée autour de
 * l'origine, à sa taille normale : l'élément posé la place, la tourne et l'agrandit.
 * Les trous traversent la feuille : ils sont transparents à l'export.
 */
import { fractalNoise, randomAt } from '../../../core/utils/math.util.js';
import { paperRgba, type PaperColor, type WornPaperTones } from '../worn-paper-tones.js';
import { fillBlob, punchHole, traceBlob } from './mark-shapes.js';

/** Couleurs fixes, les mêmes dans tous les styles : le papier carbonisé, la moisissure et ses points foncés. */
const CHAR: PaperColor = [28, 18, 10];
const MOLD: PaperColor = [84, 96, 70];
const MOLD_DARK: PaperColor = [60, 60, 50];
/** Rayon du trou d'une brûlure, en unités de carte, et anneaux du roux qui l'entoure. */
const BURN_RADIUS = 9;
const BURN_SCORCH_RINGS = 10;
/** Le roux d'une brûlure s'étend jusqu'à 1 + ce nombre × le nombre d'anneaux, en rayons du trou. */
const BURN_RING_STEP = 0.16;
/** Taille d'une trace de doigt (demi-hauteur), en unités de carte, et nombre de sillons. */
const FINGERPRINT_RADIUS = 16;
const FINGERPRINT_RIDGES = 11;
/** Les sillons s'effacent par endroits : en dessous de ce bruit, le morceau de sillon ne se voit pas. */
const FINGERPRINT_FADE_THRESHOLD = 0.42;
/** Rayon d'une tache de moisissure, et nombre de points qui la font. */
const MOLD_RADIUS = 40;
const MOLD_SPOT_COUNT = 160;
const MOLD_RING_COUNT = 6;
/** Longueur de la traînée de trous de vers, et nombre de trous : le moins et l'écart jusqu'au plus. */
const WORM_TRAIL_LENGTH = 40;
const WORM_MIN_HOLES = 4;
const WORM_HOLE_RANGE = 5;
/** Rayon d'un trou de punaise, et du cerne de rouille laissé par la pointe. */
const PINHOLE_RADIUS = 1.7;
const PINHOLE_RUST_RADIUS = 9;

/** Brûlure de bougie : un trou au bord noirci, entouré d'un roux qui s'éclaircit en s'éloignant. */
export function drawBurn(context: CanvasRenderingContext2D, tones: WornPaperTones, seed: number) {
  const radius = BURN_RADIUS * (0.8 + randomAt(seed, 1, 6) * 0.5);
  context.save();
  context.globalCompositeOperation = 'multiply';
  for (let i = BURN_SCORCH_RINGS; i >= 1; i--) {
    const alpha = (0.045 * (BURN_SCORCH_RINGS + 1 - i)) / 5;
    fillBlob(
      context,
      { x: 0, y: 0, radius: radius * (1 + i * BURN_RING_STEP), roughness: 0.22 },
      seed,
      paperRgba(tones.edge, alpha),
    );
  }
  fillBlob(context, { x: 0, y: 0, radius: radius * 1.12, roughness: 0.25 }, seed, paperRgba(CHAR, 0.85));
  context.globalCompositeOperation = 'destination-out';
  fillBlob(context, { x: 0, y: 0, radius, roughness: 0.25 }, seed, '#000000');
  context.restore();
}

/** Trace de doigt sale : des sillons ovales et serrés, effacés par endroits comme une empreinte à moitié appuyée. */
export function drawFingerprint(context: CanvasRenderingContext2D, tones: WornPaperTones, seed: number) {
  context.save();
  context.globalCompositeOperation = 'multiply';
  context.lineWidth = FINGERPRINT_RADIUS * 0.05;
  for (let ridge = 1; ridge <= FINGERPRINT_RIDGES; ridge++) {
    const radius = (ridge / FINGERPRINT_RIDGES) * FINGERPRINT_RADIUS,
      // les sillons du bord, moins appuyés, sont plus pâles
      edgeFade = 1 - (ridge / (FINGERPRINT_RIDGES + 1)) ** 3;
    for (let angle = 0; angle < Math.PI * 2; angle += 0.18) {
      const pressure = fractalNoise(Math.cos(angle) * 2 + ridge * 0.2, Math.sin(angle) * 2, seed);
      if (pressure < FINGERPRINT_FADE_THRESHOLD) continue;
      const alpha = 0.22 * Math.min(1, (pressure - FINGERPRINT_FADE_THRESHOLD) * 5) * edgeFade;
      context.strokeStyle = paperRgba(tones.shadow, alpha);
      context.beginPath();
      context.ellipse(0, 0, radius * 0.72, radius, 0, angle, angle + 0.2);
      context.stroke();
    }
  }
  context.restore();
}

/** Moisissure : un nuage vert-gris fait de points serrés, et quelques petits ronds. */
export function drawMold(context: CanvasRenderingContext2D, seed: number) {
  const radius = MOLD_RADIUS * (0.8 + randomAt(seed, 20, 6) * 0.4);
  context.save();
  context.globalCompositeOperation = 'multiply';
  const gradient = context.createRadialGradient(0, 0, 0, 0, 0, radius);
  gradient.addColorStop(0, paperRgba(MOLD, 0.18));
  gradient.addColorStop(1, paperRgba(MOLD, 0));
  context.fillStyle = gradient;
  traceBlob(context, { x: 0, y: 0, radius, roughness: 0.3 }, seed);
  context.fill();
  for (let i = 0; i < MOLD_SPOT_COUNT; i++) {
    const angle = randomAt(i, 1, seed) * Math.PI * 2,
      distance = radius * randomAt(i, 2, seed) ** 0.9;
    // un point sur cinq est plus foncé : la moisissure n'a pas une seule couleur
    context.fillStyle = paperRgba(i % 5 ? MOLD : MOLD_DARK, 0.18 + randomAt(i, 4, seed) * 0.3);
    context.beginPath();
    context.arc(
      Math.cos(angle) * distance,
      Math.sin(angle) * distance,
      0.5 + randomAt(i, 3, seed) * 2.2,
      0,
      Math.PI * 2,
    );
    context.fill();
  }
  context.strokeStyle = paperRgba(MOLD, 0.3);
  context.lineWidth = 0.8;
  for (let i = 0; i < MOLD_RING_COUNT; i++) {
    context.beginPath();
    context.arc(
      (randomAt(i, 5, seed) - 0.5) * radius,
      (randomAt(i, 6, seed) - 0.5) * radius,
      2 + randomAt(i, 7, seed) * 5,
      0,
      Math.PI * 2,
    );
    context.stroke();
  }
  context.restore();
}

/** Trous de vers : une petite traînée de trous ronds, rongés à travers la pile de feuilles. */
export function drawWormholes(context: CanvasRenderingContext2D, tones: WornPaperTones, seed: number) {
  const count = WORM_MIN_HOLES + Math.floor(randomAt(seed, 2, 2) * WORM_HOLE_RANGE);
  let angle = randomAt(seed, 1, 2) * Math.PI * 2,
    x = (-Math.cos(angle) * WORM_TRAIL_LENGTH) / 2,
    y = (-Math.sin(angle) * WORM_TRAIL_LENGTH) / 2;
  for (let i = 0; i < count; i++) {
    punchHole(context, x, y, 1.2 + randomAt(i, 3, seed) * 1.6, 0.7, tones.shadow, seed + i * 7);
    angle += (randomAt(i, 4, seed) - 0.5) * 1.4;
    const step = (WORM_TRAIL_LENGTH / count) * (0.6 + randomAt(i, 5, seed) * 0.8);
    x += Math.cos(angle) * step;
    y += Math.sin(angle) * step;
  }
}

/** Trou de punaise : la carte a été accrochée au mur, la pointe a laissé un trou et un cerne de rouille. */
export function drawPinhole(context: CanvasRenderingContext2D, tones: WornPaperTones, seed: number) {
  context.save();
  context.globalCompositeOperation = 'multiply';
  const gradient = context.createRadialGradient(0, 0, 0, 0, 0, PINHOLE_RUST_RADIUS);
  gradient.addColorStop(0, paperRgba(tones.foxing, 0.35));
  gradient.addColorStop(1, paperRgba(tones.foxing, 0));
  context.fillStyle = gradient;
  context.fillRect(-PINHOLE_RUST_RADIUS, -PINHOLE_RUST_RADIUS, PINHOLE_RUST_RADIUS * 2, PINHOLE_RUST_RADIUS * 2);
  context.restore();
  punchHole(context, 0, 0, PINHOLE_RADIUS, 1.2, tones.shadow, seed);
}
