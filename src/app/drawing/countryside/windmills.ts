/**
 * windmills
 * Les trois moulins à vent de la carte du monde, dessinés une fois pour toutes :
 *  - le moulin sur pivot : caisse de bois sur un chevalet, avec sa queue et son échelle ;
 *  - le moulin tour : tour de pierre conique coiffée d'un bonnet de chaume ;
 *  - le moulin à galerie : tour de bois à pans sur un socle de pierre, avec sa galerie.
 * Les ailes sont tournées d'un angle différent dans chaque variante.
 */
import { createVariantRandom, randomBetween } from '../grass/grass-brush.js';
import {
  drawGroundShadow,
  drawHatches,
  fillEllipse,
  fillFace,
  insidePolygon,
  penOutline,
  penStroke,
  type Point,
} from './countryside-brush.js';
import type { CountrysideTones } from './countryside-tones.js';

/** Épaisseur du contour, et des hachures. */
const OUTLINE_WIDTH = 0.34;
const HATCH_WIDTH = 0.2;
/** Une aile : sa toile commence à tant de sa longueur depuis le moyeu, et fait tant de large. */
const SAIL_CLOTH_START = 0.24;
const SAIL_WIDTH_SHARE = 0.26;
/** Barreaux du treillis d'une aile. */
const SAIL_BARS = 6;
/** Graine figée des pierres du moulin tour. */
const TOWER_MILL_SEED = 8202;

/** Un point à `distance` du moyeu dans la direction `angle`, décalé de `side` sur le côté. */
function alongSail(hub: Point, angle: number, distance: number, side: number): Point {
  return [
    hub[0] + Math.cos(angle) * distance - Math.sin(angle) * side,
    hub[1] + Math.sin(angle) * distance + Math.cos(angle) * side,
  ];
}

/** Une aile : la vergue, la toile tendue d'un côté et son treillis. */
function drawSail(c: CanvasRenderingContext2D, tones: CountrysideTones, hub: Point, angle: number, length: number) {
  const width = length * SAIL_WIDTH_SHARE,
    start = length * SAIL_CLOTH_START,
    cloth: Point[] = [
      alongSail(hub, angle, start, 0),
      alongSail(hub, angle, length, 0),
      alongSail(hub, angle, length, width),
      alongSail(hub, angle, start, width * 0.85),
    ];
  fillFace(c, tones, cloth, tones.wall[0]);
  // le côté de la toile tourné vers le bas est à l'ombre
  if (Math.sin(angle + Math.PI / 2) > 0)
    insidePolygon(c, cloth, () =>
      fillFace(
        c,
        tones,
        cloth.map(([x, y]) => [x + 0.5, y + 0.6] as Point),
        tones.wall[1],
      ),
    );
  const bars: number[][] = [];
  for (let i = 1; i < SAIL_BARS; i++) {
    const distance = start + ((length - start) * i) / SAIL_BARS;
    bars.push([...alongSail(hub, angle, distance, 0), ...alongSail(hub, angle, distance, width * 0.95)]);
  }
  bars.push([...alongSail(hub, angle, start, width * 0.45), ...alongSail(hub, angle, length, width * 0.5)]);
  drawHatches(c, bars, HATCH_WIDTH, tones.hatch);
  penOutline(c, tones, cloth, OUTLINE_WIDTH * 0.7);
  penStroke(c, hub, alongSail(hub, angle, length + 0.3, 0), OUTLINE_WIDTH * 1.6, tones.beam, 0.01);
}

/** Les quatre ailes en croix autour du moyeu, tournées de `angle`. */
function drawSails(c: CanvasRenderingContext2D, tones: CountrysideTones, hub: Point, length: number, angle: number) {
  for (let i = 0; i < 4; i++) drawSail(c, tones, hub, angle + (i * Math.PI) / 2, length);
  fillEllipse(c, hub[0], hub[1], 0.75, 0.75, tones.beam);
  fillEllipse(c, hub[0] - 0.2, hub[1] - 0.2, 0.25, 0.25, tones.wood[0]);
}

/** Le moulin sur pivot. */
function drawPostMill(c: CanvasRenderingContext2D, tones: CountrysideTones) {
  drawGroundShadow(c, tones, 0.5, 6, 6);
  // chevalet : deux jambes, la poutre et le pivot
  penStroke(c, [-4, 6], [0, 1.5], 0.7, tones.beam);
  penStroke(c, [4, 6], [0, 1.5], 0.8, tones.beam);
  penStroke(c, [-3, 4.5], [3, 4.5], 0.6, tones.beam);
  penStroke(c, [0, 6], [0, 0], 0.9, tones.beam, 0.01);
  // queue et échelle, du dos de la caisse jusqu'au sol
  penStroke(c, [-1.5, -1], [-7, 6], 0.55, tones.beam);
  penStroke(c, [-0.5, -0.5], [-5.8, 6.2], 0.45, tones.beam);
  const rungs: number[][] = [];
  for (let i = 1; i < 6; i++) rungs.push([-1.5 - i * 0.92, -1 + i * 1.17, -0.5 - i * 0.88, -0.5 + i * 1.12]);
  drawHatches(c, rungs, HATCH_WIDTH * 1.4, tones.beam);
  drawPostMillBody(c, tones);
  drawSails(c, tones, [0.3, -6.4], 9.5, 0.32);
}

/** La caisse du moulin sur pivot : face en planches, flanc à l'ombre, toit en dos d'âne. */
function drawPostMillBody(c: CanvasRenderingContext2D, tones: CountrysideTones) {
  const front: Point[] = [
      [-2.8, 0],
      [2.6, 0],
      [2.6, -8.5],
      [-2.8, -8.5],
    ],
    side: Point[] = [
      [2.6, 0],
      [4.4, -1.4],
      [4.4, -9.6],
      [2.6, -8.5],
    ],
    roof: Point[] = [
      [-3.2, -8.4],
      [2.9, -8.4],
      [4.8, -9.6],
      [2.4, -11.6],
      [-0.8, -11.2],
    ];
  fillFace(c, tones, side, tones.wood[2]);
  fillFace(c, tones, front, tones.wood[1]);
  insidePolygon(c, front, () => {
    const planks: number[][] = [];
    for (let y = -7.6; y < 0; y += 1.1) planks.push([-2.8, y, 2.6, y + 0.1]);
    drawHatches(c, planks, HATCH_WIDTH, tones.hatch);
    penStroke(c, [-2.5, -8.1], [-2.4, -1], 0.4, tones.wood[0]);
  });
  insidePolygon(c, side, () => {
    const hatches: number[][] = [];
    for (let x = 2.9; x < 4.4; x += 0.45) hatches.push([x, 1, x, -10]);
    drawHatches(c, hatches, HATCH_WIDTH, tones.hatch);
  });
  fillFace(c, tones, roof, tones.wood[1]);
  penStroke(c, [-2.6, -9], [1.8, -11.1], 0.45, tones.wood[0]);
  c.fillStyle = tones.opening;
  c.fillRect(-1.6, -3.6, 1.1, 1.6);
  for (const shape of [side, front, roof]) penOutline(c, tones, shape, OUTLINE_WIDTH);
}

/** Le moulin tour. */
function drawTowerMill(c: CanvasRenderingContext2D, tones: CountrysideTones) {
  const random = createVariantRandom(TOWER_MILL_SEED),
    tower: Point[] = [
      [-3.8, 6],
      [3.8, 6],
      [2.5, -7],
      [-2.5, -7],
    ];
  drawGroundShadow(c, tones, 1, 6, 6);
  fillFace(c, tones, tower, tones.stone[1]);
  insidePolygon(c, tower, () => {
    fillFace(
      c,
      tones,
      [
        [1.2, 7],
        [5, 7],
        [4, -8],
        [0.8, -8],
      ],
      tones.stone[2],
    );
    const courses: number[][] = [];
    for (let y = -5.5; y < 6; y += 1.5) {
      const halfWidth = 2.5 + ((y + 7) / 13) * 1.3;
      courses.push([-halfWidth, y + randomBetween(random, -0.2, 0.2), halfWidth * 0.2, y + 0.3]);
    }
    drawHatches(c, courses, HATCH_WIDTH, tones.hatch);
    const hatches: number[][] = [];
    for (let x = 1.6; x < 4; x += 0.5) hatches.push([x + 0.6, 6.5, x - 0.2, -7.5]);
    drawHatches(c, hatches, HATCH_WIDTH, tones.hatch);
    penStroke(c, [-3.2, 5], [-2.2, -6.3], 0.5, tones.stone[0]);
  });
  c.fillStyle = tones.opening;
  c.beginPath();
  c.moveTo(-1, 6);
  c.lineTo(-1, 3.8);
  c.quadraticCurveTo(-0.3, 3, 0.4, 3.8);
  c.lineTo(0.4, 6);
  c.fill();
  c.fillRect(-0.6, -2.5, 0.9, 1.3);
  penOutline(c, tones, tower, OUTLINE_WIDTH);
  drawThatchCap(c, tones);
  drawSails(c, tones, [0, -8.4], 10, 0.8);
}

/** Bonnet de chaume en cloche sur le moulin tour. */
function drawThatchCap(c: CanvasRenderingContext2D, tones: CountrysideTones) {
  const cap: Point[] = [
    [-3.1, -6.8],
    [3.1, -6.8],
    [2.6, -8.6],
    [1.2, -10.4],
    [-0.2, -10.9],
    [-1.6, -10.2],
    [-2.7, -8.6],
  ];
  fillFace(c, tones, cap, tones.thatch[1]);
  insidePolygon(c, cap, () => {
    fillFace(
      c,
      tones,
      cap.map(([x, y]) => [x + 1.3, y + 0.5] as Point),
      tones.thatch[2],
    );
    const straws: number[][] = [];
    for (let x = -2.6; x < 3; x += 0.55) straws.push([x * 0.5, -10.6, x, -6.8]);
    drawHatches(c, straws, HATCH_WIDTH, tones.hatch);
  });
  penStroke(c, [-2.2, -8.4], [-0.6, -10.4], 0.45, tones.thatch[0]);
  penOutline(c, tones, cap, OUTLINE_WIDTH);
}

/** Le moulin à galerie. */
function drawSmockMill(c: CanvasRenderingContext2D, tones: CountrysideTones) {
  const base: Point[] = [
    [-4.4, 6],
    [4.4, 6],
    [4, 2.6],
    [-4, 2.6],
  ];
  drawGroundShadow(c, tones, 1, 6, 6.5);
  fillFace(c, tones, base, tones.stone[1]);
  insidePolygon(c, base, () =>
    fillFace(
      c,
      tones,
      [
        [1.8, 7],
        [5, 7],
        [5, 2],
        [1.6, 2],
      ],
      tones.stone[2],
    ),
  );
  penOutline(c, tones, base, OUTLINE_WIDTH);
  drawSmockTower(c, tones);
  // galerie : plancher et garde-corps tout autour, à mi-hauteur
  penStroke(c, [-5.6, 2.6], [5.6, 2.6], 0.75, tones.beam, 0.01);
  const railing: number[][] = [];
  for (let x = -5.2; x <= 5.4; x += 1.3) railing.push([x, 2.6, x, 1]);
  railing.push([-5.4, 1.1, 5.4, 1.1]);
  drawHatches(c, railing, HATCH_WIDTH * 1.5, tones.beam);
  drawBoatCap(c, tones);
  drawSails(c, tones, [0.2, -8.2], 9.5, 0.05);
}

/** La tour de bois à pans : trois pans visibles, du plus clair au plus sombre, bardés de planches. */
function drawSmockTower(c: CanvasRenderingContext2D, tones: CountrysideTones) {
  const left: Point[] = [
      [-3.6, 2.6],
      [-1.4, 2.6],
      [-0.8, -7],
      [-2.1, -7],
    ],
    middle: Point[] = [
      [-1.4, 2.6],
      [1.4, 2.6],
      [0.8, -7],
      [-0.8, -7],
    ],
    right: Point[] = [
      [1.4, 2.6],
      [3.6, 2.6],
      [2.1, -7],
      [0.8, -7],
    ],
    facets: [Point[], string][] = [
      [left, tones.wood[0]],
      [middle, tones.wood[1]],
      [right, tones.wood[2]],
    ];
  for (const [facet, color] of facets) {
    fillFace(c, tones, facet, color);
    insidePolygon(c, facet, () => {
      const boards: number[][] = [];
      for (let y = -6.2; y < 2.6; y += 0.9) boards.push([-4, y, 4, y + 0.15]);
      drawHatches(c, boards, HATCH_WIDTH * 0.9, tones.hatch);
    });
  }
  c.fillStyle = tones.opening;
  c.fillRect(-0.45, -3.6, 0.9, 1.2);
  for (const [facet] of facets) penOutline(c, tones, facet, OUTLINE_WIDTH);
}

/** Bonnet en carène renversée, en bois, sur le moulin à galerie. */
function drawBoatCap(c: CanvasRenderingContext2D, tones: CountrysideTones) {
  const cap: Point[] = [
    [-2.8, -6.8],
    [2.8, -6.8],
    [2.2, -8.6],
    [0, -10],
    [-2.2, -8.6],
  ];
  fillFace(c, tones, cap, tones.tile[1]);
  insidePolygon(c, cap, () =>
    fillFace(
      c,
      tones,
      cap.map(([x, y]) => [x + 1.2, y + 0.4] as Point),
      tones.tile[2],
    ),
  );
  penStroke(c, [-2, -8.2], [-0.3, -9.6], 0.4, tones.tile[0]);
  penOutline(c, tones, cap, OUTLINE_WIDTH);
}

/** Les trois moulins à vent, dans l'ordre de la planche. */
export const WINDMILL_VARIANTS = [drawPostMill, drawTowerMill, drawSmockMill];
