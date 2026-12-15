/**
 * ink-frames
 * Cadres à l'encre : pour la brigandine, le damier gradué (A) et le filet hachuré (B) ;
 * pour l'encre, le cadre gradué gravé (A) et la torsade gravée (B).
 */
import { taperedStroke, type Point } from '../sea-waves/wave-brush.js';
import { hatchCurrentPath, penWidth } from '../cartouche/cartouche-ornaments.js';
import type { CartoucheLook } from '../cartouche/cartouche-looks.js';
import { drawInEachCorner, drawOnEachSide, strokeAlongSide, type FrameSide } from './frame-geometry.js';

/** Largeur du damier gradué de la brigandine. */
export const CHECKER_FRAME_WIDTH = 16;
/** Longueur d'une case du damier. */
const CHECKER_CELL = 20;
/** Largeur du filet hachuré de la brigandine. */
export const HATCHED_FRAME_WIDTH = 12;
/** Largeur du cadre gradué gravé. */
export const GRADUATED_FRAME_WIDTH = 18;
/** Longueur d'un degré de la graduation, et nombre de minutes marquées dans un degré. */
const DEGREE_LENGTH = 30;
const MINUTES_PER_DEGREE = 6;
/** Largeur de la torsade gravée, et longueur d'un brin. */
export const CABLE_FRAME_WIDTH = 14;
const CABLE_STRAND = 6;
/** Gris de l'ombre des styles en noir et blanc. */
const GRAY = '#8c8c88';

/** Nombre de cases entières entre les deux coins d'un bord, et leur longueur exacte. */
function cellsBetweenCorners(side: FrameSide, cornerSize: number, cellLength: number) {
  const span = side.length - 2 * cornerSize,
    count = Math.max(2, Math.round(span / cellLength));
  return { count, length: span / count };
}

/** Coin carré hachuré, avec une étoile à quatre branches ombrée à droite. */
function drawStarCorner(c: CanvasRenderingContext2D, look: CartoucheLook, size: number, inset: number) {
  c.fillStyle = look.paper;
  c.fillRect(0, 0, size, size);
  c.beginPath();
  c.rect(inset, inset, size - 2 * inset, size - 2 * inset);
  hatchCurrentPath(c, 0, 0, size, size, GRAY);
  const middle = size / 2,
    arm = size * 0.42,
    waist = size * 0.11;
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2,
      tip: Point = [middle + Math.cos(angle) * arm, middle + Math.sin(angle) * arm];
    for (const turn of [-1, 1]) {
      const flank: Point = [
        middle + Math.cos(angle + (turn * Math.PI) / 4) * waist,
        middle + Math.sin(angle + (turn * Math.PI) / 4) * waist,
      ];
      c.beginPath();
      c.moveTo(middle, middle);
      c.lineTo(tip[0], tip[1]);
      c.lineTo(flank[0], flank[1]);
      c.closePath();
      c.fillStyle = turn > 0 ? look.ink : look.paperLight;
      c.fill();
      c.strokeStyle = look.ink;
      c.lineWidth = 0.4;
      c.stroke();
    }
  }
  c.strokeStyle = look.ink;
  c.lineWidth = 0.9;
  c.strokeRect(inset, inset, size - 2 * inset, size - 2 * inset);
}

/** Cadre A de la brigandine : deux rangées de damier décalées d'une demi-case, comme une graduation. */
export function drawCheckerFrame(c: CanvasRenderingContext2D, look: CartoucheLook, width: number, height: number) {
  const band = CHECKER_FRAME_WIDTH,
    rowTop = 2.5,
    rowHeight = (band - 5) / 2;
  drawOnEachSide(c, width, height, (side) => {
    c.fillStyle = look.paperLight;
    c.fillRect(0, 0, side.length, band);
    const cells = cellsBetweenCorners(side, band, CHECKER_CELL);
    c.fillStyle = look.ink;
    for (let i = 0; i < cells.count; i++) {
      const x = band + i * cells.length;
      c.fillRect(x + (i % 2 ? 0 : cells.length / 2), rowTop, cells.length / 2, rowHeight);
      c.fillRect(x + (i % 2 ? cells.length / 2 : 0), rowTop + rowHeight, cells.length / 2, rowHeight);
    }
    strokeAlongSide(c, side.length, 1, 1, 2, look.ink);
    strokeAlongSide(c, side.length, rowTop, rowTop, 0.6, look.ink);
    strokeAlongSide(c, side.length, rowTop + 2 * rowHeight, rowTop + 2 * rowHeight, 0.6, look.ink);
    strokeAlongSide(c, side.length, band, band, 1.4, look.ink);
  });
  drawInEachCorner(c, width, height, () => drawStarCorner(c, look, band, rowTop));
}

/** Cadre B de la brigandine : une bande hachurée entre deux filets, coins en damier de quatre cases. */
export function drawHatchedFrame(c: CanvasRenderingContext2D, look: CartoucheLook, width: number, height: number) {
  const band = HATCHED_FRAME_WIDTH;
  drawOnEachSide(c, width, height, (side) => {
    c.fillStyle = look.paperLight;
    c.fillRect(0, 0, side.length, band);
    c.beginPath();
    c.rect(0, 3, side.length, band - 6);
    hatchCurrentPath(c, 0, 3, side.length, band - 3, look.ink);
    strokeAlongSide(c, side.length, 1, 1, 2, look.ink);
    strokeAlongSide(c, side.length, 3, 3, 0.7, look.ink);
    strokeAlongSide(c, side.length, band - 3, band - 3, 0.7, look.ink);
    strokeAlongSide(c, side.length, band, band, 1.4, look.ink);
  });
  drawInEachCorner(c, width, height, () => {
    const half = band / 2;
    for (const [x, y, dark] of [
      [0, 0, true],
      [half, 0, false],
      [0, half, false],
      [half, half, true],
    ] as const) {
      c.fillStyle = dark ? look.ink : look.paperLight;
      c.fillRect(x, y, half, half);
    }
    c.strokeStyle = look.ink;
    c.lineWidth = 1.4;
    c.strokeRect(1, 1, band - 1, band - 1);
  });
}

/** Graduation d'un bord : degrés en cases pleines et vides, minutes en petits traits. */
function drawGraduation(
  c: CanvasRenderingContext2D,
  look: CartoucheLook,
  side: FrameSide,
  top: number,
  bottom: number,
) {
  const degrees = cellsBetweenCorners(side, GRADUATED_FRAME_WIDTH, DEGREE_LENGTH),
    middle = (top + bottom) / 2;
  c.fillStyle = look.ink;
  for (let i = 0; i < degrees.count; i += 2)
    c.fillRect(GRADUATED_FRAME_WIDTH + i * degrees.length, top, degrees.length, middle - top);
  for (let i = 1; i < degrees.count; i += 2)
    c.fillRect(GRADUATED_FRAME_WIDTH + i * degrees.length, middle, degrees.length, bottom - middle);
  c.strokeStyle = look.ink;
  c.beginPath();
  for (let i = 0; i <= degrees.count * MINUTES_PER_DEGREE; i++) {
    const x = GRADUATED_FRAME_WIDTH + (i * degrees.length) / MINUTES_PER_DEGREE,
      long = i % MINUTES_PER_DEGREE === 0;
    c.lineWidth = long ? 0.7 : 0.4;
    c.moveTo(x, bottom);
    c.lineTo(x, bottom + (long ? 3.5 : 2));
  }
  c.stroke();
}

/** Coin gravé : rond hachuré à l'ombre et rosace à huit pointes. */
function drawEngravedMedallion(c: CanvasRenderingContext2D, look: CartoucheLook, size: number) {
  c.fillStyle = look.paper;
  c.fillRect(0, 0, size, size);
  const middle = size / 2,
    radius = size * 0.4;
  c.beginPath();
  c.arc(middle, middle, radius, -Math.PI / 4, (Math.PI * 3) / 4);
  c.closePath();
  hatchCurrentPath(c, 0, 0, size, size, look.paperShade);
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4,
      length = radius * (i % 2 ? 0.55 : 0.95);
    taperedStroke(
      c,
      [
        [middle, middle],
        [middle + Math.cos(angle) * length, middle + Math.sin(angle) * length],
      ],
      (t) => 1.6 * (1 - t) + 0.2,
      look.ink,
    );
  }
  c.strokeStyle = look.ink;
  c.lineWidth = 0.8;
  c.beginPath();
  c.arc(middle, middle, radius, 0, Math.PI * 2);
  c.stroke();
  c.strokeRect(0.8, 0.8, size - 0.8, size - 0.8);
}

/** Cadre A de l'encre : double filet gradué en degrés et minutes, comme les atlas gravés. */
export function drawGraduatedFrame(c: CanvasRenderingContext2D, look: CartoucheLook, width: number, height: number) {
  const band = GRADUATED_FRAME_WIDTH;
  drawOnEachSide(c, width, height, (side) => {
    c.fillStyle = look.paper;
    c.fillRect(0, 0, side.length, band);
    drawGraduation(c, look, side, 3, 9);
    strokeAlongSide(c, side.length, 0.8, 0.8, 1.6, look.ink);
    strokeAlongSide(c, side.length, 3, 3, 0.6, look.ink);
    strokeAlongSide(c, side.length, 6, 6, 0.4, look.ink);
    strokeAlongSide(c, side.length, 9, 9, 0.6, look.ink);
    strokeAlongSide(c, side.length, band - 2.5, band - 2.5, 0.5, look.ink);
    strokeAlongSide(c, side.length, band, band, 1.3, look.ink);
  });
  drawInEachCorner(c, width, height, () => drawEngravedMedallion(c, look, band));
}

/** Un brin de la torsade : un fuseau en biais, cerné, hachuré sur son côté à l'ombre. */
function drawCableStrand(c: CanvasRenderingContext2D, look: CartoucheLook, x: number, top: number, bottom: number) {
  const slant = CABLE_STRAND * 0.9;
  const edge: Point[] = [
    [x, bottom],
    [x + slant * 0.35, (top + bottom) / 2 + 0.6],
    [x + slant, top],
  ];
  c.beginPath();
  c.moveTo(x, bottom);
  c.quadraticCurveTo(x + slant * 0.75, bottom - 0.6, x + slant + CABLE_STRAND * 0.5, top);
  c.lineTo(x + slant, top);
  c.quadraticCurveTo(x + slant * 0.35, top + 0.6, x, bottom);
  hatchCurrentPath(c, x, top, x + slant * 2, bottom, look.ink);
  taperedStroke(c, edge, penWidth(1.1), look.ink);
}

/** Cadre B de l'encre : une torsade gravée entre deux filets doubles, médaillons aux coins. */
export function drawCableFrame(c: CanvasRenderingContext2D, look: CartoucheLook, width: number, height: number) {
  const band = CABLE_FRAME_WIDTH;
  drawOnEachSide(c, width, height, (side) => {
    c.fillStyle = look.paper;
    c.fillRect(0, 0, side.length, band);
    const strands = cellsBetweenCorners(side, band, CABLE_STRAND);
    for (let i = 0; i < strands.count; i++) drawCableStrand(c, look, band + i * strands.length, 3.5, band - 3.5);
    strokeAlongSide(c, side.length, 0.8, 0.8, 1.6, look.ink);
    strokeAlongSide(c, side.length, 3, 3, 0.5, look.ink);
    strokeAlongSide(c, side.length, band - 3, band - 3, 0.5, look.ink);
    strokeAlongSide(c, side.length, band, band, 1.3, look.ink);
  });
  drawInEachCorner(c, width, height, () => drawEngravedMedallion(c, look, band));
}
