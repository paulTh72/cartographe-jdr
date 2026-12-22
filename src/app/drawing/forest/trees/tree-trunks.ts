/**
 * tree-trunks
 * Le bois des arbres : branches effilées au pied évasé, troncs avec leur écorce, fourches cernées d'encre,
 * racines et contreforts, marques de l'écorce du bouleau.
 */
import { blendColors } from '../../plazas/plaza-colors.js';
import { type Point, smoothCurve } from '../../sea-waves/wave-brush.js';
import { bentLine, type TreePen } from './tree-pen.js';

/** Points calculés entre deux points d'un tronc, pour y accrocher l'écorce. */
const TRUNK_STEPS = 8;
/** Le pied s'évase sur cette part de la longueur, et de cette part de la largeur. */
const FLARE_LENGTH = 0.2;
const FLARE_WIDTH = 0.6;
/** Sous le sol, le bois est coupé à plat à cette hauteur. */
const GROUND_CUT = 1.8;
/** Largeur que le contour d'encre ajoute au pied et au bout d'un tronc, puis au pied d'une fourche. */
const TRUNK_INK_START = 3.2;
const FORK_INK_START = 3;
const INK_END = 2.6;
/** Largeur que le contour d'encre ajoute aux contreforts. */
const BUTTRESS_INK = 2.8;
/** Part de noir dans les veines de l'écorce, quand on ne donne pas leur couleur. */
const BARK_DARKENING = 0.35;

/** Une branche : ses points depuis le tronc, puis sa largeur au départ et au bout. */
export type Branch = [Point[], number, number];

/** Réglages d'un tronc. */
export interface TrunkLook {
  startWidth: number;
  endWidth: number;
  color: string;
  /** Encre du contour : aucun contour si elle manque. */
  ink?: string;
  /** Nombre de veines de l'écorce, leur couleur et leur largeur. */
  barkLines?: number;
  barkColor?: string;
  barkWidth?: number;
}

/** Limite le dessin à ce qui dépasse du sol. */
function clipAtGround(context: CanvasRenderingContext2D) {
  context.beginPath();
  context.rect(-200, -300, 400, 300 + GROUND_CUT);
  context.clip();
}

/** Branche ou tronc plein, aminci vers le bout, évasé au départ et coupé à plat au niveau du sol. */
export function drawLimb(pen: TreePen, points: Point[], startWidth: number, endWidth: number, color: string) {
  const [[footX, footY], [nextX, nextY]] = points;
  // Un pied posé au sol est prolongé puis coupé : sans cela, sa base suivrait la pente du tronc.
  const reachesGround = footY >= 0,
    longer: Point[] = reachesGround
      ? [[footX - (nextX - footX) * 0.3, footY - (nextY - footY) * 0.3], ...points.slice(1)]
      : points;
  const widthAt = (t: number) => {
    const flare = t < FLARE_LENGTH ? startWidth * FLARE_WIDTH * (1 - t / FLARE_LENGTH) ** 2 : 0;
    return startWidth + (endWidth - startWidth) * Math.pow(t, 0.7) + flare;
  };
  pen.context.save();
  clipAtGround(pen.context);
  pen.ribbon(longer, widthAt, color);
  pen.context.restore();
}

/** Tronc avec son contour (s'il a une encre) et les veines de son écorce. */
export function drawTrunk(pen: TreePen, points: Point[], look: TrunkLook) {
  const { startWidth, endWidth, color, ink, barkLines = 5, barkWidth = 1 } = look;
  if (ink) drawLimb(pen, points, startWidth + TRUNK_INK_START, endWidth + INK_END, ink);
  drawLimb(pen, points, startWidth, endWidth, color);
  const curve = smoothCurve(points, TRUNK_STEPS),
    barkColor = look.barkColor || ink || blendColors(color, '#000000', BARK_DARKENING);
  for (let i = 0; i < barkLines; i++) {
    const start = 1 + Math.floor(pen.random() * (curve.length - 6)),
      offset = (pen.random() - 0.25) * startWidth * 0.5;
    const vein = curve.slice(start, start + 5).map(([x, y]): Point => [x + offset, y]);
    if (vein.length > 2) pen.stroke(vein, barkWidth, barkColor, 0.2);
  }
}

/** Fourche cernée d'encre : tous les contours d'abord, pour que les branches se fondent dans le tronc. */
export function drawFork(pen: TreePen, branches: Branch[], color: string, ink: string) {
  for (const [points, startWidth, endWidth] of branches)
    drawLimb(pen, points, startWidth + FORK_INK_START, endWidth + INK_END, ink);
  for (const [points, startWidth, endWidth] of branches) drawLimb(pen, points, startWidth, endWidth, color);
}

/** Racines qui dépassent au pied d'un vieux chêne, une par abscisse de `tips`. */
export function drawRoots(pen: TreePen, tips: number[], inkWidth: number, width: number, color: string, ink: string) {
  for (const x of tips) {
    const pathTo = (y: number): Point[] => [
      [0, -7],
      [x * 0.6, -2.5],
      [x, y],
    ];
    drawLimb(pen, pathTo(1.5), inkWidth, 3, ink);
    drawLimb(pen, pathTo(1), width, 1, color);
  }
}

/** Marques sombres en travers de l'écorce du bouleau, d'un bord ou de l'autre du tronc. */
export function drawBirchMarks(pen: TreePen, points: Point[], width: number, color: string, count: number) {
  const curve = smoothCurve(points, TRUNK_STEPS);
  for (let i = 1; i <= count; i++) {
    const [x, y] = curve[Math.min(curve.length - 1, Math.round((i / (count + 1)) * curve.length * 0.85))],
      side = pen.random() < 0.5 ? -1 : 1;
    const mark: Point[] = [
      [x + side * width * 0.55, y],
      [x + side * width * 0.1, y + 0.7],
      [x - side * width * 0.2, y + 0.2],
    ];
    pen.stroke(mark, 1.7, color, 0.5);
  }
}

/** Branchette nue et courbe, du tronc jusqu'au milieu d'une touffe. */
export function drawTwig(pen: TreePen, from: Point, to: Point, width: number, color: string) {
  pen.stroke(bentLine(from, to, from[0] < to[0] ? 0.12 : -0.12), width, color, 0.45);
}

/** Contreforts d'un grand arbre : abscisse de chaque pied, hauteur du départ, évasement et couleurs. */
export interface ButtressLook {
  feet: number[];
  top: number;
  width: number;
  color: string;
  ink?: string;
}

/** Contreforts : ils partent du tronc et s'élargissent jusqu'au sol, où ils sont coupés à plat. */
export function drawButtresses(pen: TreePen, { feet, top, width, color, ink }: ButtressLook) {
  const drawAll = (margin: number, layerColor: string) => {
    for (const x of feet) {
      const points: Point[] = [
        [0, top],
        [x * 0.22, top * 0.45],
        [x * 0.55, top * 0.16],
        [x * 1.1, 2.5],
      ];
      pen.ribbon(points, (t) => 1.2 + t * width + margin, layerColor);
    }
  };
  pen.context.save();
  clipAtGround(pen.context);
  if (ink) drawAll(BUTTRESS_INK, ink);
  drawAll(0, color);
  pen.context.restore();
}
