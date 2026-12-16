/**
 * wall-towers
 * Tours et portes du rempart (choisies par Paul sur la planche de #119), dessinées autour de leur centre :
 * tour ronde à couronne de créneaux et plateforme dallée ; porte faite d'un corps de garde,
 * d'un passage pavé avec sa herse et de deux tours rondes de part et d'autre.
 */
import { taperedStroke, type Point } from '../sea-waves/wave-brush.js';
import { drawStoneBlock } from './rampart.js';
import { LIGHT_DIRECTION } from './wall-geometry.js';
import { type WallPalette, isInkStyle, wallPalette } from './wall-palette.js';

/** Rayon d'une tour du rempart (en unités de dessin, avant la taille de l'élément). */
export const TOWER_RADIUS = 10;
/** Décalage de l'ombre portée des tours et des portes, vers le bas à droite. */
const SHADOW_OFFSET = 2.6;
/** Rayon de la plateforme dallée, en part du rayon de la tour. */
const PLATFORM_SHARE = 0.62;
/** Créneaux d'une tour : environ un et demi par unité de rayon. */
const MERLONS_PER_RADIUS = 1.5;
/** Corps de garde d'une porte : demi-longueur le long du mur et demi-profondeur en travers. */
const GATEHOUSE_HALF_LENGTH = 10;
const GATEHOUSE_HALF_DEPTH = 9;
/** Demi-largeur du passage pavé de la porte. */
const PASSAGE_HALF_WIDTH = 3.6;
/** Tours de la porte : écart au centre, le long du mur, et rayon. */
const GATE_TOWER_DISTANCE = 14;
const GATE_TOWER_RADIUS = 7.8;

/** Tour ronde du rempart, centrée sur l'origine. */
export function drawRoundTower(c: CanvasRenderingContext2D, radius = TOWER_RADIUS) {
  const palette = wallPalette();
  c.fillStyle = palette.shadow;
  c.beginPath();
  c.arc(SHADOW_OFFSET, SHADOW_OFFSET, radius + 0.6, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = palette.stone;
  c.beginPath();
  c.arc(0, 0, radius, 0, Math.PI * 2);
  c.fill();
  shadeLowerRight(c, radius);
  drawTowerPlatform(c, radius * PLATFORM_SHARE, palette);
  const merlonCount = Math.round(radius * MERLONS_PER_RADIUS);
  for (let i = 0; i < merlonCount; i++) {
    const angle = (i / merlonCount) * Math.PI * 2;
    c.save();
    c.translate(Math.cos(angle) * (radius - 1.6), Math.sin(angle) * (radius - 1.6));
    c.rotate(angle + Math.PI / 2);
    drawStoneBlock(c, 2.2, 2.4, palette);
    c.restore();
  }
  c.fillStyle = palette.woodDark;
  c.fillRect(radius * 0.3 - 1.3, -radius * 0.1 - 1.3, 2.6, 2.6);
  drawPenCircle(c, radius + 0.3, palette.outline);
  c.strokeStyle = palette.highlight;
  c.lineWidth = 0.7;
  c.beginPath();
  c.arc(0, 0, radius - 0.6, Math.PI * 1.05, Math.PI * 1.45);
  c.stroke();
}

/** Ombre propre de la tour : son côté bas-droit, loin de la lumière, est plus sombre. */
function shadeLowerRight(c: CanvasRenderingContext2D, radius: number) {
  const shade = c.createLinearGradient(-radius, -radius, radius, radius);
  shade.addColorStop(0.45, 'rgba(0,0,0,0)');
  shade.addColorStop(1, isInkStyle() ? 'rgba(80,50,20,.25)' : 'rgba(20,15,10,.25)');
  c.fillStyle = shade;
  c.beginPath();
  c.arc(0, 0, radius, 0, Math.PI * 2);
  c.fill();
}

/** Plateforme dallée au sommet de la tour : dalles en rayons autour d'un pilier central. */
function drawTowerPlatform(c: CanvasRenderingContext2D, radius: number, palette: WallPalette) {
  c.fillStyle = palette.walkway;
  c.beginPath();
  c.arc(0, 0, radius, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = palette.joint;
  c.lineWidth = 0.4;
  c.beginPath();
  c.arc(0, 0, radius, 0, Math.PI * 2);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + 0.2;
    c.moveTo(Math.cos(angle) * radius * 0.4, Math.sin(angle) * radius * 0.4);
    c.lineTo(Math.cos(angle) * radius * 0.97, Math.sin(angle) * radius * 0.97);
  }
  c.moveTo(radius * 0.4, 0);
  c.arc(0, 0, radius * 0.4, 0, Math.PI * 2);
  c.stroke();
}

/** Contour à la plume d'une tour : épais du côté de l'ombre (bas-droit), fin du côté de la lumière. */
function drawPenCircle(c: CanvasRenderingContext2D, radius: number, color: string) {
  const points: Point[] = [];
  for (let i = 0; i <= 48; i++) {
    const angle = (i / 48) * Math.PI * 2;
    points.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
  }
  const widthAt = (t: number) => {
    const angle = t * Math.PI * 2,
      shade = -(Math.cos(angle) * LIGHT_DIRECTION[0] + Math.sin(angle) * LIGHT_DIRECTION[1]);
    return 0.6 + 1.3 * (0.5 + 0.5 * shade);
  };
  taperedStroke(c, points, widthAt, color, 3);
}

/**
 * Porte du rempart, centrée sur l'origine, le mur suivant l'axe x : deux tours rondes, puis le corps de garde
 * et son passage pavé le long de l'axe y, barré au milieu par la rainure de la herse.
 */
export function drawGate(c: CanvasRenderingContext2D) {
  const palette = wallPalette();
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side * GATE_TOWER_DISTANCE, 0);
    drawRoundTower(c, GATE_TOWER_RADIUS);
    c.restore();
  }
  drawGatehouse(c, palette);
  drawPassage(c, palette);
}

/** Corps de garde : bloc de pierre avec son ombre, sa terrasse et ses créneaux sur les deux faces. */
function drawGatehouse(c: CanvasRenderingContext2D, palette: WallPalette) {
  const halfLength = GATEHOUSE_HALF_LENGTH,
    halfDepth = GATEHOUSE_HALF_DEPTH;
  c.fillStyle = palette.shadow;
  c.fillRect(-halfLength + SHADOW_OFFSET, -halfDepth + SHADOW_OFFSET, halfLength * 2, halfDepth * 2);
  c.fillStyle = palette.outline;
  c.fillRect(-halfLength - 0.6, -halfDepth - 0.6, halfLength * 2 + 1.2, halfDepth * 2 + 1.2);
  c.fillStyle = palette.stone;
  c.fillRect(-halfLength, -halfDepth, halfLength * 2, halfDepth * 2);
  c.fillStyle = palette.walkway;
  c.fillRect(-halfLength + 1.5, -halfDepth + 1.5, halfLength * 2 - 3, halfDepth * 2 - 3);
  for (const x of [-8.4, -6, 6, 8.4])
    for (const y of [-halfDepth + 1.4, halfDepth - 1.4]) {
      c.save();
      c.translate(x, y);
      drawStoneBlock(c, 2, 2, palette);
      c.restore();
    }
  c.globalAlpha = 0.6;
  c.fillStyle = palette.highlight;
  c.fillRect(-halfLength, -halfDepth, halfLength * 0.6, 0.7);
  c.globalAlpha = 1;
}

/** Passage pavé qui traverse le corps de garde, ombré sur son bord gauche, avec la rainure de la herse. */
function drawPassage(c: CanvasRenderingContext2D, palette: WallPalette) {
  const halfWidth = PASSAGE_HALF_WIDTH,
    halfLength = GATEHOUSE_HALF_DEPTH + 0.6;
  c.fillStyle = palette.paving;
  c.fillRect(-halfWidth, -halfLength, halfWidth * 2, halfLength * 2);
  c.strokeStyle = palette.joint;
  c.lineWidth = 0.4;
  c.beginPath();
  for (let y = -halfLength + 1; y < halfLength; y += 1.8) {
    c.moveTo(-halfWidth, y);
    c.lineTo(halfWidth, y);
  }
  c.stroke();
  c.fillStyle = 'rgba(25,18,10,.3)';
  c.fillRect(-halfWidth, -halfLength, 1.3, halfLength * 2);
  c.strokeStyle = palette.woodDark;
  c.lineWidth = 0.6;
  c.beginPath();
  for (let x = -halfWidth + 0.8; x < halfWidth; x += 1.4) {
    c.moveTo(x, -0.9);
    c.lineTo(x, 0.9);
  }
  c.moveTo(-halfWidth, 0);
  c.lineTo(halfWidth, 0);
  c.stroke();
  c.strokeStyle = palette.outline;
  c.beginPath();
  for (const x of [-halfWidth, halfWidth]) {
    c.moveTo(x, -halfLength);
    c.lineTo(x, halfLength);
  }
  c.stroke();
}
