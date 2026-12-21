/**
 * spill-marks
 * Ce qu'on a renversé sur la carte : l'auréole d'un verre de vin, un pâté d'encre, des gouttes de cire
 * de bougie et des gouttes de sang. Chaque marque est dessinée autour de l'origine, à sa taille normale :
 * l'élément posé la place, la tourne et l'agrandit.
 */
import { randomAt } from '../../../core/utils/math.util.js';
import { drawStain } from '../paper-stains.js';
import { paperRgba, type PaperColor, type WornPaperTones } from '../worn-paper-tones.js';
import { fillBlob, traceBlob } from './mark-shapes.js';

/** Couleurs fixes, les mêmes dans tous les styles : le vin, le sang séché, la cire de bougie. */
const WINE: PaperColor = [112, 28, 44];
const BLOOD: PaperColor = [96, 22, 16];
const WAX: PaperColor = [236, 226, 200];
/** Forme de tache « auréole de tasse » dans paper-stains. */
const RING_STAIN_VARIANT = 1;
/** Rayon de l'auréole d'un verre, en unités de carte. */
const WINE_RING_RADIUS = 38;
/** Rayon du pâté d'encre, et nombre de gouttes éclaboussées autour. */
const INK_BLOT_RADIUS = 18;
const INK_SPLATTER_COUNT = 14;
/** Opacité du pâté d'encre, plus forte que celle d'une tache d'eau : l'encre couvre. */
const INK_ALPHA = 0.82;
/** Rayon de la plus grosse goutte de cire, et nombre de gouttes : le moins et l'écart jusqu'au plus. */
const WAX_DROP_RADIUS = 9;
const WAX_MIN_DROPS = 3;
const WAX_DROP_RANGE = 4;
/** Rayon de la goutte de sang, et nombre de petites gouttes qui ont giclé. */
const BLOOD_DROP_RADIUS = 7;
const BLOOD_SPATTER_COUNT = 6;

/** Auréole d'un verre de vin : deux anneaux qui se chevauchent, et un peu de vin séché dedans. */
export function drawWineRing(context: CanvasRenderingContext2D, seed: number) {
  const radius = WINE_RING_RADIUS;
  drawStain(context, RING_STAIN_VARIANT, 0, 0, radius, randomAt(seed, 1, 5) * Math.PI * 2, false, WINE);
  drawStain(
    context,
    RING_STAIN_VARIANT,
    radius * 0.55,
    radius * 0.25,
    radius * 0.97,
    randomAt(seed, 2, 5) * 6,
    true,
    WINE,
  );
  context.save();
  context.globalCompositeOperation = 'multiply';
  fillBlob(
    context,
    { x: -radius * 0.2, y: radius * 0.6, radius: radius * 0.28, roughness: 0.3, stretch: 1.6, rotation: 0.4 },
    seed,
    paperRgba(WINE, 0.08),
  );
  context.restore();
}

/** Pâté d'encre : une flaque foncée, plus noire au bord, et des éclaboussures en gouttes allongées. */
export function drawInkBlot(context: CanvasRenderingContext2D, tones: WornPaperTones, seed: number) {
  const radius = INK_BLOT_RADIUS * (0.8 + randomAt(seed, 21, 5) * 0.45);
  context.save();
  context.globalCompositeOperation = 'multiply';
  fillBlob(context, { x: 0, y: 0, radius, roughness: 0.28 }, seed, paperRgba(tones.ink, INK_ALPHA));
  // l'encre sèche plus foncée sur son bord
  context.strokeStyle = paperRgba(tones.ink, 0.35);
  context.lineWidth = radius * 0.07;
  traceBlob(context, { x: 0, y: 0, radius: radius * 0.96, roughness: 0.28 }, seed);
  context.stroke();
  fillBlob(
    context,
    { x: -radius * 0.2, y: -radius * 0.15, radius: radius * 0.45, roughness: 0.3 },
    seed + 3,
    paperRgba(tones.ink, 0.12),
  );
  context.fillStyle = paperRgba(tones.ink, INK_ALPHA - 0.07);
  for (let i = 0; i < INK_SPLATTER_COUNT; i++) {
    const angle = randomAt(i, 1, seed) * Math.PI * 2,
      distance = radius * (1.2 + randomAt(i, 2, seed) ** 2 * 2.2),
      size = radius * (0.03 + randomAt(i, 3, seed) * 0.12);
    context.beginPath();
    context.ellipse(Math.cos(angle) * distance, Math.sin(angle) * distance, size * 1.8, size, angle, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

/** Une goutte de cire en (`x`, `y`) : épaisse et pâle, avec son ombre, un reflet et un bord plus sombre. */
function drawWaxDrop(context: CanvasRenderingContext2D, x: number, y: number, radius: number, seed: number) {
  const shape = { x, y, radius, roughness: 0.12 };
  context.save();
  context.shadowColor = 'rgba(40,30,20,0.35)';
  context.shadowBlur = radius * 0.5;
  context.shadowOffsetY = radius * 0.15;
  fillBlob(context, shape, seed, paperRgba(WAX, 0.92));
  context.restore();
  const gradient = context.createRadialGradient(x - radius * 0.3, y - radius * 0.35, radius * 0.05, x, y, radius);
  gradient.addColorStop(0, 'rgba(255,255,250,0.75)');
  gradient.addColorStop(0.35, 'rgba(255,255,250,0.1)');
  gradient.addColorStop(1, 'rgba(60,40,20,0.18)');
  context.fillStyle = gradient;
  traceBlob(context, shape, seed);
  context.fill();
}

/** Gouttes de cire tombées d'une bougie : une grosse au milieu, de plus petites autour. */
export function drawWaxDrops(context: CanvasRenderingContext2D, seed: number) {
  const count = WAX_MIN_DROPS + Math.floor(randomAt(seed, 0, 9) * WAX_DROP_RANGE);
  drawWaxDrop(context, 0, 0, WAX_DROP_RADIUS * 1.1, seed);
  for (let i = 1; i < count; i++) {
    const angle = randomAt(i, 1, seed) * Math.PI * 2,
      distance = WAX_DROP_RADIUS * 2 * (0.6 + randomAt(i, 2, seed) * 1.8),
      radius = WAX_DROP_RADIUS * 2 * (0.18 + randomAt(i, 3, seed) * 0.3);
    drawWaxDrop(context, Math.cos(angle) * distance, Math.sin(angle) * distance, radius, seed + i);
  }
}

/** Gouttes de sang séché : une goutte ronde au bord foncé, et de petites gouttes allongées qui ont giclé. */
export function drawBloodDrops(context: CanvasRenderingContext2D, seed: number) {
  const drop = (x: number, y: number, radius: number, dropSeed: number, stretch = 1, rotation = 0) => {
    const shape = { x, y, radius, roughness: 0.12, stretch, rotation };
    fillBlob(context, shape, dropSeed, paperRgba(BLOOD, 0.42));
    context.strokeStyle = paperRgba(BLOOD, 0.45);
    context.lineWidth = radius * 0.12;
    traceBlob(context, { ...shape, radius: radius * 0.95 }, dropSeed);
    context.stroke();
  };
  context.save();
  context.globalCompositeOperation = 'multiply';
  drop(0, 0, BLOOD_DROP_RADIUS, seed);
  for (let i = 0; i < BLOOD_SPATTER_COUNT; i++) {
    // les gouttes giclent toutes du même côté, dans le sens de la chute
    const angle = 0.6 + (randomAt(i, 1, seed) - 0.5) * 1.1,
      distance = BLOOD_DROP_RADIUS * (1.6 + randomAt(i, 2, seed) * 2.4),
      radius = BLOOD_DROP_RADIUS * (0.12 + randomAt(i, 3, seed) * 0.25);
    drop(Math.cos(angle) * distance, Math.sin(angle) * distance, radius, seed + i, 1.7, angle);
  }
  context.restore();
}
