/**
 * trade-pen
 * Le pinceau des enseignes de métier : celui des blasons, avec des raccourcis pour les pièces d'un petit objet. Les
 * contours y sont plus forts que sur un écu, parce qu'une enseigne se voit à peine plus grande qu'un toit.
 */
import { HeraldryBrush, type ShapeLook } from '../../heraldry/tools/heraldry-brush.js';
import {
  boxPoints,
  circlePoints,
  moved,
  onSide,
  type Point,
  smoothPath,
  symmetricPath,
} from '../../heraldry/tools/heraldry-shapes.js';

/** Un tracé, en points ou écrit en texte (voir `smoothPath`). */
export type Path = string | Point[];

/** Contour des pièces pleines et des bandes : plus fin, il disparaît à la taille réelle. */
const PIECE_OUTLINE = 2.3;
const STRIP_OUTLINE = 1.9;
/** Nombre de points d'un disque. */
const DISC_POINTS = 40;

const pointsOf = (path: Path): Point[] => (typeof path === 'string' ? smoothPath(path) : path);

/** Tracé tourné, agrandi puis posé en (x, y). */
export const placed = (path: Path, x: number, y: number, scale = 1, angle = 0): Point[] =>
  moved(pointsOf(path), x, y, scale, angle);

/** Tracé gardé à droite (`side` à 1) ou retourné à gauche (-1). */
export const sided = (path: Path, side: number): Point[] => onSide(pointsOf(path), side);

/** Dessine une enseigne de métier dans un contexte, avec les réglages d'un style. */
export class TradePen extends HeraldryBrush {
  /** Pièce pleine : couleur, ombre et contour. */
  piece(path: Path, color: string, look: ShapeLook = {}) {
    this.shape(pointsOf(path), color, { outline: PIECE_OUTLINE, ...look });
  }

  /** Pièce symétrique, écrite par sa moitié droite, de haut en bas. */
  symmetricPiece(rightHalf: string, color: string, look?: ShapeLook) {
    this.piece(symmetricPath(rightHalf), color, look);
  }

  /** Disque, ou ovale si `radiusY` est donné. */
  disc(x: number, y: number, radius: number, color: string, look?: ShapeLook, radiusY = radius) {
    this.piece(circlePoints(x, y, radius, DISC_POINTS, radiusY), color, look);
  }

  /** Rectangle centré en (x, y). */
  box(x: number, y: number, width: number, height: number, color: string, look?: ShapeLook) {
    this.piece(boxPoints(x, y, width, height), color, look);
  }

  /** Trait effilé, à l'encre ou dans une couleur. */
  stroke(path: Path, width = 1.4, alpha = 0.85, color?: string) {
    this.line(pointsOf(path), width, alpha, color);
  }

  /** Bande de largeur donnée le long d'un tracé : manche, sangle, corde. */
  strip(path: Path, width: number | number[] | ((share: number) => number), color: string, look: ShapeLook = {}) {
    this.ribbon(pointsOf(path), typeof width === 'number' ? [width, width] : width, color, {
      outline: STRIP_OUTLINE,
      ...look,
    });
  }
}

/** Le dessin d'un métier, dans une boîte de -30 à 30. */
export type TradeDrawing = (pen: TradePen) => void;
