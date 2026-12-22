/**
 * mountain-faces
 * Les versants d'un massif : lumière en dégradé, ombre douce à droite de chaque arête, touches de pinceau,
 * et neige aux bords en doigts posée par-dessus la roche.
 */
import { fadeColor } from '../../plazas/plaza-colors.js';
import type { TreePen } from '../../forest/trees/tree-pen.js';
import type { Point } from '../../sea-waves/wave-brush.js';
import type { FaceTones, MountainLook } from './mountain-looks.js';
import { type MountainRelief, pointAlong, type RidgeLines } from './mountain-relief.js';
import { snowRegion, type SnowZone } from './mountain-snow.js';

/** Largeur du creux plus sombre contre l'arête, en part de la largeur de l'ombre, et sa force. */
const DEEP_SHADE_WIDTH = 0.42;
const DEEP_SHADE_STRENGTH = 0.3;
/** Voiles d'une ombre au milieu d'un massif : plus nombreux, passage plus doux ; plus forts, ombre plus foncée. */
const SHADE_VEILS = 9;
const SHADE_VEIL_STRENGTH = 0.17;
/** Touches de pinceau par arête, dans les styles peints. */
const BRUSH_MARKS = 7;
/** Le trait du bord de la neige s'épaissit et s'affine plusieurs fois : plus grand, plus souvent. */
const SNOW_EDGE_WAVES = 40;

/** Peint la roche du massif, puis ses zones de neige. */
export function paintFaces(pen: TreePen, look: MountainLook, relief: MountainRelief, snowZones: SnowZone[]) {
  const { context } = pen;
  context.save();
  pen.traceOutline(relief.outline);
  context.clip();
  paintMaterial(pen, look, relief, look.rock);
  for (const zone of snowZones) paintSnowZone(pen, look, relief, zone);
  context.restore();
}

function paintSnowZone(pen: TreePen, look: MountainLook, relief: MountainRelief, { edge, side }: SnowZone) {
  const { context } = pen;
  context.save();
  if (side) {
    pen.traceOutline(side);
    context.clip();
  }
  context.save();
  pen.traceOutline(snowRegion(relief, edge));
  context.clip();
  paintMaterial(pen, look, relief, look.snow);
  context.restore();
  pen.ribbon(edge, (t) => look.hatchWidth * (0.6 + 0.35 * Math.sin(t * SNOW_EDGE_WAVES)), look.snowEdge);
  context.restore();
}

/** Lumière, ombres et rehauts d'une matière, sur tout le massif. */
function paintMaterial(pen: TreePen, look: MountainLook, relief: MountainRelief, tones: FaceTones) {
  pen.traceOutline(relief.outline);
  pen.fillGradient(
    relief.peak,
    [relief.peak[0] - 8, 3],
    [
      [0, tones.litTop],
      [1, tones.litFoot],
    ],
  );
  for (const lines of relief.ridges) paintShade(pen, tones, lines);
  if (look.brushed) for (const lines of relief.ridges) brushSides(pen, tones, lines);
  for (const { ridge } of relief.ridges) {
    // rehaut juste à gauche de l'arête : il se perd avant le pied
    const lit = ridge.slice(0, Math.ceil(ridge.length * 0.7)).map(([x, y]): Point => [x - 1.4, y + 1.4]);
    if (lit.length > 1) pen.stroke(lit, 1.7, fadeColor(tones.highlight, 0.6), 0);
  }
}

/** Ombre douce : foncée contre l'arête, elle se perd vers le ravin, avec un creux irrégulier par-dessus. */
function paintShade(pen: TreePen, tones: FaceTones, { ridge, gully, shade, isMassEdge }: RidgeLines) {
  const start = pointAlong(ridge, 0.5),
    footX = gully[gully.length - 1][0],
    end: Point = [Math.max(footX, start[0] + 6), start[1] - 6];
  if (isMassEdge) {
    pen.traceOutline(shade);
    pen.fillGradient(start, end, [
      [0, tones.shadeNear],
      [1, tones.shadeFar],
    ]);
  }
  pen.context.save();
  pen.traceOutline(shade);
  pen.context.clip();
  if (!isMassEdge) layerShade(pen, tones, ridge, gully);
  const hollow = ridge.map(([x, y]): Point => {
    const width = Math.abs(end[0] - start[0]) * DEEP_SHADE_WIDTH * (0.35 + pen.random() * 0.75);
    return [x + width, y + 3];
  });
  pen.traceOutline([...ridge, ...hollow.reverse()]);
  pen.context.fillStyle = fadeColor(tones.shadeNear, DEEP_SHADE_STRENGTH);
  pen.context.fill();
  pen.context.restore();
}

/** Ombre au milieu d'un massif : des voiles de plus en plus étroits contre l'arête, sans bord net côté ravin. */
function layerShade(pen: TreePen, tones: FaceTones, ridge: Point[], gully: Point[]) {
  pen.context.fillStyle = fadeColor(tones.shadeNear, SHADE_VEIL_STRENGTH);
  for (let layer = 1; layer <= SHADE_VEILS; layer++) {
    const edge = ridge.map(([x, y], i): Point => {
      const width = pointAlong(gully, i / (ridge.length - 1))[0] - x;
      return [x + (Math.max(4, width) * layer) / SHADE_VEILS, y + 3];
    });
    pen.traceOutline([...ridge, ...edge.reverse()]);
    pen.context.fill();
  }
}

/** Touches de pinceau le long de la pente : claires au soleil, à peine plus foncées à l'ombre. */
function brushSides(pen: TreePen, tones: FaceTones, { ridge, gully }: RidgeLines) {
  const height = ridge[ridge.length - 1][1] - ridge[0][1];
  for (let i = 0; i < BRUSH_MARKS; i++) {
    const t = 0.15 + (i / BRUSH_MARKS) * 0.65,
      [x, y] = pointAlong(ridge, t),
      reach = height * (0.12 + pen.random() * 0.12),
      litX = x - 4 - pen.random() * height * 0.2,
      shadeX = x + (pointAlong(gully, t)[0] - x) * (0.25 + pen.random() * 0.5);
    pen.stroke(slopeStroke([litX, y], -reach * 0.5, reach), 2.4, fadeColor(tones.highlight, 0.32), 0.1);
    pen.stroke(slopeStroke([shadeX, y + 3], reach * 0.45, reach), 2.6, fadeColor(tones.shadeNear, 0.38), 0.1);
  }
}

/** Petit trait courbe qui descend une pente. */
export function slopeStroke([x, y]: Point, across: number, down: number): Point[] {
  return [
    [x, y],
    [x + across * 0.35, y + down * 0.55],
    [x + across, y + down],
  ];
}
