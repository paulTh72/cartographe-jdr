/**
 * quay-paving
 * Les revêtements des quais : rangs de pierres taillées, bordure, dalles irrégulières, galets, mousse et usure.
 */
import { fadeColor, shadeColor } from '../plazas/plaza-colors.js';
import { polygonShape } from '../plazas/plaza-geometry.js';
import { type Point, smoothCurve } from '../sea-waves/wave-brush.js';
import type { PieceLook, QuayStrip } from './quay-strip.js';
import { quayMaterial } from './quay-tones.js';
import { insetCell, stoneCells } from './stone-cells.js';

/** Des rangs de pièces à joints décalés : hauteur du rang, longueur moyenne d'une pièce, joint. */
export interface CourseLayout extends PieceLook {
  rowHeight: number;
  pieceLength: number;
  gap?: number;
  wobble?: number;
}

/** Des pierres emboîtées : leur taille, leur irrégularité (en part de la taille), leur joint. */
export interface CellLayout {
  size: number;
  irregularity: number;
  gap: number;
  outline: number;
}

/** Une pièce plus courte n'est pas dessinée, au bout d'un rang. */
const SHORTEST_PIECE = 0.5;
/** Longueur d'une pièce, en part de la moyenne : au moins, et en plus au hasard. */
const PIECE_LENGTH_RANGE = [0.72, 0.56];
/** La bordure prend au plus cette part de la largeur du quai. */
const WIDEST_EDGE = 0.3;
/** Une touffe de mousse est faite de cette quantité de petites touches ; la plupart sont près du bord. */
const MOSS_DABS = 5;
const MOSS_NEAR_EDGE = 0.6;

/** Rangs de pierres ou de poutres à joints décalés, entre deux distances au bord côté terre. */
export function layCourses(strip: QuayStrip, start: number, end: number, colors: string[], layout: CourseLayout) {
  const { rowHeight, pieceLength, gap = 0.12, wobble = 0.12, outline = 0.24, variation } = layout,
    { random } = strip.pen,
    rows = Math.max(1, Math.round((end - start) / rowHeight)),
    height = (end - start) / rows;
  for (let row = 0; row < rows; row++) {
    let along = -random() * pieceLength;
    while (along < strip.length) {
      const length = pieceLength * (PIECE_LENGTH_RANGE[0] + random() * PIECE_LENGTH_RANGE[1]),
        from = Math.max(0, along),
        to = Math.min(strip.length, along + length);
      if (to - from > SHORTEST_PIECE) {
        const top = start + row * height,
          points = strip.outlineOf([from + gap, top + gap, to - gap, top + height - gap], wobble);
        strip.piece(points, strip.pickTone(colors), { outline, variation });
      }
      along += length;
    }
  }
}

/**
 * Bordure posée par `lay` le long de l'eau (des deux côtés d'une jetée), large de `wantedSize` (moins si le quai est étroit).
 * Renvoie la place qui reste pour le revêtement : son début et sa fin.
 */
export function layEdges(
  strip: QuayStrip,
  wantedSize: number,
  lay: (start: number, end: number) => void,
): [number, number] {
  const size = Math.min(wantedSize, strip.width * WIDEST_EDGE);
  lay(strip.width - size, strip.width);
  if (!strip.isPier) return [0, strip.width - size];
  lay(0, size);
  return [size, strip.width - size];
}

/** Bordure de grandes pierres taillées ; renvoie la place qui reste pour le revêtement. */
export function layCoping(strip: QuayStrip, size: number, pieceLength: number, colors: string[]): [number, number] {
  const outline = strip.isPier ? 0.28 : 0.38;
  return layEdges(strip, size, (start, end) =>
    layCourses(strip, start, end, colors, { rowHeight: size, pieceLength, gap: 0.1, wobble: 0.14, outline }),
  );
}

/** Les pierres emboîtées entre `start` et `end`, en points de la carte. */
function placedCells(strip: QuayStrip, start: number, end: number, { size, irregularity, gap }: CellLayout): Point[][] {
  return stoneCells([0, start, strip.length, end], size, irregularity, strip.pen.random).map((cell) =>
    insetCell(cell, gap).map(([along, across]) => strip.pointAt(along, across)),
  );
}

/** Dalles irrégulières aux arêtes vives. */
export function layFlagstones(strip: QuayStrip, start: number, end: number, colors: string[], layout: CellLayout) {
  for (const stone of placedCells(strip, start, end, layout))
    strip.piece(stone, strip.pickTone(colors), { outline: layout.outline });
}

/** Galets ronds, chacun avec son ombre et une touche claire. */
export function layRoundStones(strip: QuayStrip, start: number, end: number, colors: string[], layout: CellLayout) {
  const { pen } = strip;
  for (const stone of placedCells(strip, start, end, layout)) {
    const middles = stone.map((corner, i): Point => {
        const next = stone[(i + 1) % stone.length];
        return [(corner[0] + next[0]) / 2, (corner[1] + next[1]) / 2];
      }),
      edge = [...middles, middles[0]],
      shape = polygonShape(smoothCurve(edge, 4)),
      material = quayMaterial(shadeColor(strip.pickTone(colors), pen.jitter(0.14))),
      { x, y, radius } = shape;
    pen.fillShape(shape, material[1]);
    pen.shade(shape, material[2], 0.45);
    pen.curve(edge, layout.outline, pen.tones.ink, 0.6);
    pen.fillDisc(x - radius * 0.3, y - radius * 0.35, radius * 0.28, fadeColor(material[0], 0.7), radius * 0.18);
  }
}

/** Touffes de mousse, `density` par unité de longueur, surtout près du bord de l'eau. */
export function addMoss(strip: QuayStrip, density: number, color: string) {
  const { pen } = strip,
    moss = strip.tone(color);
  for (let i = 0; i < strip.length * density; i++) {
    const across =
        pen.random() < MOSS_NEAR_EDGE ? strip.width - 0.9 - pen.random() * 2 : 1 + pen.random() * (strip.width - 2),
      [x, y] = strip.pointAt(pen.random() * strip.length, across);
    for (let dab = 0; dab < MOSS_DABS; dab++)
      pen.fillDisc(
        x + pen.jitter(1.3),
        y + pen.jitter(1.1),
        0.25 + pen.random() * 0.45,
        fadeColor(shadeColor(moss, pen.jitter(0.2)), 0.75),
      );
  }
}

/** Petits éclats et creux de la pierre, `density` par unité de longueur. */
export function addChips(strip: QuayStrip, density: number) {
  const { pen } = strip;
  for (let i = 0; i < strip.length * density; i++) {
    const along = pen.random() * strip.length,
      across = pen.random() * strip.width;
    strip.line([along, across, along + 0.7 + pen.random(), across + pen.jitter(0.5)], 0.2, pen.tones.hatch);
  }
}
