/**
 * lighthouse-tower
 * La tour ronde d'un phare, peinte en couches : aplat, bandes peintes, ombre tournante à droite, assises de pierre,
 * hachures, rehaut à gauche, contour. Les assises et les bandes suivent la rondeur de la tour.
 */
import { drawHatches, fillFace, insidePolygon, type Point } from '../countryside/countryside-brush.js';
import type { MaterialTones } from '../countryside/countryside-tones.js';
import { randomBetween, type VariantRandom } from '../grass/grass-brush.js';
import { fillPolygonFlat, HATCH_WIDTH, inkCurve, OUTLINE_WIDTH, type LighthouseTones } from './lighthouse-brush.js';

/** Creux d'un anneau de la tour, vu d'un peu haut (part de la demi-largeur). */
const RING_DEPTH = 0.24;
/** Points par bord et par anneau. */
const EDGE_STEPS = 8;
/** Écart entre deux hachures d'ombre, en hauteur. */
const SHADE_HATCH_SPACING = 0.62;
/** Longueur moyenne d'un bloc de pierre, en part de la largeur de la tour. */
const STONE_LENGTH = 0.55;

/** Une tour ronde : `flare` au-dessus de 1 élargit surtout le pied, comme un tronc d'arbre. */
export interface TowerShape {
  x: number;
  baseY: number;
  topY: number;
  baseHalfWidth: number;
  topHalfWidth: number;
  flare: number;
  material: MaterialTones;
  /** Bandes peintes, du bas (0) vers le haut (1) de la tour. */
  bands?: [number, number][];
  /** Nombre d'assises de pierre visibles (0 : mur enduit). */
  courses: number;
}

/** Point de la tour à la hauteur `t` (0 en bas, 1 en haut) et à `side` du bord gauche (-1) au bord droit (1). */
export function towerPoint(tower: TowerShape, t: number, side: number): Point {
  const spread = Math.pow(1 - t, tower.flare),
    halfWidth = tower.topHalfWidth + (tower.baseHalfWidth - tower.topHalfWidth) * spread,
    y = tower.baseY + (tower.topY - tower.baseY) * t;
  return [tower.x + side * halfWidth, y + Math.sqrt(Math.max(0, 1 - side * side)) * halfWidth * RING_DEPTH];
}

/** Morceau d'anneau de la tour à la hauteur `t`, de `from` à `to`. */
function towerRing(tower: TowerShape, t: number, from = -1, to = 1): Point[] {
  return Array.from({ length: EDGE_STEPS + 1 }, (_, i) => towerPoint(tower, t, from + ((to - from) * i) / EDGE_STEPS));
}

/** Ligne verticale de la tour, du pied au sommet, à `side` du centre. */
function towerMeridian(tower: TowerShape, side: number, from = 0, to = 1): Point[] {
  return Array.from({ length: EDGE_STEPS + 1 }, (_, i) =>
    towerPoint(tower, from + ((to - from) * i) / EDGE_STEPS, side),
  );
}

/** Tranche de la tour entre deux hauteurs et deux côtés. */
function towerPatch(tower: TowerShape, low: number, high: number, left = -1, right = 1): Point[] {
  return [
    ...towerRing(tower, low, left, right),
    ...towerMeridian(tower, right, low, high),
    ...towerRing(tower, high, left, right).reverse(),
    ...towerMeridian(tower, left, low, high).reverse(),
  ];
}

/** Dessine la tour, en couches. */
export function drawRoundTower(
  c: CanvasRenderingContext2D,
  tones: LighthouseTones,
  random: VariantRandom,
  tower: TowerShape,
) {
  const outline = towerPatch(tower, 0, 1);
  fillFace(c, tones, outline, tower.material[1]);
  insidePolygon(c, outline, () => {
    c.globalAlpha = 0.8;
    fillPolygonFlat(c, towerPatch(tower, 0, 1, -0.85, -0.35), tower.material[0]);
    c.globalAlpha = 1;
    for (const [low, high] of tower.bands || []) paintBand(c, tones, tower, low, high);
    paintTowerShade(c, tower);
    if (tower.courses) drawCourses(c, tones, random, tower);
    drawShadeHatches(c, tones, tower);
  });
  inkCurve(c, towerMeridian(tower, -1), OUTLINE_WIDTH, tones.ink);
  inkCurve(c, towerMeridian(tower, 1), OUTLINE_WIDTH * 1.4, tones.ink);
  inkCurve(c, towerRing(tower, 0), OUTLINE_WIDTH * 1.1, tones.ink);
}

/** Une bande peinte, avec son reflet à gauche et ses deux bords à la plume. */
function paintBand(c: CanvasRenderingContext2D, tones: LighthouseTones, tower: TowerShape, low: number, high: number) {
  fillPolygonFlat(c, towerPatch(tower, low, high), tones.band[1]);
  fillPolygonFlat(c, towerPatch(tower, low, high, -0.8, -0.4), tones.band[0]);
  inkCurve(c, towerRing(tower, low), HATCH_WIDTH, tones.ink);
  inkCurve(c, towerRing(tower, high), HATCH_WIDTH, tones.ink);
}

/** L'ombre qui tourne avec la rondeur : deux voiles de plus en plus étroits sur la droite. */
function paintTowerShade(c: CanvasRenderingContext2D, tower: TowerShape) {
  c.globalAlpha = 0.42;
  fillPolygonFlat(c, towerPatch(tower, 0, 1, 0.2, 1), tower.material[2]);
  fillPolygonFlat(c, towerPatch(tower, 0, 1, 0.62, 1), tower.material[2]);
  c.globalAlpha = 1;
}

/** Les assises de pierre : anneaux interrompus et joints décalés d'un rang à l'autre. */
function drawCourses(c: CanvasRenderingContext2D, tones: LighthouseTones, random: VariantRandom, tower: TowerShape) {
  const joints: number[][] = [];
  for (let row = 1; row <= tower.courses; row++) {
    const t = row / (tower.courses + 1),
      below = (row - 1) / (tower.courses + 1);
    inkCurve(c, towerRing(tower, t, randomBetween(random, -1, -0.75), 1), HATCH_WIDTH * 0.9, tones.hatch);
    for (let side = -0.9 + random() * STONE_LENGTH; side < 0.95; side += STONE_LENGTH * randomBetween(random, 0.8, 1.2))
      joints.push([...towerPoint(tower, t, side), ...towerPoint(tower, below, side)]);
  }
  drawHatches(c, joints, HATCH_WIDTH * 0.75, tones.hatch);
}

/** Petites hachures courbes du côté à l'ombre, de longueurs alternées. */
function drawShadeHatches(c: CanvasRenderingContext2D, tones: LighthouseTones, tower: TowerShape) {
  const count = Math.floor((tower.baseY - tower.topY) / SHADE_HATCH_SPACING);
  for (let i = 0; i < count; i++)
    inkCurve(c, towerRing(tower, i / count, i % 2 ? 0.45 : 0.62, 0.98), HATCH_WIDTH * 0.9, tones.hatch);
}

/** Porte cintrée au pied de la tour, avec son encadrement clair. */
export function drawTowerDoor(
  c: CanvasRenderingContext2D,
  tones: LighthouseTones,
  x: number,
  y: number,
  halfWidth: number,
  height: number,
) {
  const frame = 0.45;
  const traceArch = (margin: number) => {
    c.beginPath();
    c.moveTo(x - halfWidth - margin, y);
    c.lineTo(x - halfWidth - margin, y - height + halfWidth);
    c.arc(x, y - height + halfWidth, halfWidth + margin, Math.PI, 0);
    c.lineTo(x + halfWidth + margin, y);
    c.closePath();
    c.fill();
  };
  c.fillStyle = tones.stone[0];
  traceArch(frame);
  c.fillStyle = tones.opening;
  traceArch(0);
  drawHatches(c, [[x - halfWidth * 0.3, y - 0.2, x - halfWidth * 0.3, y - height + 0.5]], HATCH_WIDTH, tones.wood[1]);
}

/** Petite fenêtre cintrée, avec son appui clair. */
export function drawTowerWindow(c: CanvasRenderingContext2D, tones: LighthouseTones, x: number, y: number) {
  c.fillStyle = tones.opening;
  c.beginPath();
  c.moveTo(x - 0.5, y);
  c.lineTo(x - 0.5, y - 1.1);
  c.arc(x, y - 1.1, 0.5, Math.PI, 0);
  c.lineTo(x + 0.5, y);
  c.closePath();
  c.fill();
  drawHatches(c, [[x - 0.85, y + 0.2, x + 0.85, y + 0.2]], HATCH_WIDTH * 1.6, tones.stone[0]);
}
