/**
 * ink-bristle-brush
 * Les grands coups de pinceau du style « encre de Chine » où l'on voit les poils : lavis de la baleine, puis traînées
 * foncées et claires qui lâchent une à une, second coup plus chargé le long du dos, touches au pinceau sec, trait
 * noir et œil. Le serpent, le monstre à gueule, le dauphin, la dorade, la tortue et le crabe s'en servent.
 */
import { Point, smoothCurve, taperedStroke } from '../../../sea-waves/wave-brush.js';
import { flickLine } from '../../engraving-brush.js';
import { WidthAt, fillDisc, fixedSequence, offsetPoint } from '../style-brush.js';
import { pointPairs } from '../outline-brush.js';
import { InkTones, paintWash } from './ink-brush.js';

/** Un grand coup de pinceau. */
export interface BristleStroke {
  points: number[];
  /** Largeur le long du trait : `[avancée de 0 à 1, largeur]`. */
  widths: number[][];
  tone: string;
  seed: number;
  /** Nombre de poils visibles. */
  hairs: number;
  /** Cache ce qui est dessous au lieu de s'y mêler : deux lavis superposés montreraient leur joint. */
  covers?: boolean;
  /** Part du trait arrondie au début et à la fin. */
  roundStart?: number;
  roundEnd?: number;
}

/** Un coup déjà tracé, que d'autres coups peuvent suivre. */
export interface DrawnStroke {
  curve: Point[];
  widthAt: WidthAt;
}

/** Part des poils secs, qui se lèvent avant la fin du trait. */
const DRY_SHARE = 0.35;
/** Un poil sur trois est clair, et plus large que les foncés. */
const DARK_HAIR_WIDTH = 0.29;
const LIGHT_HAIR_WIDTH = 0.51;

/** Largeur entre deux repères, sans angle. */
function widthBetween(widths: number[][], t: number): number {
  const next = widths.findIndex(([along]) => t <= along);
  if (next < 0) return widths[widths.length - 1][1];
  if (next === 0) return widths[0][1];
  const [startAlong, startWidth] = widths[next - 1],
    [endAlong, endWidth] = widths[next],
    share = (t - startAlong) / (endAlong - startAlong);
  return startWidth + (endWidth - startWidth) * share * share * (3 - 2 * share);
}

/** Resserrement en demi-cercle d'un bout de trait ; `share` va de 0 (au bout) à 1. */
const roundedEnd = (share: number) => Math.sqrt(Math.max(0, 1 - (1 - share) ** 2));

/** Grand coup de pinceau : lavis, puis poils foncés et clairs. */
export function drawBristleStroke(c: CanvasRenderingContext2D, ink: InkTones, stroke: BristleStroke): DrawnStroke {
  const { widths, tone, seed, hairs, covers, roundStart, roundEnd } = stroke,
    curve = smoothCurve(pointPairs(stroke.points), 14),
    widthAt = (t: number) => {
      const start = roundStart && t < roundStart ? roundedEnd(t / roundStart) : 1,
        end = roundEnd && t > 1 - roundEnd ? roundedEnd((1 - t) / roundEnd) : 1;
      return widthBetween(widths, t) * start * end;
    };
  if (covers) {
    c.save();
    c.globalCompositeOperation = 'destination-out';
    taperedStroke(c, curve, (t) => widthAt(t) * 0.88, '#000000', 1);
    c.restore();
  }
  paintWash(c, ink, curve, widthAt, { tone, seed });
  drawHairs(c, ink, { curve, widthAt }, hairs, seed + 7);
  return { curve, widthAt };
}

/** Traînées des poils, réparties sur la largeur du coup. */
function drawHairs(
  c: CanvasRenderingContext2D,
  ink: InkTones,
  { curve, widthAt }: DrawnStroke,
  count: number,
  seed: number,
) {
  const random = fixedSequence(seed);
  for (let hair = 0; hair < count; hair++) {
    const side = -0.82 + (1.64 * (hair + random() * 0.8)) / count,
      start = Math.floor(curve.length * random() * (1 - DRY_SHARE) * 0.7),
      end = Math.min(curve.length - 1, start + Math.floor(curve.length * (0.18 + random() * 0.5))),
      isLight = hair % 3 === 0,
      width = isLight ? LIGHT_HAIR_WIDTH : DARK_HAIR_WIDTH,
      line: Point[] = [];
    for (let index = start; index <= end; index++)
      line.push(offsetPoint(curve, widthAt, index, side + Math.sin(index * 0.12 + hair) * 0.015));
    if (line.length < 4) continue;
    const hairWidth = (t: number) => width * Math.sin(Math.PI * Math.min(1, t + 0.04)) ** 0.6;
    taperedStroke(c, line, hairWidth, isLight ? ink.flyingWhite : ink.middle, 1);
  }
}

/** Le second coup, plus chargé, qui suit un côté d'un corps déjà peint. */
export interface LoadedStroke {
  /** Place en travers du corps : -1 le dos, 1 le ventre. */
  side: number;
  from: number;
  to: number;
  width: number;
  seed: number;
}

/** Trace le second coup le long du corps. */
export function drawLoadedStroke(
  c: CanvasRenderingContext2D,
  ink: InkTones,
  { curve, widthAt }: DrawnStroke,
  { side, from, to, width, seed }: LoadedStroke,
) {
  const line: Point[] = [],
    loadedWidth = (t: number) => width * Math.sqrt(Math.sin(Math.PI * Math.min(1, t * 0.93 + 0.05)));
  for (let index = Math.floor(curve.length * from); index < curve.length * to; index++)
    line.push(offsetPoint(curve, widthAt, index, side));
  paintWash(c, ink, line, loadedWidth, { tone: ink.dark, seed });
  drawHairs(c, ink, { curve: line, widthAt: loadedWidth }, 7, seed + 3);
}

/** Trait plein d'un seul coup ; `start` règle l'attaque : plus grand, le trait est large dès le début. */
export function drawInkStroke(
  c: CanvasRenderingContext2D,
  points: number[],
  width: number,
  color: string,
  start = 0.15,
) {
  const widthAt = (t: number) => width * Math.sqrt(Math.sin(Math.PI * Math.min(1, t * 0.9 + start)));
  taperedStroke(c, pointPairs(points), widthAt, color, 10);
}

/** Trait vif qui s'effile. */
export function flickInk(c: CanvasRenderingContext2D, points: number[], width: number, color: string) {
  flickLine(c, pointPairs(points), width, color);
}

/** Touche au pinceau sec : quelques poils qui s'écartent (crinière, nageoire, bout de queue). */
export function drawDryTouch(
  c: CanvasRenderingContext2D,
  ink: InkTones,
  points: number[],
  { width, hairs, seed }: { width: number; hairs: number; seed: number },
) {
  const random = fixedSequence(seed),
    curve = smoothCurve(pointPairs(points), 10),
    spreadAt = (t: number) => width * (0.55 + t * 0.75);
  for (let hair = 0; hair < hairs; hair++) {
    const side = -1 + (2 * hair) / (hairs - 1),
      start = Math.floor(random() * 4),
      end = curve.length - Math.floor(random() * curve.length * 0.35),
      line: Point[] = [];
    for (let index = start; index < end; index++) line.push(offsetPoint(curve, spreadAt, index, side));
    const color = random() < 0.35 ? ink.black : ink.dark;
    taperedStroke(c, line, (t) => (width / hairs) * 1.25 * (1 - t) ** 0.6, color, 1);
  }
}

/** Œil : une goutte d'encre, un reflet en réserve, un sourcil. */
export function drawInkEye(c: CanvasRenderingContext2D, ink: InkTones, [x, y]: Point, size: number) {
  fillDisc(c, x, y, 0.8 * size, ink.black);
  fillDisc(c, x + 0.25 * size, y - 0.28 * size, 0.22 * size, ink.paper);
  const brow = [-2.4, -1.7, 0, -2.7, 2.6, -1.5].map((offset, i) => (i % 2 ? y : x) + offset * size);
  drawInkStroke(c, brow, 0.75 * size, ink.black, 0.1);
}
