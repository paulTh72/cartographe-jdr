/**
 * design-images
 * Un dessin détaillé demande des centaines de traits : il est fait une seule fois par finesse, dans une image gardée
 * en mémoire, puis recopié sur la carte autant de fois qu'il faut.
 */
import { fixedSequence } from './sea-monsters/styles/style-brush.js';
import { TreePen } from './forest/trees/tree-pen.js';
import { createMemoryCanvas } from '../core/utils/canvas.util.js';

/** Finesses possibles des images, en pixels par unité de dessin : au-delà, le zoom est un peu flou. */
const IMAGE_RESOLUTIONS = [0.25, 0.5, 1, 2, 4];

/** Cadre d'un dessin, en unités de dessin, autour de son pied posé en (0, 0). */
export interface DesignFrame {
  left: number;
  right: number;
  above: number;
  below: number;
}

/** Un dessin à garder en image : son nom dans la mémoire, sa suite de nombres fixes et la façon de le tracer. */
export interface ImagedDesign {
  key: string;
  seed: number;
  draw: (pen: TreePen) => void;
}

/** Une famille de dessins de même cadre, et leurs images. */
export class DesignImages {
  private readonly images = new Map<string, HTMLCanvasElement>();

  constructor(
    private readonly frame: DesignFrame,
    /** Images gardées : au-delà, la plus ancienne est oubliée. */
    private readonly maxImages: number,
  ) {}

  /** Recopie l'image d'un dessin, le pied en (x, y) ; `scale` : unités de carte pour une unité de dessin. */
  draw(
    context: CanvasRenderingContext2D,
    design: ImagedDesign,
    { x, y, scale, mirrored }: { x: number; y: number; scale: number; mirrored: boolean },
  ) {
    const { left, right, above, below } = this.frame;
    context.save();
    context.translate(x, y);
    context.scale(mirrored ? -scale : scale, scale);
    const { a, b } = context.getTransform();
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(this.imageOf(design, Math.hypot(a, b)), -left, -above, left + right, above + below);
    context.restore();
  }

  /** L'image d'un dessin, au moins aussi fine que demandé (dans la limite du possible). */
  private imageOf(design: ImagedDesign, neededResolution: number): HTMLCanvasElement {
    const finest = IMAGE_RESOLUTIONS[IMAGE_RESOLUTIONS.length - 1],
      resolution = IMAGE_RESOLUTIONS.find((candidate) => candidate >= neededResolution) || finest,
      imageKey = design.key + '/' + resolution;
    let image = this.images.get(imageKey);
    // remise en dernier : les images qui servent encore ne sont pas celles qu'on oublie
    if (image) this.images.delete(imageKey);
    else image = this.paint(design, resolution);
    this.images.set(imageKey, image);
    if (this.images.size > this.maxImages) this.images.delete(this.images.keys().next().value);
    return image;
  }

  private paint({ draw, seed }: ImagedDesign, resolution: number): HTMLCanvasElement {
    const { left, right, above, below } = this.frame,
      image = createMemoryCanvas(),
      context = image.getContext('2d');
    image.width = Math.ceil((left + right) * resolution);
    image.height = Math.ceil((above + below) * resolution);
    // l'échelle exacte de l'image arrondie, pour que son bord tombe juste sur le cadre
    context.scale(image.width / (left + right), image.height / (above + below));
    context.translate(left, above);
    draw(new TreePen(context, fixedSequence(seed)));
    return image;
  }
}
