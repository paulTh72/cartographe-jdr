/**
 * view-image
 * Image d'une partie du dessin de la carte, un peu plus grande que ce qu'on voit, qu'on repose telle quelle au lieu
 * de tout redessiner. Elle connaît sa place sur la carte : on peut la poser sur une vue déplacée ou zoomée.
 */
import { appState } from '../core/state.js';

/** Au-delà de cet écart (part de l'échelle), l'image n'est plus à l'échelle de la vue. */
const SCALE_TOLERANCE = 1e-4;

export class ViewImage {
  private readonly canvas = document.createElement('canvas');
  private readonly context = this.canvas.getContext('2d')!;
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
