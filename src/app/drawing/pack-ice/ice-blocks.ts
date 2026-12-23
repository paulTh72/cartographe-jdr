/**
 * ice-blocks
 * Les cinq blocs de glace dressés, validés sur planche : une face claire à gauche, une face à l'ombre à droite.
 * Étapes : ombre portée, faces, lits de glace et stries, neige tassée au pied, arête, contour cassé, éclats tombés.
 */
import { foldLine, inkLine } from '../biomes/biome-brush.js';
import { createVariantRandom, type VariantRandom } from '../grass/grass-brush.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { brokenLine, fillPolygon, tracePolygon } from './ice-brush.js';
import type { IceTones } from './ice-tones.js';

/** Un bloc posé sur la glace : son pied, sa taille, son modèle, et s'il est retourné. */
export interface IceBlock {
  x: number;
  y: number;
  size: number;
  variant: number;
  isMirrored: boolean;
}

/** Un modèle, pour une taille de 1 et le pied en (0, 0) : silhouette, face à l'ombre, arête entre les deux faces. */
interface BlockModel {
  outline: Point[];
  darkFace: Point[];
  ridge: Point[];
  /** La face à l'ombre est sous le bloc, pas à sa droite : elle le reste quand on le retourne. */
  isTilted?: boolean;
}

// prettier-ignore
const BLOCK_MODELS: BlockModel[] = [
  {
    outline: [[-0.95, 0.05], [-0.8, -0.62], [-0.28, -1.18], [0.12, -1.02], [0.62, -0.5], [0.86, 0.02], [0.3, 0.2], [-0.4, 0.2]],
    darkFace: [[0.12, -1.02], [0.62, -0.5], [0.86, 0.02], [0.3, 0.2], [0.02, -0.42]],
    ridge: [[-0.28, -1.18], [-0.06, -0.72], [0.02, -0.42], [0.3, 0.2]],
  },
  {
    outline: [[-0.7, 0.1], [-0.52, -0.95], [-0.18, -1.85], [0.16, -1.62], [0.4, -0.8], [0.62, 0.04], [0.1, 0.2]],
    darkFace: [[-0.18, -1.85], [0.16, -1.62], [0.4, -0.8], [0.62, 0.04], [0.1, 0.2], [0.06, -0.7]],
    ridge: [[-0.18, -1.85], [-0.02, -1.2], [0.06, -0.7], [0.1, 0.2]],
  },
  {
    outline: [[-1.15, -0.1], [-0.62, -0.72], [0.55, -1.12], [1.1, -0.78], [1.02, -0.1], [0.2, 0.24], [-0.5, 0.22]],
    darkFace: [[1.1, -0.78], [1.02, -0.1], [0.2, 0.24], [-0.5, 0.22], [-1.15, -0.1], [-0.02, -0.3]],
    ridge: [[-1.15, -0.1], [-0.5, -0.16], [-0.02, -0.3], [0.5, -0.52], [1.1, -0.78]],
    isTilted: true,
  },
  {
    outline: [[-0.62, 0.12], [-1.02, -0.5], [-0.72, -1.3], [-0.3, -1.42], [0.02, -0.78], [0.74, -0.62], [0.92, -0.04], [0.2, 0.22]],
    darkFace: [[-0.3, -1.42], [0.02, -0.78], [0.74, -0.62], [0.92, -0.04], [0.2, 0.22], [-0.14, -0.4]],
    ridge: [[-0.3, -1.42], [-0.3, -0.9], [-0.14, -0.4], [0.2, 0.22]],
  },
  {
    outline: [[-0.8, 0.08], [-0.66, -0.42], [-0.1, -0.72], [0.46, -0.56], [0.8, -0.02], [0.1, 0.2]],
    darkFace: [[0.46, -0.56], [0.8, -0.02], [0.1, 0.2], [0.14, -0.3]],
    ridge: [[-0.1, -0.72], [0.06, -0.5], [0.14, -0.3], [0.1, 0.2]],
  },
];
/** Nombre de modèles de blocs. */
export const ICE_BLOCK_VARIANTS = BLOCK_MODELS.length;

const CAST_SHADOW: Point[] = [
  [-0.5, 0.16],
  [0.2, 0.34],
  [1.75, 0.24],
  [1.35, -0.12],
  [0.5, -0.2],
];
/** Éclats tombés autour du pied : place, puis taille. */
const DEBRIS = [
  [1.12, 0.2, 0.13],
  [-1.15, 0.16, 0.1],
  [1.4, 0.06, 0.08],
];
const DEBRIS_OUTLINE: Point[] = [
  [-1, 0.3],
  [-0.4, -0.8],
  [0.5, -0.6],
  [1, 0.4],
  [0, 0.7],
];
const ICE_BEDS = 9;
const STREAKS = 8;
/** Largeur du contour pour une taille de 1 : plus appuyé à droite et au pied. */
const LIT_CONTOUR = 0.038;
const SHADED_CONTOUR = 0.062;

/** Dessine un bloc. */
export function drawIceBlock(c: CanvasRenderingContext2D, block: IceBlock, tones: IceTones) {
  const { x, y, size, variant, isMirrored } = block,
    model = BLOCK_MODELS[variant],
    side = isMirrored ? -1 : 1,
    place = ([modelX, modelY]: Point): Point => [x + modelX * size * side, y + modelY * size],
    outline = model.outline.map(place),
    random = createVariantRandom(variant * 31 + 9);
  c.globalAlpha = 0.3;
  fillPolygon(
    c,
    CAST_SHADOW.map(([modelX, modelY]): Point => [x + modelX * size, y + modelY * size]),
    tones.side,
  );
  c.globalAlpha = 1;
  c.save();
  tracePolygon(c, outline);
  c.clip();
  paintFaces(c, block, model, outline, model.darkFace.map(place), tones);
  drawIceBeds(c, block, model, tones, random);
  drawStreaks(c, block, model, tones, random);
  packSnowAtFoot(c, block, tones);
  c.restore();
  const ridge = model.ridge.map(place);
  brokenLine(
    c,
    ridge.map(([pointX, pointY]): Point => [pointX - size * 0.035, pointY]),
    size * 0.07,
    tones.snow,
  );
  inkLine(c, ridge, size * 0.05, tones.ink, 3);
  inkOutline(c, block, outline, tones);
  dropDebris(c, block, tones);
}

/** La face claire et la face à l'ombre ; l'ombre reste à droite même quand le bloc est retourné. */
function paintFaces(
  c: CanvasRenderingContext2D,
  { x, y, size, isMirrored }: IceBlock,
  model: BlockModel,
  outline: Point[],
  secondFace: Point[],
  tones: IceTones,
) {
  const light = c.createLinearGradient(x - size, y - size * 1.4, x + size * 0.6, y),
    dark = c.createLinearGradient(x, y - size * 1.5, x + size * 0.5, y + size * 0.2),
    isSwapped = isMirrored && !model.isTilted;
  light.addColorStop(0, tones.snow);
  light.addColorStop(1, tones.mid);
  dark.addColorStop(0, tones.shade);
  dark.addColorStop(1, tones.side);
  fillPolygon(c, outline, isSwapped ? dark : light);
  fillPolygon(c, secondFace, isSwapped ? light : dark);
}

/** Un trait de `points` donnés pour un bloc de taille 1 (x, y, x, y…). */
function markBlock(
  c: CanvasRenderingContext2D,
  { x, y, size }: IceBlock,
  points: number[],
  mark: { width: number; color: string; opacity: number },
) {
  const placed = points.map((length, i) => (i % 2 ? y : x) + length * size);
  foldLine(c, placed as Parameters<typeof foldLine>[1], size * mark.width, mark.color, mark.opacity);
}

/** Lits de glace couchés dans la masse. */
function drawIceBeds(
  c: CanvasRenderingContext2D,
  block: IceBlock,
  model: BlockModel,
  tones: IceTones,
  random: VariantRandom,
) {
  const top = Math.min(...model.outline.map((point) => point[1]));
  for (let bed = 0; bed < ICE_BEDS; bed++) {
    const left = -0.9 + random() * 1.8,
      height = top * 0.8 * random() + 0.05,
      length = 0.16 + random() * 0.3,
      points = [left, height, left + length / 2, height - 0.03 + length * 0.14, left + length, height + length * 0.3];
    markBlock(c, block, points, { width: 0.03, color: tones.line, opacity: 0.6 });
  }
}

/** Stries debout sur la face à l'ombre ; aucune sur un bloc retourné, dont cette face est éclairée. */
function drawStreaks(
  c: CanvasRenderingContext2D,
  block: IceBlock,
  { darkFace, isTilted }: BlockModel,
  tones: IceTones,
  random: VariantRandom,
) {
  if (block.isMirrored && !isTilted) return;
  const side = block.isMirrored ? -1 : 1,
    faceX = (darkFace.reduce((sum, point) => sum + point[0], 0) / darkFace.length) * side,
    faceY = darkFace.reduce((sum, point) => sum + point[1], 0) / darkFace.length;
  for (let streak = 0; streak < STREAKS; streak++) {
    const left = faceX + (random() - 0.5) * 0.75,
      height = faceY + (random() - 0.5) * 0.8,
      length = 0.2 + random() * 0.34,
      width = 0.03 + random() * 0.03,
      isDark = streak % 3 > 0,
      points = [left, height, left + 0.05, height + length / 2, left + 0.02, height + length];
    markBlock(c, block, points, { width, color: isDark ? tones.ink : tones.mid, opacity: isDark ? 0.5 : 0.75 });
  }
}

/** Neige tassée au pied du bloc. */
function packSnowAtFoot(c: CanvasRenderingContext2D, { x, y, size }: IceBlock, tones: IceTones) {
  c.globalAlpha = 0.85;
  c.fillStyle = tones.snow;
  c.beginPath();
  c.moveTo(x - size * 1.2, y + size * 0.3);
  c.quadraticCurveTo(x - size * 0.5, y - size * 0.16, x - size * 0.05, y + size * 0.1);
  c.quadraticCurveTo(x + size * 0.4, y - size * 0.02, x + size * 1.2, y + size * 0.3);
  c.fill();
  c.globalAlpha = 1;
}

/** Contour cassé : chaque arête a sa pression, et un léger coude. */
function inkOutline(c: CanvasRenderingContext2D, { x, y, size, variant }: IceBlock, outline: Point[], tones: IceTones) {
  c.strokeStyle = tones.ink;
  c.lineCap = c.lineJoin = 'round';
  outline.forEach((start, i) => {
    const end = outline[(i + 1) % outline.length],
      // suite irrégulière mais fixe, de 0 à 0,9
      pressure = (((i + 1) * 37 + variant * 13) % 10) / 10,
      middleX = (start[0] + end[0]) / 2,
      middleY = (start[1] + end[1]) / 2,
      isShaded = middleX > x || middleY > y - size * 0.2;
    c.lineWidth = size * (isShaded ? SHADED_CONTOUR : LIT_CONTOUR) * (0.8 + pressure * 0.5);
    c.beginPath();
    c.moveTo(...start);
    c.lineTo(middleX + (pressure - 0.5) * size * 0.07, middleY + (0.5 - pressure) * size * 0.06);
    c.lineTo(...end);
    c.stroke();
  });
}

/** Trois éclats tombés à côté. */
function dropDebris(c: CanvasRenderingContext2D, { x, y, size, isMirrored }: IceBlock, tones: IceTones) {
  for (const [shiftX, shiftY, radius] of DEBRIS) {
    const centerX = shiftX * (isMirrored ? -1 : 1);
    fillPolygon(
      c,
      DEBRIS_OUTLINE.map(
        ([pointX, pointY]): Point => [x + (centerX + pointX * radius) * size, y + (shiftY + pointY * radius) * size],
      ),
      tones.top,
    );
    c.strokeStyle = tones.ink;
    c.lineWidth = size * 0.035;
    c.stroke();
  }
}
