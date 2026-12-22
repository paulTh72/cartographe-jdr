/**
 * stones
 * Les pierres : rochers à facettes (gros bloc, éboulis, aiguille) et pierres levées (menhirs gravés, dolmen,
 * cercle). Un bloc est un gabarit de facettes, étiré à sa taille ; la face de droite est toujours à l'ombre.
 */
import type { TreePen } from '../forest/trees/tree-pen.js';
import { type Point, spiralPoints } from '../sea-waves/wave-brush.js';
import type { DecorationLook } from './decoration-looks.js';
import { dabMoss, drawFootBlades, paintMass } from './decoration-pieces.js';

/** Un gabarit : x de -1 à 1, hauteur de 0 au sol à 1 au sommet ; chaque face cite des points par leur nom. */
interface BlockTemplate {
  corners: Record<string, Point>;
  outline: string;
  faces: [string, number][];
  creases: string[];
}

const BROAD_BLOCK: BlockTemplate = {
  corners: {
    a: [-1, 0],
    b: [-0.96, 0.36],
    c: [-0.66, 0.74],
    d: [-0.2, 1],
    e: [0.34, 0.9],
    f: [0.7, 0.58],
    g: [0.97, 0.3],
    h: [1, 0],
    i: [0.3, -0.07],
    j: [0.06, 0.56],
    k: [0.2, 0.02],
    l: [-0.42, 0.3],
    m: [0.52, 0.3],
  },
  outline: 'abcdefghi',
  faces: [
    ['cdej', 0.95],
    ['abcjk', 0.6],
    ['ejkihgf', 0.16],
  ],
  creases: ['cj', 'je', 'jk', 'bl', 'fm'],
};
const RIDGED_BLOCK: BlockTemplate = {
  corners: {
    a: [-1, 0],
    b: [-0.82, 0.46],
    c: [-0.5, 0.6],
    d: [-0.22, 0.94],
    e: [0.08, 1],
    f: [0.44, 0.7],
    g: [0.86, 0.46],
    h: [1, 0],
    i: [-0.2, -0.07],
    j: [-0.06, 0.46],
    k: [0.14, 0],
    l: [-0.46, 0.18],
    m: [0.5, 0.36],
  },
  outline: 'abcdefghi',
  faces: [
    ['cdej', 0.92],
    ['abcjki', 0.58],
    ['ejkhgf', 0.18],
  ],
  creases: ['dj', 'jk', 'cl', 'fm'],
};
const TALL_BLOCK: BlockTemplate = {
  corners: {
    a: [-1, 0],
    b: [-0.9, 0.4],
    c: [-0.72, 0.8],
    d: [-0.3, 1],
    e: [0.3, 0.95],
    f: [0.78, 0.66],
    g: [0.86, 0.3],
    h: [1, 0],
    i: [0.2, -0.03],
    j: [0.22, 0.84],
    k: [0.36, 0],
    l: [-0.5, 0.5],
    m: [0.3, 0.45],
  },
  outline: 'abcdefghi',
  faces: [
    ['cdej', 0.95],
    ['abcjmki', 0.62],
    ['ejmkhgf', 0.18],
  ],
  creases: ['cj', 'jmk', 'cl'],
};

/** Un bloc posé : gabarit, place du pied, demi-largeur, hauteur, et penchant du sommet vers la droite. */
interface Block {
  template: BlockTemplate;
  foot: Point;
  halfWidth: number;
  height: number;
  lean?: number;
}

/** Fentes courtes d'une pierre. */
const CRACKS_PER_BLOCK = 2;

/** Dessine un bloc de pierre, avec ses fentes. */
function drawBlock(pen: TreePen, look: DecorationLook, block: Block) {
  const { template, foot, halfWidth, height, lean = 0 } = block,
    place = ([x, y]: Point): Point => [foot[0] + x * halfWidth + lean * y, foot[1] - y * height],
    path = (names: string) => [...names].map((name) => place(template.corners[name]));
  paintMass(pen, look, {
    outline: path(template.outline),
    faces: template.faces.map(([names, light]) => ({ points: path(names), light })),
    creases: template.creases.map(path),
    tones: look.stone,
  });
  for (let i = 0; i < CRACKS_PER_BLOCK && halfWidth > 9; i++) {
    const x = -0.6 + pen.random() * 0.5,
      y = 0.2 + pen.random() * 0.3;
    const crack = [place([x, y]), place([x + 0.1, y - 0.07]), place([x + 0.08, y - 0.18])];
    pen.stroke(crack, look.inkWidth * 0.5, look.ink, 0.1);
  }
}

const drawBlocks = (pen: TreePen, look: DecorationLook, blocks: Block[]) =>
  blocks.forEach((block) => drawBlock(pen, look, block));

/** Rochers : 0 gros bloc et ses éclats, 1 éboulis, 2 aiguille de roche. */
export function drawRocks(pen: TreePen, look: DecorationLook, variant: number) {
  look.drawGround(pen, variant === 1 ? 44 : 36);
  if (variant === 0) {
    drawBlocks(pen, look, [
      { template: BROAD_BLOCK, foot: [-2, 0], halfWidth: 27, height: 38 },
      { template: RIDGED_BLOCK, foot: [28, 4], halfWidth: 12, height: 14 },
      { template: BROAD_BLOCK, foot: [-27, 5], halfWidth: 8, height: 9 },
    ]);
    dabMoss(pen, look, [-14, -31], 7, 2.4);
    drawFootBlades(pen, look, [
      [-36, 6],
      [12, 7],
    ]);
  } else if (variant === 1) {
    drawBlocks(pen, look, [
      { template: RIDGED_BLOCK, foot: [8, -9], halfWidth: 20, height: 33 },
      { template: BROAD_BLOCK, foot: [-20, -4], halfWidth: 18, height: 25 },
      { template: BROAD_BLOCK, foot: [32, 0], halfWidth: 14, height: 18 },
      { template: RIDGED_BLOCK, foot: [6, 5], halfWidth: 15, height: 17 },
      { template: BROAD_BLOCK, foot: [-34, 6], halfWidth: 7, height: 8 },
      { template: RIDGED_BLOCK, foot: [-13, 8], halfWidth: 5, height: 6 },
    ]);
    drawFootBlades(pen, look, [
      [-24, 8],
      [25, 7],
    ]);
  } else {
    drawBlocks(pen, look, [
      { template: TALL_BLOCK, foot: [14, -3], halfWidth: 13, height: 40, lean: 4 },
      { template: RIDGED_BLOCK, foot: [-6, 0], halfWidth: 16, height: 66, lean: 5 },
      { template: BROAD_BLOCK, foot: [-24, 4], halfWidth: 11, height: 16 },
      { template: RIDGED_BLOCK, foot: [22, 6], halfWidth: 9, height: 10 },
    ]);
    dabMoss(pen, look, [-24, -9], 5, 1.8);
    drawFootBlades(pen, look, [
      [-6, 7],
      [34, 5],
    ]);
  }
}

/** Spirale gravée dans une pierre levée. */
function carveSpiral(pen: TreePen, look: DecorationLook, center: Point, radius: number) {
  pen.stroke(spiralPoints(center[0], center[1], radius, 0.6, 2.1, 1, 0.9, 22), 1.4, look.ink, 0.4);
}

/** Runes gravées l'une sous l'autre : une hampe et ses branches. */
function carveRunes(pen: TreePen, look: DecorationLook, [x, y]: Point, count: number) {
  for (let i = 0; i < count; i++) {
    const top = y + i * 9,
      side = i % 2 ? -1 : 1;
    pen.stroke(
      [
        [x, top],
        [x + 0.3, top + 6.5],
      ],
      1.4,
      look.ink,
      0.5,
    );
    pen.stroke(
      [
        [x, top + 1],
        [x + side * 3, top + 3],
      ],
      1.2,
      look.ink,
      0.4,
    );
    pen.stroke(
      [
        [x + side * 3, top + 3],
        [x, top + 4.6],
      ],
      1.1,
      look.ink,
      0.4,
    );
  }
}

/** Pierres levées : 0 trois menhirs gravés, 1 dolmen, 2 cercle de pierres. */
export function drawStandingStones(pen: TreePen, look: DecorationLook, variant: number) {
  look.drawGround(pen, variant === 0 ? 38 : 46);
  if (variant === 0) drawMenhirs(pen, look);
  else if (variant === 1) drawDolmen(pen, look);
  else drawStoneCircle(pen, look);
}

function drawMenhirs(pen: TreePen, look: DecorationLook) {
  drawBlocks(pen, look, [
    { template: TALL_BLOCK, foot: [25, -4], halfWidth: 9, height: 42, lean: 6 },
    { template: TALL_BLOCK, foot: [-1, 0], halfWidth: 12, height: 68, lean: -3 },
    { template: TALL_BLOCK, foot: [-27, 4], halfWidth: 9, height: 36, lean: -4 },
  ]);
  carveSpiral(pen, look, [-6, -44], 5.4);
  carveRunes(pen, look, [-7, -35], 2);
  dabMoss(pen, look, [-8, -5], 5, 4);
  drawFootBlades(pen, look, [
    [-14, 5],
    [12, 4],
    [36, 1],
  ]);
}

/** Dolmen : la table repose sur ses pierres, l'entrée est dans l'ombre. */
function drawDolmen(pen: TreePen, look: DecorationLook) {
  const isPale = look.texture === 'pen' || look.texture === 'sepia';
  pen.traceOutline([
    [-24, -1],
    [-22, -36],
    [24, -36],
    [25, -1],
  ]);
  pen.fillGradient(
    [0, -36],
    [0, 0],
    [
      [0, isPale ? look.ink : look.stone.dark],
      [1, look.stone.dark],
    ],
  );
  drawBlocks(pen, look, [
    { template: TALL_BLOCK, foot: [2, -4], halfWidth: 8, height: 32 },
    { template: TALL_BLOCK, foot: [-26, 2], halfWidth: 10, height: 40, lean: 3 },
    { template: TALL_BLOCK, foot: [27, 2], halfWidth: 10, height: 38, lean: -3 },
    { template: BROAD_BLOCK, foot: [0, -34], halfWidth: 45, height: 19, lean: 2 },
    { template: RIDGED_BLOCK, foot: [44, 6], halfWidth: 7, height: 8 },
  ]);
  dabMoss(pen, look, [-14, -50], 13, 2.6);
  drawFootBlades(pen, look, [
    [-39, 4],
    [12, 6],
  ]);
}

/** Cercle : pierres du fond plus petites, une pierre tombée devant. */
function drawStoneCircle(pen: TreePen, look: DecorationLook) {
  drawBlocks(pen, look, [
    { template: TALL_BLOCK, foot: [-17, -20], halfWidth: 6, height: 24 },
    { template: TALL_BLOCK, foot: [4, -23], halfWidth: 6, height: 27, lean: 2 },
    { template: TALL_BLOCK, foot: [24, -19], halfWidth: 6, height: 23 },
    { template: TALL_BLOCK, foot: [-36, -10], halfWidth: 7, height: 31, lean: -3 },
    { template: TALL_BLOCK, foot: [41, -8], halfWidth: 7.5, height: 33, lean: 3 },
    { template: TALL_BLOCK, foot: [-27, 4], halfWidth: 8.5, height: 37 },
    { template: BROAD_BLOCK, foot: [2, 8], halfWidth: 15, height: 9 },
    { template: TALL_BLOCK, foot: [28, 6], halfWidth: 8.5, height: 38, lean: 2 },
  ]);
  dabMoss(pen, look, [-3, 1], 6, 1.8);
  drawFootBlades(pen, look, [
    [-14, 7],
    [44, 5],
  ]);
}
