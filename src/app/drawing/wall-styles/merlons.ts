/**
 * merlons
 * Les créneaux des murailles de pierre, vus du dessus : carrés, bruts ou en pointe vers la campagne.
 */
import { fadeColor, shadeColor } from '../plazas/plaza-colors.js';
import { polygonShape } from '../plazas/plaza-geometry.js';
import type { PlazaPen } from '../plazas/plaza-pen.js';
import { quayMaterial, quayTone } from '../quays/quay-tones.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { placedPoint } from './wall-design.js';

/** Un modèle de créneau : sa forme, sa taille, l'écart jusqu'au suivant et ses couleurs. */
export interface MerlonLook {
  shape: 'square' | 'rough' | 'pointed';
  length: number;
  depth: number;
  gap: number;
  colors: string[];
  /** Un joint au milieu : le créneau est fait de deux pierres. */
  hasJoint?: boolean;
  /** Couleur de la pierre posée sur le créneau. */
  capColor?: string;
}

/** Contour de chaque forme, en parts de la demi-longueur et de la demi-profondeur ; la campagne est en bas. */
const MERLON_OUTLINES: Record<MerlonLook['shape'], Point[]> = {
  square: [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ],
  rough: [
    [-1, -0.8],
    [-0.3, -1.05],
    [0.9, -0.9],
    [1.05, 0.5],
    [0.4, 1.05],
    [-0.8, 0.9],
  ],
  pointed: [
    [-1, -1],
    [1, -1],
    [1, 0.35],
    [0, 1.5],
    [-1, 0.35],
  ],
};
/** Irrégularité des coins d'un créneau brut. */
const ROUGH_WOBBLE = 0.35;
/** Ombre portée d'un créneau sur le mur. */
const MERLON_SHADOW = 1.1;
/** Le dessus éclairé d'un créneau, en part de sa taille. */
const LIT_TOP_SHARE = 0.55;
/** Pierre posée sur un créneau de brique, en part de sa taille. */
const CAP_SHARE = [0.66, 0.56];

/** Dessine un créneau posé en (x, y), tourné comme le mur ; `size` : 1 pour la taille normale. */
export function drawMerlon(pen: PlazaPen, look: MerlonLook, x: number, y: number, angle: number, size = 1) {
  const halfLength = (look.length / 2) * size,
    halfDepth = (look.depth / 2) * size,
    wobble = look.shape === 'rough' ? ROUGH_WOBBLE * size : 0,
    placed = (along: number, across: number) => placedPoint([along, across], x, y, angle),
    outline = MERLON_OUTLINES[look.shape].map(([along, across]) =>
      placed(along * halfLength + pen.jitter(wobble), across * halfDepth + pen.jitter(wobble)),
    ),
    color = look.colors[Math.floor(pen.random() * look.colors.length)],
    material = quayMaterial(shadeColor(quayTone(pen.tones, color), pen.jitter(0.08)));
  pen.castShadow(polygonShape(outline), MERLON_SHADOW * size);
  pen.block(outline, material, 0.5 * size);
  const litTop = outline.map(
    ([cornerX, cornerY]): Point => [x + (cornerX - x) * LIT_TOP_SHARE, y + (cornerY - y) * LIT_TOP_SHARE],
  );
  pen.fillPolygon(litTop, fadeColor(material[0], 0.55));
  if (look.hasJoint) pen.line(placed(0, -halfDepth), placed(0, halfDepth), 0.26, pen.tones.hatch);
  if (look.capColor) {
    const cap = MERLON_OUTLINES.square.map(([along, across]) =>
      placed(along * halfLength * CAP_SHARE[0], across * halfDepth * CAP_SHARE[1]),
    );
    pen.block(cap, quayMaterial(quayTone(pen.tones, look.capColor)), 0.3 * size);
  }
}
