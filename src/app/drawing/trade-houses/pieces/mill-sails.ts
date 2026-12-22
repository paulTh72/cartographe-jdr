/**
 * mill-sails
 * Les ailes d'un moulin à vent, autour de son centre : quatre ailes de lattes et de toile, ou des voiles triangulaires
 * tendues sur des perches. Elles sont loin au-dessus du sol : leur ombre s'en détache.
 */
import { TAU } from '../../../core/constants.js';
import { boxPoints, type Point, roundPoints, shiftTone } from '../../city-houses/house-pen.js';
import type { SacredPen } from '../../sacred-buildings/sacred-pen.js';
import { strokeBar, strokeLine } from '../hand-shapes.js';
import { IRON } from '../trade-house-looks.js';
import type { TradeHouseScene } from '../trade-house-scene.js';

/** Où commence et finit l'ombre des ailes, le long de la lumière. */
const SAIL_SHADOW = { start: 4.4, end: 5 };
/** Une aile de lattes : du moyeu vers le bout, d'un bord à l'autre (son bras n'est pas au milieu). */
const SAIL = { start: 4, end: 16.4, front: -0.7 };
const LATTICE_STEP = 1.75;
/** Une aile sur deux roule sa toile plus bas : part de l'aile encore couverte. */
const FURLED_SHARES = [0.8, 0.62];
/** Place des deux bandes de couleur, et leur largeur, en part de la longueur de l'aile. */
const STRIPE_PLACES = [0.18, 0.72];
const STRIPE_SHARE = 0.13;
/** Voile triangulaire : longueur de la perche, et plis de la toile, en part de cette longueur. */
const JIB_LENGTH = 16.2;
const JIB_FOLDS = [0.3, 0.55, 0.78];

export interface LatticeSailOptions {
  width?: number;
  /** Toile à demi roulée : le bout des ailes laisse voir ses lattes nues. */
  isFurled?: boolean;
  hasStripes?: boolean;
}

/** Tourne des points autour du centre du moulin. */
const turned = (points: Point[], angle: number): Point[] =>
  points.map(([x, y]) => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)]);

/** Ajoute `count` ailes de même contour ; `drawSail` en dessine une, couchée vers la droite. */
function addSails(
  scene: TradeHouseScene,
  count: number,
  angle: number,
  outline: Point[],
  drawSail: (rank: number) => void,
) {
  const directions = Array.from({ length: count }, (_, rank) => angle + (rank * TAU) / count);
  scene.add({
    outlines: directions.map((direction) => turned(outline, direction)),
    rise: SAIL_SHADOW.end,
    shadowStart: SAIL_SHADOW.start,
    draw: () => {
      directions.forEach((direction, rank) => scene.pen.placed(0, 0, direction, () => drawSail(rank)));
      drawHub(scene.pen);
    },
  });
}

/** Ajoute quatre ailes de lattes et de toile. */
export function addLatticeSails(scene: TradeHouseScene, angle: number, options: LatticeSailOptions = {}) {
  const width = options.width ?? 4.4,
    frame = boxPoints((SAIL.start + SAIL.end) / 2, SAIL.front + width / 2, SAIL.end - SAIL.start, width);
  addSails(scene, 4, angle, frame, (rank) => {
    const { pen } = scene,
      { isGrey, outlineWidth, wood } = pen.look,
      share = options.isFurled ? FURLED_SHARES[rank % 2] : 1,
      clothEnd = SAIL.start + (SAIL.end - SAIL.start) * share;
    // l'ombre de l'aile elle-même, sous ses lattes nues
    pen.fill(frame, isGrey ? 'rgba(110,110,107,.28)' : 'rgba(123,91,62,.28)');
    drawSailCloth(scene, clothEnd, width, !!options.hasStripes, rank);
    drawLattice(pen, clothEnd, width);
    if (options.isFurled) {
      const [from, to]: Point[] = [
        [clothEnd + 0.1, -0.5],
        [clothEnd + 0.2, width - 0.8],
      ];
      strokeBar(pen, from, to, 0.5, shiftTone(scene.look.sailCloth, 0.3), 0.45);
    }
    frame.forEach((from, i) => pen.stroke(from, frame[(i + 1) % 4], outlineWidth * 0.62, pen.ink(), 0.006, 0.9));
    strokeBar(pen, [0, 0], [SAIL.end + 0.5, 0], 0.72, shiftTone(wood, 0.25));
  });
}

/** La toile d'une aile : bandes de couleur, plis entre les lattes, bords à l'ombre, et une pièce cousue en pirate. */
function drawSailCloth(
  { pen, look }: TradeHouseScene,
  clothEnd: number,
  width: number,
  hasStripes: boolean,
  rank: number,
) {
  const { start, front } = SAIL,
    { shadeAlpha } = pen.look,
    length = clothEnd - start,
    cloth: Point[] = [
      [start + 0.2, front + 0.2],
      [clothEnd, front + 0.2],
      [clothEnd + 0.35, width * 0.35],
      [clothEnd - 0.1, width - 0.9],
      [start + 0.2, width - 0.9],
    ];
  pen.fill(cloth, look.sailCloth);
  pen.inside(cloth, () => {
    for (let foldX = start + 1.55; foldX < clothEnd; foldX += LATTICE_STEP)
      pen.stroke([foldX, -1], [foldX, width], 0.75, pen.shade(0.13));
    if (hasStripes)
      for (const place of STRIPE_PLACES)
        pen.fill(
          boxPoints(start + length * place, width / 2, length * STRIPE_SHARE, width * 2),
          shiftTone(look.sailTrim, 0.12),
        );
    const shading = pen.context.createLinearGradient(0, front, 0, width);
    shading.addColorStop(0, pen.shade(shadeAlpha * (0.5 + 0.4 * pen.light[1])));
    shading.addColorStop(0.45, pen.shade(0));
    shading.addColorStop(1, pen.shade(shadeAlpha * (0.5 - 0.4 * pen.light[1])));
    pen.context.fillStyle = shading;
    pen.context.fillRect(start, front, length + 1, width);
    if (look.hasSail && rank % 2) drawSewnPatch(pen, look.sailTrim, start + length * 0.45, width * 0.36);
  });
}

/** Les lattes : fines sur la toile, plus fortes là où elles sont nues. */
function drawLattice(pen: SacredPen, clothEnd: number, width: number) {
  const { start, end, front } = SAIL;
  for (let slatX = start + 1.1; slatX < end - 0.3; slatX += LATTICE_STEP) {
    const isBare = slatX > clothEnd;
    pen.stroke([slatX, front], [slatX, front + width], isBare ? 0.42 : 0.2, pen.ink(isBare ? 0.95 : 0.7), 0.008, 0.85);
  }
  for (const slatY of [width * 0.36 - 0.35, width * 0.7 - 0.45])
    pen.stroke([start, slatY], [end, slatY], 0.2, pen.ink(0.7), 0.004, 0.85);
}

/** Ajoute des voiles triangulaires, chacune retenue par un cordage au bout de la perche suivante. */
export function addJibSails(scene: TradeHouseScene, angle: number, count: number) {
  const { pen, look } = scene,
    tip: Point = [JIB_LENGTH, 0],
    clew: Point = [JIB_LENGTH * 0.8, JIB_LENGTH * 0.37],
    hem: Point[] = [tip, [JIB_LENGTH * 0.925, JIB_LENGTH * 0.17], clew],
    foot: Point[] = [clew, [JIB_LENGTH * 0.56, JIB_LENGTH * 0.185], [JIB_LENGTH * 0.32, JIB_LENGTH * 0.075], [2, 0]],
    cloth: Point[] = [...hem, ...foot.slice(1)],
    [nextTip] = turned([tip], TAU / count);
  addSails(scene, count, angle, cloth, (rank) => {
    pen.stroke(clew, nextTip, 0.24, pen.ink(0.9), 0.02, 0.8);
    pen.fill(cloth, shiftTone(look.sailCloth, 0.05));
    pen.inside(cloth, () => drawJibFolds(scene, rank));
    strokeLine(pen, hem, pen.look.outlineWidth * 0.6);
    strokeLine(pen, foot, pen.look.outlineWidth * 0.75);
    strokeBar(pen, [0, 0], [JIB_LENGTH + 0.5, 0], 0.5, shiftTone(pen.look.wood, 0.25));
  });
}

/** Plis, bout de couleur une voile sur deux, et ombre dans le creux de la toile. */
function drawJibFolds({ pen, look }: TradeHouseScene, rank: number) {
  const depth = JIB_LENGTH * 0.36,
    shading = pen.context.createLinearGradient(0, 0, 0, depth);
  for (const fold of JIB_FOLDS) {
    const topX = JIB_LENGTH * fold * 0.6,
      bottomX = JIB_LENGTH * (fold + 0.12);
    pen.stroke([topX, 0], [bottomX, depth], 0.2, pen.ink(0.6), 0.04);
    pen.stroke([topX + 0.5, 0], [bottomX + 0.5, depth], 0.8, pen.shade(0.12), 0.04);
  }
  if (rank % 2 === 0) {
    const colored: Point[] = [
      [JIB_LENGTH * 0.8, -1],
      [JIB_LENGTH + 1, -1],
      [JIB_LENGTH + 1, JIB_LENGTH / 2],
      [JIB_LENGTH * 0.7, JIB_LENGTH / 2],
    ];
    pen.fill(colored, shiftTone(look.sailTrim, 0.12));
  }
  shading.addColorStop(0, pen.shade(0.02));
  shading.addColorStop(1, pen.shade(pen.look.shadeAlpha * (0.6 - 0.35 * pen.light[1])));
  pen.context.fillStyle = shading;
  pen.context.fillRect(0, -1, JIB_LENGTH + 1, depth + 2);
  if (look.hasSail && rank % 2) drawSewnPatch(pen, look.sailTrim, JIB_LENGTH * 0.62, JIB_LENGTH * 0.11);
}

/** Une pièce cousue sur une toile usée. */
function drawSewnPatch(pen: SacredPen, color: string, x: number, y: number) {
  pen.placed(x, y, 0.14, () => {
    const patch = boxPoints(0, 0, 2.4, 1.7);
    pen.fill(patch, shiftTone(color, 0.42));
    pen.outline(patch, 0.24);
    pen.stroke([-1.2, 0.2], [1.2, 0.2], 0.12, pen.ink(0.6));
  });
}

/** Le moyeu de bois cerclé de fer. */
function drawHub(pen: SacredPen) {
  const hub = roundPoints(0, 0, 1.75, 12);
  pen.castShadow(hub, 0.8);
  pen.fill(hub, shiftTone(pen.look.wood, 0.05));
  pen.outline(hub, pen.look.outlineWidth * 0.7);
  pen.disc(0, 0, 1.05, shiftTone(IRON, 0.35), 12);
  pen.outline(roundPoints(0, 0, 1.05, 14), 0.26);
  pen.disc(-0.15, -0.2, 0.4, shiftTone(IRON, 0.75), 8);
}
