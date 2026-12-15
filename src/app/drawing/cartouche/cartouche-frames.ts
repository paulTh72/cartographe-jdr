/**
 * cartouche-frames
 * Cartouches encadrés : le cadre gravé à l'encre (DnD encre), avec sa bande hachurée, ses coins
 * et ses volutes, et la plaque peinte dans un cadre de bois fileté d'or (DnD peint).
 * Ces dessins servent aussi de fond à l'échelle de ces styles.
 */
import { taperedStroke } from '../sea-waves/wave-brush.js';
import type { CartoucheLook } from './cartouche-looks.js';
import { drawSideVolute, hatchCurrentPath, penWidth } from './cartouche-ornaments.js';

/** Bande hachurée du cadre gravé : de `ENGRAVED_OUTER_INSET` à `ENGRAVED_INNER_INSET` du bord. */
const ENGRAVED_OUTER_INSET = 2.5;
const ENGRAVED_INNER_INSET = 6.5;
/** Côté des carrés aux coins du cadre gravé. */
const ENGRAVED_CORNER_SIZE = 9;
/** Décalage de l'ombre portée. */
const SHADOW_OFFSET = 4;
/** Largeur du cadre de bois de la plaque peinte. */
const PLAQUE_FRAME_WIDTH = 7;
/** Rayon des clous dorés aux coins de la plaque. */
const RIVET_RADIUS = 2.3;
/** Bois et or du cadre peint (les mêmes que la légende). */
const WOOD_LIGHT = '#7a5230';
const WOOD_MID = '#5a3820';
const WOOD_DARK = '#3e2614';
const GOLD = '#d6a84a';
const GOLD_LIGHT = '#f3d27a';

/** Ombre hachurée décalée sous un cadre rectangulaire, comme sur une gravure. */
export function drawHatchedShadow(c: CanvasRenderingContext2D, look: CartoucheLook, width: number, height: number) {
  c.beginPath();
  c.rect(SHADOW_OFFSET, SHADOW_OFFSET, width, height);
  hatchCurrentPath(c, SHADOW_OFFSET, SHADOW_OFFSET, width + SHADOW_OFFSET, height + SHADOW_OFFSET, look.ink);
}

/** Petit carré aux coins du cadre gravé : un carré creux et un point au milieu. */
function drawEngravedCorner(c: CanvasRenderingContext2D, look: CartoucheLook, x: number, y: number) {
  const size = ENGRAVED_CORNER_SIZE;
  c.fillStyle = look.ink;
  c.fillRect(x, y, size, size);
  c.fillStyle = look.paper;
  c.fillRect(x + 1.5, y + 1.5, size - 3, size - 3);
  c.fillStyle = look.ink;
  c.beginPath();
  c.arc(x + size / 2, y + size / 2, 1.3, 0, Math.PI * 2);
  c.fill();
}

/** Papier et filets du cadre gravé, avec la bande hachurée entre les filets. */
export function drawEngravedPanel(c: CanvasRenderingContext2D, look: CartoucheLook, width: number, height: number) {
  drawHatchedShadow(c, look, width, height);
  c.fillStyle = look.paper;
  c.fillRect(0, 0, width, height);
  const outer = ENGRAVED_OUTER_INSET,
    inner = ENGRAVED_INNER_INSET;
  c.beginPath();
  c.rect(outer, outer, width - 2 * outer, height - 2 * outer);
  c.rect(inner, inner, width - 2 * inner, height - 2 * inner);
  c.save();
  c.clip('evenodd');
  c.beginPath();
  c.rect(0, 0, width, height);
  hatchCurrentPath(c, 0, 0, width, height, look.ink);
  c.restore();
  c.strokeStyle = look.ink;
  c.lineWidth = 1.4;
  c.strokeRect(0, 0, width, height);
  c.lineWidth = 0.6;
  c.strokeRect(outer, outer, width - 2 * outer, height - 2 * outer);
  c.strokeRect(inner, inner, width - 2 * inner, height - 2 * inner);
  const far = (length: number) => length - ENGRAVED_CORNER_SIZE + 1.5;
  for (const [x, y] of [
    [-1.5, -1.5],
    [far(width), -1.5],
    [-1.5, far(height)],
    [far(width), far(height)],
  ])
    drawEngravedCorner(c, look, x, y);
}

/** Fronton au milieu du bord haut : un arc à la plume surmonté d'un losange. */
function drawEngravedCrest(c: CanvasRenderingContext2D, look: CartoucheLook, width: number) {
  const middle = width / 2;
  for (const direction of [-1, 1])
    taperedStroke(
      c,
      [
        [middle + direction * 22, -1],
        [middle + direction * 12, -4],
        [middle + direction * 3, -7.5],
      ],
      penWidth(1.4),
      look.ink,
    );
  c.fillStyle = look.ink;
  c.beginPath();
  c.moveTo(middle, -13);
  c.lineTo(middle + 3, -8.5);
  c.lineTo(middle, -4.5);
  c.lineTo(middle - 3, -8.5);
  c.closePath();
  c.fill();
}

/** Cartouche gravé, dans un repère dont l'origine est son coin haut gauche. */
export function drawEngravedFrame(c: CanvasRenderingContext2D, look: CartoucheLook, width: number, height: number) {
  drawEngravedPanel(c, look, width, height);
  drawSideVolute(c, 0, height / 2, -1, look.ink);
  drawSideVolute(c, width, height / 2, 1, look.ink);
  drawEngravedCrest(c, look, width);
}

/** Cadre de bois peint, éclairé en haut à gauche, avec son filet d'or. */
function drawWoodFrame(c: CanvasRenderingContext2D, width: number, height: number) {
  c.save();
  c.shadowColor = 'rgba(30,18,8,.45)';
  c.shadowBlur = 8;
  c.shadowOffsetX = 3;
  c.shadowOffsetY = 4;
  const wood = c.createLinearGradient(0, 0, width, height);
  wood.addColorStop(0, WOOD_LIGHT);
  wood.addColorStop(0.5, WOOD_MID);
  wood.addColorStop(1, WOOD_DARK);
  c.fillStyle = wood;
  c.fillRect(0, 0, width, height);
  c.restore();
  const half = PLAQUE_FRAME_WIDTH / 2;
  c.strokeStyle = GOLD;
  c.lineWidth = 1.2;
  c.strokeRect(half, half, width - 2 * half, height - 2 * half);
  c.strokeStyle = GOLD_LIGHT;
  c.lineWidth = 0.5;
  c.beginPath();
  c.moveTo(half - 0.6, height - half);
  c.lineTo(half - 0.6, half - 0.6);
  c.lineTo(width - half, half - 0.6);
  c.stroke();
  c.strokeStyle = WOOD_DARK;
  c.lineWidth = 0.8;
  c.strokeRect(0, 0, width, height);
}

/** Papier peint au centre de la plaque : plus clair au milieu, creusé en haut et à gauche par le cadre. */
function drawPaintedPaper(c: CanvasRenderingContext2D, look: CartoucheLook, width: number, height: number) {
  const inset = PLAQUE_FRAME_WIDTH,
    innerWidth = width - 2 * inset,
    innerHeight = height - 2 * inset,
    glow = c.createRadialGradient(
      width * 0.42,
      height * 0.4,
      0,
      width / 2,
      height / 2,
      Math.max(innerWidth, innerHeight) * 0.6,
    );
  glow.addColorStop(0, look.paperLight);
  glow.addColorStop(0.6, look.paper);
  glow.addColorStop(1, look.paperShade);
  c.fillStyle = glow;
  c.fillRect(inset, inset, innerWidth, innerHeight);
  for (const [x0, y0, x1, y1] of [
    [inset, inset, inset, inset + 5],
    [inset, inset, inset + 5, inset],
  ]) {
    const depth = c.createLinearGradient(x0, y0, x1, y1);
    depth.addColorStop(0, 'rgba(60,35,15,.4)');
    depth.addColorStop(1, 'rgba(60,35,15,0)');
    c.fillStyle = depth;
    c.fillRect(inset, inset, innerWidth, innerHeight);
  }
  c.strokeStyle = WOOD_DARK;
  c.lineWidth = 0.7;
  c.strokeRect(inset, inset, innerWidth, innerHeight);
}

/** Clou doré, avec son reflet en haut à gauche. */
function drawRivet(c: CanvasRenderingContext2D, x: number, y: number) {
  c.beginPath();
  c.arc(x, y, RIVET_RADIUS, 0, Math.PI * 2);
  c.fillStyle = GOLD;
  c.fill();
  c.strokeStyle = WOOD_DARK;
  c.lineWidth = 0.6;
  c.stroke();
  c.beginPath();
  c.arc(x - RIVET_RADIUS * 0.35, y - RIVET_RADIUS * 0.35, RIVET_RADIUS * 0.4, 0, Math.PI * 2);
  c.fillStyle = GOLD_LIGHT;
  c.fill();
}

/** Plaque peinte (cadre de bois, filet d'or, clous), dans un repère dont l'origine est son coin haut gauche. */
export function drawPlaqueFrame(c: CanvasRenderingContext2D, look: CartoucheLook, width: number, height: number) {
  drawWoodFrame(c, width, height);
  drawPaintedPaper(c, look, width, height);
  const half = PLAQUE_FRAME_WIDTH / 2;
  for (const [x, y] of [
    [half, half],
    [width - half, half],
    [half, height - half],
    [width - half, height - half],
  ])
    drawRivet(c, x, y);
}

/** Filet d'or entre le titre et le sous-titre de la plaque, avec un losange au milieu. */
export function drawGoldSeparator(c: CanvasRenderingContext2D, centerX: number, y: number, halfWidth: number) {
  for (const direction of [-1, 1])
    taperedStroke(
      c,
      [
        [centerX + direction * 4, y],
        [centerX + direction * halfWidth * 0.6, y - 0.4],
        [centerX + direction * halfWidth, y],
      ],
      penWidth(1.2),
      WOOD_MID,
    );
  c.fillStyle = GOLD;
  c.beginPath();
  c.moveTo(centerX, y - 2.6);
  c.lineTo(centerX + 2.6, y);
  c.lineTo(centerX, y + 2.6);
  c.lineTo(centerX - 2.6, y);
  c.closePath();
  c.fill();
  c.strokeStyle = WOOD_DARK;
  c.lineWidth = 0.5;
  c.stroke();
}

/** Bois et or du cadre peint, pour l'échelle du même style. */
export const PAINTED_COLORS = {
  woodLight: WOOD_LIGHT,
  wood: WOOD_MID,
  woodDark: WOOD_DARK,
  gold: GOLD,
  goldLight: GOLD_LIGHT,
};
