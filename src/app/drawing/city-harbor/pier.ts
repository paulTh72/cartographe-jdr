/**
 * pier
 * Dessin des pontons du port (choisi par Paul sur la planche de #120) : tablier de planches sur des pieux,
 * poutres de rive, bittes d'amarrage, ombre et remous sur l'eau, rehaut du côté éclairé.
 * Un ponton en T ou en L est fait de deux tracés `'ponton'` ; la valeur enregistrée ne change pas.
 */
import type { Point } from '../sea-waves/wave-brush.js';
import { type HarborPalette, harborPalette } from './harbor-palette.js';

/** Largeur du tablier (en unités de dessin, avant la largeur choisie pour le tracé). */
export const PIER_WIDTH = 9;
/** Écart entre deux pieux le long d'un bord. */
const PILE_SPACING = 6;
const PILE_RADIUS = 1.25;
/** Écart entre deux planches, et entre deux bittes d'amarrage. */
const PLANK_SPACING = 1.6;
const BOLLARD_SPACING = 14;
/** Décalage de l'ombre sur l'eau, vers le bas à droite. */
const SHADOW_OFFSET: Point = [2.2, 2.6];

/** Un point le long du ponton, avec sa normale (unité). */
interface PierSample {
  x: number;
  y: number;
  normalX: number;
  normalY: number;
}

/** Points espacés de `spacing` le long du tracé, avec la normale de chaque segment. */
function samplePier(points: number[][], spacing: number): PierSample[] {
  const samples: PierSample[] = [];
  let offset = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const [startX, startY] = points[i],
      length = Math.hypot(points[i + 1][0] - startX, points[i + 1][1] - startY);
    if (!length) continue;
    const tangentX = (points[i + 1][0] - startX) / length,
      tangentY = (points[i + 1][1] - startY) / length;
    for (let distance = offset; distance <= length; distance += spacing)
      samples.push({
        x: startX + tangentX * distance,
        y: startY + tangentY * distance,
        normalX: -tangentY,
        normalY: tangentX,
      });
    offset = (((offset - length) % spacing) + spacing) % spacing;
  }
  return samples;
}

/** Trait le long du tracé, décalé de `offset` sur le côté. */
function strokeBeside(
  c: CanvasRenderingContext2D,
  samples: PierSample[],
  offset: number,
  width: number,
  color: string,
) {
  if (samples.length < 2) return;
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'butt';
  c.lineJoin = 'round';
  c.beginPath();
  samples.forEach((sample, i) => {
    const x = sample.x + sample.normalX * offset,
      y = sample.y + sample.normalY * offset;
    if (i) c.lineTo(x, y);
    else c.moveTo(x, y);
  });
  c.stroke();
}

/** Dessine un ponton. `pass` 0 : ombre et pieux dans l'eau ; 1 : le tablier ; sans `pass` : les deux. */
export function drawPier(c: CanvasRenderingContext2D, points: number[][], widthFactor: number, pass?: number) {
  const palette = harborPalette(),
    width = PIER_WIDTH * widthFactor,
    line = samplePier(points, 1);
  if (pass !== 1) {
    c.save();
    c.translate(...SHADOW_OFFSET);
    strokeBeside(c, line, 0, width + 1, palette.shadow);
    c.restore();
    drawPiles(c, samplePier(points, PILE_SPACING), width, palette);
  }
  if (pass === 0) return;
  strokeBeside(c, line, 0, width + 1.2, palette.outline);
  strokeBeside(c, line, 0, width, palette.wood);
  drawPlanks(c, samplePier(points, PLANK_SPACING), width, palette);
  for (const side of [-1, 1]) strokeBeside(c, line, side * (width / 2 - 0.7), 0.6, palette.woodDark);
  c.globalAlpha = 0.5;
  strokeBeside(c, line, -(width / 2 - 1.4), 0.5, palette.highlight);
  c.globalAlpha = 1;
  c.fillStyle = palette.outline;
  for (const bollard of samplePier(points, BOLLARD_SPACING).slice(1))
    for (const side of [-1, 1]) {
      c.beginPath();
      c.arc(
        bollard.x + bollard.normalX * side * (width / 2 - 1.5),
        bollard.y + bollard.normalY * side * (width / 2 - 1.5),
        0.8,
        0,
        Math.PI * 2,
      );
      c.fill();
    }
}

/** Pieux le long des deux bords, chacun avec son petit remous clair. */
function drawPiles(c: CanvasRenderingContext2D, samples: PierSample[], width: number, palette: HarborPalette) {
  for (const sample of samples)
    for (const side of [-1, 1]) {
      const x = sample.x + sample.normalX * side * (width / 2 + 0.4),
        y = sample.y + sample.normalY * side * (width / 2 + 0.4);
      c.fillStyle = palette.pile;
      c.beginPath();
      c.arc(x, y, PILE_RADIUS, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = palette.foam;
      c.lineWidth = 0.5;
      c.beginPath();
      c.arc(x + 0.3, y + 0.3, PILE_RADIUS + 0.65, 0.2, 2.2);
      c.stroke();
    }
}

/** Planches en travers du tablier, quelques-unes un peu plus courtes : elles n'ont pas l'air tirées à la règle. */
function drawPlanks(c: CanvasRenderingContext2D, samples: PierSample[], width: number, palette: HarborPalette) {
  c.strokeStyle = palette.plank;
  c.lineWidth = 0.45;
  c.beginPath();
  samples.forEach((sample, i) => {
    const left = width / 2 - (i % 5 === 2 ? 0.8 : 0),
      right = width / 2 - (i % 7 === 4 ? 0.9 : 0);
    c.moveTo(sample.x + sample.normalX * left, sample.y + sample.normalY * left);
    c.lineTo(sample.x - sample.normalX * right, sample.y - sample.normalY * right);
  });
  c.stroke();
}
