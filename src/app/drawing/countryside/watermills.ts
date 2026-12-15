/**
 * watermills
 * Les trois moulins à eau de la carte du monde, dessinés une fois pour toutes. La roue est à droite du moulin,
 * dans l'eau de la rivière :
 *  - le moulin de pierre : maison de pierre au toit de chaume, grande roue à aubes que le courant pousse par-dessous ;
 *  - le moulin à bief : maison à colombages couverte de tuiles, l'eau arrive par une goulotte de bois au-dessus de la roue ;
 *  - le moulin double : haut moulin de pierre et son appentis, deux petites roues côte à côte.
 */
import { createVariantRandom } from '../grass/grass-brush.js';
import { drawHatches, fillEllipse, fillFace, penOutline, penStroke, type Point } from './countryside-brush.js';
import type { CountrysideTones } from './countryside-tones.js';
import { drawBuilding } from './farm-buildings.js';

/** Épaisseur du contour, des rayons et des rides de l'eau. */
const OUTLINE_WIDTH = 0.34;
const SPOKE_WIDTH = 0.3;
const RIPPLE_WIDTH = 0.28;
/** Aubes autour d'une roue. */
const PADDLES = 12;
/** Graine figée de chaque moulin. */
const STONE_MILL_SEED = 8401;
const FLUME_MILL_SEED = 8502;
const DOUBLE_MILL_SEED = 8603;

/** Couleur des rides : claire sur l'eau peinte, à l'encre sur le parchemin. */
const rippleColor = (tones: CountrysideTones) =>
  tones.mode === 'ink' || tones.mode === 'mono' ? tones.hatch : tones.water[0];

/** Le bout de rivière où tourne la roue : une nappe d'eau ovale, son bord bas plus foncé et des rides. */
function drawMillPool(c: CanvasRenderingContext2D, tones: CountrysideTones, x: number, y: number, width: number) {
  c.globalAlpha = tones.mode === 'wash' ? 0.85 : 1;
  fillEllipse(c, x, y + 0.3, width * 0.55, 1.9, tones.water[1]);
  c.globalAlpha = 1;
  c.strokeStyle = tones.water[2];
  c.lineWidth = 0.45;
  c.beginPath();
  c.ellipse(x, y + 0.3, width * 0.55, 1.9, 0, 0.15, Math.PI - 0.15);
  c.stroke();
  const ripples: number[][] = [];
  for (let i = 0; i < 4; i++)
    ripples.push([
      x - width * 0.4 + i * width * 0.22,
      y + 0.9 + (i % 2) * 0.4,
      x - width * 0.26 + i * width * 0.22,
      y + 1 + (i % 2) * 0.4,
    ]);
  drawHatches(c, ripples, RIPPLE_WIDTH, rippleColor(tones));
}

/** Roue à aubes de rayon `radius` : jante effilée, rayons, aubes tout autour, moyeu et rehaut en haut à gauche. */
function drawWaterWheel(c: CanvasRenderingContext2D, tones: CountrysideTones, x: number, y: number, radius: number) {
  const paddles: number[][] = [],
    spokes: number[][] = [];
  for (let i = 0; i < PADDLES; i++) {
    const angle = (i / PADDLES) * Math.PI * 2,
      cos = Math.cos(angle),
      sin = Math.sin(angle);
    paddles.push([x + cos * radius * 0.85, y + sin * radius * 0.85, x + cos * radius * 1.2, y + sin * radius * 1.2]);
    if (i % 3 === 0) spokes.push([x, y, x + cos * radius, y + sin * radius]);
  }
  fillEllipse(c, x + 0.3, y + 0.3, radius * 1.15, radius * 1.15, tones.groundShadow);
  drawHatches(c, paddles, OUTLINE_WIDTH * 1.4, tones.beam);
  c.strokeStyle = tones.wood[1];
  c.lineWidth = radius * 0.22;
  c.beginPath();
  c.arc(x, y, radius * 0.9, 0, Math.PI * 2);
  c.stroke();
  drawHatches(c, spokes, SPOKE_WIDTH, tones.beam);
  c.strokeStyle = tones.beam;
  c.lineWidth = OUTLINE_WIDTH * 0.8;
  c.beginPath();
  c.arc(x, y, radius, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = tones.wood[0];
  c.lineWidth = OUTLINE_WIDTH;
  c.beginPath();
  c.arc(x, y, radius * 0.9, Math.PI * 1.05, Math.PI * 1.5);
  c.stroke();
  fillEllipse(c, x, y, radius * 0.18, radius * 0.18, tones.beam);
}

/** L'écume au pied de la roue, là où les aubes frappent l'eau. */
function drawWheelSplash(c: CanvasRenderingContext2D, tones: CountrysideTones, x: number, y: number, radius: number) {
  const color = rippleColor(tones);
  penStroke(c, [x - radius * 1.2, y + 0.2], [x - radius * 0.2, y - 0.4], RIPPLE_WIDTH * 1.3, color, 0.2);
  penStroke(c, [x + radius * 0.2, y - 0.4], [x + radius * 1.3, y + 0.3], RIPPLE_WIDTH * 1.3, color, 0.2);
  penStroke(c, [x - radius * 0.6, y + 0.9], [x + radius * 0.8, y + 0.9], RIPPLE_WIDTH, color, 0.1);
}

/** Le moulin de pierre. */
function drawStoneWatermill(c: CanvasRenderingContext2D, tones: CountrysideTones) {
  const random = createVariantRandom(STONE_MILL_SEED);
  drawMillPool(c, tones, 6.5, 5.6, 10);
  drawBuilding(c, tones, random, {
    x: -9,
    y: 5,
    length: 9,
    wallHeight: 4.6,
    roofHeight: 4,
    depth: 3.6,
    walls: tones.stone,
    roof: tones.thatch,
    roofKind: 'thatch',
    door: 'cottage',
    windows: 2,
    chimney: true,
  });
  drawWaterWheel(c, tones, 5.6, 2.6, 3.4);
  drawWheelSplash(c, tones, 5.6, 5.6, 3.4);
}

/** La goulotte de bois qui amène l'eau au-dessus de la roue, sur ses deux poteaux. */
function drawFlume(c: CanvasRenderingContext2D, tones: CountrysideTones, wheelX: number, wheelTop: number) {
  const flume: Point[] = [
    [wheelX - 0.6, wheelTop - 0.4],
    [wheelX + 8, wheelTop - 1.6],
    [wheelX + 8, wheelTop - 0.6],
    [wheelX - 0.6, wheelTop + 0.6],
  ];
  penStroke(c, [wheelX + 7, wheelTop - 0.8], [wheelX + 7.2, wheelTop + 6.6], 0.5, tones.beam, 0.01);
  penStroke(c, [wheelX + 4, wheelTop - 0.3], [wheelX + 4.1, wheelTop + 6.8], 0.45, tones.beam, 0.01);
  fillFace(c, tones, flume, tones.wood[1]);
  penStroke(c, [wheelX, wheelTop - 0.1], [wheelX + 7.6, wheelTop - 1.2], 0.35, tones.water[0], 0.01);
  penOutline(c, tones, flume, OUTLINE_WIDTH * 0.8);
  // le filet d'eau qui tombe sur les aubes
  penStroke(c, [wheelX - 0.4, wheelTop + 0.5], [wheelX - 1.4, wheelTop + 2.6], 0.45, rippleColor(tones), -0.2);
}

/** Le moulin à bief. */
function drawFlumeWatermill(c: CanvasRenderingContext2D, tones: CountrysideTones) {
  const random = createVariantRandom(FLUME_MILL_SEED);
  drawMillPool(c, tones, 5.5, 5.8, 11);
  drawBuilding(c, tones, random, {
    x: -10,
    y: 5,
    length: 9,
    wallHeight: 4.4,
    roofHeight: 3.8,
    depth: 3.4,
    walls: tones.wall,
    roof: tones.tile,
    roofKind: 'tile',
    door: 'cottage',
    windows: 2,
    facing: 'timber',
  });
  drawWaterWheel(c, tones, 3.8, 2.4, 3.2);
  drawFlume(c, tones, 3.8, -1.2);
  drawWheelSplash(c, tones, 3.8, 5.6, 3.2);
}

/** Le moulin double. */
function drawDoubleWatermill(c: CanvasRenderingContext2D, tones: CountrysideTones) {
  const random = createVariantRandom(DOUBLE_MILL_SEED);
  drawMillPool(c, tones, 6.5, 5.8, 11);
  drawBuilding(c, tones, random, {
    x: -4,
    y: 4.6,
    length: 5,
    wallHeight: 2.8,
    roofHeight: 2.2,
    depth: 3,
    walls: tones.wood,
    roof: tones.thatch,
    roofKind: 'thatch',
    door: 'barn',
    windows: 0,
    facing: 'planks',
  });
  drawBuilding(c, tones, random, {
    x: -10,
    y: 5,
    length: 6.5,
    wallHeight: 6,
    roofHeight: 4.2,
    depth: 3.4,
    walls: tones.stone,
    roof: tones.tile,
    roofKind: 'tile',
    door: 'cottage',
    windows: 1,
    chimney: true,
  });
  for (const wheelX of [4.2, 8.6]) {
    drawWaterWheel(c, tones, wheelX, 3.6, 2.2);
    drawWheelSplash(c, tones, wheelX, 5.6, 2.2);
  }
}

/** Les trois moulins à eau, dans l'ordre de la planche. */
export const WATERMILL_VARIANTS = [drawStoneWatermill, drawFlumeWatermill, drawDoubleWatermill];
