/**
 * river-tracing-context
 * Ce que toutes les rivières d'un même réseau partagent pendant leur tracé : passage des cases au dessin,
 * rivières qui restent à tracer, et place de celles qui sont déjà dessinées.
 */
import { fractalNoise } from '../../core/utils/math.util.js';
import type { RiverGen } from './river-context.js';
import { isRelief, isSea } from './river-terrain.js';

/** Un point du dessin : [x, y]. */
export type Point = number[];

/** Une rivière à tracer : la case d'où l'on remonte, la case où elle finit, et si c'est un fleuve (pas un affluent). */
export interface RiverToTrace {
  start: number;
  end: number;
  isMain: boolean;
}

/** La ligne d'une rivière : au même rang, un point, sa largeur, et la case qu'il traverse. */
export interface RiverLine {
  points: Point[];
  widths: number[];
  cells: number[];
}

/** Les outils et les listes communs aux tracés d'un réseau. */
export interface RiverTracing {
  network: RiverGen;
  /** Côté d'une « grande case » de 16, en unités de dessin. */
  largeCellSize: number;
  /** Échelle du dessin (1 pour des cases de 16). */
  drawScale: number;
  /** Ce point du dessin est-il en mer (hors carte compte comme mer), ou sur le relief ? */
  seaAt: (x: number, y: number) => boolean;
  reliefAt: (x: number, y: number) => boolean;
  /** Point du dessin par où passe une rivière qui traverse cette case. */
  cellToPoint: (cell: number) => Point;
  /** Rivières qui restent à tracer. */
  riversToTrace: RiverToTrace[];
  /** Cases à garder dans un tracé : un affluent y arrive. */
  junctionCells: Set<number>;
  /** Cases où arrivent les affluents déjà choisis, pour ne pas les serrer. */
  chosenJunctions: number[];
  /** Point dessiné, méandres compris, de chaque case d'une rivière déjà tracée. */
  drawnPoints: Map<number, Point>;
  mainRivers: RiverGen['mainRivers'];
  riversMade: number;
}

/** Nombre de points de la ligne entre deux cases du cours. */
export const POINTS_PER_CELL_STEP = 4;
/** Taille d'une « grande case » qui vaut une échelle de dessin de 1. */
const REFERENCE_CELL_SIZE = 16;
/** Longueur des ondulations d'ensemble du réseau, en grandes cases. */
const WARP_LENGTH_CELLS = 7;
/** Force de ces ondulations, en grandes cases : une part fixe, et une part qui suit le réglage « Sinuosité ». */
const WARP_BASE_CELLS = 0.3;
const WARP_WINDINESS_CELLS = 0.25;
/** Parts du décalage d'ensemble essayées tour à tour, quand le décalage entier tombe à côté. */
const WARP_SHARES = [1, 0.5];
/** Écarts ajoutés à la graine pour que les décalages en x et en y soient différents. */
const WARP_X_SEED_SHIFT = 101;
const WARP_Y_SEED_SHIFT = 577;
/** Les graines de bruit restent sous ce nombre. */
const NOISE_SEED_LIMIT = 9973;

/** Graine d'un bruit du réseau, différente pour chaque `shift`. */
export const noiseSeed = (network: RiverGen, shift: number) => (network.seed + shift) % NOISE_SEED_LIMIT;

/** Centre d'une case, en unités de dessin. */
export const cellCenter = ({ W, cellPx }: RiverGen, cell: number): Point => [
  ((cell % W) + 0.5) * cellPx,
  (((cell / W) | 0) + 0.5) * cellPx,
];

/** Prépare le tracé d'un réseau : au départ, il reste à tracer un fleuve par embouchure. */
export function startRiverTracing(network: RiverGen): RiverTracing {
  const { cellPx, flowsTo, mouths, scale } = network;
  const seaAt = (x: number, y: number) => isSea(terrainAt(network, x, y) ?? 'o');
  const reliefAt = (x: number, y: number) => isRelief(terrainAt(network, x, y));
  return {
    network,
    largeCellSize: cellPx * scale,
    drawScale: (cellPx * scale) / REFERENCE_CELL_SIZE,
    seaAt,
    reliefAt,
    cellToPoint: createCellToPoint(network, seaAt, reliefAt),
    riversToTrace: mouths.map((mouth) => ({ start: mouth, end: flowsTo[mouth], isMain: true })),
    junctionCells: new Set(),
    chosenJunctions: [],
    drawnPoints: new Map(),
    mainRivers: [],
    riversMade: 0,
  };
}

/** Terrain sous un point du dessin ; `undefined` hors de la carte. */
function terrainAt({ H, W, cellPx, terrainCells }: RiverGen, x: number, y: number): string | undefined {
  const column = Math.floor(x / cellPx),
    row = Math.floor(y / cellPx);
  return column < 0 || row < 0 || column >= W || row >= H ? undefined : terrainCells[row * W + column];
}

/** Donne la fonction qui place une case sur le dessin, un peu décalée pour casser l'alignement des cases. */
function createCellToPoint(
  network: RiverGen,
  seaAt: RiverTracing['seaAt'],
  reliefAt: RiverTracing['reliefAt'],
): RiverTracing['cellToPoint'] {
  const { cellPx, scale, terrainCells, windiness } = network;
  const largeCellSize = cellPx * scale,
    warpLength = largeCellSize * WARP_LENGTH_CELLS,
    warpAmount = largeCellSize * (WARP_BASE_CELLS + WARP_WINDINESS_CELLS * windiness),
    warpSeedX = noiseSeed(network, WARP_X_SEED_SHIFT),
    warpSeedY = noiseSeed(network, WARP_Y_SEED_SHIFT);
  return (cell) => {
    const [x, y] = cellCenter(network, cell),
      dx = (fractalNoise(x / warpLength, y / warpLength, warpSeedX) - 0.5) * 2 * warpAmount,
      dy = (fractalNoise(x / warpLength, y / warpLength, warpSeedY) - 0.5) * 2 * warpAmount;
    // le décalage ne pousse pas une case de terre dans la mer, ni une case de plaine sur les
    // collines ou les montagnes voisines (la rivière semblerait les traverser) : il se réduit
    for (const share of WARP_SHARES) {
      const warpedX = x + dx * share,
        warpedY = y + dy * share;
      const entersSea = !isSea(terrainCells[cell]) && seaAt(warpedX, warpedY),
        entersRelief = !isRelief(terrainCells[cell]) && reliefAt(warpedX, warpedY);
      if (!entersSea && !entersRelief) return [warpedX, warpedY];
    }
    return [x, y];
  };
}
