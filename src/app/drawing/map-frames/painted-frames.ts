/**
 * painted-frames
 * Cadres du style peint : la baguette de bois filetée d'or (A) et la bordure rouge et or (B).
 * Le bois et l'or sont ceux de la plaque du cartouche.
 */
import { randomAt } from '../../core/utils/math.util.js';
import { PAINTED_COLORS } from '../cartouche/cartouche-frames.js';
import { drawFleuron } from '../cartouche/cartouche-ornaments.js';
import {
  drawInEachCorner,
  drawOnEachSide,
  strokeAlongSide,
  traceMiteredSide,
  type FrameSide,
} from './frame-geometry.js';

/** Largeur des deux cadres peints. */
export const PAINTED_FRAME_WIDTH = 20;
/** Profondeur de l'ombre que le cadre jette sur la carte. */
const INNER_SHADOW_DEPTH = 9;
/** Nombre de veines du bois le long d'un bord. */
const WOOD_GRAIN_LINES = 7;
/** Rouges de la bordure peinte. */
const RED_LIGHT = '#8e2c26';
const RED = '#6e1f1c';
const RED_DARK = '#3a0e0c';

/** Ombre douce que le cadre jette sur le bord de la carte. */
function castInnerShadow(c: CanvasRenderingContext2D, side: FrameSide, band: number) {
  const shadow = c.createLinearGradient(0, band, 0, band + INNER_SHADOW_DEPTH);
  shadow.addColorStop(0, side.lit ? 'rgba(30,15,5,.42)' : 'rgba(30,15,5,.22)');
  shadow.addColorStop(1, 'rgba(30,15,5,0)');
  c.fillStyle = shadow;
  c.beginPath();
  c.moveTo(band, band);
  c.lineTo(side.length - band, band);
  c.lineTo(side.length - band - INNER_SHADOW_DEPTH, band + INNER_SHADOW_DEPTH);
  c.lineTo(band + INNER_SHADOW_DEPTH, band + INNER_SHADOW_DEPTH);
  c.fill();
}

/** Baguette d'un bord, bombée : claire au sommet, sombre dans les creux ; les bords éclairés sont plus clairs. */
function paintMolding(
  c: CanvasRenderingContext2D,
  side: FrameSide,
  band: number,
  light: string,
  middle: string,
  dark: string,
) {
  const molding = c.createLinearGradient(0, 0, 0, band);
  molding.addColorStop(0, dark);
  molding.addColorStop(0.35, side.lit ? light : middle);
  molding.addColorStop(0.75, middle);
  molding.addColorStop(1, dark);
  traceMiteredSide(c, side.length, band);
  c.fillStyle = molding;
  c.fill();
}

/** Veines du bois, fines et un peu ondulées, toujours les mêmes pour un bord. */
function drawWoodGrain(c: CanvasRenderingContext2D, side: FrameSide, band: number) {
  c.save();
  traceMiteredSide(c, side.length, band);
  c.clip();
  c.strokeStyle = 'rgba(30,16,6,.35)';
  c.lineWidth = 0.4;
  for (let i = 0; i < WOOD_GRAIN_LINES; i++) {
    const y = 2 + (i + randomAt(i, side.index, 5)) * ((band - 7) / WOOD_GRAIN_LINES);
    c.beginPath();
    for (let x = 0; x <= side.length; x += 24) c.lineTo(x, y + (randomAt(x, i, side.index) - 0.5) * 1.2);
    c.stroke();
  }
  c.restore();
}

/** Coupe à 45° entre deux baguettes, dans le coin. */
function strokeMiter(c: CanvasRenderingContext2D, band: number, color: string) {
  c.strokeStyle = color;
  c.lineWidth = 0.6;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(band, band);
  c.stroke();
}

/** Filet d'or le long du bord, avec son reflet du côté éclairé. */
function drawGoldFillet(c: CanvasRenderingContext2D, side: FrameSide, y: number, lineWidth: number) {
  strokeAlongSide(c, side.length, y, y, lineWidth, PAINTED_COLORS.gold);
  if (side.lit)
    strokeAlongSide(
      c,
      side.length,
      y - lineWidth * 0.4,
      y - lineWidth * 0.4,
      lineWidth * 0.35,
      PAINTED_COLORS.goldLight,
    );
}

/** Cadre A du peint : une baguette de bois veinée, filetée d'or, coupée à 45° dans les coins. */
export function drawWoodMoldingFrame(c: CanvasRenderingContext2D, width: number, height: number) {
  const band = PAINTED_FRAME_WIDTH,
    colors = PAINTED_COLORS;
  drawOnEachSide(c, width, height, (side) => {
    castInnerShadow(c, side, band);
    paintMolding(c, side, band, colors.woodLight, colors.wood, colors.woodDark);
    drawWoodGrain(c, side, band);
    drawGoldFillet(c, side, 3, 1.4);
    drawGoldFillet(c, side, band - 4, 2);
    strokeAlongSide(c, side.length, band - 0.4, band - 0.4, 0.8, colors.woodDark);
  });
  drawInEachCorner(c, width, height, () => {
    strokeMiter(c, band, colors.woodDark);
    c.beginPath();
    c.arc(band / 2, band / 2, 2.6, 0, Math.PI * 2);
    c.fillStyle = colors.gold;
    c.fill();
    c.beginPath();
    c.arc(band / 2 - 0.9, band / 2 - 0.9, 1, 0, Math.PI * 2);
    c.fillStyle = colors.goldLight;
    c.fill();
  });
}

/** Cadre B du peint : une bordure rouge bombée, double filet d'or et fleurons d'or aux coins. */
export function drawRedAndGoldFrame(c: CanvasRenderingContext2D, width: number, height: number) {
  const band = PAINTED_FRAME_WIDTH;
  drawOnEachSide(c, width, height, (side) => {
    castInnerShadow(c, side, band);
    paintMolding(c, side, band, RED_LIGHT, RED, RED_DARK);
    drawGoldFillet(c, side, 4, 1.2);
    drawGoldFillet(c, side, band - 4, 1.8);
    strokeAlongSide(c, side.length, band - 0.4, band - 0.4, 0.8, RED_DARK);
  });
  drawInEachCorner(c, width, height, () => {
    strokeMiter(c, band, RED_DARK);
    c.save();
    c.translate(band / 2, band / 2);
    c.rotate(Math.PI / 4);
    drawFleuron(c, -1, 0, 1, PAINTED_COLORS.gold);
    c.restore();
  });
}
