/**
 * view-image
 * Image d'une partie du dessin de la carte, un peu plus grande que ce qu'on voit, qu'on repose telle quelle au lieu
 * de tout redessiner. Elle connaît sa place sur la carte : on peut la poser sur une vue déplacée ou zoomée.
 */
import { appState } from '../core/state.js';

/** Au-delà de cet écart (part de l'échelle), l'image n'est plus à l'échelle de la vue. */
const SCALE_TOLERANCE = 1e-4;

/** Pixels redessinés autour d'une partie qui a changé : un terrain réduit mélange des pixels voisins. */
const EDGE_PIXELS = 3;

/** Rectangle de la carte, en unités de carte. */
export interface MapArea {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export class ViewImage {
  private readonly canvas = document.createElement('canvas');
  private readonly context = this.canvas.getContext('2d')!;
  private readonly partCanvas = document.createElement('canvas');
  private readonly partContext = this.partCanvas.getContext('2d')!;
  /** Pixels de l'image par unité de carte ; 0 tant que rien n'est dessiné, ou si l'image est oubliée. */
  private scale = 0;
  /** Place du coin haut gauche de la carte dans l'image, en pixels. */
  private originX = 0;
  private originY = 0;

  /** Oublie l'image : elle ne correspond plus à la carte. */
  forget() {
    this.scale = 0;
  }

  /** Dessine dans l'image ce que montre `target`, plus `marginShare` de sa taille de chaque côté. */
  paint(target: CanvasRenderingContext2D, marginShare: number, draw: (context: CanvasRenderingContext2D) => void) {
    const { a: scale, e, f } = target.getTransform(),
      { width, height } = target.canvas,
      // des marges en pixels entiers : l'image se repose sans flou
      marginX = Math.ceil(width * marginShare),
      marginY = Math.ceil(height * marginShare);
    // donner sa taille au canevas l'efface aussi, et remet son contexte à neuf
    this.canvas.width = width + 2 * marginX;
    this.canvas.height = height + 2 * marginY;
    this.scale = scale;
    this.originX = e + marginX;
    this.originY = f + marginY;
    this.context.setTransform(scale, 0, 0, scale, this.originX, this.originY);
    draw(this.context);
  }

  /** Redessine seulement le rectangle `area` (en unités de carte) de l'image, à la même échelle. */
  repaintPart(area: MapArea, draw: (context: CanvasRenderingContext2D) => void) {
    // des pixels entiers : la partie redessinée se raccorde sans couture
    const left = Math.max(0, Math.floor(area.left * this.scale + this.originX) - EDGE_PIXELS),
      top = Math.max(0, Math.floor(area.top * this.scale + this.originY) - EDGE_PIXELS),
      right = Math.min(this.canvas.width, Math.ceil(area.right * this.scale + this.originX) + EDGE_PIXELS),
      bottom = Math.min(this.canvas.height, Math.ceil(area.bottom * this.scale + this.originY) + EDGE_PIXELS);
    if (right <= left || bottom <= top) return;
    // un petit canevas à part : tout ce qui tombe en dehors est ignoré, au lieu d'être dessiné puis coupé
    this.partCanvas.width = right - left;
    this.partCanvas.height = bottom - top;
    this.partContext.setTransform(this.scale, 0, 0, this.scale, this.originX - left, this.originY - top);
    draw(this.partContext);
    this.context.setTransform(1, 0, 0, 1, 0, 0);
    this.context.clearRect(left, top, right - left, bottom - top);
    this.context.drawImage(this.partCanvas, left, top);
  }

  /** De combien l'image est agrandie pour aller sur `target` ; 0 si elle est oubliée. */
  stretchOn(target: CanvasRenderingContext2D): number {
    if (!this.scale) return 0;
    const stretch = target.getTransform().a / this.scale;
    return Math.abs(stretch - 1) < SCALE_TOLERANCE ? 1 : stretch;
  }

  /** L'image contient tout ce que `target` montre de la carte, et encore `spareShare` de sa taille autour. */
  covers(target: CanvasRenderingContext2D, spareShare = 0): boolean {
    const { currentMap, cellSize } = appState,
      { a: scale, e, f } = target.getTransform(),
      { width, height } = target.canvas,
      // un pixel de tolérance, pour les arrondis
      isCovered = (origin: number, length: number, viewOrigin: number, viewLength: number, mapLength: number) => {
        const spare = viewLength * spareShare,
          first = Math.max(0, (-viewOrigin - spare) / scale),
          last = Math.min(mapLength, (viewLength + spare - viewOrigin) / scale);
        return (
          last <= first ||
          (-origin / this.scale <= first + 1 / scale && (length - origin) / this.scale >= last - 1 / scale)
        );
      };
    return (
      this.scale > 0 &&
      isCovered(this.originX, this.canvas.width, e, width, currentMap.w * cellSize) &&
      isCovered(this.originY, this.canvas.height, f, height, currentMap.h * cellSize)
    );
  }

  /** L'image a-t-elle été dessinée pour la vue que montre `target`, ni déplacée ni zoomée depuis ? */
  isCenteredOn(target: CanvasRenderingContext2D): boolean {
    const { e, f } = target.getTransform(),
      { width, height } = target.canvas;
    return (
      this.stretchOn(target) === 1 &&
      this.originX - e === (this.canvas.width - width) / 2 &&
      this.originY - f === (this.canvas.height - height) / 2
    );
  }

  /** Pose l'image sur `target`, à sa place sur la carte. */
  show(target: CanvasRenderingContext2D) {
    const { e, f } = target.getTransform(),
      stretch = this.stretchOn(target),
      left = e - this.originX * stretch,
      top = f - this.originY * stretch;
    target.save();
    target.setTransform(1, 0, 0, 1, 0, 0);
    // à la même échelle, on se cale sur les pixels de l'écran : l'image reste nette
    if (stretch === 1) target.drawImage(this.canvas, Math.round(left), Math.round(top));
    else target.drawImage(this.canvas, left, top, this.canvas.width * stretch, this.canvas.height * stretch);
    target.restore();
  }
}
