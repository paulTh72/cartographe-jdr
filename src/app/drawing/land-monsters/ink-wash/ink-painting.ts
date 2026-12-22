/**
 * ink-painting
 * Peint un monstre terrestre à l'encre de Chine, au lavis, comme la baleine : quelques grands coups de pinceau gris et
 * transparents, une échine plus chargée, du papier laissé en réserve, et le noir gardé pour l'œil, la gueule et les griffes.
 *
 * Chaque bête est une liste de coups de pinceau, dans l'ordre où on les pose.
 */
import { Point, smoothCurve, taperedStroke } from '../../sea-waves/wave-brush.js';
import { flickLine } from '../../sea-monsters/engraving-brush.js';
import {
  drawBrushDab,
  drawSplatter,
  InkTones as InkShades,
  paintWash,
} from '../../sea-monsters/styles/ink/ink-brush.js';
import { fillDisc, fillEllipse, fixedSequence, offsetPoint } from '../../sea-monsters/styles/style-brush.js';
import { BeastPoint, readPoints, smoothPoints } from '../engraving/beast-points.js';
import { GROUND_Y } from '../engraving/beast-ground.js';

/** Nom d'une encre, du noir plein au voile. */
type Shade = 'black' | 'dark' | 'middle' | 'pale' | 'faint' | 'paper';

/** Un coup de pinceau : son tracé, et sa largeur du début à la fin. */
export interface BrushStroke {
  path: string;
  widths: number[];
  shade: Shade;
  /** Second coup plus chargé le long du dos. */
  hasSpine?: boolean;
  /** Côté du dos : -1 (par défaut) ou 1 selon le sens du tracé. */
  backSide?: 1 | -1;
  /** Nombre d'épines noires posées sur le dos. */
  spikes?: number;
  /** Nombre de poils de pinceau sec qui dépassent des deux bords. */
  bristles?: number;
  /** Le tracé s'enfonce dans le sol. */
  isBuried?: boolean;
}

/** Une tache de lavis aux bords fermés (aile, torse). */
export interface InkShape {
  outline: string;
  shade: Shade;
}

/** Une étape du dessin : coup de pinceau, tache, touche, œil ou éclaboussures. */
export type InkStep =
  | BrushStroke
  | InkShape
  | { dabs: [x: number, y: number, angle: number, length: number, width: number][]; shade: Shade }
  | { eye: [x: number, y: number, radius: number] }
  | { splatter: [x: number, y: number, count: number, spread: number] };

/** Une bête peinte : la largeur de son sol, puis ses coups de pinceau. */
export interface InkPainting {
  ground: [fromX: number, toX: number];
  steps: InkStep[];
}

/** Points calculés entre deux points de passage d'un tracé. */
const CURVE_STEPS = 12;
/** L'échine : sa place (part de la demi-largeur du corps) et sa largeur (part de celle du corps). */
const SPINE = { side: 0.52, width: 0.42 };
/** Longueur et épaisseur d'une épine et d'un poil. */
const SPIKE = { length: 4.8, width: 2.2 };
const BRISTLE = { length: 4.2, width: 0.5 };

/** Dessine toute la bête. */
export function paintInkBeast(c: CanvasRenderingContext2D, ink: InkShades, { ground, steps }: InkPainting) {
  drawBrushedGround(c, ink, ground);
  steps.forEach((step, rank) => {
    if ('path' in step) drawStroke(c, ink, step, rank);
    else if ('outline' in step) drawInkShape(c, ink, step);
    else if ('dabs' in step)
      for (const [x, y, angle, length, width] of step.dabs)
        drawBrushDab(c, [x, y], angle, length, width, ink[step.shade]);
    else if ('eye' in step) drawInkEye(c, ink, step.eye);
    else {
      const [x, y, count, spread] = step.splatter;
      drawSplatter(c, ink, [x, y], count, spread, rank + 30);
    }
  });
}

/** Largeur à la place `t` (0 à 1), en passant en douceur d'une valeur de la liste à la suivante. */
function widthFrom(widths: number[]) {
  return (t: number) => {
    const place = t * (widths.length - 1),
      i = Math.min(widths.length - 2, Math.floor(place)),
      along = place - i,
      eased = along * along * (3 - 2 * along);
    return widths[i] + (widths[i + 1] - widths[i]) * eased;
  };
}

/** Un tracé lissé et la largeur en chacun de ses points. */
interface InkCurve {
  points: Point[];
  widthAt: (t: number) => number;
}

/** Points ajoutés pour arrondir chaque bout d'un coup de pinceau. */
const CAP_POINTS = 12;

/** Tracé lissé dont les deux bouts sont arrondis, comme la pointe d'un pinceau chargé. */
function roundedCurve({ path, widths }: BrushStroke): InkCurve {
  const points = smoothCurve(
      readPoints(path).map(([x, y]): Point => [x, y]),
      CURVE_STEPS,
    ),
    widthAlong = widthFrom(widths),
    last = points.length - 1,
    curveWidths = points.map((_, i) => widthAlong(i / last)),
    capAt = (end: Point, before: Point, width: number) =>
      Array.from({ length: CAP_POINTS }, (_, i): { point: Point; width: number } => {
        const outward = (i + 1) / CAP_POINTS,
          length = Math.hypot(end[0] - before[0], end[1] - before[1]) || 1,
          reach = (outward * width) / 2 / length;
        return {
          point: [end[0] + (end[0] - before[0]) * reach, end[1] + (end[1] - before[1]) * reach],
          width: width * Math.sqrt(1 - outward * outward),
        };
      }),
    startCap = capAt(points[0], points[1], curveWidths[0]).reverse(),
    endCap = capAt(points[last], points[last - 1], curveWidths[last]),
    allWidths = [...startCap.map(({ width }) => width), ...curveWidths, ...endCap.map(({ width }) => width)];
  return {
    points: [...startCap.map(({ point }) => point), ...points, ...endCap.map(({ point }) => point)],
    widthAt: (t) => allWidths[Math.round(t * (allWidths.length - 1))],
  };
}

function drawStroke(c: CanvasRenderingContext2D, ink: InkShades, stroke: BrushStroke, rank: number) {
  const curve = roundedCurve(stroke),
    { points, widthAt } = curve,
    widest = Math.max(...stroke.widths),
    backSide = stroke.backSide ?? -1;
  c.save();
  if (stroke.isBuried) keepAboveGround(c);
  if (widest > COVERING_WIDTH) thinWhatIsBehind(c, () => taperedStroke(c, points, widthAt, '#000', 1));
  if (stroke.bristles) drawBristles(c, ink, points, widthAt, stroke, rank);
  if (widest > WASH_WIDTH) paintWash(c, ink, points, widthAt, { tone: ink[stroke.shade], seed: rank + 5 });
  else taperedStroke(c, points, widthAt, ink[stroke.shade], 1);
  if (stroke.hasSpine) drawSpine(c, ink, curve, backSide);
  if (stroke.spikes) drawSpikes(c, ink, points, widthAt, backSide, stroke.spikes);
  c.restore();
}

/** Au-delà, le coup est un vrai lavis : voile autour, encre accumulée sur les bords, blanc volant. */
const WASH_WIDTH = 7;
/** Un trait plus fin que cela se pose sur l'encre déjà là sans la diluer. */
const COVERING_WIDTH = 2.5;
/** Part de l'encre du dessous qui est diluée par un coup plus large. */
const DILUTION = 0.8;

/** Dilue l'encre déjà posée sous un coup de pinceau : un membre se détache du corps au lieu de s'y noircir. */
function thinWhatIsBehind(c: CanvasRenderingContext2D, drawShape: () => void) {
  c.save();
  c.globalCompositeOperation = 'destination-out';
  c.globalAlpha = DILUTION;
  drawShape();
  c.restore();
}

/** Ce qui est sous le sol n'est pas dessiné : le ver semble en sortir. */
function keepAboveGround(c: CanvasRenderingContext2D) {
  c.beginPath();
  c.rect(-100, GROUND_Y - 199, 200, 200);
  c.clip();
}

/** Second coup de pinceau, plus chargé, le long du dos ; il s'effile aux deux bouts. */
function drawSpine(c: CanvasRenderingContext2D, ink: InkShades, { points, widthAt }: InkCurve, backSide: number) {
  const spine = points.map((_, i) => offsetPoint(points, widthAt, i, SPINE.side * backSide)),
    spineWidth = (t: number) => widthAt(t) * SPINE.width * Math.sin(Math.PI * (0.03 + 0.94 * t)) ** 0.5;
  taperedStroke(c, spine, spineWidth, ink.dark, 1);
}

/** Épines couchées vers l'arrière, d'une seule touche chacune. */
function drawSpikes(
  c: CanvasRenderingContext2D,
  ink: InkShades,
  curve: Point[],
  widthAt: (t: number) => number,
  side: number,
  count: number,
) {
  for (let spike = 0; spike < count; spike++) {
    const t = (spike + 0.6) / count,
      i = Math.min(curve.length - 2, Math.round(t * (curve.length - 1))),
      root = offsetPoint(curve, widthAt, i, side * 0.9),
      backward = Math.atan2(curve[i][1] - curve[i + 1][1], curve[i][0] - curve[i + 1][0]),
      size = Math.min(1, widthAt(t) / 8) * (0.8 + 0.3 * Math.sin(spike * 2.3));
    drawSpike(c, ink, root, backward - side * 0.75, size);
  }
}

/** Une épine : large à la base, pointue au bout, un peu courbée. */
function drawSpike(c: CanvasRenderingContext2D, ink: InkShades, [x, y]: Point, angle: number, size: number) {
  const dx = Math.cos(angle) * SPIKE.length * size,
    dy = Math.sin(angle) * SPIKE.length * size;
  taperedStroke(
    c,
    [
      [x, y],
      [x + dx * 0.55 + dy * 0.12, y + dy * 0.55 - dx * 0.12],
      [x + dx, y + dy],
    ],
    (t) => SPIKE.width * size * (1 - t),
    ink.black,
    6,
  );
}

/** Poils de pinceau sec sur les deux bords, couchés vers l'arrière. */
function drawBristles(
  c: CanvasRenderingContext2D,
  ink: InkShades,
  curve: Point[],
  widthAt: (t: number) => number,
  { bristles }: BrushStroke,
  rank: number,
) {
  const nextRandom = fixedSequence(rank + 70);
  for (let bristle = 0; bristle < bristles; bristle++) {
    const side = bristle % 2 ? 1 : -1,
      i = 1 + Math.floor(nextRandom() * (curve.length - 2)),
      [x, y] = offsetPoint(curve, widthAt, i, side * (0.75 + nextRandom() * 0.2)),
      backward = Math.atan2(curve[i - 1][1] - curve[i][1], curve[i - 1][0] - curve[i][0]),
      angle = backward + side * -(0.25 + nextRandom() * 0.35),
      length = BRISTLE.length * (0.5 + nextRandom() * 0.7) * Math.min(1, widthAt(i / curve.length) / 6);
    flickLine(
      c,
      [
        [x, y],
        [x + Math.cos(angle) * length * 0.5, y + Math.sin(angle) * length * 0.5],
        [x + Math.cos(angle + 0.2) * length, y + Math.sin(angle + 0.2) * length],
      ],
      BRISTLE.width * (0.7 + nextRandom() * 0.7),
      nextRandom() < 0.35 ? ink.black : ink.dark,
    );
  }
}

/** Tache de lavis : un voile un peu plus large, puis l'encre. */
function drawInkShape(c: CanvasRenderingContext2D, ink: InkShades, { outline, shade }: InkShape) {
  const points: BeastPoint[] = smoothPoints(readPoints(outline), 10, true);
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  thinWhatIsBehind(c, () => c.fill());
  c.lineJoin = 'round';
  c.strokeStyle = ink.faint;
  c.lineWidth = 2.4;
  c.stroke();
  c.fillStyle = ink[shade];
  c.fill();
  // L'encre s'accumule au bord de la tache en séchant.
  c.strokeStyle = ink.middle;
  c.lineWidth = 0.35;
  c.stroke();
}

/** Œil : un point noir dans un peu de papier, sous un sourcil d'un seul trait. */
function drawInkEye(c: CanvasRenderingContext2D, ink: InkShades, [x, y, radius]: [number, number, number]) {
  fillEllipse(c, [x, y], radius * 1.35, radius * 0.85, 0.2, ink.paper);
  fillDisc(c, x + radius * 0.3, y, radius * 0.72, ink.black);
  const brow: Point[] = [
    [x - radius * 2.4, y - radius * 1.5],
    [x, y - radius * 2.1],
    [x + radius * 2.6, y - radius * 0.6],
  ];
  taperedStroke(c, brow, (t) => radius * 0.9 * Math.sin(Math.PI * (0.1 + 0.85 * t)), ink.black, 8);
}

/** Le sol : un voile, trois longs traits couchés qui se chevauchent, et quelques gouttes. */
function drawBrushedGround(c: CanvasRenderingContext2D, ink: InkShades, [fromX, toX]: [number, number]) {
  const span = toX - fromX,
    lay = (from: number, to: number, y: number, width: number, color: string) =>
      taperedStroke(
        c,
        [
          [fromX + span * from, y],
          [fromX + span * (from + to) * 0.5, y - 0.8],
          [fromX + span * to, y + 0.2],
        ],
        (t) => width * Math.sin(Math.PI * t) ** 0.6,
        color,
        10,
      );
  lay(-0.1, 1.1, GROUND_Y + 1.6, 5, ink.faint);
  lay(-0.06, 0.62, GROUND_Y + 0.4, 1.1, ink.dark);
  lay(0.36, 1.08, GROUND_Y + 1.6, 1.1, ink.dark);
  lay(0.12, 0.8, GROUND_Y + 3.6, 1, ink.middle);
  drawSplatter(c, ink, [(fromX + toX) / 2, GROUND_Y - 1], 14, span * 0.55, 17);
}
