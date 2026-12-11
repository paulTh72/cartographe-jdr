/**
 * sea-foam
 * Écume et vagues semées sur les eaux de la carte du monde (côtières, large, grands fonds, lacs).
 * Avant, la mer n'avait qu'un seul dessin, la même vaguelette « ~ », posée au même endroit dans
 * sa case. Ici, chaque case d'eau peut recevoir un motif tiré parmi huit (vaguelettes, crête
 * d'écume, houle, remous, moutons, rouleau, traînée, chevrons), décalé, tourné, retourné et
 * plus ou moins grand. Les motifs se regroupent par endroits et laissent de grands calmes.
 *
 * Étapes : choisir la case (placeFoam), choisir la couleur selon le style (foamColor),
 * puis dessiner le motif dans un repère centré sur lui (FOAM_MOTIFS).
 */
import { activeMapStyle } from '../core/render-style.js';
import { appState } from '../core/state.js';
import { fractalNoise, randomAt } from '../core/utils/math.util.js';
import { isWater } from '../models/terrain.model.js';
import { decorBlockSize } from './terrain-decor.js';

/** Part des cases qui portent un motif, par lettre de terrain d'eau (valeurs enregistrées). */
const FOAM_DENSITY: Record<string, number> = { e: 0.07, o: 0.06, x: 0.05, z: 0.04, l: 0.03 };
/** Écart maximal du motif par rapport au milieu de sa case, en unités de décor (une case = 16). */
const MAX_FOAM_SHIFT = 4;
/** Plus petite et plus grande taille d'un motif. */
const MIN_FOAM_SCALE = 0.9;
const MAX_FOAM_SCALE = 1.6;
/** Inclinaison maximale d'un motif, en radians : au-delà, la mer paraît agitée de travers. */
const MAX_FOAM_TILT = 0.3;
/** Taille des zones agitées et des zones calmes, en cases. */
const FOAM_CLUSTER_SIZE_IN_CELLS = 7;
/** Contraste entre zones agitées et calmes : plus fort, les calmes sont plus francs. */
const FOAM_CLUSTER_CONTRAST = 2.8;
/** Épaisseur du trait d'un motif de taille normale. */
const FOAM_LINE_WIDTH = 0.8;

/** Graines des tirages de l'écume, distinctes de celles du reste du décor. */
const SEED_CLUSTER = 301;
const SEED_PRESENCE = 302;
const SEED_MOTIF = 303;
const SEED_SHIFT_X = 304;
const SEED_SHIFT_Y = 305;
const SEED_SCALE = 306;
const SEED_TILT = 307;
const SEED_MIRROR = 308;

/** Couleur de l'écume : blanche sur les mers peintes, à l'encre sur les cartes anciennes et en gris. */
function foamColor(terrain: string): string {
  const style = activeMapStyle.current;
  if (style.mono) return 'rgba(55,55,55,.5)';
  if (style.icon === 'ink') return 'rgba(45,32,20,.45)';
  // Sur les abysses, une écume blanche se verrait trop : la houle y est sombre.
  if (terrain === 'z') return 'rgba(20,45,65,.4)';
  return 'rgba(238,247,251,.62)';
}

/** Trace une courbe passant par les points donnés, adoucie par des milieux (repère du motif). */
function traceSmoothCurve(c: CanvasRenderingContext2D, points: number[][]) {
  c.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length - 1; i++) {
    const middleX = (points[i][0] + points[i + 1][0]) / 2,
      middleY = (points[i][1] + points[i + 1][1]) / 2;
    c.quadraticCurveTo(points[i][0], points[i][1], middleX, middleY);
  }
  const last = points[points.length - 1];
  c.lineTo(last[0], last[1]);
}

/** Deux vaguelettes l'une sous l'autre, la seconde plus courte. */
function drawDoubleRipple(c: CanvasRenderingContext2D) {
  traceSmoothCurve(c, [
    [-6, 0],
    [-3, -2.5],
    [0, 0],
    [3, 2.5],
    [6, 0],
  ]);
  traceSmoothCurve(c, [
    [-3, 4],
    [-1, 2.5],
    [1, 4],
    [3, 5.5],
    [5, 4],
  ]);
}

/** Crête d'écume : une vague dont le sommet se recourbe en trois petits crochets. */
function drawFoamCrest(c: CanvasRenderingContext2D) {
  traceSmoothCurve(c, [
    [-7, 2],
    [-3, -1],
    [1, -2],
    [5, -1],
    [7, 1],
  ]);
  for (const hookX of [-3, 0.5, 4]) {
    c.moveTo(hookX, -1.6);
    c.quadraticCurveTo(hookX + 1.2, -3.6, hookX + 2.2, -2.2);
  }
}

/** Lignes de houle : trois longues courbes douces, de plus en plus courtes. */
function drawSwellLines(c: CanvasRenderingContext2D) {
  for (const [halfLength, offsetY] of [
    [8, -2.5],
    [6, 0.5],
    [3.5, 3.5],
  ]) {
    traceSmoothCurve(c, [
      [-halfLength, offsetY],
      [0, offsetY - 1.4],
      [halfLength, offsetY],
    ]);
  }
}

/** Remous : une petite spirale qui s'enroule vers son centre. */
function drawEddy(c: CanvasRenderingContext2D) {
  const TURNS = 1.7,
    STEPS = 24;
  for (let i = 0; i <= STEPS; i++) {
    const angle = (i / STEPS) * TURNS * Math.PI * 2,
      radius = 4.5 * (1 - i / STEPS) + 0.5;
    if (i === 0) c.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius * 0.7);
    else c.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius * 0.7);
  }
}

/** Moutons : trois petites crêtes en « u » renversé, en quinconce. */
function drawWhitecaps(c: CanvasRenderingContext2D) {
  for (const [capX, capY] of [
    [-5, 0],
    [0, -2],
    [4.5, 1.5],
  ]) {
    c.moveTo(capX - 2, capY);
    c.quadraticCurveTo(capX, capY - 2.4, capX + 2, capY);
  }
}

/** Rouleau : une vague qui déferle et s'enroule à son extrémité, comme sur les gravures anciennes. */
function drawCurlingWave(c: CanvasRenderingContext2D) {
  traceSmoothCurve(c, [
    [-7, 3],
    [-3, 1],
    [1, -2],
    [4, -3.5],
    [6, -2],
  ]);
  c.moveTo(6, -2);
  c.quadraticCurveTo(6.5, 0, 4.5, 0);
  c.quadraticCurveTo(3, 0, 3.4, -1.4);
}

/** Traînée d'écume : une ligne de points le long d'une courbe. */
function drawFoamTrail(c: CanvasRenderingContext2D) {
  const DOTS = 7;
  for (let i = 0; i < DOTS; i++) {
    const t = i / (DOTS - 1),
      dotX = -7 + t * 14,
      dotY = Math.sin(t * Math.PI) * -2.5;
    c.moveTo(dotX + 0.5, dotY);
    c.arc(dotX, dotY, 0.5, 0, Math.PI * 2);
  }
}

/** Chevrons : deux petites pointes, la manière la plus ancienne de dessiner la mer. */
function drawChevrons(c: CanvasRenderingContext2D) {
  for (const [peakX, peakY] of [
    [-2.5, 0],
    [3, 2],
  ]) {
    c.moveTo(peakX - 3, peakY + 1.5);
    c.lineTo(peakX, peakY - 1.5);
    c.lineTo(peakX + 3, peakY + 1.5);
  }
}

/** Les huit motifs d'écume, chacun dessiné autour de (0, 0), sur environ 14 unités de large. */
const FOAM_MOTIFS = [
  drawDoubleRipple,
  drawFoamCrest,
  drawSwellLines,
  drawEddy,
  drawWhitecaps,
  drawCurlingWave,
  drawFoamTrail,
  drawChevrons,
];

/** Vrai si la case de décor (x, y) et ses huit voisines sont de l'eau : le motif ne mord pas la côte. */
function isSurroundedByWater(x: number, y: number): boolean {
  const blockSize = decorBlockSize(),
    width = appState.currentMap.w,
    height = appState.currentMap.h,
    cells = appState.currentMap.cells;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const cellX = Math.min(width - 1, Math.max(0, (x + dx) * blockSize)),
        cellY = Math.min(height - 1, Math.max(0, (y + dy) * blockSize));
      if (!isWater(cells[cellY * width + cellX])) return false;
    }
  return true;
}

/** Vrai si la case de décor (x, y) porte un motif : plus souvent dans les zones agitées. */
function hasFoam(terrain: string, x: number, y: number): boolean {
  const noise = fractalNoise(x / FOAM_CLUSTER_SIZE_IN_CELLS, y / FOAM_CLUSTER_SIZE_IN_CELLS, SEED_CLUSTER),
    agitation = Math.min(1, Math.max(0, (noise - 0.5) * FOAM_CLUSTER_CONTRAST + 0.5));
  return randomAt(x, y, SEED_PRESENCE) < FOAM_DENSITY[terrain] * (0.1 + 1.8 * agitation);
}

/** Nombre au hasard entre -1 et 1, propre à la case et à la graine. */
function signedRandomAt(x: number, y: number, seed: number): number {
  return randomAt(x, y, seed) * 2 - 1;
}

/**
 * Dessine, s'il y en a un, le motif d'écume de la case de décor (x, y) d'eau `terrain`.
 * Renvoie faux si ce terrain n'est pas une eau qui reçoit de l'écume.
 */
export function drawSeaFoam(c: CanvasRenderingContext2D, terrain: string, x: number, y: number): boolean {
  if (!(terrain in FOAM_DENSITY)) return false;
  if (!hasFoam(terrain, x, y) || !isSurroundedByWater(x, y)) return true;
  const motif = FOAM_MOTIFS[Math.floor(randomAt(x, y, SEED_MOTIF) * FOAM_MOTIFS.length)],
    scale = MIN_FOAM_SCALE + (MAX_FOAM_SCALE - MIN_FOAM_SCALE) * randomAt(x, y, SEED_SCALE),
    mirror = randomAt(x, y, SEED_MIRROR) < 0.5 ? -1 : 1;
  c.save();
  c.translate(
    x * 16 + 8 + signedRandomAt(x, y, SEED_SHIFT_X) * MAX_FOAM_SHIFT,
    y * 16 + 8 + signedRandomAt(x, y, SEED_SHIFT_Y) * MAX_FOAM_SHIFT,
  );
  c.rotate(signedRandomAt(x, y, SEED_TILT) * MAX_FOAM_TILT);
  c.scale(scale * mirror, scale);
  c.strokeStyle = c.fillStyle = foamColor(terrain);
  c.lineWidth = FOAM_LINE_WIDTH / scale;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  motif(c);
  if (motif === drawFoamTrail) c.fill();
  else c.stroke();
  c.restore();
  return true;
}
