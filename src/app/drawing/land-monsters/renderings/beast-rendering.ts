/**
 * beast-rendering
 * Ce qui change d'un style de dessin à l'autre pour un monstre terrestre. Les bêtes gardent leurs volumes et leur
 * posture ; chaque style a sa façon de tracer le contour, d'habiller la peau, de dessiner l'œil et le sol.
 */
import type { BeastName } from '../land-monster-tones.js';
import type { EyeSettings } from '../engraving/beast-details.js';
import type { BeastPen } from '../engraving/beast-pen.js';
import type { EngravingSettings } from '../engraving/engrave-body.js';
import type { Relief } from '../engraving/relief.js';
import type { Volume } from '../engraving/volumes.js';

/** Façon de dessiner une bête dans un style. */
export interface BeastRendering {
  /** Bords lisses au lieu des mèches de poils. */
  hasSmoothEdges: boolean;
  /** Épaisseur des traits de détail, par rapport au dessin détaillé. */
  lineScale: number;
  /** Longueur des crocs, par rapport au dessin détaillé. */
  toothScale: number;
  /** Contour d'un volume, dessiné avant son aplat : seule sa moitié extérieure reste visible. */
  strokeOutline(pen: BeastPen, volume: Volume, width: number): void;
  /** Ombre, motifs, poils et écailles d'un groupe de volumes ; le dessin ne sort pas du corps. */
  dressSkin(pen: BeastPen, relief: Relief, volumes: Volume[], settings: EngravingSettings): void;
  drawEye(pen: BeastPen, x: number, y: number, radius: number, eye: EyeSettings): void;
  drawGround(pen: BeastPen, fromX: number, toX: number, y: number): void;
  /** Dernières touches propres à chaque bête (yeux en plus, bave, dorures…). */
  finish?(pen: BeastPen, beast: BeastName): void;
}
