/**
 * decoration-pieces
 * Les pièces communes aux décors : une masse peinte à la main du style (fond, faces, matière, contour effilé),
 * un bois rond avec sa lumière, des brins d'herbe et de la mousse. Unités de la plume des arbres : pied en (0, 0).
 */
import { bentLine, leafTone, type LeafTones, type TreePen } from '../forest/trees/tree-pen.js';
import { blendColors, fadeColor } from '../plazas/plaza-colors.js';
import { type Point, smoothCurve } from '../sea-waves/wave-brush.js';
import type { DecorationLook } from './decoration-looks.js';

/** Une face de la masse : son contour et la lumière qu'elle reçoit, de 0 (ombre) à 1. */
export interface MassFace {
  points: Point[];
  light: number;
}

/** Une masse pleine : sa silhouette fermée, ses faces et ses arêtes intérieures. */
export interface Mass {
  outline: Point[];
  faces?: MassFace[];
  creases?: Point[][];
  tones: LeafTones;
  /** Points de courbe entre deux points de la silhouette : 1 pour une forme anguleuse. */
  smoothness?: number;
  /** Sans hachures ni reflets, pour une petite pièce déjà pleine de détails (un crâne). */
  isPlain?: boolean;
}

/** Part du contour ajoutée du côté de l'ombre, en bas à droite. */
const SHADED_CONTOUR = 0.45;
/** Une petite masse a un contour plus fin : part de l'encre au minimum, et taille où le trait est entier. */
const SMALL_CONTOUR = 0.5;
const LARGE_MASS = 90;
/** Touches de lavis ou de peinture pour 100 unités carrées de matière, et leurs limites. */
const DABS_PER_AREA = { wash: 1.3, paint: 3.4 };
const MIN_DABS = 9;
const MAX_DABS = 70;
/** Écart moyen entre deux hachures, et part des hachures oubliées : plus grand, l'ombre est plus trouée. */
const HATCH_GAP = 3.6;
const MISSING_HATCH_CHANCE = 0.22;
/** Dessus de la masse qu'un trait clair vient éclairer (Brigandine). */
const LIT_STREAKS = 5;

interface Bounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

function boundsOf(points: Point[]): Bounds {
  const xs = points.map(([x]) => x),
    ys = points.map(([, y]) => y),
    left = Math.min(...xs),
    top = Math.min(...ys);
  return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
}

/** Peint une masse dans la main du style : fond, faces, matière, arêtes, puis contour. */
export function paintMass(pen: TreePen, look: DecorationLook, mass: Mass) {
  const { outline, tones, smoothness = 1 } = mass,
    closed = [...outline, outline[0]],
    silhouette = smoothness > 1 ? smoothCurve(closed, smoothness) : closed,
    bounds = boundsOf(silhouette),
    { left, top, width, height } = bounds;
  pen.traceOutline(silhouette);
  pen.fillGradient(
    [left + width * 0.2, top],
    [left + width * 0.85, top + height],
    [
      [0, tones.light],
      [0.5, tones.mid],
      [1, blendColors(tones.mid, tones.dark, 0.7)],
    ],
  );
  pen.context.save();
  pen.context.clip();
  for (const { points, light } of mass.faces || []) {
    pen.traceOutline(points);
    pen.context.fillStyle = fadeColor(leafTone(tones, light), 0.72);
    pen.context.fill();
  }
  if (!mass.isPlain) paintTexture(pen, look, bounds, tones);
  pen.context.restore();
  for (const crease of mass.creases || [])
    pen.stroke(crease, look.inkWidth * 0.62, fadeColor(look.ink, look.texture === 'wash' ? 0.5 : 0.9), 0.1);
  inkContour(pen, look, silhouette, bounds);
}

/** Contour à la plume, un coup par arête : fin aux angles, appuyé au milieu, plus épais à droite et en bas. */
function inkContour(pen: TreePen, look: DecorationLook, silhouette: Point[], { left, top, width, height }: Bounds) {
  const isWash = look.texture === 'wash',
    color = isWash ? fadeColor(look.ink, 0.6) : look.ink,
    sizeShare = Math.min(1, SMALL_CONTOUR + Math.max(width, height) / LARGE_MASS),
    shadeOf = ([x, y]: Point) => ((x - left) / (width || 1) + (y - top) / (height || 1)) / 2;
  const isAngular = silhouette.length < 26;
  for (let i = 0; i < silhouette.length - 1; i++) {
    const from = silhouette[i],
      to = silhouette[i + 1],
      widthAt = (share: number) =>
        look.inkWidth * sizeShare * (0.55 + SHADED_CONTOUR * 1.6 * (shadeOf(from) * (1 - share) + shadeOf(to) * share)),
      bow = isAngular ? (pen.random() - 0.5) * 0.07 : 0,
      pressure = (share: number) => (isAngular ? 0.62 + 0.38 * Math.sin(Math.PI * share) : 1);
    pen.ribbon(bentLine(from, to, bow), (share) => widthAt(share) * pressure(share), color);
    const cap = (widthAt(1) * pressure(1)) / 2;
    if (!isWash) pen.dab(...to, cap, cap, 0, color);
  }
}

/** La matière du style, à l'intérieur de la masse déjà découpée. */
function paintTexture(pen: TreePen, look: DecorationLook, bounds: Bounds, tones: LeafTones) {
  if (look.texture === 'wash' || look.texture === 'paint') return dabMatter(pen, look.texture, bounds, tones);
  hatchShade(pen, look, bounds);
  if (look.texture === 'engraving') streakLight(pen, bounds, tones);
}

/** Taches de lavis fondues, ou touches de peinture couchées dans le même sens. */
function dabMatter(pen: TreePen, texture: 'wash' | 'paint', { left, top, width, height }: Bounds, tones: LeafTones) {
  const area = (width * height) / 100,
    count = Math.min(MAX_DABS, Math.max(MIN_DABS, Math.round(area * DABS_PER_AREA[texture]))),
    isWash = texture === 'wash',
    size = Math.min(7, Math.max(2, Math.min(width, height) * 0.16));
  pen.context.globalAlpha = isWash ? 0.28 : 0.42;
  for (let i = 0; i < count; i++) {
    const across = pen.random(),
      down = pen.random(),
      light = 1.05 - across * 0.55 - down * 0.5 + (pen.random() - 0.5) * 0.3,
      length = size * (0.7 + pen.random() * 0.7);
    pen.dab(
      left + across * width,
      top + down * height,
      length,
      length * (isWash ? 0.7 : 0.42),
      isWash ? pen.random() * 3 : 0.95 + (pen.random() - 0.5) * 0.5,
      leafTone(tones, light),
    );
  }
  pen.context.globalAlpha = 1;
}

/** Hachures courbes dans le creux, en bas à droite : irrégulières, avec des trous. */
function hatchShade(pen: TreePen, look: DecorationLook, { left, top, width, height }: Bounds) {
  const isSepia = look.texture === 'sepia',
    lineWidth = isSepia ? 1.2 : 1.05,
    count = Math.round((width + height) / 2 / HATCH_GAP);
  for (let i = 0; i < count; i++) {
    if (pen.random() < MISSING_HATCH_CHANCE) continue;
    const share = (i + pen.random() * 0.6) / count,
      x = left + width * (1.02 - share * 0.62),
      y = top + height * (0.42 + share * 0.62),
      length = Math.min(width, height) * (0.16 + pen.random() * 0.24),
      end: Point = [x - length * (isSepia ? 0.55 : 0.8), y - length * (isSepia ? 1 : 0.35)];
    pen.stroke(bentLine([x, y], end, 0.14), lineWidth, look.ink, 0.12);
  }
}

/** Quelques traits clairs du côté éclairé. */
function streakLight(pen: TreePen, { left, top, width, height }: Bounds, tones: LeafTones) {
  for (let i = 0; i < LIT_STREAKS; i++) {
    const x = left + width * (0.12 + pen.random() * 0.34),
      y = top + height * (0.15 + pen.random() * 0.4),
      length = Math.min(width, height) * (0.12 + pen.random() * 0.16);
    pen.stroke(
      bentLine([x, y], [x + length * 0.5, y + length], 0.12),
      1.2,
      blendColors(tones.light, '#ffffff', 0.4),
      0.2,
    );
  }
}

/** Un bois rond ou un os : ses points, puis sa largeur au départ et au bout. */
export type RoundPiece = [Point[], number, number];

/** Une pièce au départ arrondi, qui s'effile vers le bout ; `margin` l'élargit pour son contour. */
function drawRoundPiece(pen: TreePen, [points, start, end]: RoundPiece, margin: number, color: string) {
  const endMargin = Math.min(margin, end * 0.8),
    startWidth = start + margin;
  pen.ribbon(points, (t) => startWidth + (end + endMargin - startWidth) * t, color);
  for (const [[x, y], width] of [
    [points[0], startWidth],
    [points[points.length - 1], end + endMargin],
  ] as [Point, number][])
    pen.dab(x, y, width / 2, width / 2, 0, color);
}

/** Pièces rondes fondues ensemble : tous les contours, les fonds, puis l'ombre à droite et la lumière à gauche. */
export function paintRoundPieces(pen: TreePen, look: DecorationLook, pieces: RoundPiece[], tones: LeafTones) {
  const isWash = look.texture === 'wash',
    margin = isWash ? 1.1 : look.inkWidth * 1.15,
    edge = isWash ? blendColors(tones.dark, look.ink, 0.45) : look.ink;
  for (const piece of pieces) drawRoundPiece(pen, piece, margin, edge);
  for (const piece of pieces) drawRoundPiece(pen, piece, 0, tones.mid);
  for (const [points, start, end] of pieces) {
    if (start < 2.5) continue;
    const shifted = (share: number): Point[] =>
      points.map(([x, y], i) => {
        const width = start + ((end - start) * i) / (points.length - 1);
        return [x + width * share, y + width * share * 0.15];
      });
    pen.stroke(shifted(0.24), start * 0.42, fadeColor(tones.dark, 0.75), 0.3);
    pen.stroke(shifted(-0.24), start * 0.3, fadeColor(tones.light, 0.85), 0.2);
  }
}

/** Le style dessine-t-il à l'encre, sans couleurs ? */
export function isInkOnly(look: DecorationLook): boolean {
  return look.texture === 'pen' || look.texture === 'sepia' || look.texture === 'engraving';
}

/** Brins d'herbe au pied d'un décor, un petit bouquet par abscisse de `places`. */
export function drawFootBlades(pen: TreePen, look: DecorationLook, places: Point[]) {
  for (const [x, y] of places)
    for (let i = 0; i < 5; i++) {
      const lean = (i - 2) * 1.7 + (pen.random() - 0.5) * 1.6,
        height = 5 + pen.random() * 5,
        blade: Point[] = [
          [x + (i - 2) * 1.1, y],
          [x + (i - 2) * 1.2 + lean * 0.3, y - height * 0.6],
          [x + (i - 2) * 1.2 + lean, y - height],
        ];
      const isInked = isInkOnly(look),
        color = isInked ? look.ink : leafTone(look.leaf, 0.75 - i * 0.16);
      pen.ribbon(blade, (t) => (isInked ? 1.5 : 2.3) * (1 - t * 0.9), color);
    }
}

/** Mousse en petites touches serrées, de l'ombre à la lumière, dans un ovale. */
export function dabMoss(pen: TreePen, look: DecorationLook, [x, y]: Point, radiusX: number, radiusY: number) {
  const count = Math.round(8 + radiusX * 1.6);
  for (let i = 0; i < count; i++) {
    const [across, down] = pen.randomInDisk(),
      size = 1 + pen.random() * 1.1;
    pen.dab(
      x + across * radiusX,
      y + down * radiusY,
      size * 1.3,
      size * 0.8,
      pen.random() * 3,
      fadeColor(leafTone(look.moss, i / count - down * 0.25), 0.8),
    );
  }
}
