/**
 * pirate-frames
 * Cadres de la carte de pirate : les bords brûlés et déchirés (A) et le cordage de marin (B).
 */
import { randomAt } from '../../core/utils/math.util.js';
import { taperedStroke, type Point } from '../sea-waves/wave-brush.js';
import { penWidth } from '../cartouche/cartouche-ornaments.js';
import type { CartoucheLook } from '../cartouche/cartouche-looks.js';
import { drawInEachCorner, drawOnEachSide, type FrameSide } from './frame-geometry.js';

/** Profondeur moyenne de la brûlure, depuis le bord de la carte. */
export const BURNT_EDGE_WIDTH = 16;
/** Pas du bord brûlé, et longueur des grandes ondulations de la brûlure. */
const BURNT_STEP = 3;
const BURNT_WAVE_LENGTH = 85;
/** Distance à l'angle où commence la brûlure d'un bord : les coins partent en biais. */
const BURNT_CORNER_CUT = 26;
/** Graine de la découpe : toujours le même bord. */
const BURNT_SEED = 91;
/** Largeur du roussi qui gagne le papier depuis la brûlure. */
const SCORCH_REACH = 34;
/** Largeur du cadre en cordage, épaisseur de la corde et longueur d'un toron. */
export const ROPE_FRAME_WIDTH = 18;
const ROPE_THICKNESS = 9;
const ROPE_STRAND = 6;
/** Tons de la corde. */
const ROPE_LIGHT = '#d8b77c';
const ROPE = '#b88d52';
const ROPE_DARK = '#7a5530';

/** Bruit doux le long d'un bord : des creux et des bosses de `BURNT_WAVE_LENGTH` environ, entre 0 et 1. */
function smoothNoise(position: number, side: number) {
  const knot = Math.floor(position),
    t = position - knot,
    ease = t * t * (3 - 2 * t);
  return randomAt(knot, side, BURNT_SEED) * (1 - ease) + randomAt(knot + 1, side, BURNT_SEED) * ease;
}

/** Distance de la brûlure au bord, à l'abscisse `x` du bord `side` ; les coins sont plus entamés. */
function burntDepth(side: FrameSide, x: number) {
  const fromCorner = Math.min(x, side.length - x),
    cornerBite = Math.max(0, 1 - fromCorner / 80) ** 2 * 10,
    wave = smoothNoise(x / BURNT_WAVE_LENGTH, side.index) ** 2 * 18,
    ripple = smoothNoise(x / 14, side.index + 4) * 4,
    tooth = randomAt(Math.round(x / BURNT_STEP), side.index, BURNT_SEED + 1) * 1.6;
  return 3 + wave + ripple + tooth + cornerBite;
}

/** Contour du papier restant, dans le repère de la carte de `width` × `height`. */
function burntOutline(width: number, height: number): Point[] {
  const outline: Point[] = [];
  const toMap = [
    (x: number, y: number): Point => [x, y],
    (x: number, y: number): Point => [width - y, x],
    (x: number, y: number): Point => [width - x, height - y],
    (x: number, y: number): Point => [y, height - x],
  ];
  for (let index = 0; index < 4; index++) {
    const side: FrameSide = { index, length: index % 2 ? height : width, lit: false };
    // les coins sont coupés en biais : chaque bord commence et finit loin de l'angle
    for (let x = BURNT_CORNER_CUT; x < side.length - BURNT_CORNER_CUT; x += BURNT_STEP)
      outline.push(toMap[index](x, burntDepth(side, x)));
  }
  return outline;
}

/** Trace le contour fermé `outline`. */
function traceOutline(c: CanvasRenderingContext2D, outline: Point[]) {
  c.beginPath();
  for (const [x, y] of outline) c.lineTo(x, y);
  c.closePath();
}

/** Cadre A du pirate : le papier brûlé et déchiré sur ses bords, roussi vers l'intérieur, noirci au bord. */
export function drawBurntEdgeFrame(c: CanvasRenderingContext2D, width: number, height: number) {
  const outline = burntOutline(width, height);
  c.save();
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = '#000';
  c.beginPath();
  c.rect(-1, -1, width + 2, height + 2);
  c.moveTo(outline[0][0], outline[0][1]);
  for (const [x, y] of outline) c.lineTo(x, y);
  c.closePath();
  c.fill('evenodd');
  c.restore();
  c.save();
  traceOutline(c, outline);
  c.clip();
  c.lineJoin = 'round';
  for (const [reach, color] of [
    [SCORCH_REACH, 'rgba(150,95,40,.12)'],
    [SCORCH_REACH * 0.6, 'rgba(130,75,28,.16)'],
    [SCORCH_REACH * 0.3, 'rgba(100,55,18,.22)'],
    [9, 'rgba(85,45,15,.35)'],
    [4.5, 'rgba(50,25,8,.6)'],
    [2, 'rgba(20,10,3,.9)'],
  ] as const) {
    traceOutline(c, outline);
    c.lineWidth = reach * 2;
    c.strokeStyle = color;
    c.stroke();
  }
  c.restore();
}

/** Un toron de la corde, couché en biais : clair en haut à gauche, sombre en bas à droite, cerné à la plume. */
function drawRopeStrand(c: CanvasRenderingContext2D, look: CartoucheLook, x: number, centerY: number) {
  const top = centerY - ROPE_THICKNESS / 2,
    bottom = centerY + ROPE_THICKNESS / 2,
    slant = ROPE_THICKNESS * 0.8,
    bend = ROPE_STRAND * 0.25;
  c.beginPath();
  c.moveTo(x, bottom);
  c.quadraticCurveTo(x + slant / 2 - bend, centerY - bend, x + slant, top);
  c.lineTo(x + slant + ROPE_STRAND, top);
  c.quadraticCurveTo(x + ROPE_STRAND + slant / 2 - bend, centerY - bend, x + ROPE_STRAND, bottom);
  c.closePath();
  const shade = c.createLinearGradient(x, top, x + ROPE_STRAND, bottom);
  shade.addColorStop(0, ROPE_LIGHT);
  shade.addColorStop(0.55, ROPE);
  shade.addColorStop(1, ROPE_DARK);
  c.fillStyle = shade;
  c.fill();
  taperedStroke(
    c,
    [
      [x + ROPE_STRAND, bottom],
      [x + ROPE_STRAND + slant / 2 - bend * 0.8, centerY - bend * 0.5],
      [x + slant + ROPE_STRAND, top],
    ],
    penWidth(1.1),
    look.ink,
  );
}

/** Corde le long d'un bord, de `start` à `end`. */
function drawRope(c: CanvasRenderingContext2D, look: CartoucheLook, start: number, end: number, centerY: number) {
  const count = Math.max(1, Math.round((end - start) / ROPE_STRAND)),
    step = (end - start) / count;
  c.save();
  c.translate(start, 0);
  c.scale(step / ROPE_STRAND, 1);
  for (let i = -1; i < count; i++) drawRopeStrand(c, look, i * ROPE_STRAND, centerY);
  c.restore();
}

/** Anneau de fer dans un coin, où les deux cordes se nouent : sombre, avec un reflet en haut à gauche. */
function drawIronRing(
  c: CanvasRenderingContext2D,
  look: CartoucheLook,
  centerX: number,
  centerY: number,
  radius: number,
) {
  c.beginPath();
  c.arc(centerX, centerY, radius, 0, Math.PI * 2);
  c.lineWidth = 3.2;
  c.strokeStyle = look.ink;
  c.stroke();
  c.lineWidth = 2;
  c.strokeStyle = '#6a5a48';
  c.stroke();
  c.beginPath();
  c.arc(centerX, centerY, radius, Math.PI * 1.05, Math.PI * 1.45);
  c.lineWidth = 0.8;
  c.strokeStyle = '#d8cbb4';
  c.stroke();
}

/** Cadre B du pirate : un cordage de marin tout autour, bords roussis, un anneau de corde à chaque coin. */
export function drawRopeFrame(c: CanvasRenderingContext2D, look: CartoucheLook, width: number, height: number) {
  const band = ROPE_FRAME_WIDTH;
  drawOnEachSide(c, width, height, (side) => {
    const scorch = c.createLinearGradient(0, 0, 0, band + SCORCH_REACH * 0.5);
    scorch.addColorStop(0, 'rgba(80,42,14,.55)');
    scorch.addColorStop(0.4, 'rgba(120,70,25,.18)');
    scorch.addColorStop(1, 'rgba(120,70,25,0)');
    c.fillStyle = scorch;
    c.fillRect(0, 0, side.length, band + SCORCH_REACH * 0.5);
    drawRope(c, look, band, side.length - band, band / 2);
    for (const y of [band / 2 - ROPE_THICKNESS / 2, band / 2 + ROPE_THICKNESS / 2]) {
      c.strokeStyle = look.ink;
      c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(band, y);
      c.lineTo(side.length - band, y);
      c.stroke();
    }
  });
  drawInEachCorner(c, width, height, () => drawIronRing(c, look, band / 2, band / 2, band * 0.3));
}
