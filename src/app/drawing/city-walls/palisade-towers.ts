/**
 * palisade-towers
 * Tour de guet et porte de la palissade des bourgs (choisies par Paul sur la planche de #119),
 * dessinées autour de leur centre, la palissade suivant l'axe x.
 */
import { type WallPalette, wallPalette } from './wall-palette.js';

/** Demi-côté du plancher d'une tour de guet (en unités de dessin). */
const WATCHTOWER_HALF_SIZE = 5;
/** Écart entre deux planches du plancher. */
const PLANK_SPACING = 1.6;
/** Décalage de l'ombre portée, vers le bas à droite. */
const SHADOW_OFFSET = 2.2;
/** Écart au centre des deux poteaux de la porte, et leur rayon : la rue passe entre eux. */
export const GATE_POST_DISTANCE = 11;
const GATE_POST_RADIUS = 2;
/** Écart au centre des deux tours de guet qui gardent la porte. */
const GATE_TOWER_DISTANCE = 17;

/** Tour de guet en bois, centrée sur l'origine : plancher sur quatre poteaux, croisillons et rehaut. */
export function drawWatchtower(c: CanvasRenderingContext2D) {
  const palette = wallPalette(),
    half = WATCHTOWER_HALF_SIZE;
  c.fillStyle = palette.shadow;
  c.fillRect(-half + SHADOW_OFFSET, -half + SHADOW_OFFSET, half * 2, half * 2);
  c.fillStyle = palette.outline;
  c.fillRect(-half - 0.5, -half - 0.5, half * 2 + 1, half * 2 + 1);
  c.fillStyle = palette.woodLight;
  c.fillRect(-half, -half, half * 2, half * 2);
  c.strokeStyle = palette.woodDark;
  c.lineWidth = 0.4;
  c.beginPath();
  for (let x = -half + PLANK_SPACING; x < half; x += PLANK_SPACING) {
    c.moveTo(x, -half);
    c.lineTo(x, half);
  }
  c.moveTo(-half, -half);
  c.lineTo(half, half);
  c.moveTo(half, -half);
  c.lineTo(-half, half);
  c.stroke();
  for (const [x, y] of [
    [-half, -half],
    [half, -half],
    [-half, half],
    [half, half],
  ])
    drawPost(c, x, y, 0.9, palette);
  c.globalAlpha = 0.6;
  c.fillStyle = palette.highlight;
  c.fillRect(-half, -half, half * 2, 0.7);
  c.globalAlpha = 1;
}

/** Un poteau vu d'en haut : ombre, bois et contour. */
function drawPost(c: CanvasRenderingContext2D, x: number, y: number, radius: number, palette: WallPalette) {
  c.fillStyle = palette.woodDark;
  c.beginPath();
  c.arc(x + 0.4, y + 0.4, radius + 0.1, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = palette.wood;
  c.beginPath();
  c.arc(x, y, radius, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = palette.outline;
  c.lineWidth = 0.45;
  c.stroke();
}

/** Porte de la palissade, centrée sur l'origine : deux gros poteaux de part et d'autre de la rue, gardés par deux tours de guet. */
export function drawPalisadeGate(c: CanvasRenderingContext2D) {
  const palette = wallPalette();
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side * GATE_TOWER_DISTANCE, 0);
    drawWatchtower(c);
    c.restore();
    drawPost(c, side * GATE_POST_DISTANCE, 0, GATE_POST_RADIUS, palette);
  }
}
