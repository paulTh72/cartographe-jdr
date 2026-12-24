/**
 * rampart
 * Dessin du rempart de pierre des plans de ville (choisi sur la planche de #119) :
 * ombre portée vers la campagne, corps de pierre, chemin de ronde clair, assises de pierres,
 * créneaux côté campagne, contour à la plume effilé et rehaut du côté éclairé.
 * Le tracé enregistré (`'rempart'`) ne change pas : les cartes d'avant prennent ce dessin.
 */
import { taperedStroke } from '../sea-waves/wave-brush.js';
import type { WallPalette } from './wall-palette.js';
import { isInkStyle, wallPalette } from './wall-palette.js';
import {
  type WallSample,
  facingLight,
  lineBeside,
  outwardSideOf,
  sampleAlongWall,
  strokeAlong,
} from './wall-geometry.js';

/** Largeur du rempart (en unités de dessin, avant la largeur choisie pour le tracé). */
const RAMPART_WIDTH = 12;
/** Décalage de l'ombre portée vers la campagne. */
const SHADOW_OFFSET = 2.8;
/** Largeur du chemin de ronde, en part de la largeur du mur. */
const WALKWAY_SHARE = 0.44;
/** Décalage du chemin de ronde vers la ville, en part de la largeur du mur : les créneaux sont côté campagne. */
const WALKWAY_SHIFT_SHARE = 0.12;
/** Écart entre deux créneaux, et leur taille le long du mur et en travers. */
const MERLON_SPACING = 3.8;
const MERLON_LENGTH = 2.3;
const MERLON_DEPTH = 2.6;
/** Longueur des pierres des assises, côté ville et sous le chemin de ronde. */
const INNER_STONE_LENGTH = 3.4;
const WALKWAY_STONE_LENGTH = 2.6;
/** Épaisseur du contour à la plume : la plus fine et la plus épaisse, côté campagne puis côté ville. */
const OUTER_OUTLINE_WIDTHS = [0.7, 1.9];
const INNER_OUTLINE_WIDTHS = [0.4, 1.1];
/** Espacement des points qui suivent le mur pour les traits continus. */
const SAMPLE_SPACING = 1;

/**
 * Dessine le rempart. `pass` 0 : son ombre seule ; 1 : le mur ; sans `pass` : les deux.
 * L'ombre passe d'abord pour tous les murs, pour ne pas assombrir un mur voisin.
 */
export function drawRampart(
  c: CanvasRenderingContext2D,
  points: number[][],
  widthFactor: number,
  pass?: number,
  townCenter?: number[],
) {
  const palette = wallPalette(),
    outwardSide = outwardSideOf(points, townCenter),
    width = RAMPART_WIDTH * widthFactor,
    samples = sampleAlongWall(points, SAMPLE_SPACING, outwardSide);
  if (pass !== 1) drawRampartShadow(c, samples, width, palette);
  if (pass === 0) return;
  strokeAlong(c, lineBeside(samples, 0), width + 1.2, palette.outline);
  strokeAlong(c, lineBeside(samples, 0), width, palette.stone);
  strokeAlong(c, lineBeside(samples, -width * WALKWAY_SHIFT_SHARE), width * WALKWAY_SHARE, palette.walkway);
  drawStoneCourses(c, points, outwardSide, width, palette);
  drawMerlons(c, sampleAlongWall(points, MERLON_SPACING, outwardSide), width / 2 - 1.6, palette);
  drawPenOutline(c, samples, width / 2 + 0.4, OUTER_OUTLINE_WIDTHS, palette.outline);
  drawPenOutline(c, samples, -width / 2 - 0.3, INNER_OUTLINE_WIDTHS, palette.outline);
  drawLitEdge(c, samples, -width / 2 + 0.8, palette.highlight);
}

/** Ombre portée vers la campagne ; à l'encre, des hachures du côté à l'ombre. */
function drawRampartShadow(c: CanvasRenderingContext2D, samples: WallSample[], width: number, palette: WallPalette) {
  strokeAlong(c, lineBeside(samples, SHADOW_OFFSET), width, palette.shadow);
  if (!isInkStyle()) return;
  c.strokeStyle = palette.joint;
  c.lineWidth = 0.45;
  c.beginPath();
  for (let i = 0; i < samples.length; i += 2) {
    const sample = samples[i];
    if (facingLight(sample, 1) > 0.1) continue;
    const from = width / 2 + 0.5,
      to = width / 2 + 3.5;
    c.moveTo(sample.x + sample.outwardX * from, sample.y + sample.outwardY * from);
    c.lineTo(
      sample.x + sample.outwardX * to + sample.tangentX * 1.2,
      sample.y + sample.outwardY * to + sample.tangentY * 1.2,
    );
  }
  c.stroke();
}

/** Les assises : joints des pierres côté ville et sous le chemin de ronde, en quinconce d'une rangée à l'autre. */
function drawStoneCourses(
  c: CanvasRenderingContext2D,
  points: number[][],
  outwardSide: number,
  width: number,
  palette: WallPalette,
) {
  const walkwayCenter = -width * WALKWAY_SHIFT_SHARE,
    walkwayHalf = (width * WALKWAY_SHARE) / 2;
  drawStoneJoints(
    c,
    sampleAlongWall(points, INNER_STONE_LENGTH, outwardSide),
    -width / 2 + 0.6,
    -width * 0.36,
    palette,
  );
  drawStoneJoints(
    c,
    sampleAlongWall(points, WALKWAY_STONE_LENGTH, outwardSide),
    walkwayCenter - walkwayHalf,
    walkwayCenter + walkwayHalf,
    palette,
  );
}

/** Joints d'une bande de pierres entre deux décalages : deux rangées, et la ligne qui les sépare. */
function drawStoneJoints(
  c: CanvasRenderingContext2D,
  samples: WallSample[],
  inner: number,
  outer: number,
  palette: WallPalette,
) {
  const middle = (inner + outer) / 2;
  c.strokeStyle = palette.joint;
  c.lineWidth = 0.45;
  c.beginPath();
  samples.forEach((sample, i) => {
    // Une pierre sur sept est plus longue : on saute son joint, sinon l'appareil paraît tiré à la règle.
    if (i % 7 === 3) return;
    const [from, to] = i % 2 ? [inner, middle] : [middle, outer];
    c.moveTo(sample.x + sample.outwardX * from, sample.y + sample.outwardY * from);
    c.lineTo(sample.x + sample.outwardX * to, sample.y + sample.outwardY * to);
  });
  c.stroke();
  strokeAlong(c, lineBeside(samples, middle), 0.35, palette.joint);
}

/** Créneaux : un petit bloc de pierre tous les `MERLON_SPACING`, avec son ombre et un rehaut en haut à gauche. */
function drawMerlons(c: CanvasRenderingContext2D, samples: WallSample[], offset: number, palette: WallPalette) {
  for (const sample of samples) {
    c.save();
    c.translate(sample.x + sample.outwardX * offset, sample.y + sample.outwardY * offset);
    c.rotate(Math.atan2(sample.tangentY, sample.tangentX));
    drawStoneBlock(c, MERLON_LENGTH, MERLON_DEPTH, palette);
    c.restore();
  }
}

/** Un bloc de pierre vu du dessus, centré : ombre, pierre, contour et rehaut. Sert aux créneaux et aux tours. */
export function drawStoneBlock(c: CanvasRenderingContext2D, length: number, depth: number, palette: WallPalette) {
  c.fillStyle = palette.stoneDark;
  c.fillRect(-length / 2 + 0.35, -depth / 2 + 0.35, length, depth);
  c.fillStyle = palette.merlon;
  c.fillRect(-length / 2, -depth / 2, length, depth);
  c.strokeStyle = palette.outline;
  c.lineWidth = 0.4;
  c.strokeRect(-length / 2, -depth / 2, length, depth);
  c.globalAlpha = 0.55;
  c.fillStyle = palette.highlight;
  c.fillRect(-length / 2 + 0.3, -depth / 2 + 0.3, length * 0.45, 0.5);
  c.globalAlpha = 1;
}

/** Contour à la plume le long d'un bord : plus épais à l'ombre, plus fin à la lumière, et qui ondule un peu. */
function drawPenOutline(
  c: CanvasRenderingContext2D,
  samples: WallSample[],
  offset: number,
  [thinnest, thickest]: number[],
  color: string,
) {
  const line = lineBeside(samples, offset);
  if (line.length < 3) return;
  const side = Math.sign(offset);
  const widthAt = (t: number) => {
    const sample = samples[Math.min(samples.length - 1, Math.floor(t * samples.length))];
    const shade = -facingLight(sample, side);
    return thinnest + (thickest - thinnest) * (0.5 + 0.35 * shade + 0.15 * Math.sin(t * 60 + offset));
  };
  taperedStroke(
    c,
    line.filter((_, i) => i % 3 === 0 || i === line.length - 1),
    widthAt,
    color,
    4,
  );
}

/** Rehaut : un trait clair sur le bord qui fait face à la lumière. */
function drawLitEdge(c: CanvasRenderingContext2D, samples: WallSample[], offset: number, color: string) {
  c.strokeStyle = color;
  c.lineWidth = 0.7;
  c.lineCap = 'round';
  const side = Math.sign(offset);
  for (let i = 0; i < samples.length - 1; i++) {
    const facing = facingLight(samples[i], side);
    if (facing < 0.25) continue;
    const [start, end] = [samples[i], samples[i + 1]];
    c.globalAlpha = Math.min(1, facing);
    c.beginPath();
    c.moveTo(start.x + start.outwardX * offset, start.y + start.outwardY * offset);
    c.lineTo(end.x + end.outwardX * offset, end.y + end.outwardY * offset);
    c.stroke();
  }
  c.globalAlpha = 1;
}
