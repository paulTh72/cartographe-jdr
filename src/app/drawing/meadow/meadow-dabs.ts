/**
 * meadow-dabs
 * Touches de pinceau sur les prairies (style DnD peint) : de petites touches allongées, un peu plus
 * sèches ou plus vertes que le fond, cassent l'aplat lisse du dégradé et donnent un aspect peint.
 * Chaque touche tire sa place, sa taille et son ton d'un hasard fixe de sa case : une même carte
 * se peint toujours pareil.
 */
import { appState } from '../../core/state.js';
import { randomAt } from '../../core/utils/math.util.js';
import { MeadowTones, mixMeadowTone } from './meadow-tones.js';

/** Touches par case de prairie. */
const DABS_PER_CELL = 2;
/** Écart d'humidité d'une touche avec le fond (de -0,35 à +0,35) : plus, et les touches font des confettis. */
const WETNESS_SPREAD = 0.7;
/** Une touche sur trois s'éclaircit, une sur quatre s'assombrit, du nombre de niveaux ci-dessous. */
const LIGHTER_SHARE = 0.3;
const DARKER_SHARE = 0.25;
const LIGHTER_STEP = 18;
const DARKER_STEP = 16;
/** Opacité d'une touche : elle teinte le fond sans le couvrir. */
const DAB_OPACITY = 0.32;
/** Demi-longueur et demi-largeur d'une touche, en cases (valeur la plus petite, puis écart possible). */
const DAB_HALF_LENGTH = [0.7, 0.6];
const DAB_HALF_WIDTH = [0.22, 0.15];
/** Les touches penchent toutes un peu (en radians), comme posées par la même main. */
const DAB_SLANT = -0.35;
const DAB_SLANT_SPREAD = 0.5;
/** Graine du hasard fixe des touches. */
const DAB_SEED = 410;

/**
 * Peint les touches des cases de prairie de la zone [gauche, haut, droite, bas] (en cases),
 * plus une case autour, puisque les touches débordent de leur case.
 */
export function paintMeadowDabs(
  c: CanvasRenderingContext2D,
  isMeadow: (terrain: string) => boolean,
  wetness: Float32Array,
  tones: MeadowTones,
  cellBox: number[],
) {
  const width = appState.currentMap.w,
    cells = appState.currentMap.cells;
  c.save();
  for (let y = Math.max(0, cellBox[1] - 1); y <= Math.min(appState.currentMap.h - 1, cellBox[3] + 1); y++)
    for (let x = Math.max(0, cellBox[0] - 1); x <= Math.min(width - 1, cellBox[2] + 1); x++) {
      const index = y * width + x;
      if (!isMeadow(cells[index])) continue;
      for (let dab = 0; dab < DABS_PER_CELL; dab++) paintDab(c, x, y, dab, wetness[index], tones);
    }
  c.restore();
}

/** Une touche de la case (x, y). */
function paintDab(c: CanvasRenderingContext2D, x: number, y: number, dab: number, wetness: number, tones: MeadowTones) {
  const random = (draw: number) => randomAt(x * DABS_PER_CELL + dab, y, DAB_SEED + draw),
    size = appState.cellSize,
    dabWetness = Math.max(0, Math.min(1, wetness + (random(0) - 0.5) * WETNESS_SPREAD)),
    shade = random(1) < LIGHTER_SHARE ? LIGHTER_STEP : random(1) > 1 - DARKER_SHARE ? -DARKER_STEP : 0,
    [red, green, blue] = mixMeadowTone(tones, dabWetness).map((channel) => Math.round(channel) + shade);
  c.fillStyle = `rgba(${red},${green},${blue},${DAB_OPACITY})`;
  c.beginPath();
  c.ellipse(
    (x + random(2)) * size,
    (y + random(3)) * size,
    size * (DAB_HALF_LENGTH[0] + random(4) * DAB_HALF_LENGTH[1]),
    size * (DAB_HALF_WIDTH[0] + random(5) * DAB_HALF_WIDTH[1]),
    DAB_SLANT + (random(6) - 0.5) * DAB_SLANT_SPREAD,
    0,
    Math.PI * 2,
  );
  c.fill();
}
