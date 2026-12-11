/**
 * terrain-decor
 * Décor du terrain (arbres, montagnes…) et cases de ville.
 */
import { dndDecor } from './dnd-decor.js';
import { drawInkMountain } from './ink-mountains.js';
import { brigandineDecor } from './brigandine-decor.js';
import { drawForestDecor, isWoodedTerrain } from './forest/forest-decor.js';
import { activeMapStyle, cityTerrainColor } from '../core/render-style.js';
import { TAU } from '../core/constants.js';
import { appState } from '../core/state.js';
import { lightenOrDarken } from '../core/utils/color.util.js';
import { randomAt } from '../core/utils/math.util.js';
import { tuft } from './primitives.js';
import { HillPlacement, placeHill } from './hill-placement.js';
import { W_INK, circPath, ellipsePath, polyPath, rectPath, fillShapeInMapStyle, wline } from './watercolor.js';
import { CITY_TERRAINS } from '../models/terrain.model.js';

/** Part des cases de collines qui portent un dôme dans les styles ordinaires. */
const PLAIN_HILL_DENSITY = 0.12;
/** Demi-largeur et hauteur d'appui d'un dôme de colline de taille normale, en unités de décor. */
const PLAIN_HILL_HALF_WIDTH = 7;
const PLAIN_HILL_HEIGHT = 10;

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

/**
 * Pic « aquarelle » : même facture que les icônes (lavis en dégradé, face éclairée
 * à gauche, face à l'ombre à droite, trait d'encre sur la crête seulement),
 * crête dentelée, ombre portée au pied, ravines. Déterministe (graine = position).
 */
function aquaPeak(c, cx, b, hw, h, snowy) {
  const sd = (cx * 13.1 + b * 7.7) | 0,
    j = (k) => randomAt(sd, k, 77) - 0.5,
    P: [number, number][] = [
      [cx - hw, b],
      [cx - hw * (0.62 + j(1) * 0.1), b - h * (0.38 + j(2) * 0.1)],
      [cx - hw * (0.38 + j(3) * 0.1), b - h * (0.62 + j(4) * 0.08)],
      [cx - hw * (0.08 + j(5) * 0.1), b - h],
      [cx + hw * (0.22 + j(6) * 0.08), b - h * (0.7 + j(7) * 0.08)],
      [cx + hw * (0.36 + j(8) * 0.08), b - h * (0.76 + j(9) * 0.1)],
      [cx + hw * (0.68 + j(10) * 0.08), b - h * (0.34 + j(11) * 0.1)],
      [cx + hw, b],
    ],
    pk = P[3],
    foot = cx + hw * (0.12 + j(12) * 0.1);
  // ombre portée douce au pied
  c.fillStyle = 'rgba(92,72,52,.16)';
  c.beginPath();
  c.ellipse(cx + hw * 0.22, b - 0.4, hw * 1.08, Math.max(1.2, hw * 0.2), 0, 0, TAU);
  c.fill();
  const ridge = () => {
    c.moveTo(P[0][0], P[0][1]);
    for (let i = 1; i < P.length; i++) c.lineTo(P[i][0], P[i][1]);
    c.quadraticCurveTo(cx, b + 1.4, P[0][0], P[0][1]);
  };
  // face éclairée (tout le massif) puis face à l'ombre par-dessus
  let g = c.createLinearGradient(0, b - h, 0, b);
  g.addColorStop(0, snowy ? '#fbfcfd' : '#f1e7d0');
  g.addColorStop(1, snowy ? '#d9dee3' : '#d6c4a0');
  c.fillStyle = g;
  c.beginPath();
  ridge();
  c.fill();
  g = c.createLinearGradient(pk[0], 0, cx + hw, 0);
  g.addColorStop(0, snowy ? '#a9b7c6' : '#a89275');
  g.addColorStop(1, snowy ? '#c5d0db' : '#bfa985');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(pk[0], pk[1]);
  for (let i = 4; i < P.length; i++) c.lineTo(P[i][0], P[i][1]);
  c.quadraticCurveTo((cx + hw + foot) / 2, b + 1, foot, b + 0.6);
  c.quadraticCurveTo(pk[0] + (foot - pk[0]) * 0.45 + 1.2, pk[1] + (b - pk[1]) * 0.5, pk[0], pk[1]);
  c.fill();
  // calotte de neige sur les grands pics
  if (!snowy && h > 15) {
    c.fillStyle = 'rgba(250,251,252,.95)';
    c.beginPath();
    c.moveTo(pk[0], pk[1]);
    const a = P[2],
      e = P[4],
      t = 0.32;
    c.lineTo(pk[0] + (a[0] - pk[0]) * t, pk[1] + (a[1] - pk[1]) * t);
    c.lineTo(pk[0] - hw * 0.06, pk[1] + h * 0.2);
    c.lineTo(pk[0] + hw * 0.05, pk[1] + h * 0.14);
    c.lineTo(pk[0] + (e[0] - pk[0]) * t, pk[1] + (e[1] - pk[1]) * t);
    c.closePath();
    c.fill();
  }
  // ravines sur la face éclairée, hachures légères à l'ombre
  c.lineCap = 'round';
  c.strokeStyle = snowy ? 'rgba(120,135,150,.55)' : 'rgba(118,96,70,.55)';
  c.lineWidth = 0.5;
  c.beginPath();
  for (const k of [1, 2]) {
    const s0 = P[k];
    c.moveTo(s0[0] + 0.6, s0[1] + 0.6);
    c.lineTo(s0[0] + hw * 0.12, s0[1] + (b - s0[1]) * 0.55);
  }
  c.moveTo(pk[0] - 0.4, pk[1] + h * 0.18);
  c.lineTo(pk[0] - hw * 0.12, pk[1] + h * 0.55);
  c.stroke();
  c.strokeStyle = snowy ? 'rgba(80,95,115,.4)' : 'rgba(70,52,36,.38)';
  c.beginPath();
  const n = Math.max(2, Math.round(h / 5));
  for (let k = 1; k <= n; k++) {
    const t = k / (n + 1),
      x0 = pk[0] + (P[5][0] - pk[0]) * t + hw * 0.05,
      y0 = pk[1] + (P[5][1] - pk[1]) * t + h * 0.1;
    c.moveTo(x0, y0);
    c.lineTo(x0 - hw * 0.08, y0 + h * 0.28);
  }
  c.stroke();
  // encre : la crête seulement (le pied se fond dans le lavis)
  c.strokeStyle = W_INK;
  c.lineWidth = 0.8;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i < P.length; i++) c.lineTo(P[i][0], P[i][1]);
  c.stroke();
  c.lineWidth = 0.5;
  c.beginPath();
  c.moveTo(pk[0], pk[1]);
  c.quadraticCurveTo(pk[0] + (foot - pk[0]) * 0.45 + 1.2, pk[1] + (b - pk[1]) * 0.5, foot, b - h * 0.12);
  c.stroke();
}

export function wMountain(c, cx, b, hw, h, snowy) {
  const inkMountainShape = activeMapStyle.current.mountains;
  if (inkMountainShape) return drawInkMountain(c, cx, b, hw, h, snowy, inkMountainShape);
  if (activeMapStyle.current.icon === 'wash' && !activeMapStyle.current.mono) return aquaPeak(c, cx, b, hw * 1.12, h * 1.08, snowy);
  const px = cx - hw * 0.1,
    py = b - h,
    mono = activeMapStyle.current.mono;
  // noir et blanc : roche plus sombre, comme les chaînes gravées des cartes de campagne
  fillShapeInMapStyle(c, polyPath(c, [cx - hw, b, px, py, cx + hw, b]), snowy ? '#eef2f5' : mono ? '#a9a9a5' : '#d7cbb4', false);
  fillShapeInMapStyle(c, polyPath(c, [px, py, cx + hw, b, cx + hw * 0.15, b]), snowy ? '#aebccb' : mono ? '#4f4f4c' : '#9a8b76', false);
  if (!snowy && h > 11) {
    const t = 0.3;
    fillShapeInMapStyle(
      c,
      polyPath(c, [
        px,
        py,
        px + (cx - hw - px) * t,
        py + h * t,
        px + (cx - hw - px) * t * 0.4,
        py + h * t * 0.8,
        px + (cx + hw - px) * t * 0.3,
        py + h * t * 0.9,
        px + (cx + hw - px) * t,
        py + h * t,
      ]),
      '#f6f8fa',
      false,
    );
  }
  wline(c, '#6d5e4d', 0.45, 0.5, [
    [px, py, cx + hw * 0.15, b],
    [px + (cx - hw - px) * 0.4, py + h * 0.4, px + (cx - hw - px) * 0.55, py + h * 0.75],
  ]);
  if ((activeMapStyle.current.icon === 'ink' || activeMapStyle.current.mono) && !snowy) {
    // hachures sur le versant à l'ombre, à la manière des cartes gravées
    c.globalAlpha = 0.75;
    c.strokeStyle = '#241a12';
    c.lineWidth = 0.4;
    c.beginPath();
    const n = Math.max(3, Math.round(h / 2.2));
    for (let k = 1; k < n; k++) {
      const t = k / n,
        ax = px + (cx + hw * 0.15 - px) * t,
        ay = py + (b - py) * t,
        bx = px + (cx + hw - px) * Math.min(1, t + 0.08),
        by = py + (b - py) * Math.min(1, t + 0.08);
      c.moveTo(ax, ay);
      c.lineTo(ax + (bx - ax) * 0.8, ay + (by - ay) * 0.8);
    }
    c.stroke();
    c.globalAlpha = 1;
  }
  c.strokeStyle = W_INK;
  c.lineWidth = activeMapStyle.current.icon === 'cel' ? 1 : 0.75;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(cx - hw, b);
  c.lineTo(px, py);
  c.lineTo(cx + hw, b);
  c.stroke();
}

/* ------------------------------------------------------------------ */
/* Champs : parcelles irrégulières                                     */
/* ------------------------------------------------------------------ */

/** Écart maximal des sommets du maillage des parcelles (unités de décor : une case = 16). */
const FJ = 5.5;

/** Sommet (i, j) du maillage des parcelles, décalé au hasard mais partagé entre voisins. */
function fieldV(i, j): [number, number] {
  return [i * 16 + (randomAt(i, j, 61) - 0.5) * 2 * FJ, j * 16 + (randomAt(i, j, 62) - 0.5) * 2 * FJ];
}

const FIELD_COLS = ['#d7c67c', '#c9b462', '#b9c27a', '#dcb866', '#cfc98a', '#a9bf78', '#c7a86a', '#e0cf8a'];

/**
 * Dessine la parcelle (bx, by) : un quadrilatère irrégulier qui partage ses bords avec
 * ses voisines (pas d'interstice), arrondi en bordure de zone cultivée,
 * avec sillons dans une direction propre, haie et quelques arbres.
 */
function fieldParcel(c, bx, by, isField: (i: number, j: number) => boolean) {
  const P = [fieldV(bx, by), fieldV(bx + 1, by), fieldV(bx + 1, by + 1), fieldV(bx, by + 1)];
  // un sommet est « intérieur » si les quatre parcelles qui le touchent sont des champs
  // nombre de parcelles cultivées qui touchent le sommet (i, j) : 4 = intérieur, 1 = coin saillant
  const touch = (i, j) => +isField(i - 1, j - 1) + +isField(i, j - 1) + +isField(i - 1, j) + +isField(i, j);
  const TN = [touch(bx, by), touch(bx + 1, by), touch(bx + 1, by + 1), touch(bx, by + 1)];
  const IN = TN.map((n) => n >= 2);
  const cx = (P[0][0] + P[1][0] + P[2][0] + P[3][0]) / 4,
    cy = (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4;
  // en bordure, on rentre un peu les coins pour casser l'effet d'escalier
  const Q = P.map(([x, y], k) => (TN[k] >= 3 ? [x, y] : [x + (cx - x) * (TN[k] === 1 ? 0.2 : 0.1), y + (cy - y) * (TN[k] === 1 ? 0.2 : 0.1)]));
  const path = () => {
    c.beginPath();
    const M = (k) => [(Q[k][0] + Q[(k + 1) % 4][0]) / 2, (Q[k][1] + Q[(k + 1) % 4][1]) / 2];
    const m3 = M(3);
    c.moveTo(m3[0], m3[1]);
    for (let k = 0; k < 4; k++) {
      const m = M(k);
      if (IN[k]) {
        c.lineTo(Q[k][0], Q[k][1]);
        c.lineTo(m[0], m[1]);
      } else c.quadraticCurveTo(Q[k][0], Q[k][1], m[0], m[1]);
    }
    c.closePath();
  };
  const r = randomAt(bx, by, 63),
    col = FIELD_COLS[(r * FIELD_COLS.length) | 0],
    pasture = randomAt(bx, by, 64) < 0.18;
  c.globalAlpha = 0.78;
  c.fillStyle = pasture ? '#a9c27e' : col;
  path();
  c.fill();
  c.globalAlpha = 1;
  // sillons, parallèles à l'un des bords de la parcelle
  c.save();
  path();
  c.clip();
  if (!pasture) {
    const e = randomAt(bx, by, 65) < 0.5 ? 0 : 1,
      a = Math.atan2(P[e + 1][1] - P[e][1], P[e + 1][0] - P[e][0]),
      ux = Math.cos(a),
      uy = Math.sin(a),
      gap = 2.4 + randomAt(bx, by, 66) * 1.2;
    c.globalAlpha = 0.5;
    c.strokeStyle = lightenOrDarken(col, -0.32);
    c.lineWidth = 0.55;
    c.beginPath();
    for (let o = -15; o <= 15; o += gap) {
      const px = cx - uy * o,
        py = cy + ux * o;
      c.moveTo(px - ux * 16, py - uy * 16);
      c.lineTo(px + ux * 16, py + uy * 16);
    }
    c.stroke();
  } else {
    c.fillStyle = 'rgba(90,120,60,.45)';
    for (let k = 0; k < 4; k++) c.fillRect(cx + (randomAt(bx, by, 70 + k) - 0.5) * 12, cy + (randomAt(bx, by, 80 + k) - 0.5) * 12, 1, 1);
  }
  c.restore();
  // haie
  c.globalAlpha = 0.55;
  c.strokeStyle = '#6b8a4a';
  c.lineWidth = 0.9;
  path();
  c.stroke();
  c.globalAlpha = 1;
  // arbres de haie, posés sur les sommets (chacun dessiné une seule fois)
  if (TN[0] === 4 && randomAt(bx, by, 67) < 0.16) wTree(c, P[0][0], P[0][1], 2.2 + randomAt(bx, by, 68), ['#5f8f4c', '#6e9c55', '#4f7f45'][(randomAt(bx, by, 69) * 3) | 0]);
}

/* ------------------------------------------------------------------ */
/* Hauteur des montagnes selon la chaîne                               */
/* ------------------------------------------------------------------ */

const MOUNT = 'mav';

/**
 * Profondeur de chaque case de montagne dans sa chaîne (distance au bord
 * de la chaîne, en cases). Recalculée à chaque rendu : c'est rapide.
 */
export function updateMountDepth() {
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    C = appState.currentMap.cells,
    d = new Int16Array(W * H),
    q: number[] = [];
  for (let i = 0; i < W * H; i++) {
    if (!MOUNT.includes(C[i])) continue;
    const x = i % W,
      y = (i / W) | 0;
    let edge = false;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || !MOUNT.includes(C[ny * W + nx])) edge = true;
    }
    if (edge) {
      d[i] = 1;
      q.push(i);
    }
  }
  for (let h = 0; h < q.length; h++) {
    const i = q[h],
      x = i % W,
      y = (i / W) | 0;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (!d[j] && MOUNT.includes(C[j])) {
        d[j] = d[i] + 1;
        q.push(j);
      }
    }
  }
  appState.mountainDepth = d;
}

/**
 * Facteur de taille d'une montagne du bloc de décor (bx, by) : petites en bordure
 * de chaîne (contreforts), grandes au cœur, avec quelques sommets plus élevés.
 * 1 partout si la carte est réglée en hauteur uniforme.
 */
export function mountScale(bx, by) {
  if (appState.currentMap.relief === 'plat' || !appState.mountainDepth) return 1;
  const d = depthAt(bx, by);
  if (!d) return 1;
  const base = d <= 1 ? 0.5 : d <= 2 ? 0.75 : d <= 3 ? 1 : 1.28 + Math.min(0.4, (d - 4) * 0.1);
  // la ligne de crête (maximum local de profondeur) porte les plus hauts sommets
  let ridge = d >= 2;
  for (const [dx, dy] of N8D) if (depthAt(bx + dx, by + dy) > d) ridge = false;
  const peak = d > 2.5 && randomAt(bx, by, 97) < 0.2 ? 0.45 : 0;
  return base + (ridge ? 0.3 : 0) + peak + (randomAt(bx, by, 98) - 0.5) * 0.14;
}

const N8D = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [-1, -1],
  [1, -1],
  [-1, 1],
];

/** Profondeur (en blocs de décor) du bloc (bx, by) dans sa chaîne ; 0 hors montagne. */
function depthAt(bx, by) {
  const f = decorBlockSize(),
    W = appState.currentMap.w,
    H = appState.currentMap.h;
  if (bx < 0 || by < 0 || bx * f >= W || by * f >= H || !appState.mountainDepth) return 0;
  const x = Math.min(W - 1, bx * f + f - 1),
    y = Math.min(H - 1, by * f + f - 1);
  return appState.mountainDepth[y * W + x] / f;
}

/** Écart au hasard d'une montagne le long de sa chaîne, et en travers, en unités de décor : il casse les rangées de la grille. */
const MOUNTAIN_SPREAD_ALONG_CHAIN = 5;
const MOUNTAIN_SPREAD_ACROSS_CHAIN = 2;
/** Écart au hasard d'une montagne au cœur d'un massif, où la chaîne n'a pas de sens marqué. */
const MOUNTAIN_SPREAD_IN_MASSIF = 4;
/** Attraction vers la crête : forte pour les contreforts du bord, plus faible au cœur. */
const PULL_TO_RIDGE_AT_EDGE = 3.2;
const PULL_TO_RIDGE_INSIDE = 2.2;

/**
 * Décalage d'une montagne (en unités de décor) : vers la crête de sa chaîne, pour que les sommets se
 * resserrent le long de l'axe, puis un écart au hasard surtout le long de la chaîne, pour qu'ils ne
 * tombent plus en rangées. Renvoie aussi vrai pour un contrefort à laisser vide de temps en temps.
 */
export function mountShift(bx, by): [number, number, boolean] {
  if (appState.currentMap.relief === 'plat' || !appState.mountainDepth) return [0, 0, false];
  const depth = depthAt(bx, by),
    towardRidgeX = depthAt(bx + 1, by) - depthAt(bx - 1, by),
    towardRidgeY = depthAt(bx, by + 1) - depthAt(bx, by - 1),
    slope = Math.hypot(towardRidgeX, towardRidgeY);
  const skip = depth <= 1 && randomAt(bx, by, 99) < 0.3,
    along = randomAt(bx, by, 95) * 2 - 1,
    across = randomAt(bx, by, 96) * 2 - 1;
  if (!slope) return [along * MOUNTAIN_SPREAD_IN_MASSIF, across * MOUNTAIN_SPREAD_IN_MASSIF, skip];
  const ridgeX = towardRidgeX / slope,
    ridgeY = towardRidgeY / slope,
    pull = depth <= 1 ? PULL_TO_RIDGE_AT_EDGE : PULL_TO_RIDGE_INSIDE;
  // L'axe de la chaîne est perpendiculaire à la pente vers la crête.
  const spreadAlong = along * MOUNTAIN_SPREAD_ALONG_CHAIN,
    spreadAcross = across * MOUNTAIN_SPREAD_ACROSS_CHAIN;
  return [ridgeX * (pull + spreadAcross) - ridgeY * spreadAlong, ridgeY * (pull + spreadAcross) + ridgeX * spreadAlong, skip];
}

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
    for (let i = firstColumn - 1; i <= firstColumn + columns; i++) fieldParcel(c, i, j, isField);
}

function cityFieldCell(i, j) {
  const W = appState.currentMap.w;
  return i >= 0 && j >= 0 && i < W && j < appState.currentMap.h && appState.currentMap.cells[j * W + i] === 'f';
}

/**
 * Colline ordinaire (aquarelle, encre, pirate) : un dôme cerné d'encre avec un trait d'ombre,
 * posé, agrandi et penché selon `placement` pour ne pas former de rangées.
 */
function drawPlainHill(
  c: CanvasRenderingContext2D,
  cellX: number,
  cellY: number,
  shapeRandom: number,
  placement: HillPlacement | null,
) {
  if (!placement) return;
  const scale = placement.scale,
    centerX = cellX + placement.centerX,
    baseY = cellY + placement.baseY,
    halfWidth = PLAIN_HILL_HALF_WIDTH * scale,
    controlX = centerX + placement.skew * halfWidth,
    controlY = baseY - (PLAIN_HILL_HEIGHT - shapeRandom * 2) * scale;
  const traceOutline = () => {
    c.moveTo(centerX - halfWidth, baseY);
    c.quadraticCurveTo(controlX, controlY, centerX + halfWidth, baseY);
  };
  const traceShape = () => {
    traceOutline();
    c.closePath();
  };
  fillShapeInMapStyle(c, traceShape, '#b9b277', false);
  c.strokeStyle = W_INK;
  c.lineWidth = 0.7;
  c.beginPath();
  traceOutline();
  c.stroke();
  // Le trait d'ombre suit l'inclinaison du sommet, sinon il sort du dôme.
  const shadowStartX = centerX + (1 + placement.skew * 3) * scale,
    shadowStartY = baseY - (5 - shapeRandom) * scale;
  wline(c, '#7d7646', 0.45, 0.45, [[shadowStartX, shadowStartY, centerX + 4 * scale, baseY - scale]]);
}

export function drawWorldCellDecor(c, ch, x, y) {
  const X = x * 16,
    Y = y * 16,
    r = randomAt(x, y, 1),
    q = randomAt(x, y, 2);
  appState.iconRandomSeed = 1 + ((randomAt(x, y, 77) * 1e6) | 0);
  // Forêts et jungles ont leur propre décor, commun à tous les styles (essences variées).
  if (isWoodedTerrain(ch)) return drawForestDecor(c, ch, x, y);
  if (activeMapStyle.current.decor === 'brigandine' ? brigandineDecor(c, ch, x, y) : activeMapStyle.current.decor === 'dnd' ? dndDecor(c, ch, x, y) : false) return;
  switch (ch) {
    case 't': {
      const P = ['#3d6b52', '#335e46', '#4a785c', '#2e5440', '#557f62', '#40705a'],
        n = 2 + ((r * 1.99) | 0),
        T = [];
      for (let k = 0; k < n; k++)
        T.push([
          X + 3 + randomAt(x, y, 10 + k) * 10,
          Y + 8 + randomAt(x, y, 20 + k) * 7,
          3.4 + randomAt(x, y, 30 + k) * 1.7,
          P[(randomAt(x, y, 40 + k) * P.length) | 0],
        ]);
      T.sort((a, b) => a[1] - b[1]);
      for (const t of T) wPine(c, t[0], t[1], t[2], t[3]);
      break;
    }
    case 'm': {
      const k = mountScale(x, y),
        [sx, sy, skip] = mountShift(x, y);
      if (r < 0.92 && !skip) wMountain(c, X + 8 + (q - 0.5) * 4 + sx, Y + 13 + sy, (9 + r * 2) * (0.75 + k * 0.25), (13 + q * 3) * k, false);
      break;
    }
    case 'a': {
      const k = mountScale(x, y),
        [sx, sy] = mountShift(x, y);
      wMountain(c, X + 8 + (q - 0.5) * 4 + sx, Y + 13 + sy, (10 + r * 2) * (0.75 + k * 0.25), (15 + q * 3) * k, true);
      break;
    }
    case 'h':
      drawPlainHill(c, X, Y, q, placeHill(x, y, PLAIN_HILL_DENSITY));
      break;
    case 'v':
      if (r < 0.4) {
        wMountain(c, X + 8, Y + 13, 9, 12, false);
        c.globalAlpha = 0.6;
        c.fillStyle = '#f08a3c';
        c.beginPath();
        c.ellipse(X + 7.2, Y + 1.6, 2.6, 1.1, 0, 0, TAU);
        c.fill();
        c.globalAlpha = 1;
        wline(c, '#e0612f', 1.1, 1, [
          [X + 7.5, Y + 2, X + 9, Y + 6],
          [X + 9, Y + 6, X + 9.4, Y + 10],
        ]);
        c.globalAlpha = 0.4;
        c.fillStyle = '#8e8984';
        c.beginPath();
        c.arc(X + 8, Y - 2.5, 2.6, 0, TAU);
        c.arc(X + 10.5, Y - 5.5, 3.2, 0, TAU);
        c.fill();
        c.globalAlpha = 1;
      } else if (q < 0.55)
        wline(c, '#e0612f', 0.9, 0.85, [
          [X + 2, Y + 6 + r * 4, X + 6, Y + 8],
          [X + 6, Y + 8, X + 9, Y + 6 + q * 5],
          [X + 9, Y + 6 + q * 5, X + 14, Y + 9],
        ]);
      break;
    case 'd':
      if (r < 0.55) {
        fillShapeInMapStyle(
          c,
          () => {
            c.moveTo(X + 1, Y + 11);
            c.quadraticCurveTo(X + 7, Y + 5 + q * 2, X + 14, Y + 10);
            c.quadraticCurveTo(X + 8, Y + 8.5, X + 1, Y + 11);
            c.closePath();
          },
          '#cfa866',
          false,
        );
      }
      c.fillStyle = 'rgba(150,115,60,.4)';
      c.fillRect(X + q * 14, Y + r * 14, 1, 1);
      break;
    case 's':
      if (r < 0.22) {
        wline(c, '#5b4128', 0.9, 1, [
          [X + 8, Y + 13, X + 8, Y + 8],
          [X + 8, Y + 10, X + 6, Y + 8],
        ]);
        fillShapeInMapStyle(c, ellipsePath(c, X + 7.5, Y + 7.6, 5.2, 1.9), ['#7c9446', '#869a44', '#6b8a40'][(q * 3) | 0]);
      } else if (r < 0.6) tuft(c, X + 3 + q * 10, Y + 5 + r * 12, '#a5953f');
      break;
    case 'u':
      if (r < 0.45) tuft(c, X + 3 + q * 10, Y + 5 + r * 14, '#7f8f74');
      if (q < 0.25) fillShapeInMapStyle(c, ellipsePath(c, X + 8, Y + 9, 2.2, 1.2), '#a9a99c', false);
      break;
    case 'k':
      wline(c, '#a6653f', 0.7, 0.75, [
        [X, Y + 5 + r * 3, X + 16, Y + 5 + r * 2],
        [X, Y + 11 + q * 2, X + 16, Y + 11 + q * 1.5],
      ]);
      if (r < 0.25) {
        fillShapeInMapStyle(c, polyPath(c, [X + 3, Y + 13, X + 5, Y + 7.5, X + 11, Y + 7.5, X + 13, Y + 13]), '#d39a68');
        fillShapeInMapStyle(c, rectPath(c, X + 5, Y + 7.5, 6, 1.4), '#ecc293', false);
      }
      break;
    case 'c':
      fieldParcel(c, x, y, worldFieldBlock);
      break;
    case 'w':
      c.globalAlpha = 0.45;
      c.fillStyle = '#6f9fae';
      c.beginPath();
      c.ellipse(X + 5 + r * 4, Y + 7, 3.5, 1.4, 0, 0, TAU);
      c.ellipse(X + 11, Y + 12, 2.6, 1.1, 0, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
      if (q < 0.7) tuft(c, X + 11, Y + 7, '#4c6b3f');
      tuft(c, X + 4, Y + 13, '#5a7a48');
      break;
    case 'p':
      if (r < 0.3) tuft(c, X + 4 + q * 8, Y + 6 + r * 20, '#7c9a57');
      if (q < 0.06) {
        c.fillStyle = ['#e9d36a', '#e48a8a', '#f4f0e8'][(r * 3) | 0];
        c.beginPath();
        c.arc(X + 8, Y + 8, 0.9, 0, TAU);
        c.fill();
      }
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
      if (r < 0.3) wline(c, '#b9c8d2', 0.7, 0.8, [[X + 4 + q * 6, Y + 8, X + 9 + q * 6, Y + 8]]);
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
  c.fillStyle = lightenOrDarken(cityTerrainColor(ch === 'f' ? 'g' : ch in CITY_TERRAINS ? ch : 'g', T.c), (randomAt(x, y, 3) - 0.5) * 0.07);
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
      c.strokeStyle = 'rgba(90,80,60,.25)';
      for (const [a, b] of [
        [0, 0],
        [8, 0],
        [0, 8],
        [8, 8],
      ])
        c.strokeRect(X + a + 0.3, Y + b + 0.3, 7.7, 7.7);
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
        for (let i = x - 1; i <= x + 1; i++) if (cityFieldCell(i, j)) fieldParcel(c, i, j, cityFieldCell);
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
