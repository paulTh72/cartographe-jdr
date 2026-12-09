/**
 * landmark-assets
 * Icônes détaillées des temples et des mines (carte du monde).
 * Chaque icône existe en trois styles, tirés de la graine de l'objet :
 *  - temple : sanctuaire à colonnes, rotonde à coupole, pyramide à degrés ;
 *  - mine : galerie à flanc de colline, puits à chevalement, porte naine taillée.
 */
import { TAU } from '../core/constants.js';
import { lightenOrDarken } from '../core/utils/color.util.js';
import {
  W_BANNERS,
  W_DARK,
  W_GOLD,
  W_RED,
  W_ROCK,
  W_ROCKS,
  W_STONE,
  W_STONES,
  W_WALL,
  W_WOOD,
  circPath,
  ellipsePath,
  polyPath,
  rectPath,
  scatterPoints,
  seedIconRandom,
  wbanner,
  fillShapeInMapStyle,
  wgnd,
  wline,
  iconRandom,
  wtree,
} from './watercolor.js';

export const MARBLE = '#f5eedf';
export const pickSeeded = <T>(a: T[]): T => a[Math.floor(iconRandom() * a.length)];

/* ------------------------------------------------------------------ */
/* Petits éléments communs                                             */
/* ------------------------------------------------------------------ */

/** Halo lumineux doux (flamme, lanterne, cristal). */
export function glow(c, x, y, r, col, a = 0.35) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.globalAlpha = a;
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.globalAlpha = 1;
}

/** Flamme en goutte, de base (x, y) et de hauteur h. */
export function flame(c, x, y, h) {
  glow(c, x, y - h * 0.5, h * 1.6, '#ffd27a', 0.45);
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(x - h * 0.38, y);
      c.quadraticCurveTo(x - h * 0.45, y - h * 0.55, x, y - h);
      c.quadraticCurveTo(x + h * 0.45, y - h * 0.55, x + h * 0.38, y);
      c.closePath();
    },
    '#e9823a',
    false,
  );
  fillShapeInMapStyle(c, ellipsePath(c, x, y - h * 0.3, h * 0.18, h * 0.3), '#fbe08a', false);
}

/** Brasero sur pied, avec sa flamme. */
function brazier(c, x, y) {
  wline(c, '#4a3a30', 0.7, 1, [
    [x - 1.2, y, x, y - 2.6],
    [x + 1.2, y, x, y - 2.6],
  ]);
  fillShapeInMapStyle(c, polyPath(c, [x - 1.9, y - 3.6, x + 1.9, y - 3.6, x + 1.2, y - 2.4, x - 1.2, y - 2.4]), '#8a6a3a');
  flame(c, x, y - 3.6, 3.4);
}

/** Cyprès élancé. */
export function cypress(c, x, y, h) {
  wline(c, '#6b4e34', 0.8, 1, [[x, y, x, y - 1.5]]);
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(x, y - h);
      c.quadraticCurveTo(x + h * 0.22, y - h * 0.45, x + h * 0.12, y - 1.2);
      c.lineTo(x - h * 0.12, y - 1.2);
      c.quadraticCurveTo(x - h * 0.22, y - h * 0.45, x, y - h);
    },
    pickSeeded(['#4f7d4a', '#5a8650', '#466f45']),
  );
  c.globalAlpha = 0.3;
  c.strokeStyle = '#eaf3c8';
  c.lineWidth = 0.5;
  c.beginPath();
  c.moveTo(x - h * 0.05, y - h * 0.85);
  c.quadraticCurveTo(x - h * 0.12, y - h * 0.5, x - h * 0.07, y - h * 0.2);
  c.stroke();
  c.globalAlpha = 1;
}

/** Sapin sombre (pour les collines des mines). */
export function pine(c, x, y, h) {
  wline(c, '#5b4128', 0.7, 1, [[x, y, x, y - 1.2]]);
  fillShapeInMapStyle(c, polyPath(c, [x, y - h, x + h * 0.34, y - h * 0.35, x - h * 0.34, y - h * 0.35]), '#4d6e4a', false);
  fillShapeInMapStyle(c, polyPath(c, [x, y - h * 0.72, x + h * 0.42, y - 1, x - h * 0.42, y - 1]), '#5b7f52');
}

/** Colonne cannelée avec chapiteau et base. */
export function column(c, x, top, bot, w) {
  fillShapeInMapStyle(c, rectPath(c, x, top, w, bot - top), MARBLE, false);
  c.globalAlpha = 0.28;
  c.fillStyle = '#6b5a44';
  c.fillRect(x + w * 0.62, top, w * 0.38, bot - top);
  c.globalAlpha = 0.35;
  c.strokeStyle = '#a8977a';
  c.lineWidth = 0.3;
  c.beginPath();
  c.moveTo(x + w * 0.33, top + 0.4);
  c.lineTo(x + w * 0.33, bot - 0.4);
  c.stroke();
  c.globalAlpha = 1;
  c.strokeStyle = 'rgba(72,48,32,.55)';
  c.lineWidth = 0.4;
  c.strokeRect(x, top, w, bot - top);
  fillShapeInMapStyle(c, rectPath(c, x - 0.45, top - 0.9, w + 0.9, 0.95), W_STONE, false);
  fillShapeInMapStyle(c, rectPath(c, x - 0.35, bot - 0.1, w + 0.7, 0.8), W_STONE, false);
}

/** Marches de pierre empilées : [demi-largeur, hauteur] du bas vers le haut. */
function steps(c, y, tiers: [number, number][]) {
  let yy = y;
  for (const [hw, h] of tiers) {
    yy -= h;
    fillShapeInMapStyle(c, rectPath(c, -hw, yy, hw * 2, h), W_STONE);
    c.globalAlpha = 0.55;
    c.fillStyle = '#fbf6ea';
    c.fillRect(-hw, yy, hw * 2, 0.45);
    c.globalAlpha = 1;
  }
  return yy;
}

/* ------------------------------------------------------------------ */
/* Temples                                                             */
/* ------------------------------------------------------------------ */

/** Sanctuaire à colonnes : marches, six colonnes, frise, fronton orné. */
function templeClassic(c) {
  const roof = pickSeeded(['#c98b62', '#7fa99a', '#b46a52', '#8a9bb0']);
  wgnd(c, 0, 11, 18, 4.2);
  if (iconRandom() < 0.75) {
    cypress(c, -16, 10, 12 + iconRandom() * 3);
    cypress(c, 16, 10, 11 + iconRandom() * 3);
  }
  const base = steps(c, 10.6, [
    [15, 2.2],
    [13.6, 2],
    [12.2, 1.8],
  ]);
  // cella dans l'ombre derrière les colonnes
  fillShapeInMapStyle(c, rectPath(c, -11, -6.5, 22, base + 6.5), '#cdbb98', false);
  c.globalAlpha = 0.35;
  c.fillStyle = '#5a4632';
  c.fillRect(-11, -6.5, 22, 2.2);
  c.globalAlpha = 1;
  // porte dorée
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(-2.2, base);
      c.lineTo(-2.2, -1.5);
      c.quadraticCurveTo(0, -3.6, 2.2, -1.5);
      c.lineTo(2.2, base);
      c.closePath();
    },
    W_DARK,
  );
  glow(c, 0, base - 2, 3, '#ffd27a', 0.5);
  for (let i = 0; i < 6; i++) column(c, -11.2 + i * 4.1, -6.2, base, 2.3);
  // entablement et frise à triglyphes
  fillShapeInMapStyle(c, rectPath(c, -12.6, -9.4, 25.2, 3), W_STONE);
  const tg = [];
  for (let x = -11.6; x < 12; x += 2.1) tg.push([x, -8.9, x, -7.3]);
  wline(c, '#8a7a62', 0.45, 0.8, tg);
  wline(c, '#fbf6ea', 0.5, 0.7, [[-12.4, -9.2, 12.4, -9.2]]);
  // fronton
  fillShapeInMapStyle(c, polyPath(c, [-13.8, -9.4, 0, -16.6, 13.8, -9.4]), roof);
  fillShapeInMapStyle(c, polyPath(c, [-10.6, -10.2, 0, -15.2, 10.6, -10.2]), lightenOrDarken(roof, 0.35), false);
  // soleil sculpté dans le tympan
  c.strokeStyle = W_GOLD;
  c.lineWidth = 0.5;
  c.beginPath();
  for (let k = 0; k < 8; k++) {
    const a = Math.PI + (k * Math.PI) / 7;
    c.moveTo(Math.cos(a) * 1.8, -11 + Math.sin(a) * 1.8);
    c.lineTo(Math.cos(a) * 3, -11 + Math.sin(a) * 3);
  }
  c.stroke();
  fillShapeInMapStyle(c, circPath(c, 0, -11.2, 1.3), W_GOLD, false);
  // acrotères
  for (const [x, y] of [
    [0, -16.6],
    [-13.8, -9.4],
    [13.8, -9.4],
  ])
    fillShapeInMapStyle(c, polyPath(c, [x - 1, y + 0.2, x, y - 2, x + 1, y + 0.2]), W_GOLD, false);
  brazier(c, -13.4, 8.4);
  brazier(c, 13.4, 8.4);
}

/** Rotonde à coupole : colonnade circulaire, coupole nervurée, lanterne. */
function templeDome(c) {
  const dome = pickSeeded(['#d9a441', '#7fa99a', '#6d8fb0', '#c98b62']);
  wgnd(c, 0, 11, 17, 4);
  if (iconRandom() < 0.6) wtree(c, -14, 11, 2.6, '#6f9a5a');
  if (iconRandom() < 0.6) wtree(c, 14.5, 11.5, 2.4, '#7fa66a');
  const base = steps(c, 10.8, [
    [13.4, 2.2],
    [11.8, 2],
  ]);
  // tambour (mur circulaire)
  fillShapeInMapStyle(c, rectPath(c, -10, -4.4, 20, base + 4.4), W_WALL);
  c.globalAlpha = 0.3;
  c.fillStyle = '#6b5a44';
  c.fillRect(4, -4.4, 6, base + 4.4);
  c.globalAlpha = 1;
  // porte en arc
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(-2, base);
      c.lineTo(-2, -0.2);
      c.quadraticCurveTo(0, -2.6, 2, -0.2);
      c.lineTo(2, base);
      c.closePath();
    },
    W_DARK,
  );
  glow(c, 0, base - 1.6, 2.6, '#ffd27a', 0.45);
  // colonnade (les colonnes des côtés sont plus étroites : effet d'arrondi)
  for (const [x, w] of [
    [-10.4, 1.4],
    [-7.6, 1.9],
    [-4.2, 2.2],
    [2, 2.2],
    [5.7, 1.9],
    [9, 1.4],
  ])
    column(c, x, -3.6, base, w);
  // corniche
  fillShapeInMapStyle(c, ellipsePath(c, 0, -4.6, 11.6, 1.6), W_STONE);
  // coupole
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(-9.6, -4.8);
      c.bezierCurveTo(-9.6, -11.5, -4.5, -14.2, 0, -14.2);
      c.bezierCurveTo(4.5, -14.2, 9.6, -11.5, 9.6, -4.8);
      c.closePath();
    },
    dome,
  );
  // nervures
  c.globalAlpha = 0.45;
  c.strokeStyle = lightenOrDarken(dome, -0.4);
  c.lineWidth = 0.45;
  c.beginPath();
  for (const k of [-0.66, -0.33, 0, 0.33, 0.66]) {
    c.moveTo(k * 9.6, -4.9);
    c.quadraticCurveTo(k * 7.5, -12.5, 0, -14.1);
  }
  c.stroke();
  // reflet
  c.globalAlpha = 0.45;
  c.strokeStyle = '#fff8e4';
  c.lineWidth = 0.9;
  c.beginPath();
  c.arc(-1.5, -6.5, 6.2, Math.PI * 1.1, Math.PI * 1.45);
  c.stroke();
  c.globalAlpha = 1;
  // lanterne et flèche
  fillShapeInMapStyle(c, rectPath(c, -1.5, -16.8, 3, 2.8), W_STONE);
  fillShapeInMapStyle(c, polyPath(c, [-2, -16.8, 0, -18.6, 2, -16.8]), dome, false);
  wline(c, W_GOLD, 0.6, 1, [[0, -18.6, 0, -20.6]]);
  fillShapeInMapStyle(c, circPath(c, 0, -20.9, 0.7), W_GOLD, false);
}

/** Pyramide à degrés : terrasses, grand escalier, sanctuaire et feu sacré. */
function templeZiggurat(c) {
  const stone = pickSeeded(['#d8c193', '#cdb48c', '#c9b8a0']);
  wgnd(c, 0, 11, 18, 4.2);
  if (iconRandom() < 0.6) {
    wtree(c, -15.5, 11.5, 2.6, '#5f8c52');
    wtree(c, 15.5, 11, 2.4, '#6f9a5a');
  }
  const tiers = [
    [16, 10.5, 5.5],
    [12, 5, 5],
    [8.4, 0, 4.6],
  ];
  for (const [hw, y, h] of tiers) {
    const top = hw - 1.6;
    fillShapeInMapStyle(c, polyPath(c, [-hw, y, hw, y, top, y - h, -top, y - h]), stone);
    // flanc droit dans l'ombre
    c.globalAlpha = 0.25;
    c.fillStyle = '#5a4632';
    c.beginPath();
    c.moveTo(hw * 0.45, y);
    c.lineTo(hw, y);
    c.lineTo(top, y - h);
    c.lineTo(top * 0.45, y - h);
    c.closePath();
    c.fill();
    c.globalAlpha = 1;
    // rangées de blocs
    wline(c, lightenOrDarken(stone, -0.3), 0.35, 0.6, [[-hw + 0.8, y - h * 0.5, hw - 0.8, y - h * 0.5]]);
  }
  // escalier central
  fillShapeInMapStyle(c, polyPath(c, [-2.6, 10.5, 2.6, 10.5, 1.8, -4.6, -1.8, -4.6]), lightenOrDarken(stone, 0.25));
  const st = [];
  for (let y = 9.6; y > -4.4; y -= 1.15) st.push([-2.3 + (10.5 - y) * 0.05, y, 2.3 - (10.5 - y) * 0.05, y]);
  wline(c, lightenOrDarken(stone, -0.35), 0.35, 0.8, st);
  // sanctuaire au sommet
  fillShapeInMapStyle(c, rectPath(c, -4.4, -9.8, 8.8, 5.2), W_WALL);
  fillShapeInMapStyle(c, rectPath(c, -1.3, -8, 2.6, 3.4), W_DARK, false);
  fillShapeInMapStyle(c, polyPath(c, [-5.6, -9.8, 0, -13.2, 5.6, -9.8]), pickSeeded([W_RED, '#3d6c9c', '#4f7d4a']));
  wline(c, W_GOLD, 0.5, 1, [[-4.4, -5.2, 4.4, -5.2]]);
  // feu sacré et étendards
  flame(c, -6.6, -4.4, 3.4);
  flame(c, 6.6, -4.4, 3.4);
  wbanner(c, 0, -16.4, pickSeeded(W_BANNERS));
}

export const LANDMARKS = {
  temple: {
    n: 'Temple',
    r: 14,
    d(c, o) {
      seedIconRandom(o);
      const k = iconRandom();
      if (k < 0.45) templeClassic(c);
      else if (k < 0.75) templeDome(c);
      else templeZiggurat(c);
    },
  },
  mine: {
    n: 'Mine',
    r: 14,
    d(c, o) {
      seedIconRandom(o);
      const k = iconRandom();
      if (k < 0.45) mineAdit(c);
      else if (k < 0.75) mineShaft(c);
      else mineDwarf(c);
    },
  },
};

/* ------------------------------------------------------------------ */
/* Mines                                                               */
/* ------------------------------------------------------------------ */

/** Couleurs de minerai : [roche, éclat]. */
const ORES: [string, string][] = [
  ['#8c8f94', '#f2cf5a'], // or
  ['#7f878f', '#cfe3f2'], // argent
  ['#8a7d74', '#d9844a'], // cuivre
  ['#6f7380', '#7fd0e0'], // gemmes
];

/** Tas de minerai : cailloux et éclats brillants. */
function oreHeap(c, x, y, rx, ore: [string, string]) {
  fillShapeInMapStyle(c, ellipsePath(c, x, y - rx * 0.25, rx, rx * 0.45), lightenOrDarken(ore[0], 0.1));
  for (const [px, py] of scatterPoints(7, rx * 0.8, rx * 0.25, y - rx * 0.35, 1.3)) fillShapeInMapStyle(c, circPath(c, x + px, py, 0.7 + iconRandom() * 0.5), ore[0], false);
  c.fillStyle = ore[1];
  for (let i = 0; i < 4; i++) {
    const px = x + (iconRandom() - 0.5) * rx * 1.4,
      py = y - rx * 0.3 + (iconRandom() - 0.5) * rx * 0.5;
    c.beginPath();
    c.moveTo(px, py - 0.8);
    c.lineTo(px + 0.5, py);
    c.lineTo(px, py + 0.8);
    c.lineTo(px - 0.5, py);
    c.closePath();
    c.fill();
  }
}

/** Wagonnet chargé de minerai. */
function cart(c, x, y, ore: [string, string]) {
  oreHeap(c, x, y - 3.2, 3, ore);
  fillShapeInMapStyle(c, polyPath(c, [x - 3.6, y - 3.6, x + 3.6, y - 3.6, x + 2.8, y - 0.8, x - 2.8, y - 0.8]), '#7a5a40');
  wline(c, '#4a3a30', 0.45, 0.8, [
    [x - 3.3, y - 2.4, x + 3.3, y - 2.4],
    [x - 1, y - 3.6, x - 1, y - 0.8],
    [x + 1, y - 3.6, x + 1, y - 0.8],
  ]);
  c.fillStyle = '#3d2f26';
  c.beginPath();
  c.arc(x - 1.9, y - 0.4, 0.95, 0, TAU);
  c.arc(x + 1.9, y - 0.4, 0.95, 0, TAU);
  c.fill();
}

/** Rails avec traverses, suivant une courbe quadratique. */
function rails(c, x0, y0, cx, cy, x1, y1) {
  const P = (t) => [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1];
  const sl = [];
  for (let t = 0.05; t < 1; t += 0.12) {
    const [x, y] = P(t);
    sl.push([x - 1.6, y + 0.2, x + 1.6, y - 0.2]);
  }
  wline(c, '#7a5a40', 0.7, 0.9, sl);
  for (const off of [-1.1, 1.1]) {
    c.globalAlpha = 0.9;
    c.strokeStyle = '#5c5f66';
    c.lineWidth = 0.45;
    c.beginPath();
    c.moveTo(x0 + off, y0);
    c.quadraticCurveTo(cx + off, cy, x1 + off, y1);
    c.stroke();
  }
  c.globalAlpha = 1;
}

/** Pioche et pelle posées contre un étai. */
function tools(c, x, y) {
  wline(c, '#6b4e34', 0.8, 1, [
    [x, y, x + 2.6, y - 6.5],
    [x + 2.4, y, x + 3.6, y - 6.6],
  ]);
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(x + 0.6, y - 7.4);
      c.quadraticCurveTo(x + 2.6, y - 8.2, x + 4.8, y - 6);
      c.quadraticCurveTo(x + 2.6, y - 7.2, x + 0.8, y - 6.6);
      c.closePath();
    },
    '#8c8f94',
    false,
  );
  fillShapeInMapStyle(c, ellipsePath(c, x + 2.3, y - 0.2, 0.9, 1.3), '#8c8f94', false);
}

/** Lanterne suspendue. */
function lantern(c, x, y) {
  glow(c, x, y, 4.2, '#ffd27a', 0.5);
  wline(c, '#3d2f26', 0.4, 1, [[x, y - 2, x, y - 1]]);
  fillShapeInMapStyle(c, rectPath(c, x - 0.8, y - 1, 1.6, 2), '#f6d36a', false);
  c.strokeStyle = '#3d2f26';
  c.lineWidth = 0.35;
  c.strokeRect(x - 0.8, y - 1, 1.6, 2);
}

/** Galerie creusée dans une colline : boisage, lanterne, rails, wagonnet. */
function mineAdit(c) {
  const ore = pickSeeded(ORES),
    flip = iconRandom() < 0.5 ? -1 : 1;
  c.save();
  c.scale(flip, 1);
  wgnd(c, 0, 11, 18, 4.2);
  // colline rocheuse
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(-17, 10);
      c.bezierCurveTo(-14, 0, -9, -10, -2, -12.5);
      c.bezierCurveTo(5, -14, 12, -4, 17, 10);
      c.closePath();
    },
    W_ROCK,
  );
  c.globalAlpha = 0.28;
  c.fillStyle = '#4a3e33';
  c.beginPath();
  c.moveTo(-1, -12.8);
  c.bezierCurveTo(6, -13, 12, -4, 17, 10);
  c.lineTo(8, 10);
  c.bezierCurveTo(8, 0, 4, -8, -1, -12.8);
  c.fill();
  c.globalAlpha = 1;
  // strates
  wline(c, '#7d6c5a', 0.45, 0.55, [
    [-13, 1, -7, -1.5],
    [7, -3, 12.5, 0.5],
    [-10, -5, -5, -7.5],
    [9, 4, 14, 6],
  ]);
  // sapins sur la crête
  pine(c, -6, -9.2, 5.5);
  pine(c, -2.4, -11.6, 6.5);
  if (iconRandom() < 0.6) pine(c, 3.5, -11, 5);
  // entrée sombre et boisage
  fillShapeInMapStyle(c, polyPath(c, [-4.2, 10, -3.8, -1.4, 3.8, -1.4, 4.2, 10]), '#1f1813');
  glow(c, 0, 6, 4, '#c98a3a', 0.35);
  fillShapeInMapStyle(c, rectPath(c, -5.6, -1.8, 1.7, 12), W_WOOD);
  fillShapeInMapStyle(c, rectPath(c, 3.9, -1.8, 1.7, 12), W_WOOD);
  fillShapeInMapStyle(c, rectPath(c, -6.6, -3.6, 13.2, 2), lightenOrDarken(W_WOOD, -0.1));
  wline(c, '#5b4128', 0.5, 0.8, [
    [-5.6, 1, -3.9, -1.6],
    [5.6, 1, 3.9, -1.6],
  ]);
  lantern(c, 2.4, 0.6);
  // rails et wagonnet
  rails(c, 0, 10, 4, 12.5, 12, 11.5);
  cart(c, 8.6, 11.4, ore);
  // déblais et outils
  oreHeap(c, -11, 10.4, 4, ore);
  tools(c, -8.6, 10.2);
  c.restore();
}

/** Puits de mine : chevalement en bois avec sa roue, cabane, terril. */
function mineShaft(c) {
  const ore = pickSeeded(ORES),
    flip = iconRandom() < 0.5 ? -1 : 1;
  c.save();
  c.scale(flip, 1);
  wgnd(c, 0, 11, 18, 4.2);
  // terril derrière
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(-17, 9);
      c.quadraticCurveTo(-12, -4, -7, 9);
      c.closePath();
    },
    lightenOrDarken(ore[0], 0.05),
  );
  wline(c, lightenOrDarken(ore[0], -0.35), 0.4, 0.6, [
    [-14, 4, -11.5, 3],
    [-11, 6, -9, 5.5],
  ]);
  // cabane du treuil
  fillShapeInMapStyle(c, rectPath(c, 6, 2.5, 10, 8), '#c9ab80');
  fillShapeInMapStyle(c, polyPath(c, [5, 2.8, 11, -2.8, 17, 2.8]), pickSeeded(['#8a5d3b', '#6d8299', '#9a6a48']));
  fillShapeInMapStyle(c, rectPath(c, 9.6, 5.6, 2.6, 4.9), W_DARK, false);
  fillShapeInMapStyle(c, rectPath(c, 13.2, 4.4, 1.8, 1.8), '#f6d36a', false);
  wline(c, '#7d6648', 0.35, 0.7, [
    [6, 5, 16, 5],
    [6, 7.6, 16, 7.6],
  ]);
  // chevalement (structure en A)
  const L = [
    [-5.4, 10, -0.9, -13],
    [5.4, 10, 0.9, -13],
  ];
  wline(c, lightenOrDarken(W_WOOD, -0.25), 1.6, 1, L);
  wline(c, W_WOOD, 1, 1, L);
  wline(c, W_WOOD, 0.7, 1, [
    [-4.4, 5, 4.4, 5],
    [-3.3, -0.5, 3.3, -0.5],
    [-2.3, -6, 2.3, -6],
    [-4.4, 5, 3.3, -0.5],
    [-3.3, -0.5, 2.3, -6],
  ]);
  // jambe de force vers la cabane
  wline(c, W_WOOD, 0.9, 1, [[1.5, -9, 8, 2.6]]);
  // roue
  c.strokeStyle = '#4a3a30';
  c.lineWidth = 0.9;
  c.beginPath();
  c.arc(0, -13.4, 3, 0, TAU);
  c.stroke();
  c.lineWidth = 0.4;
  c.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    c.moveTo(0, -13.4);
    c.lineTo(Math.cos(a) * 3, -13.4 + Math.sin(a) * 3);
  }
  c.stroke();
  fillShapeInMapStyle(c, circPath(c, 0, -13.4, 0.7), '#8c8f94', false);
  // câbles : vers le puits et vers la cabane
  wline(c, '#3d2f26', 0.35, 0.9, [
    [-3, -13.4, -3, 6.4],
    [2.8, -12.4, 7.5, 3.2],
  ]);
  // margelle du puits
  fillShapeInMapStyle(c, ellipsePath(c, 0, 9, 5.2, 1.9), W_STONE);
  fillShapeInMapStyle(c, ellipsePath(c, 0, 8.8, 3.6, 1.1), '#1f1813', false);
  // cage qui remonte
  fillShapeInMapStyle(c, rectPath(c, -4.2, 4.6, 2.4, 2.2), '#7a5a40', false);
  // wagonnet et tas
  cart(c, -10, 11.6, ore);
  oreHeap(c, 12.5, 11.8, 2.6, ore);
  c.restore();
}

/** Porte naine taillée dans la falaise : runes, statues, cristaux luisants. */
function mineDwarf(c) {
  const ore = pickSeeded(ORES),
    crys = pickSeeded(['#7fd0e0', '#b48ae0', '#e07fa6', '#8ae0a4']);
  wgnd(c, 0, 11, 18, 4.2);
  // falaise
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(-17, 10);
      c.lineTo(-16, -2);
      c.lineTo(-12, -8);
      c.lineTo(-7, -12);
      c.lineTo(-1, -15);
      c.lineTo(5, -13);
      c.lineTo(11, -9.5);
      c.lineTo(15.5, -3);
      c.lineTo(17, 10);
      c.closePath();
    },
    W_ROCKS,
  );
  c.globalAlpha = 0.3;
  c.fillStyle = '#2f2721';
  c.beginPath();
  c.moveTo(5, -13);
  c.lineTo(11, -9.5);
  c.lineTo(15.5, -3);
  c.lineTo(17, 10);
  c.lineTo(10, 10);
  c.closePath();
  c.fill();
  c.globalAlpha = 1;
  wline(c, '#5a4e44', 0.45, 0.6, [
    [-14, -1, -10, -5],
    [9, -6, 13, -2],
    [-6, -10, -2, -12],
  ]);
  // façade taillée
  fillShapeInMapStyle(c, polyPath(c, [-9, 10, -9, -4, 0, -10, 9, -4, 9, 10]), W_STONE);
  wline(c, '#a89a82', 0.45, 0.8, [
    [-9, -4, 9, -4],
    [-9, 1, 9, 1],
  ]);
  // grande porte en arc, à double battant entrouvert
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(-4.4, 10);
      c.lineTo(-4.4, 0);
      c.quadraticCurveTo(0, -6, 4.4, 0);
      c.lineTo(4.4, 10);
      c.closePath();
    },
    '#1f1813',
  );
  glow(c, 0, 5, 5, '#ffb35a', 0.45);
  fillShapeInMapStyle(c, polyPath(c, [-4.4, 10, -4.4, 0.2, -2.2, -2.2, -2.2, 10]), '#7a6a58', false);
  fillShapeInMapStyle(c, polyPath(c, [4.4, 10, 4.4, 0.2, 2.6, -1.8, 2.6, 10]), '#7a6a58', false);
  // runes dorées sur l'arc
  c.strokeStyle = W_GOLD;
  c.lineWidth = 0.45;
  c.beginPath();
  for (let k = 0; k < 5; k++) {
    const a = Math.PI * (1.15 + k * 0.175),
      x = Math.cos(a) * 6,
      y = 0.6 + Math.sin(a) * 6.4;
    c.moveTo(x, y - 0.7);
    c.lineTo(x, y + 0.7);
    c.moveTo(x - 0.5, y - 0.2 + (k % 2) * 0.5);
    c.lineTo(x + 0.5, y + 0.2 - (k % 2) * 0.5);
  }
  c.stroke();
  // statues gardiennes
  for (const s of [-1, 1]) {
    const x = s * 7;
    fillShapeInMapStyle(c, rectPath(c, x - 1.4, 2.4, 2.8, 7.6), W_STONES);
    fillShapeInMapStyle(c, circPath(c, x, 1.2, 1.3), W_STONES, false);
    fillShapeInMapStyle(c, polyPath(c, [x - 1.4, 3.4, x, 7.6, x + 1.4, 3.4]), lightenOrDarken(W_STONES, -0.15), false);
  }
  // cristaux
  const cr = (x, y, h, a) => {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    glow(c, 0, -h * 0.5, h, crys, 0.4);
    fillShapeInMapStyle(c, polyPath(c, [-0.9, 0, -0.9, -h * 0.75, 0, -h, 0.9, -h * 0.75, 0.9, 0]), crys);
    c.globalAlpha = 0.6;
    c.fillStyle = '#ffffff';
    c.fillRect(-0.6, -h * 0.7, 0.35, h * 0.55);
    c.globalAlpha = 1;
    c.restore();
  };
  cr(-12, 9.6, 5, -0.25);
  cr(-10.6, 10.2, 3.4, 0.2);
  cr(12, 9.4, 4.4, 0.3);
  cr(-13, -1.5, 3.2, -0.5);
  cr(13.5, -0.5, 2.8, 0.45);
  oreHeap(c, 11, 11.8, 2.6, ore);
  // chemin dallé devant la porte
  wline(c, '#bfae92', 0.6, 0.8, [
    [-3.4, 11.2, -1, 11.2],
    [0.4, 11.4, 3.2, 11.4],
  ]);
}
