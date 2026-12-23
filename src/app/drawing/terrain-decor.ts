/**
 * terrain-decor
 * Décor du terrain (arbres, montagnes…) et cases de ville.
 */
import { dndDecor } from './dnd-decor.js';
import { brigandineDecor } from './brigandine-decor.js';
import { drawForestDecor, isWoodedTerrain } from './forest/forest-decor.js';
import { activeMapStyle, cityTerrainColor } from '../core/render-style.js';
import { TAU } from '../core/constants.js';
import { appState } from '../core/state.js';
import { lightenOrDarken } from '../core/utils/color.util.js';
import { randomAt } from '../core/utils/math.util.js';
import { tuft } from './primitives.js';
import { drawFlagstones } from './city-ground/city-flagstones.js';
import { drawBiomeLandmark, type RoadPointsIn } from './biomes/biome-landmarks.js';
import { isModeledBiome } from './biomes/biome-models.js';
import { drawMarshGrass, drawMeadowGrass } from './grass/grass-placement.js';
import { drawTundraDecor } from './tundra/tundra-placement.js';
import { drawFieldParcel } from './field-parcels.js';
import { circPath, ellipsePath, polyPath, fillShapeInMapStyle, wline } from './watercolor.js';
import { CITY_TERRAINS } from '../models/terrain.model.js';
import { MOUNTAIN_TERRAINS } from './mountains/mountain-depth.js';
import { drawMountainAt } from './mountains/mountain-placement.js';
import { drawSnowDrift } from './snow-field/snow-drifts.js';

/** Lettre de la toundra dans les cartes enregistrées. */
const TUNDRA = 'u';

export function wTree(c, x, y, R, col) {
  if (activeMapStyle.current.icon === 'ink') return inkTree(c, x, y, R);
  if (activeMapStyle.current.mono) return inkTree(c, x, y, R, '#8f8f8c', '#202020');
  c.globalAlpha = 0.22;
  c.fillStyle = '#2e3b22';
  c.beginPath();
  c.ellipse(x + 1.2, y + R * 0.7, R * 0.9, R * 0.45, 0, 0, TAU);
  c.fill();
  c.globalAlpha = 1;
  fillShapeInMapStyle(c, circPath(c, x, y, R), col);
  c.globalAlpha = 0.3;
  c.fillStyle = '#eef6cf';
  c.beginPath();
  c.arc(x - R * 0.35, y - R * 0.35, R * 0.38, 0, TAU);
  c.fill();
  c.globalAlpha = 1;
}

/** Arbre à l'encre : houppier festonné, ombre hachurée à droite, petit tronc. */
function inkTree(c, x, y, R, fill = '#efe4c6', ink = '#241a12') {
  const n = 7,
    r0 = R * 0.8,
    lob = R * 0.42;
  const crown = () => {
    c.beginPath();
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * Math.PI * 2 - Math.PI / 2,
        a1 = ((k + 1) / n) * Math.PI * 2 - Math.PI / 2,
        am = (a0 + a1) / 2;
      if (k === 0) c.moveTo(x + Math.cos(a0) * r0, y + Math.sin(a0) * r0);
      c.quadraticCurveTo(x + Math.cos(am) * (r0 + lob), y + Math.sin(am) * (r0 + lob), x + Math.cos(a1) * r0, y + Math.sin(a1) * r0);
    }
    c.closePath();
  };
  crown();
  c.fillStyle = fill;
  c.fill();
  // hachures sur la moitié droite, à l'ombre
  c.save();
  c.clip();
  c.beginPath();
  c.rect(x + R * 0.1, y - R * 1.5, R * 1.5, R * 3);
  c.clip();
  c.strokeStyle = 'rgba(36,26,18,.6)';
  c.lineWidth = 0.4;
  c.beginPath();
  for (let k = -3; k <= 4; k++) {
    const sx = x + k * R * 0.24;
    c.moveTo(sx, y - R * 1.3);
    c.lineTo(sx + R * 0.6, y + R * 1.3);
  }
  c.stroke();
  c.restore();
  crown();
  c.strokeStyle = ink;
  c.lineWidth = 0.6;
  c.stroke();
  c.beginPath();
  c.moveTo(x, y + r0);
  c.lineTo(x, y + R * 1.35);
  c.stroke();
}

export function wPine(c, x, y, h, col) {
  fillShapeInMapStyle(c, polyPath(c, [x, y - h * 1.15, x - h * 0.62, y - h * 0.2, x + h * 0.62, y - h * 0.2]), col);
  fillShapeInMapStyle(c, polyPath(c, [x, y - h * 1.7, x - h * 0.45, y - h * 0.75, x + h * 0.45, y - h * 0.75]), lightenOrDarken(col, 0.08));
  c.globalAlpha = 0.18;
  c.fillStyle = '#10201a';
  c.beginPath();
  c.moveTo(x, y - h * 1.7);
  c.lineTo(x + h * 0.62, y - h * 0.2);
  c.lineTo(x + h * 0.1, y - h * 0.2);
  c.closePath();
  c.fill();
  c.globalAlpha = 1;
  wline(c, '#5b4128', 0.8, 0.8, [[x, y - h * 0.2, x, y + 0.6]]);
}

/** Part des blocs de neige qui portent une marque (congère en aquarelle, trait ailleurs). */
const SNOW_MARK_SHARE = 0.3;

/** Taille (en cases) d'un bloc de décor du monde, comme dans renderRegion. */
export function decorBlockSize() {
  return appState.cellSize >= 16 ? 1 : Math.max(1, Math.round((16 * (appState.currentMap.dscale || 1)) / appState.cellSize));
}

/** Le bloc de décor (bx, by) du monde est-il cultivé ? */
function worldFieldBlock(bx, by) {
  const f = decorBlockSize(),
    W = appState.currentMap.w,
    H = appState.currentMap.h;
  if (bx < 0 || by < 0 || bx * f >= W || by * f >= H) return false;
  const x = Math.min(W - 1, bx * f + f - 1),
    y = Math.min(H - 1, by * f + f - 1);
  return appState.currentMap.cells[y * W + x] === 'c';
}

/** Une case de ville est-elle un champ ? */
/** Vignette « Champs » : des parcelles sur toute une zone de cases, comme un champ peint sur un plan de ville. */
export function drawFieldParcels(c: CanvasRenderingContext2D, firstColumn: number, firstRow: number, columns: number, rows: number) {
  // Toute la zone et son pourtour comptent comme des champs : les parcelles n'ont pas de bord arrondi.
  const isField = () => true;
  for (let j = firstRow; j < firstRow + rows; j++)
    for (let i = firstColumn; i < firstColumn + columns; i++) drawCityCell(c, 'g', i, j);
  // Une rangée de plus autour : les parcelles débordent de leur case, le bord de la vignette reste couvert.
  for (let j = firstRow - 1; j <= firstRow + rows; j++)
    for (let i = firstColumn - 1; i <= firstColumn + columns; i++) drawFieldParcel(c, i, j, isField);
}

function cityFieldCell(i, j) {
  const W = appState.currentMap.w;
  return i >= 0 && j >= 0 && i < W && j < appState.currentMap.h && appState.currentMap.cells[j * W + i] === 'f';
}

/** Dessine le décor du bloc (x, y) du monde ; `roadPointsIn` dit où passent les routes (absent sur une vignette). */
export function drawWorldCellDecor(c, ch, x, y, roadPointsIn?: RoadPointsIn) {
  const X = x * 16,
    Y = y * 16,
    r = randomAt(x, y, 1),
    q = randomAt(x, y, 2);
  appState.iconRandomSeed = 1 + ((randomAt(x, y, 77) * 1e6) | 0);
  // Forêts et jungles ont leur propre décor, commun à tous les styles (essences variées).
  if (isWoodedTerrain(ch)) return drawForestDecor(c, ch, x, y, roadPointsIn);
  // La toundra aussi : ses plantes et ses pierres sont les mêmes dans tous les styles, aux couleurs du style.
  if (ch === TUNDRA) return drawTundraDecor(c, x, y, decorBlockSize());
  // Collines, volcans, canyons, savane et déserts : un sol coloré et de rares repères, dans tous les styles.
  // Montagnes : chaque sommet a sa place, choisie pour toute la chaîne.
  if (MOUNTAIN_TERRAINS.includes(ch)) return drawMountainAt(c, ch, x, y);
  if (isModeledBiome(ch)) return drawBiomeLandmark(c, ch, x, y);
  if (activeMapStyle.current.decor === 'brigandine' ? brigandineDecor(c, ch, x, y) : activeMapStyle.current.decor === 'dnd' ? dndDecor(c, ch, x, y) : false) return;
  switch (ch) {
    case 'c':
      drawFieldParcel(c, x, y, worldFieldBlock);
      break;
    case 'w':
      c.globalAlpha = 0.45;
      c.fillStyle = '#6f9fae';
      c.beginPath();
      c.ellipse(X + 5 + r * 4, Y + 7, 3.5, 1.4, 0, 0, TAU);
      c.ellipse(X + 11, Y + 12, 2.6, 1.1, 0, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
      drawMarshGrass(c, x, y);
      break;
    case 'p':
      drawMeadowGrass(c, x, y, decorBlockSize());
      break;
    case 'o':
    case 'l':
      if (r < 0.05) {
        c.strokeStyle = 'rgba(235,245,250,.55)';
        c.lineWidth = 0.8;
        c.beginPath();
        c.moveTo(X + 2, Y + 8);
        c.quadraticCurveTo(X + 5, Y + 5, X + 8, Y + 8);
        c.quadraticCurveTo(X + 11, Y + 11, X + 14, Y + 8);
        c.stroke();
      }
      break;
    case 'b':
      c.fillStyle = 'rgba(170,140,85,.55)';
      c.fillRect(X + r * 14, Y + q * 14, 1.2, 1.2);
      c.fillRect(X + q * 14, Y + r * 12 + 2, 1.2, 1.2);
      break;
    case 'n':
      // aquarelle : une congère dessinée ; les autres styles gardent leur trait de neige
      if (r >= SNOW_MARK_SHARE) break;
      if (activeMapStyle.current.icon === 'wash') drawSnowDrift(c, X + 4 + q * 8, Y + 5 + (r / SNOW_MARK_SHARE) * 6);
      else wline(c, '#b9c8d2', 0.7, 0.8, [[X + 4 + q * 6, Y + 8, X + 9 + q * 6, Y + 8]]);
      break;
    case 'r':
      for (let k = 0; k < 3; k++) {
        const ax = X + 2 + randomAt(x, y, 50 + k) * 12,
          ay = Y + 2 + randomAt(x, y, 60 + k) * 12;
        fillShapeInMapStyle(c, ellipsePath(c, ax, ay, 1.8, 1.1), k % 2 ? '#d79a86' : '#c8bfa6', false);
        c.globalAlpha = 0.6;
        c.strokeStyle = '#f4fbfd';
        c.lineWidth = 0.6;
        c.beginPath();
        c.ellipse(ax, ay, 2.8, 1.8, 0, 0, TAU);
        c.stroke();
        c.globalAlpha = 1;
      }
      break;
    case 'x':
    case 'z':
      // grand large : houle longue et rare, plus sombre sur les abysses
      if (r < (ch === 'z' ? 0.035 : 0.05)) {
        c.strokeStyle = ch === 'z' ? 'rgba(20,45,65,.35)' : 'rgba(225,238,246,.45)';
        c.lineWidth = 0.8;
        c.beginPath();
        c.moveTo(X, Y + 8);
        c.quadraticCurveTo(X + 4, Y + 5, X + 8, Y + 8);
        c.quadraticCurveTo(X + 12, Y + 11, X + 16, Y + 8);
        c.stroke();
      }
      break;
    case 'g':
      floes(c, x, y, X, Y, 1 + ((r * 2) | 0), 2.5, 2.5);
      break;
    case 'i':
      // glaces dérivantes : quelques petits blocs épars sur l'eau libre
      if (r < 0.5) floes(c, x, y, X, Y, 1 + ((q * 2.4) | 0), 1.1, 1.6);
      break;
  }
}

/** `n` plaques de glace dans la case (X, Y), de taille s0…s0+ds. */
function floes(c, x, y, X, Y, n, s0, ds) {
  for (let k = 0; k < n; k++) {
    const ax = X + 3 + randomAt(x, y, 50 + k) * 10,
      ay = Y + 3 + randomAt(x, y, 60 + k) * 10,
      s = s0 + randomAt(x, y, 70 + k) * ds;
    fillShapeInMapStyle(
      c,
      polyPath(c, [
        ax - s,
        ay,
        ax - s * 0.4,
        ay - s * 0.8,
        ax + s * 0.7,
        ay - s * 0.6,
        ax + s,
        ay + s * 0.2,
        ax + s * 0.2,
        ay + s * 0.8,
        ax - s * 0.7,
        ay + s * 0.6,
      ]),
      '#f4f8fa',
      false,
    );
    c.globalAlpha = 0.35;
    c.fillStyle = '#9fbccc';
    c.fillRect(ax - s * 0.6, ay + s * 0.4, s * 1.4, 0.8);
    c.globalAlpha = 1;
  }
}

export function drawCityCell(c, ch, x, y) {
  const CS = 16,
    X = x * CS,
    Y = y * CS,
    r = randomAt(x, y, 1),
    q = randomAt(x, y, 2),
    // sous les champs : de l'herbe, les parcelles apportent leurs propres couleurs
    T = ch === 'f' ? CITY_TERRAINS.g : CITY_TERRAINS[ch] || CITY_TERRAINS.g;
  // une teinte unie, la même pour toutes les cases d'un terrain : les nuances viennent du lavis (city-grass-wash)
  c.fillStyle = cityTerrainColor(ch === 'f' ? 'g' : ch in CITY_TERRAINS ? ch : 'g', T.c);
  c.fillRect(X, Y, CS + 0.4, CS + 0.4);
  c.lineWidth = 0.6;
  switch (ch) {
    case 'c':
      c.strokeStyle = 'rgba(80,70,60,.28)';
      c.beginPath();
      for (let k = 0; k < 4; k++) {
        const yy = Y + k * 4;
        c.moveTo(X, yy);
        c.lineTo(X + CS, yy);
        for (let xx = X + (((k % 2) * 3 + ((x * 7) % 5)) % 6); xx < X + CS; xx += 6) {
          c.moveTo(xx, yy);
          c.lineTo(xx, yy + 4);
        }
      }
      c.stroke();
      break;
    case 'q':
      drawFlagstones(c, x, y, CS);
      break;
    case 'e':
      if (r < 0.18) {
        c.strokeStyle = 'rgba(230,245,250,.5)';
        c.beginPath();
        c.moveTo(X + 3, Y + 8);
        c.quadraticCurveTo(X + 6, Y + 5, X + 9, Y + 8);
        c.quadraticCurveTo(X + 12, Y + 11, X + 14, Y + 8);
        c.stroke();
      }
      break;
    case 'g':
      if (r < 0.28) tuft(c, X + 3 + q * 9, Y + 5 + r * 30, '#7f9d5c');
      break;
    case 'f': {
      // parcelles des cases voisines aussi, coupées à cette case : aucune couture
      c.save();
      c.beginPath();
      c.rect(X, Y, CS + 0.4, CS + 0.4);
      c.clip();
      for (let j = y - 1; j <= y + 1; j++)
        for (let i = x - 1; i <= x + 1; i++) if (cityFieldCell(i, j)) drawFieldParcel(c, i, j, cityFieldCell);
      c.restore();
      break;
    }
    case 'k':
      for (let k = 0; k < 3; k++) {
        c.fillStyle = ['#e8d36a', '#e07a8a', '#f2efe6'][k];
        c.beginPath();
        c.arc(X + 2 + randomAt(x, y, 10 + k) * 12, Y + 2 + randomAt(x, y, 20 + k) * 12, 1, 0, TAU);
        c.fill();
      }
      break;
    case 'd':
    case 's':
      c.fillStyle = ch === 'd' ? 'rgba(110,85,50,.35)' : 'rgba(170,140,80,.35)';
      for (let k = 0; k < 3; k++) c.fillRect(X + randomAt(x, y, 30 + k) * 14, Y + randomAt(x, y, 40 + k) * 14, 1, 1);
      break;
    case 'r':
      if (r < 0.5) {
        c.strokeStyle = 'rgba(60,55,50,.4)';
        c.beginPath();
        c.moveTo(X + 3, Y + 4 + q * 6);
        c.lineTo(X + 8, Y + 7);
        c.lineTo(X + 12, Y + 5 + r * 8);
        c.stroke();
      }
      break;
  }
}
