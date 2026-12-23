/**
 * ruin-assets
 * Icônes détaillées des ruines (carte du monde).
 * Trois styles, tirés de la graine de l'objet :
 *  - ruines : forteresse éventrée, sanctuaire antique effondré, abbaye en ruine.
 */
import { TAU } from '../core/constants.js';
import { lightenOrDarken } from '../core/utils/color.util.js';
import { MARBLE, column, cypress, pickSeeded } from './temple-assets.js';
import { W_STONE, W_STONES, circPath, ellipsePath, polyPath, rectPath, scatterPoints, seedIconRandom, fillShapeInMapStyle, wgnd, wline, iconRandom, wtree } from './watercolor.js';

const IVY = '#6f9a5a';

/* ------------------------------------------------------------------ */
/* Éléments communs                                                    */
/* ------------------------------------------------------------------ */

/** Touffes de lierre accrochées à la pierre. */
function ivy(c, x, y, n = 4, spread = 2.2) {
  for (let i = 0; i < n; i++)
    fillShapeInMapStyle(c, circPath(c, x + (iconRandom() - 0.5) * spread * 2, y + (iconRandom() - 0.5) * spread * 2.4, 0.9 + iconRandom() * 0.8), pickSeeded([IVY, '#5f8c52', '#7fa66a']), false);
}

/** Blocs de pierre tombés au sol. */
function rubble(c, x, y, rx, n = 5) {
  for (const [px, py] of scatterPoints(n, rx, rx * 0.3, y, 1.8)) {
    const w = 1.4 + iconRandom() * 1.6,
      h = 1 + iconRandom() * 1;
    fillShapeInMapStyle(c, polyPath(c, [x + px - w / 2, py, x + px - w / 2 + 0.3, py - h, x + px + w / 2, py - h + 0.2, x + px + w / 2, py]), pickSeeded([W_STONE, W_STONES]), false);
  }
}

/** Pan de mur au sommet déchiqueté, de largeur w, avec des rangées de blocs. */
function brokenWall(c, x, y, w, h, col = W_STONE) {
  const pts = [x, y];
  const n = 5;
  for (let i = 0; i <= n; i++) pts.push(x + (w * i) / n, y - h * (0.55 + iconRandom() * 0.45) * (i === 0 || i === n ? 0.85 : 1));
  pts.push(x + w, y);
  fillShapeInMapStyle(c, polyPath(c, pts), col);
  const L = [];
  for (let yy = y - 2; yy > y - h * 0.6; yy -= 2) L.push([x + 0.4, yy, x + w - 0.4, yy]);
  wline(c, lightenOrDarken(col, -0.3), 0.3, 0.6, L);
}

/* ------------------------------------------------------------------ */
/* Ruines                                                              */
/* ------------------------------------------------------------------ */

/** Forteresse éventrée : donjon brisé, murs percés, gravats et lierre. */
function ruinKeep(c) {
  const flip = iconRandom() < 0.5 ? -1 : 1;
  c.save();
  c.scale(flip, 1);
  wgnd(c, 0, 11, 18, 4.2);
  // donjon brisé
  fillShapeInMapStyle(c, polyPath(c, [-6, 10, -6, -12, -4, -14.5, -2.5, -11.5, -0.5, -15.5, 1.5, -9, 3, -10.5, 4.5, -4, 4.5, 10]), W_STONE);
  c.globalAlpha = 0.28;
  c.fillStyle = '#5a4632';
  c.fillRect(1.8, -8, 2.7, 18);
  c.globalAlpha = 1;
  const L = [];
  for (let y = 8; y > -11; y -= 2.4) L.push([-5.6, y, y > -6 ? 4.1 : 1.2, y]);
  wline(c, '#a89a82', 0.3, 0.6, L);
  // fenêtres vides
  for (const [x, y] of [
    [-3.2, -7.5],
    [-3.2, -1],
    [1, 3],
  ])
    fillShapeInMapStyle(
      c,
      () => {
        c.moveTo(x, y + 3);
        c.lineTo(x, y);
        c.quadraticCurveTo(x + 0.9, y - 1.3, x + 1.8, y);
        c.lineTo(x + 1.8, y + 3);
        c.closePath();
      },
      '#2a211b',
      false,
    );
  // brèche dans le mur du donjon
  fillShapeInMapStyle(c, polyPath(c, [4.5, -4, 2.6, -1.5, 3.4, 2, 4.5, 3]), '#4a3e33', false);
  // courtine effondrée à droite, tour basse à gauche
  brokenWall(c, 4.5, 10, 10, 7);
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(9, 10);
      c.lineTo(9, 6.5);
      c.quadraticCurveTo(10.5, 4.6, 12, 6.5);
      c.lineTo(12, 10);
      c.closePath();
    },
    '#2a211b',
    false,
  );
  brokenWall(c, -14, 10, 8, 5.5, lightenOrDarken(W_STONE, -0.05));
  // végétation
  ivy(c, -5, -4, 6, 1.6);
  ivy(c, 6, 5, 4, 1.8);
  ivy(c, -12, 6.5, 3, 1.5);
  if (iconRandom() < 0.7) wtree(c, 0.8, -9.5, 1.6, IVY);
  rubble(c, 8, 11.5, 7, 6);
  rubble(c, -9, 11.2, 5, 4);
  c.restore();
}

/** Sanctuaire antique : colonnes brisées, linteau resté debout, tambours tombés. */
function ruinTemple(c) {
  wgnd(c, 0, 11, 18, 4.2);
  if (iconRandom() < 0.7) cypress(c, 15, 10.5, 12);
  // soubassement
  fillShapeInMapStyle(c, rectPath(c, -14, 8, 27, 2.6), W_STONE);
  fillShapeInMapStyle(c, rectPath(c, -12.5, 6.2, 22, 1.9), W_STONE);
  c.globalAlpha = 0.5;
  c.fillStyle = '#fbf6ea';
  c.fillRect(-14, 8, 27, 0.4);
  c.globalAlpha = 1;
  // colonnes de hauteurs inégales
  const H = [-9, -9, -2.5, 2, -6, -0.5];
  const X = [-12, -8, -4, 0, 4, 8];
  X.forEach((x, i) => {
    const top = H[i] + (iconRandom() - 0.5) * 2;
    column(c, x, top, 6.2, 2.3);
    if (i !== 0 && i !== 1) {
      // sommet cassé
      c.fillStyle = '#e2d9bc';
      c.beginPath();
      c.moveTo(x - 0.6, top - 1);
      c.lineTo(x + 2.9, top - 1);
      c.lineTo(x + 2.9, top + 0.4);
      c.lineTo(x + 1.6, top - 0.3);
      c.lineTo(x + 0.6, top + 0.8);
      c.lineTo(x - 0.6, top + 0.2);
      c.closePath();
      c.fill();
    }
  });
  // linteau encore posé sur les deux premières colonnes
  fillShapeInMapStyle(c, polyPath(c, [-13.2, -12.4, -5, -12.4, -5, -11, -6.4, -10, -13.2, -10]), W_STONE);
  wline(c, '#8a7a62', 0.4, 0.7, [
    [-12, -12, -12, -10.4],
    [-9.8, -12, -9.8, -10.4],
    [-7.6, -12, -7.6, -10.4],
  ]);
  // tambours de colonne au sol
  for (const [x, y, rot] of [
    [11, 11.5, 0.15],
    [-15.5, 11.8, -0.1],
  ]) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    fillShapeInMapStyle(c, rectPath(c, -2.6, -2.2, 5.2, 2.2), MARBLE);
    fillShapeInMapStyle(c, ellipsePath(c, 2.6, -1.1, 0.8, 1.1), lightenOrDarken(MARBLE, -0.15), false);
    c.restore();
  }
  // statue renversée (tête) et fleurs
  fillShapeInMapStyle(c, circPath(c, 6.5, 11.6, 1.2), MARBLE, false);
  ivy(c, -4, 3.5, 3, 1.2);
  ivy(c, 4.4, -1, 3, 1.4);
  c.fillStyle = pickSeeded(['#e7c44a', '#d97a8a', '#f1ece0']);
  for (const [x, y] of scatterPoints(5, 14, 1.2, 10.8, 3)) {
    c.beginPath();
    c.arc(x, y, 0.45, 0, TAU);
    c.fill();
  }
}

/** Abbaye en ruine : pignon gothique à rosace vide, nef sans toit, tombes. */
function ruinAbbey(c) {
  const flip = iconRandom() < 0.5 ? -1 : 1;
  c.save();
  c.scale(flip, 1);
  wgnd(c, 0, 11, 18, 4.2);
  // mur de nef (côté), en arrière-plan
  brokenWall(c, 1, 9, 13, 9, lightenOrDarken(W_STONE, -0.06));
  for (const x of [4, 8.5])
    fillShapeInMapStyle(
      c,
      () => {
        c.moveTo(x, 6);
        c.lineTo(x, 2);
        c.quadraticCurveTo(x + 1.1, 0, x + 2.2, 2);
        c.lineTo(x + 2.2, 6);
        c.closePath();
      },
      '#2a211b',
      false,
    );
  // poutres de charpente effondrées
  wline(c, '#5b4128', 0.9, 1, [
    [2, -7, 9, 1],
    [4, -9, 6, 2.5],
  ]);
  // grand pignon
  fillShapeInMapStyle(c, polyPath(c, [-10, 10, -10, -6, -3, -15, 0.5, -11, 1.5, -6, 1.5, 10]), W_STONE);
  c.globalAlpha = 0.25;
  c.fillStyle = '#5a4632';
  c.fillRect(-1, -8, 2.5, 18);
  c.globalAlpha = 1;
  // contreforts
  fillShapeInMapStyle(c, polyPath(c, [-12, 10, -10, 10, -10, -3, -11, -2]), W_STONES, false);
  // rosace vide
  fillShapeInMapStyle(c, circPath(c, -4.2, -6, 2.8), '#2a211b');
  c.strokeStyle = W_STONE;
  c.lineWidth = 0.5;
  c.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    c.moveTo(-4.2, -6);
    c.lineTo(-4.2 + Math.cos(a) * 2.8, -6 + Math.sin(a) * 2.8);
  }
  c.stroke();
  // portail en arc brisé
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(-6.6, 10);
      c.lineTo(-6.6, 3.5);
      c.quadraticCurveTo(-6.4, 0.4, -4.2, -0.8);
      c.quadraticCurveTo(-2, 0.4, -1.8, 3.5);
      c.lineTo(-1.8, 10);
      c.closePath();
    },
    '#2a211b',
  );
  ivy(c, -9, 1, 6, 1.8);
  ivy(c, 0, -9, 3, 1.4);
  ivy(c, 12, 2, 3, 1.4);
  // tombes et croix
  for (const [x, y] of [
    [-14.5, 11.4],
    [10, 11.8],
    [13.5, 11.2],
  ]) {
    if (iconRandom() < 0.5) fillShapeInMapStyle(c, polyPath(c, [x - 1, y, x - 1, y - 2.4, x, y - 3.1, x + 1, y - 2.4, x + 1, y]), W_STONES, false);
    else
      wline(c, W_STONES, 0.9, 1, [
        [x, y, x, y - 3.6],
        [x - 1.2, y - 2.6, x + 1.2, y - 2.6],
      ]);
  }
  rubble(c, 3, 11.4, 6, 5);
  c.restore();
}

export const RUINS = {
  ruine: {
    n: 'Ruines',
    r: 14,
    d(c, o) {
      seedIconRandom(o);
      const k = iconRandom();
      if (k < 0.4) ruinKeep(c);
      else if (k < 0.7) ruinTemple(c);
      else ruinAbbey(c);
    },
  },
};
