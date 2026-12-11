/**
 * engraved-water
 * Les remous gravés autour des monstres marins, comme sur les cartes du XVIe siècle : une nappe sombre
 * de traits couchés sous la ligne d'eau, deux crêtes qui s'enroulent de part et d'autre de la bête,
 * des rides qui s'éloignent, et des gerbes d'eau qui jaillissent contre son corps.
 */
import type { Point } from '../sea-waves/wave-brush.js';
import type { WaveTones } from '../sea-waves/wave-tones.js';
import { flickLine, penLine } from './engraving-brush.js';

/** Rangées de traits couchés sous la ligne d'eau, et écart entre deux rangées. */
const WAKE_ROWS = 6;
const WAKE_ROW_SPACING = 0.85;
/** Longueur d'un trait couché, puis du vide qui le suit. */
const WAKE_DASH = 4.2;
const WAKE_GAP = 1.1;
/** Hauteur des crêtes enroulées, par rapport à la demi-largeur des remous. */
const CREST_HEIGHT_RATIO = 0.17;

/** Remous sous une bête qui sort de l'eau : nappe sombre, crêtes enroulées et rides au loin. */
export function drawSwirlingWater(c: CanvasRenderingContext2D, tones: WaveTones, halfWidth: number, y: number) {
  drawWake(c, tones, halfWidth, y);
  const crestHeight = halfWidth * CREST_HEIGHT_RATIO;
  for (const side of [-1, 1] as const) {
    drawCrest(c, tones, side * halfWidth * 0.78, y, crestHeight, side);
    for (let ripple = 0; ripple < 2; ripple++) {
      const start = halfWidth * (0.92 + ripple * 0.06),
        rippleY = y + 1.6 + ripple * 2.2;
      penLine(
        c,
        [
          [side * start, rippleY],
          [side * (start + 4), rippleY - 0.7],
          [side * (start + 9 - ripple * 3), rippleY],
        ],
        0.5,
        tones.ink,
      );
    }
  }
}

/** Nappe sombre sous la ligne d'eau : rangées de traits couchés, de plus en plus courtes vers le bas. */
function drawWake(c: CanvasRenderingContext2D, tones: WaveTones, halfWidth: number, y: number) {
  for (let row = 0; row < WAKE_ROWS; row++) {
    const rowHalfWidth = halfWidth * Math.sqrt(1 - row / WAKE_ROWS) * 0.85,
      rowY = y + 0.4 + row * WAKE_ROW_SPACING,
      // Chaque rangée est décalée pour que les vides ne s'alignent pas.
      shift = ((row * 0.37) % 1) * (WAKE_DASH + WAKE_GAP);
    for (let x = -rowHalfWidth - shift; x < rowHalfWidth; x += WAKE_DASH + WAKE_GAP) {
      const left = Math.max(x, -rowHalfWidth),
        right = Math.min(x + WAKE_DASH, rowHalfWidth);
      if (right - left < 1) continue;
      penLine(
        c,
        [
          [left, rowY],
          [(left + right) / 2, rowY - 0.25],
          [right, rowY],
        ],
        0.55 - row * 0.06,
        tones.ink,
      );
    }
  }
}

/** Petite crête qui se dresse puis s'enroule vers l'extérieur, gravée de traits sous la volute ; `side` -1 à gauche, 1 à droite. */
function drawCrest(c: CanvasRenderingContext2D, tones: WaveTones, x: number, y: number, height: number, side: -1 | 1) {
  const at = (dx: number, dy: number): Point => [x + side * dx * height, y - dy * height];
  penLine(
    c,
    [at(-1.4, 0), at(-0.5, 0.35), at(0.3, 0.9), at(0.95, 0.95), at(1.2, 0.6), at(0.95, 0.4), at(0.8, 0.58)],
    0.75,
    tones.ink,
  );
  // Traits sous la volute, de plus en plus courts : le creux de la vague.
  for (let line = 1; line <= 4; line++)
    flickLine(
      c,
      [
        at(0.9 - line * 0.12, 0.2 + line * 0.02),
        at(0.4 - line * 0.25, 0.25 + line * 0.1),
        at(-0.6 - line * 0.1, 0.08),
      ].reverse(),
      0.4,
      tones.hatch,
    );
}

/** Gerbe d'eau qui jaillit contre le corps : trois langues effilées en éventail ; `side` -1 vers la gauche. */
export function drawSplash(
  c: CanvasRenderingContext2D,
  tones: WaveTones,
  x: number,
  y: number,
  height: number,
  side: -1 | 1,
) {
  for (let tongue = 0; tongue < 3; tongue++) {
    const lean = side * (0.3 + tongue * 0.35) * height,
      tongueHeight = height * (1 - tongue * 0.22);
    flickLine(
      c,
      [
        [x + side * tongue * 0.8, y],
        [x + lean * 0.4 + side * tongue, y - tongueHeight * 0.7],
        [x + lean, y - tongueHeight],
      ],
      0.6,
      tones.ink,
    );
  }
}

/** Petits remous centrés en `x`, là où un corps entre dans l'eau (ligne d'eau en `y`). */
export function drawEntryWater(c: CanvasRenderingContext2D, tones: WaveTones, x: number, y: number, halfWidth: number) {
  c.save();
  c.translate(x, 0);
  drawSwirlingWater(c, tones, halfWidth, y);
  c.restore();
}

/** Hauteur et longueur des petites vagues de la ligne d'eau, là où un corps plonge. */
const SURFACE_WAVE_HEIGHT = 0.6;
const SURFACE_WAVE_LENGTH = 6;

/**
 * Limite le dessin à ce qui dépasse de l'eau (au-dessus de la ligne d'eau `y`, ondulée), sur `halfWidth`
 * de part et d'autre du centre : la suite du dessin semble plonger dans la mer. Finir par `c.restore()`.
 */
export function clipAboveWater(c: CanvasRenderingContext2D, y: number, halfWidth: number, height: number) {
  c.save();
  c.beginPath();
  c.moveTo(-halfWidth, y - height);
  c.lineTo(halfWidth, y - height);
  for (let x = halfWidth; x >= -halfWidth; x -= 1)
    c.lineTo(x, y + Math.sin((x / SURFACE_WAVE_LENGTH) * Math.PI * 2) * SURFACE_WAVE_HEIGHT);
  c.closePath();
  c.clip();
}
