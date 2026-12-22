/**
 * sails
 * Les voiles et leurs vergues : voile carrée, étages de voiles carrées, voile latine, foc et pavillon.
 */
import { paintSurface, type SurfaceLook } from './paint-surface.js';
import type { ShipPen } from './ship-pen.js';
import { lineOnSurface, panel, type Point, pointBetween, readPoints, type Surface } from './ship-surfaces.js';

/** Aspect d'une voile, en plus de celui d'une surface. */
export interface SailLook extends Pick<SurfaceLook, 'lowerEdge' | 'holes'> {
  /** Nombre de laizes cousues côte à côte. */
  cloths?: number;
  /** Hauteurs (0 à 1) des bandes de ris, avec leurs garcettes. */
  reefs?: number[];
  folds?: number;
  belly?: number;
  arch?: number;
  /** Épaisseur de la vergue, et pente vers la proue. */
  yardWidth?: number;
  tilt?: number;
  emblem?: (sail: Surface) => void;
}

/** Une vergue d'une voile carrée : sa hauteur et sa demi-largeur. */
export type YardSize = [y: number, halfWidth: number];

/** Aspect d'un pavillon : largeur du bout (part du début), force et nombre des ondulations. */
interface FlagLook {
  tip?: number;
  wave?: number;
  turns?: number;
  emblem?: (flag: Surface) => void;
}

const YARD_COLOR = '#7d5738';
/** Garcettes le long d'une bande de ris. */
const REEF_TIES = 10;
/** La vergue dépasse la voile carrée de cette longueur, de chaque côté. */
const YARD_OVERHANG = 2;
/** Jour laissé entre une voile et la vergue du dessous. */
const GAP_ABOVE_YARD = 1.4;

/** Peint une toile : laizes, motif, bandes de ris et plis. */
export function drawSail(pen: ShipPen, sail: Surface, hexColor: string, look: SailLook = {}) {
  const { cloths = 7, reefs = [], folds = 5, emblem, lowerEdge, holes } = look;
  paintSurface(pen, sail, hexColor, {
    seams: { axis: 'u', count: cloths, alpha: 0.3, width: 0.26 },
    hatchAxis: 'u',
    shade: 0.62,
    lowerEdge,
    holes,
    paintInside: () => {
      emblem?.(sail);
      for (const height of reefs) drawReef(pen, sail, height);
      drawFolds(pen, sail, folds);
    },
  });
}

function drawReef(pen: ShipPen, sail: Surface, height: number) {
  pen.inkLine(lineOnSurface(sail, 'v', height, 0.02, 0.98, 16), 0.3, 0.55);
  for (let i = 0; i < REEF_TIES; i++) {
    const [x, y] = sail((i + 0.5) / REEF_TIES, height),
      sway = (pen.nextFixed() - 0.5) * 0.5;
    pen.inkLine(
      [
        [x, y - 0.2],
        [x + sway, y + 1.5],
      ],
      0.3,
      0.7,
    );
  }
}

/** Plis qui partent des deux coins du haut, puis petits plis le long du bas. */
function drawFolds(pen: ShipPen, sail: Surface, count: number) {
  for (let i = 0; i < count; i++) {
    const inward = i % 2 ? 1 : -1,
      margin = 0.05 + 0.07 * i,
      u = i % 2 ? margin : 1 - margin,
      reach = i % 2 ? 0.15 : 0.13,
      end = sail(u + inward * reach, 0.28 + 0.16 * pen.nextFixed());
    pen.inkLine([sail(u, 0.02), sail(u + inward * 0.05, 0.16), end], 0.42, 0.5, 5);
  }
  for (let i = 0; i < count; i++) {
    const u = 0.1 + (0.8 * i) / count + 0.06 * pen.nextFixed(),
      end = sail(u + 0.03, 0.78 - 0.1 * pen.nextFixed());
    pen.inkLine([sail(u, 0.97), sail(u + 0.01, 0.9), end], 0.34, 0.42, 4);
  }
}

/** Vergue de `from` à `to`, avec les rabans qui y attachent la voile. */
function drawYard(pen: ShipPen, from: Point, to: Point, width: number, ties = 6) {
  pen.pole(from, to, width * 0.9, width * 0.75, pen.sparColor || YARD_COLOR);
  for (let i = 0; i <= ties; i++) {
    const [x, y] = pointBetween(from, to, 0.06 + (0.88 * i) / ties);
    pen.inkLine(
      [
        [x - 0.25, y - width * 0.6],
        [x + 0.25, y + width * 0.75],
      ],
      0.34,
      0.8,
    );
  }
}

/** Voile carrée autour du mât `mastX`, de la vergue `upper` au bas `lower`. Rend sa surface, pour ses écoutes. */
export function drawSquareSail(
  pen: ShipPen,
  mastX: number,
  [topY, topHalf]: YardSize,
  [bottomY, bottomHalf]: YardSize,
  hexColor: string,
  look: SailLook = {},
): Surface {
  const { tilt = 1.2, belly = 4.5, arch = 3.2, yardWidth = 1.4 } = look;
  const corners: Point[] = [
    [mastX - topHalf, topY + tilt],
    [mastX + topHalf, topY - tilt],
    [mastX + bottomHalf, bottomY - tilt],
    [mastX - bottomHalf, bottomY + tilt],
  ];
  const sail = panel(corners, belly, arch),
    yardHalf = topHalf + YARD_OVERHANG;
  drawSail(pen, sail, hexColor, look);
  drawYard(pen, [mastX - yardHalf, topY + tilt * 1.15], [mastX + yardHalf, topY - tilt * 1.15], yardWidth);
  return sail;
}

/** Voiles carrées étagées : chacune descend jusqu'aux bouts de la vergue du dessous. `yards` va de haut en bas. */
export function drawSailStack(
  pen: ShipPen,
  mastX: number,
  yards: YardSize[],
  hexColor: string,
  lookOf: (level: number) => SailLook = () => ({}),
) {
  for (let i = 0; i < yards.length - 1; i++) {
    const [topY, topHalf] = yards[i],
      [bottomY, bottomHalf] = yards[i + 1],
      height = bottomY - topY,
      isLowest = i === yards.length - 2;
    drawSquareSail(pen, mastX, yards[i], [bottomY - (isLowest ? 0 : GAP_ABOVE_YARD), bottomHalf], hexColor, {
      belly: 2.6 + height * 0.15,
      arch: 1.4 + height * 0.1,
      cloths: Math.round(topHalf / 2) + 2,
      folds: 4,
      yardWidth: 1 + topHalf * 0.025,
      tilt: 1.1,
      ...lookOf(i),
    });
  }
}

/** Les trois coins d'une voile latine : amure, pic et écoute. */
export type LateenCorners = [tack: Point, peak: Point, clew: Point];

/** Lit les trois coins d'une voile latine, écrits en texte : amure, pic, écoute. */
export function lateenCorners(corners: string): LateenCorners {
  return readPoints(corners) as LateenCorners;
}

/** Voile latine : `tack` en bas devant, `peak` en haut derrière, `clew` en bas derrière ; l'antenne va de l'un à l'autre. */
export function drawLateenSail(pen: ShipPen, [tack, peak, clew]: LateenCorners, hexColor: string, look: SailLook = {}) {
  const { belly = 3, arch = 1 } = look;
  drawSail(pen, panel([tack, peak, clew, tack], belly, arch), hexColor, { cloths: 8, folds: 4, ...look });
  drawYard(pen, pointBetween(tack, peak, -0.03), pointBetween(tack, peak, 1.07), 1.4, 9);
}

/** Foc triangulaire tendu sur un étai. */
export function drawJib(pen: ShipPen, [head, tack, clew]: [head: Point, tack: Point, clew: Point], hexColor: string) {
  drawSail(pen, panel([head, head, tack, clew], 2.2, -1), hexColor, { cloths: 4, folds: 2 });
  pen.rope(head, tack, 0, 0.4);
}

/** Pavillon qui ondule vers la proue, attaché en (x, y). */
export function drawFlag(
  pen: ShipPen,
  [x, y]: Point,
  length: number,
  height: number,
  hexColor: string,
  { tip = 0.35, wave = 1.6, turns = 1.35, emblem }: FlagLook = {},
) {
  const flag: Surface = (u, v) => [
    x + length * u + Math.sin(v * 3) * 0.5,
    y + Math.sin(u * Math.PI * 2 * turns) * wave * (0.25 + u) + height * ((v - 0.5) * (1 - (1 - tip) * u) + 0.5),
  ];
  paintSurface(pen, flag, hexColor, {
    outline: 0.75,
    hatchAxis: 'u',
    hatchCount: 8,
    paintInside: () => {
      emblem?.(flag);
      for (const u of [0.3, 0.62]) pen.inkLine(lineOnSurface(flag, 'u', u, 0.05, 0.9, 5), 0.4, 0.4);
    },
  });
}
