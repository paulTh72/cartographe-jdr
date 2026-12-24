/**
 * watercolor-frames
 * Cadres de la carte aquarelle : la frise de rinceaux lavée (A) et le filet lavé aux brins de laurier (B).
 */
import { randomAt } from '../../core/utils/math.util.js';
import { fillClosedCurve, spiralPoints, taperedStroke, type Point } from '../sea-waves/wave-brush.js';
import { penWidth } from '../cartouche/cartouche-ornaments.js';
import type { CartoucheLook } from '../cartouche/cartouche-looks.js';
import {
  drawInEachCorner,
  drawOnEachSide,
  strokeAlongSide,
  traceMiteredSide,
  type FrameSide,
} from './frame-geometry.js';

/** Largeur de la frise de rinceaux. */
export const SCROLL_FRIEZE_WIDTH = 24;
/** Longueur d'une vague de la frise. */
const SCROLL_PERIOD = 22;
/** Largeur du filet lavé. */
export const WASHED_FILLET_WIDTH = 16;
/** Écart entre deux taches de pigment du lavis, le long du bord. */
const WASH_BLOT_STEP = 34;
/** Teinte des pétales et des feuilles, lavée. */
const ROSE_WASH = 'rgba(168,92,62,.55)';
const LEAF_WASH = 'rgba(112,128,78,.6)';
const LEAF_INK = 'rgba(62,72,40,.85)';

/** Lavis d'une bande : papier, bords plus chargés en pigment, et taches irrégulières. */
function washBand(c: CanvasRenderingContext2D, look: CartoucheLook, side: FrameSide, bandWidth: number, seed: number) {
  const across = c.createLinearGradient(0, 0, 0, bandWidth);
  across.addColorStop(0, look.paperShade);
  across.addColorStop(0.25, look.paper);
  across.addColorStop(0.8, look.paper);
  across.addColorStop(1, look.paperShade);
  c.fillStyle = across;
  c.fillRect(0, 0, side.length, bandWidth);
  c.save();
  c.globalAlpha = 0.18;
  for (let x = 0; x < side.length; x += WASH_BLOT_STEP) {
    const centerX = x + randomAt(x, side.index, seed) * WASH_BLOT_STEP,
      radius = bandWidth * (0.5 + randomAt(x, side.index, seed + 1)),
      blot = c.createRadialGradient(centerX, bandWidth / 2, 0, centerX, bandWidth / 2, radius);
    blot.addColorStop(0, look.paperShade);
    blot.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = blot;
    c.fillRect(centerX - radius, 0, radius * 2, bandWidth);
  }
  c.restore();
}

/** Une vague de la frise : la crête qui s'enroule, lavée dessous, cernée d'un trait effilé. */
function drawScrollWave(c: CanvasRenderingContext2D, look: CartoucheLook, x: number, bandWidth: number) {
  const baseY = bandWidth * 0.72,
    curlRadius = bandWidth * 0.17,
    curl = spiralPoints(x + SCROLL_PERIOD * 0.55, bandWidth * 0.45, curlRadius, Math.PI * 0.95, 0.9, 1, 0.7, 16),
    crest: Point[] = [[x, baseY], [x + SCROLL_PERIOD * 0.3, bandWidth * 0.3], ...curl];
  fillClosedCurve(c, [[x, baseY], ...crest.slice(1, 3), [x + SCROLL_PERIOD * 0.9, baseY]], 'rgba(150,110,70,.28)');
  taperedStroke(c, crest, penWidth(1.5), look.barInk);
  taperedStroke(
    c,
    [
      [x + SCROLL_PERIOD * 0.62, bandWidth * 0.66],
      [x + SCROLL_PERIOD, baseY],
    ],
    penWidth(0.9),
    look.barInk,
  );
}

/** Pétale lavé de la rosette, vers l'angle `angle`. */
function drawPetal(
  c: CanvasRenderingContext2D,
  look: CartoucheLook,
  centerX: number,
  centerY: number,
  angle: number,
  size: number,
) {
  const along = (distance: number, sideways: number): Point => [
    centerX + Math.cos(angle) * distance - Math.sin(angle) * sideways,
    centerY + Math.sin(angle) * distance + Math.cos(angle) * sideways,
  ];
  const outline = [along(0, 0), along(size * 0.5, size * 0.32), along(size, 0.4), along(size * 0.55, -size * 0.26)];
  fillClosedCurve(c, outline, ROSE_WASH);
  taperedStroke(c, [along(0, 0), along(size * 0.5, size * 0.32), along(size, 0.4)], penWidth(0.7), look.barInk);
}

/** Coin de la frise : un carré lavé, cerné, et une rosette à quatre pétales et quatre feuilles. */
function drawRosetteCorner(c: CanvasRenderingContext2D, look: CartoucheLook, size: number) {
  c.fillStyle = look.paper;
  c.fillRect(0, 0, size, size);
  c.strokeStyle = look.barInk;
  c.lineWidth = 0.8;
  c.strokeRect(2, 2, size - 4, size - 4);
  const middle = size / 2;
  for (let i = 0; i < 4; i++) {
    drawPetal(c, look, middle, middle, (i * Math.PI) / 2 + 0.2, size * 0.36);
    const leafAngle = (i * Math.PI) / 2 + Math.PI / 4;
    taperedStroke(
      c,
      [
        [middle, middle],
        [middle + Math.cos(leafAngle) * size * 0.4, middle + Math.sin(leafAngle) * size * 0.4],
      ],
      penWidth(2.4),
      LEAF_WASH,
    );
  }
  c.fillStyle = look.barInk;
  c.beginPath();
  c.arc(middle, middle, size * 0.07, 0, Math.PI * 2);
  c.fill();
}

/** Cadre A de l'aquarelle : frise de rinceaux lavée entre deux filets, rosettes aux coins. */
export function drawScrollFriezeFrame(c: CanvasRenderingContext2D, look: CartoucheLook, width: number, height: number) {
  const band = SCROLL_FRIEZE_WIDTH;
  drawOnEachSide(c, width, height, (side) => {
    washBand(c, look, side, band, 3);
    const count = Math.max(1, Math.round((side.length - 2 * band) / SCROLL_PERIOD)),
      period = (side.length - 2 * band) / count;
    c.save();
    c.translate(band, 0);
    c.scale(period / SCROLL_PERIOD, 1);
    for (let i = 0; i < count; i++) drawScrollWave(c, look, i * SCROLL_PERIOD, band);
    c.restore();
    strokeAlongSide(c, side.length, 0.8, 0.8, 1.6, look.ink);
    strokeAlongSide(c, side.length, band - 3, band - 3, 0.5, look.barInk);
    strokeAlongSide(c, side.length, band, band, 1.3, look.ink);
  });
  drawInEachCorner(c, width, height, () => {
    drawRosetteCorner(c, look, band);
    c.strokeStyle = look.ink;
    c.lineWidth = 1.3;
    c.strokeRect(0.8, 0.8, band - 0.8, band - 0.8);
  });
}

/** Brin de laurier lavé, du coin vers `direction` (1 le long du bord du haut, -1 le long du bord gauche). */
function drawLaurelSprig(c: CanvasRenderingContext2D, start: number, direction: 1 | -1, bandWidth: number) {
  const stemY = bandWidth * 0.55,
    leafCount = 5;
  const point = (along: number, across: number): Point =>
    direction > 0 ? [start + along, across] : [across, start + along];
  taperedStroke(
    c,
    [point(0, stemY), point(leafCount * 7, stemY - 1), point(leafCount * 9, stemY)],
    penWidth(0.9),
    LEAF_INK,
  );
  for (let i = 0; i < leafCount; i++) {
    const along = 4 + i * 8,
      length = 8 - i * 0.8;
    for (const up of [-1, 1]) {
      const leaf = [
        point(along, stemY),
        point(along + length * 0.6, stemY + up * length * 0.45),
        point(along + length, stemY + up * 0.6),
      ];
      fillClosedCurve(c, [...leaf, point(along + length * 0.5, stemY + up * 0.3)], LEAF_WASH);
      taperedStroke(c, leaf, penWidth(0.6), LEAF_INK);
    }
  }
}

/** Cadre B de l'aquarelle : un filet lavé, plus chargé vers l'extérieur, et deux brins de laurier à chaque coin. */
export function drawWashedFilletFrame(c: CanvasRenderingContext2D, look: CartoucheLook, width: number, height: number) {
  const band = WASHED_FILLET_WIDTH;
  drawOnEachSide(c, width, height, (side) => {
    const across = c.createLinearGradient(0, 0, 0, band);
    across.addColorStop(0, look.paperShade);
    across.addColorStop(0.7, look.paper);
    across.addColorStop(1, look.paperLight);
    c.fillStyle = across;
    traceMiteredSide(c, side.length, band);
    c.fill();
  });
  // les filets passent après les quatre lavis, qui sinon les couvriraient dans les coins
  drawOnEachSide(c, width, height, (side) => {
    strokeAlongSide(c, side.length, 0.8, 0.8, 1.5, look.ink);
    strokeAlongSide(c, side.length, band - 3.5, band - 3.5, 0.5, look.barInk);
    strokeAlongSide(c, side.length, band, band, 1.2, look.ink);
  });
  drawInEachCorner(c, width, height, () => {
    drawLaurelSprig(c, band * 0.3, 1, band);
    drawLaurelSprig(c, band * 0.3, -1, band);
    drawPetal(c, look, band * 0.4, band * 0.4, Math.PI / 4, band * 0.4);
  });
}
