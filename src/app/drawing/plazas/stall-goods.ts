/**
 * stall-goods
 * Les marchandises des six stands du marché : fruits, poisson, étoffes, pain, poteries et armes. Chaque fonction pose
 * les siennes sur le comptoir (voir `market-stall.ts`).
 */
import { TAU } from '../../core/constants.js';
import type { MaterialTones } from '../countryside/countryside-tones.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { dyedMaterial, fadeColor, shadeColor, vividOrPlain } from './plaza-colors.js';
import { polarPoint, rectangleAt } from './plaza-geometry.js';
import { PlazaPen } from './plaza-pen.js';

/** Milieu du comptoir, où se posent les marchandises. */
const COUNTER_Y = 5.6;
/** Cageots de fruits : couleur, et ton du mur qui la remplace dans les styles sans couleurs vives. */
const FRUIT_TRAYS: [string, number][] = [
  ['#c8472f', 0],
  ['#e0a33a', 1],
  ['#7f9d4c', 2],
  ['#7a4a72', 1],
];
const FRUITS_PER_SIDE = 3;
const FISH_COLORS = ['#8fa9b3', '#c98b72', '#7d9aa0'];
const FISH_COUNT = 7;
const CLOTH_COLORS = ['#a8433a', '#d9b04c', '#4f7a8c', '#7d6a9a', '#5f8a5a'];
const BREAD_COLORS = ['#d9a25a', '#c98d45', '#e3b775'];
const LOAVES = 12;
const LOAVES_PER_ROW = 6;
/** Terre cuite, grès bleu et terre blonde. */
const POT_GLAZES: MaterialTones[] = [
  ['#d68f66', '#b9673f', '#7d3f26'],
  ['#a9bcc0', '#7e979d', '#51686e'],
  ['#dfc38e', '#c3a063', '#8a6c3a'],
];
const POTS = 8;
const POTS_IN_BACK_ROW = 5;
const SWORDS = 4;
const SHIELD_RIVETS = 6;

/** Un fruit rond et son reflet. */
export function drawFruit(pen: PlazaPen, x: number, y: number, radius: number, color: string) {
  pen.fillDisc(x, y, radius, color);
  pen.ring(x, y, radius, 0.22);
  pen.fillDisc(x - radius * 0.3, y - radius * 0.35, radius * 0.22, fadeColor('#ffffff', 0.5));
}

/** Quatre cageots de fruits et de légumes. */
export function drawFruitTrays(pen: PlazaPen) {
  const { wood, wall } = pen.tones;
  FRUIT_TRAYS.forEach(([color, plainTone], tray) => {
    const trayX = -7.1 + tray * 4.75;
    pen.block(rectangleAt(trayX, COUNTER_Y, 4.3, 4.2), [wood[0], wood[0], wood[2]], 0.34);
    for (let row = 0; row < FRUITS_PER_SIDE; row++)
      for (let column = 0; column < FRUITS_PER_SIDE; column++) {
        const x = trayX - 1.25 + column * 1.25 + pen.jitter(0.3),
          ripe = vividOrPlain(pen.tones, shadeColor(color, pen.jitter(0.16)), wall[plainTone]);
        drawFruit(pen, x, 4.4 + row * 1.15, 0.66, ripe);
      }
  });
}

/** Poissons couchés sur un lit de glace. */
export function drawFishes(pen: PlazaPen) {
  const { wall, stone } = pen.tones;
  pen.block(rectangleAt(0, COUNTER_Y, 18, 4.6), vividOrPlain(pen.tones, ['#eef4f5', '#d9e6e8', '#a9c0c6'], wall), 0.34);
  for (let i = 0; i < FISH_COUNT; i++) {
    const color = vividOrPlain(pen.tones, FISH_COLORS[i % 3], stone[i % 2 ? 1 : 2]);
    pen.placed(-7.4 + i * 2.5, COUNTER_Y, 1.3 + pen.jitter(0.3), () => drawFish(pen, color));
  }
}

/** Un poisson, tête à gauche. */
function drawFish(pen: PlazaPen, color: string) {
  const body: Point[] = [
    [-1.7, 0],
    [-0.6, -0.72],
    [0.9, -0.5],
    [1.7, 0],
    [0.9, 0.5],
    [-0.6, 0.72],
    [-1.7, 0],
  ];
  pen.fillPolygon(
    [
      [1.5, 0],
      [2.4, -0.8],
      [2.4, 0.8],
    ],
    color,
  );
  pen.fillSmooth(body, color);
  pen.curve(body.slice(0, 4), 0.26, pen.tones.ink, 0.4);
  pen.curve(body.slice(3), 0.34, pen.tones.ink, 0.4);
  pen.fillDisc(-1.1, -0.15, 0.16, pen.tones.ink);
  pen.curve(
    [
      [-0.6, -0.5],
      [-0.4, 0],
      [-0.6, 0.5],
    ],
    0.2,
    pen.tones.hatch,
  );
}

/** Rouleaux d'étoffe de couleurs différentes. */
export function drawClothRolls(pen: PlazaPen) {
  CLOTH_COLORS.forEach((color, i) => {
    const x = -7.4 + i * 3.7,
      dye = dyedMaterial(vividOrPlain(pen.tones, color, pen.tones.thatch[i % 3]), 0.12, -0.25);
    pen.block(rectangleAt(x, COUNTER_Y, 2.7, 4.8), dye, 0.34, 0.6);
    for (const fold of [-0.6, 0.1, 0.7]) pen.line([x + fold, 3.4], [x + fold + 0.1, 7.6], 0.22, pen.tones.hatch);
    pen.fillDisc(x, 8, 0.95, dye[0], 0.5);
    pen.ring(x, 8, 0.6, 0.2);
  });
}

/** Deux rangées de miches rondes et de pains longs. */
export function drawLoaves(pen: PlazaPen) {
  for (let i = 0; i < LOAVES; i++) {
    const isLong = i % 3 === 0,
      x = -7.6 + (i % LOAVES_PER_ROW) * 3.05,
      y = 4.3 + Math.floor(i / LOAVES_PER_ROW) * 2.6,
      radiusX = isLong ? 1.5 : 1.15,
      radiusY = isLong ? 0.75 : 1,
      crust = Array.from({ length: 11 }, (_, k): Point => {
        const [unitX, unitY] = polarPoint((k / 10) * TAU, 1);
        return [x + unitX * radiusX, y + unitY * radiusY];
      });
    pen.fillDisc(x + 0.2, y + 0.25, radiusX, pen.tones.groundShadow, 0.9);
    pen.fillDisc(x, y, radiusX, vividOrPlain(pen.tones, BREAD_COLORS[i % 3], pen.tones.wall[i % 3]), radiusY);
    pen.curve(crust, 0.28, pen.tones.ink, 0.6);
    for (const cut of [-0.45, 0.05, 0.5])
      pen.line([x + cut - 0.15, y - 0.45], [x + cut + 0.2, y + 0.4], 0.24, pen.tones.hatch);
  }
}

/** Pots et cruches à deux anses, vus du dessus. */
export function drawPots(pen: PlazaPen) {
  for (let i = 0; i < POTS; i++) {
    const isFrontRow = i >= POTS_IN_BACK_ROW,
      hasHandles = i % 2 === 1,
      x = -8 + (i % POTS_IN_BACK_ROW) * 4 + (isFrontRow ? 2 : 0),
      y = isFrontRow ? 7.2 : 4.6,
      radius = hasHandles ? 1.5 : 1.15;
    pen.drum(x, y, radius, vividOrPlain(pen.tones, POT_GLAZES[i % 3], pen.tones.tile), 0.36, 0.7);
    pen.fillDisc(x, y, radius * 0.52, pen.tones.opening);
    pen.ring(x, y, radius * 0.55, 0.26);
    if (!hasHandles) continue;
    for (const side of [-1, 1]) {
      const handle: Point[] = [
        [x + side * radius * 0.8, y - 0.6],
        [x + side * (radius + 0.7), y],
        [x + side * radius * 0.8, y + 0.6],
      ];
      pen.curve(handle, 0.36, pen.tones.ink, 0.5);
    }
  }
}

/** Épées rangées côte à côte, et deux boucliers ronds. */
export function drawWeapons(pen: PlazaPen) {
  const { stone, tile } = pen.tones,
    steel: MaterialTones = vividOrPlain(pen.tones, ['#e3e9ea', '#b7c1c5', '#7c888e'], stone);
  for (let i = 0; i < SWORDS; i++) drawSword(pen, -8 + i * 2.5, steel[0]);
  drawShield(pen, 3.2, vividOrPlain(pen.tones, '#a8433a', tile[1]), steel);
  drawShield(pen, 7.2, vividOrPlain(pen.tones, '#4f6f8c', tile[2]), steel);
}

/** Une épée posée pointe vers l'auvent. */
function drawSword(pen: PlazaPen, x: number, steel: string) {
  const blade: Point[] = [
    [x - 0.42, 4.6],
    [x, 2.9],
    [x + 0.42, 4.6],
    [x + 0.3, 7],
    [x - 0.3, 7],
  ];
  pen.fillPolygon(blade, steel);
  pen.outline(blade, 0.28);
  pen.line([x, 3.6], [x, 6.8], 0.2, pen.tones.hatch);
  pen.line([x - 1, 7.1], [x + 1, 7.1], 0.55);
  pen.line([x, 7.1], [x, 8.5], 0.6, pen.tones.beam);
}

/** Un bouclier rond, son umbo d'acier et ses rivets. */
function drawShield(pen: PlazaPen, x: number, color: string, steel: MaterialTones) {
  const y = COUNTER_Y - 0.1;
  pen.drum(x, y, 1.85, dyedMaterial(color), 0.42, 0.8);
  pen.ring(x, y, 1.4, 0.22, pen.tones.hatch);
  pen.drum(x, y, 0.6, steel, 0.28);
  for (let i = 0; i < SHIELD_RIVETS; i++) {
    const [rivetX, rivetY] = polarPoint((i * TAU) / SHIELD_RIVETS, 1.6, x, y);
    pen.fillDisc(rivetX, rivetY, 0.16, pen.tones.ink);
  }
}
