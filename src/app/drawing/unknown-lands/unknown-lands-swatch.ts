/**
 * unknown-lands-swatch
 * Un petit bout de terres inconnues pour les vignettes du panneau : le bord y est vertical.
 */
import { activeMapStyle } from '../../core/render-style.js';
import type { UnknownLandsEdge } from '../../models/unknown-lands.model.js';
import type { Point } from '../sea-waves/wave-brush.js';
import { wornPaperTonesFor } from '../worn-paper/worn-paper-tones.js';
import { paintParchment } from './parchment-painter.js';
import { knownLandsLimit, limitInk } from './survey-lines.js';

/** Taille d'une vignette, et pixels par unité. */
const WIDTH = 64;
const HEIGHT = 44;
const SCALE = 2;
/** La vignette montre ce coin des motifs, où passent le cercle et les lignes de visée. */
const VIEW_LEFT = 70;
const VIEW_TOP = 118;
/** Écart entre le bord du parchemin et la limite en pointillé. */
const LIMIT_INSET = 6;

/** Peint le parchemin à droite de l'abscisse `edgeX`, avec le bord `edge`, dans le style de la carte ouverte. */
export function drawUnknownLandsSwatch(c: CanvasRenderingContext2D, edge: UnknownLandsEdge, edgeX: number) {
  const tones = wornPaperTonesFor(activeMapStyle.current.id),
    box = { left: VIEW_LEFT, top: VIEW_TOP, right: VIEW_LEFT + WIDTH, bottom: VIEW_TOP + HEIGHT },
    depthAt = (x: number, y: number) => x - VIEW_LEFT - edgeX + 2 * Math.sin(y / 7);
  c.drawImage(paintParchment({ box, scale: SCALE, edge, tones, depthAt }), 0, 0, WIDTH, HEIGHT);
  if (edge !== 'traces') return;
  const limitX = VIEW_LEFT + edgeX + LIMIT_INSET,
    // le retour passe loin à droite, hors de la vignette
    loop: Point[] = [
      [limitX, box.top - 5],
      [limitX, box.bottom + 5],
      [limitX + 2 * WIDTH, box.bottom + 5],
      [limitX + 2 * WIDTH, box.top - 5],
    ];
  c.save();
  c.translate(-VIEW_LEFT, -VIEW_TOP);
  c.fillStyle = limitInk(tones);
  c.fill(knownLandsLimit([loop], depthAt));
  c.restore();
}
