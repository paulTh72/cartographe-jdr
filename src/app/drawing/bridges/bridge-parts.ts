/**
 * bridge-parts
 * Morceaux de dessin communs aux ponts du monde : ombre, flancs, arches, chevalets, tablier.
 *
 * Un pont est dessiné dans son propre repère : u le long du pont (de -halfLength à +halfLength),
 * v en travers (de -halfWidth à +halfWidth). Il est vu en 3/4 comme les autres lieux : son flanc
 * est toujours tourné vers le bas de l'écran, quel que soit l'angle du pont.
 */
import { W_INK, fillShapeInMapStyle, polyPath, rectPath, wline } from '../watercolor.js';

/** Hauteur du flanc d'un pont (du tablier au pied), à l'échelle 1. */
export const FLANK_HEIGHT = 5.2;

/** Demi-largeur du tablier d'un pont de route, à l'échelle 1. */
export const DECK_HALF_WIDTH = 3.4;

/** En dessous de cette part de la hauteur du flanc, un côté est vu trop de biais pour être dessiné. */
export const VISIBLE_SIDE_SHARE = 0.15;

/** Couleurs d'un pont selon son matériau. */
export interface BridgeColors {
  deck: string;
  side: string;
  sideDark: string;
  rail: string;
  plank: string;
}

export const STONE_COLORS: BridgeColors = {
  deck: '#ddd2bc',
  side: '#bcae94',
  sideDark: '#9d8f76',
  rail: '#b5a990',
  plank: '#9a8d78',
};
export const WOOD_COLORS: BridgeColors = {
  deck: '#b08a57',
  side: '#7c5a3a',
  sideDark: '#5e4329',
  rail: '#7a5a3c',
  plank: '#6b4e34',
};

/** Le « bas de l'écran » vu dans le repère du pont, et le point du flanc qui en découle. */
export interface BridgeView {
  /** Décalage vers le bas de l'écran pour toute la hauteur du flanc, dans le repère du pont. */
  downX: number;
  downY: number;
  flankHeight: number;
  /** Point du flanc : (u le long du pont, bord v) descendu de t (0 = tablier, 1 = pied ; négatif = au-dessus). */
  flankPoint: (u: number, v: number, t: number) => [number, number];
  /** Bord du tablier dont le flanc est visible, ou null quand le pont est vu dans l'axe. */
  visibleEdge: (halfWidth: number) => number | null;
}

/** Calcule la vue en 3/4 d'un pont tourné de `angle`, avec un flanc de hauteur `flankHeight`. */
export function viewBridge(angle: number, flankHeight = FLANK_HEIGHT): BridgeView {
  const downX = Math.sin(angle) * flankHeight,
    downY = Math.cos(angle) * flankHeight;
  return {
    downX,
    downY,
    flankHeight,
    flankPoint: (u, v, t) => [u + downX * t, v + downY * t],
    visibleEdge: (halfWidth) =>
      Math.abs(downY) > flankHeight * VISIBLE_SIDE_SHARE ? (downY > 0 ? halfWidth : -halfWidth) : null,
  };
}

/** Ombre portée du tablier sur l'eau, décalée de `depth` flancs vers le bas. */
export function drawBridgeShadow(
  c: CanvasRenderingContext2D,
  view: BridgeView,
  halfLength: number,
  halfWidth: number,
  depth: number,
) {
  c.globalAlpha = 0.22;
  c.fillStyle = '#1e2a2e';
  c.beginPath();
  for (const [x, y] of [
    [-halfLength, -halfWidth],
    [halfLength, -halfWidth],
    [halfLength, halfWidth],
    [-halfLength, halfWidth],
  ])
    c.lineTo(x + view.downX * depth, y + view.downY * depth);
  c.closePath();
  c.fill();
  c.globalAlpha = 1;
}

/** Flancs visibles : le bout tourné vers le bas de l'écran, puis le long côté. Renvoie le bord du long côté (ou null). */
export function drawBridgeFlanks(
  c: CanvasRenderingContext2D,
  view: BridgeView,
  halfLength: number,
  halfWidth: number,
  colors: BridgeColors,
) {
  const { flankPoint } = view;
  if (Math.abs(view.downX) > view.flankHeight * VISIBLE_SIDE_SHARE) {
    const endU = view.downX > 0 ? halfLength : -halfLength;
    const endFace = [
      endU,
      -halfWidth,
      endU,
      halfWidth,
      ...flankPoint(endU, halfWidth, 1),
      ...flankPoint(endU, -halfWidth, 1),
    ];
    fillShapeInMapStyle(c, polyPath(c, endFace), colors.sideDark, false);
  }
  const edge = view.visibleEdge(halfWidth);
  if (edge === null) return null;
  const sideFace = [
    -halfLength,
    edge,
    halfLength,
    edge,
    ...flankPoint(halfLength, edge, 1),
    ...flankPoint(-halfLength, edge, 1),
  ];
  fillShapeInMapStyle(c, polyPath(c, sideFace), colors.side, false);
  c.lineJoin = 'round';
  return edge;
}

/** Arches de pierre sur le long flanc : ouvertures sombres et reflet clair sous chacune, puis une assise de pierre. */
export function drawStoneArches(
  c: CanvasRenderingContext2D,
  view: BridgeView,
  halfLength: number,
  edge: number,
  archCount: number,
) {
  const { flankPoint } = view,
    archWidth = (halfLength * 2) / archCount;
  for (let k = 0; k < archCount; k++) {
    const start = -halfLength + k * archWidth + archWidth * 0.16,
      end = -halfLength + (k + 1) * archWidth - archWidth * 0.16,
      middle = (start + end) / 2;
    c.fillStyle = 'rgba(38,52,58,.72)';
    c.beginPath();
    c.moveTo(...flankPoint(start, edge, 1.02));
    c.lineTo(...flankPoint(start, edge, 0.62));
    c.quadraticCurveTo(...flankPoint(middle, edge, 0.02), ...flankPoint(end, edge, 0.62));
    c.lineTo(...flankPoint(end, edge, 1.02));
    c.closePath();
    c.fill();
    drawArchReflection(c, view, start + 0.6, end - 0.6, edge);
  }
  c.strokeStyle = 'rgba(90,78,60,.45)';
  c.lineWidth = 0.35;
  c.beginPath();
  c.moveTo(...flankPoint(-halfLength, edge, 0.3));
  c.lineTo(...flankPoint(halfLength, edge, 0.3));
  c.stroke();
}

/** Une seule grande arche surbaissée, qui s'appuie sur les deux rives. */
export function drawSingleArch(c: CanvasRenderingContext2D, view: BridgeView, halfLength: number, edge: number) {
  const { flankPoint } = view,
    start = -halfLength * 0.72,
    end = halfLength * 0.72;
  c.fillStyle = 'rgba(38,52,58,.72)';
  c.beginPath();
  c.moveTo(...flankPoint(start, edge, 1.02));
  c.bezierCurveTo(...flankPoint(start, edge, 0.1), ...flankPoint(end, edge, 0.1), ...flankPoint(end, edge, 1.02));
  c.closePath();
  c.fill();
  drawArchReflection(c, view, start + 0.8, end - 0.8, edge);
}

/** Reflet clair de l'arche sur l'eau, juste sous le pied du flanc. */
function drawArchReflection(c: CanvasRenderingContext2D, view: BridgeView, start: number, end: number, edge: number) {
  c.strokeStyle = 'rgba(238,246,250,.6)';
  c.lineWidth = 0.5;
  c.beginPath();
  c.moveTo(...view.flankPoint(start, edge, 1.25));
  c.lineTo(...view.flankPoint(end, edge, 1.25));
  c.stroke();
}

/** Chevalets de bois sur le long flanc : un poteau par travée et une croix entre deux poteaux. */
export function drawWoodTrestles(
  c: CanvasRenderingContext2D,
  view: BridgeView,
  halfLength: number,
  edge: number,
  spanCount: number,
) {
  const { flankPoint } = view,
    spanWidth = (halfLength * 2) / spanCount;
  c.strokeStyle = '#4a3420';
  c.lineWidth = 0.55;
  c.beginPath();
  for (let k = 0; k <= spanCount; k++) {
    const u = -halfLength + k * spanWidth;
    c.moveTo(...flankPoint(u, edge, 0.25));
    c.lineTo(...flankPoint(u, edge, 1.35));
    if (k < spanCount) {
      c.moveTo(...flankPoint(u, edge, 0.35));
      c.lineTo(...flankPoint(u + spanWidth, edge, 1));
      c.moveTo(...flankPoint(u + spanWidth, edge, 0.35));
      c.lineTo(...flankPoint(u, edge, 1));
    }
  }
  c.stroke();
}

/** Trait d'encre aux deux bouts du long flanc. */
export function outlineBridgeFlank(c: CanvasRenderingContext2D, view: BridgeView, halfLength: number, edge: number) {
  c.strokeStyle = W_INK;
  c.lineWidth = 0.6;
  c.beginPath();
  c.moveTo(...view.flankPoint(-halfLength, edge, 1));
  c.lineTo(...view.flankPoint(-halfLength, edge, 0));
  c.moveTo(...view.flankPoint(halfLength, edge, 0));
  c.lineTo(...view.flankPoint(halfLength, edge, 1));
  c.stroke();
}

/**
 * Tablier vu d'en haut, avec ses planches ou ses dalles (une ligne tous les `plankStep`, la première à
 * `firstPlank` du bout), et ses parapets : une bande sur chaque bord.
 */
export function drawBridgeDeck(
  c: CanvasRenderingContext2D,
  halfLength: number,
  halfWidth: number,
  colors: BridgeColors,
  firstPlank: number,
  plankStep: number,
) {
  fillShapeInMapStyle(c, rectPath(c, -halfLength, -halfWidth, halfLength * 2, halfWidth * 2), colors.deck);
  const planks = [];
  for (let x = -halfLength + firstPlank; x < halfLength - (plankStep > 3 ? 1 : 0); x += plankStep)
    planks.push([x, -halfWidth, x, halfWidth]);
  wline(c, colors.plank, 0.4, 0.55, planks);
  fillShapeInMapStyle(c, rectPath(c, -halfLength, -halfWidth - 0.8, halfLength * 2, 1.4), colors.rail, false);
  fillShapeInMapStyle(c, rectPath(c, -halfLength, halfWidth - 0.6, halfLength * 2, 1.4), colors.rail, false);
  c.strokeStyle = W_INK;
  c.lineWidth = 0.6;
  c.strokeRect(-halfLength, -halfWidth - 0.8, halfLength * 2, halfWidth * 2 + 1.6);
}
