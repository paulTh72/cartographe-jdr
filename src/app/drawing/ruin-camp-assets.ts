/**
 * ruin-camp-assets
 * Icônes détaillées des ruines et des campements (carte du monde).
 * Trois styles chacun, tirés de la graine de l'objet :
 *  - ruines : forteresse éventrée, sanctuaire antique effondré, abbaye en ruine ;
 *  - campement : camp militaire, caravane de voyageurs, camp de chasseurs.
 */
import { TAU } from '../core/constants.js';
import { lightenOrDarken } from '../core/utils/color.util.js';
import { MARBLE, column, cypress, flame, glow, pickSeeded } from './landmark-assets.js';
import { W_BANNERS, W_DARK, W_GOLD, W_RED, W_STONE, W_STONES, W_WOOD, circPath, ellipsePath, polyPath, rectPath, scatterPoints, seedIconRandom, wbanner, fillShapeInMapStyle, wgnd, wline, iconRandom, wtree } from './watercolor.js';

const IVY = '#6f9a5a';
const CANVAS = ['#efe2c4', '#e6d3a8', '#d9c9a4'];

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

/** Feu de camp : bûches, flammes et fumée. */
function campfire(c, x, y, smoke = true) {
  if (smoke) {
    c.globalAlpha = 0.28;
    c.fillStyle = '#b9b3aa';
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.arc(x + Math.sin(i * 1.3) * 1.5 + i * 0.8, y - 5 - i * 3, 1.2 + i * 0.55, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
  }
  for (const a of [-0.5, 0.5]) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    fillShapeInMapStyle(c, rectPath(c, -2.6, -0.5, 5.2, 1), '#6b4e34', false);
    c.restore();
  }
  for (const [px, py] of scatterPoints(5, 3.2, 1.1, y + 0.4, 1.4)) fillShapeInMapStyle(c, circPath(c, x + px, py, 0.55), '#8c8f94', false);
  flame(c, x, y, 3.6);
}

/** Tente à deux pans vue de trois quarts. */
function ridgeTent(c, x, y, w, h, col) {
  const d = w * 0.55;
  fillShapeInMapStyle(c, polyPath(c, [x - w / 2, y, x, y - h, x + d, y - h - 1.4, x + d + w / 2, y - 1.4]), lightenOrDarken(col, -0.12));
  fillShapeInMapStyle(c, polyPath(c, [x - w / 2, y, x, y - h, x + w / 2, y]), col);
  fillShapeInMapStyle(c, polyPath(c, [x - w * 0.16, y, x, y - h * 0.6, x + w * 0.16, y]), '#3d2f26', false);
  wline(c, '#5b4128', 0.6, 1, [[x, y - h, x, y - h - 1.4]]);
}

/** Tente conique (pavillon) avec fanion. */
function coneTent(c, x, y, r, h, col, band?) {
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(x - r, y);
      c.lineTo(x, y - h);
      c.lineTo(x + r, y);
      c.quadraticCurveTo(x, y + r * 0.3, x - r, y);
    },
    col,
  );
  c.globalAlpha = 0.25;
  c.fillStyle = '#5a4632';
  c.beginPath();
  c.moveTo(x, y - h);
  c.lineTo(x + r, y);
  c.quadraticCurveTo(x + r * 0.5, y + r * 0.22, x + r * 0.15, y + r * 0.25);
  c.closePath();
  c.fill();
  c.globalAlpha = 1;
  if (band) {
    c.strokeStyle = band;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x - r * 0.62, y - h * 0.38);
    c.quadraticCurveTo(x, y - h * 0.3, x + r * 0.62, y - h * 0.38);
    c.stroke();
  }
  fillShapeInMapStyle(c, polyPath(c, [x - r * 0.22, y + 0.2, x, y - h * 0.45, x + r * 0.22, y + 0.2]), '#3d2f26', false);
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

/* ------------------------------------------------------------------ */
/* Campements                                                          */
/* ------------------------------------------------------------------ */

/** Camp militaire : pavillons, tentes, palissade, bannières, râtelier d'armes. */
function campMilitary(c) {
  const col = pickSeeded(W_BANNERS);
  wgnd(c, 0, 11, 18, 4.4);
  // palissade en arrière
  for (let x = -15; x <= 15; x += 2) {
    const y = 4 - Math.cos((x / 15) * 1.4) * 2.2;
    fillShapeInMapStyle(c, polyPath(c, [x - 0.7, y + 2, x - 0.7, y - 0.6, x, y - 1.6, x + 0.7, y - 0.6, x + 0.7, y + 2]), lightenOrDarken(W_WOOD, 0.1), false);
  }
  // grand pavillon du commandant
  coneTent(c, 0, 6, 6, 13, '#f1e6cf', col);
  wbanner(c, 0, -10.5, col);
  // tentes
  ridgeTent(c, -12, 9.4, 8, 6.4, pickSeeded(CANVAS));
  ridgeTent(c, 7.4, 10.4, 7.4, 6, pickSeeded(CANVAS));
  coneTent(c, -6.5, 11.5, 3.4, 7, pickSeeded(CANVAS));
  // râtelier de lances et bouclier
  wline(c, '#6b4e34', 0.6, 1, [
    [12.5, 12, 13.6, 3.6],
    [14, 12, 14.6, 3.6],
    [15.4, 12, 15.6, 3.6],
  ]);
  wline(c, '#8c8f94', 0.7, 1, [
    [13.6, 3.6, 13.8, 2.4],
    [14.6, 3.6, 14.7, 2.4],
    [15.6, 3.6, 15.6, 2.4],
  ]);
  fillShapeInMapStyle(c, ellipsePath(c, 12.2, 10.6, 1.6, 2), col, false);
  campfire(c, 3.5, 12.2);
}

/** Caravane de voyageurs : roulotte bâchée, tente ronde, marmite sur le feu. */
function campCaravan(c) {
  const cover = pickSeeded(['#efe2c4', '#e8cfa0', '#d8b6a0']),
    wood = pickSeeded([W_WOOD, '#8a5d3b', '#7a6a50']);
  const flip = iconRandom() < 0.5 ? -1 : 1;
  c.save();
  c.scale(flip, 1);
  wgnd(c, 0, 11, 18, 4.4);
  if (iconRandom() < 0.7) wtree(c, -14, 7, 3, '#6f9a5a');
  // tente ronde (yourte) à motifs
  const tc = pickSeeded(['#e6d3a8', '#d9c09a', '#e9dcc0']);
  fillShapeInMapStyle(c, rectPath(c, -12, 1, 11, 7.6), tc);
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(-12.6, 1.2);
      c.quadraticCurveTo(-6.5, -7, -0.4, 1.2);
      c.closePath();
    },
    lightenOrDarken(tc, -0.1),
  );
  c.strokeStyle = pickSeeded([W_RED, '#3d6c9c', '#4f7d4a']);
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(-12, 3.4);
  c.lineTo(-1, 3.4);
  c.stroke();
  c.fillStyle = W_GOLD;
  for (let x = -11; x < -1; x += 2) {
    c.beginPath();
    c.moveTo(x, 3.4);
    c.lineTo(x + 0.6, 2.6);
    c.lineTo(x + 1.2, 3.4);
    c.lineTo(x + 0.6, 4.2);
    c.closePath();
    c.fill();
  }
  fillShapeInMapStyle(c, rectPath(c, -7.6, 4.4, 2.6, 4.2), W_DARK, false);
  // roulotte bâchée
  fillShapeInMapStyle(c, rectPath(c, 1, 2, 12, 4.4), wood);
  wline(c, lightenOrDarken(wood, -0.3), 0.35, 0.8, [
    [1, 4.2, 13, 4.2],
    [5, 2, 5, 6.4],
    [9, 2, 9, 6.4],
  ]);
  fillShapeInMapStyle(
    c,
    () => {
      c.moveTo(1, 2);
      c.bezierCurveTo(1, -6, 13, -6, 13, 2);
      c.closePath();
    },
    cover,
  );
  wline(c, lightenOrDarken(cover, -0.3), 0.4, 0.7, [
    [4, -2.6, 4, 2],
    [7, -3.6, 7, 2],
    [10, -2.6, 10, 2],
  ]);
  for (const x of [3.6, 10.6]) {
    c.strokeStyle = '#3d2f26';
    c.lineWidth = 0.7;
    c.beginPath();
    c.arc(x, 7.6, 2, 0, TAU);
    c.stroke();
    c.lineWidth = 0.35;
    c.beginPath();
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 4;
      c.moveTo(x - Math.cos(a) * 2, 7.6 - Math.sin(a) * 2);
      c.lineTo(x + Math.cos(a) * 2, 7.6 + Math.sin(a) * 2);
    }
    c.stroke();
  }
  wline(c, '#5b4128', 0.7, 1, [[13, 5.6, 17, 7.6]]);
  // feu, trépied et marmite
  campfire(c, -3, 12, true);
  wline(c, '#3d2f26', 0.5, 1, [
    [-6, 12.6, -3, 6.4],
    [0, 12.6, -3, 6.4],
  ]);
  wline(c, '#3d2f26', 0.3, 1, [[-3, 6.4, -3, 8]]);
  fillShapeInMapStyle(c, ellipsePath(c, -3, 8.9, 1.7, 1.1), '#3d3a38', false);
  // tonneau et caisse
  fillShapeInMapStyle(c, ellipsePath(c, 14.6, 10.6, 1.5, 2), '#8a6a48', false);
  wline(c, '#4a3a30', 0.35, 1, [
    [13.2, 9.8, 16, 9.8],
    [13.2, 11.4, 16, 11.4],
  ]);
  fillShapeInMapStyle(c, rectPath(c, 10, 9.8, 2.8, 2.4), '#a37b4b', false);
  c.restore();
}

/** Camp de chasseurs : tipis de peaux, séchoir à peaux, totem, broche au feu. */
function campHunters(c) {
  const hide = pickSeeded(['#d9b98a', '#cfae80', '#e0c79e']);
  wgnd(c, 0, 11, 18, 4.4);
  if (iconRandom() < 0.8) {
    wtree(c, 15, 6, 2.8, '#5f8c52');
    wtree(c, -15.5, 5.5, 2.6, '#6f9a5a');
  }
  // tipis
  const tipi = (x, y, r, h, band) => {
    wline(c, '#5b4128', 0.6, 1, [
      [x, y - h, x - 1.4, y - h - 2.4],
      [x, y - h, x + 1.2, y - h - 2.6],
      [x, y - h, x, y - h - 2.8],
    ]);
    coneTent(c, x, y, r, h, hide, band);
    c.fillStyle = band;
    for (let k = -1; k <= 1; k++) {
      c.beginPath();
      c.arc(x + k * r * 0.35, y - h * 0.62, 0.45, 0, TAU);
      c.fill();
    }
  };
  tipi(-6, 6, 5.4, 14, pickSeeded([W_RED, '#3d6c9c', '#2f2721']));
  tipi(5.5, 8, 4.4, 11, pickSeeded([W_RED, '#4f7d4a', '#7b4a8a']));
  // séchoir à peaux
  wline(c, '#6b4e34', 0.6, 1, [
    [-15, 11, -15, 2],
    [-10.5, 11, -10.5, 2],
    [-15.6, 2.6, -10, 2.6],
  ]);
  fillShapeInMapStyle(c, polyPath(c, [-14.6, 2.8, -11, 2.8, -10.8, 6, -12.8, 7.4, -14.8, 6]), lightenOrDarken(hide, -0.15));
  wline(c, '#6b4e34', 0.3, 0.8, [[-12.8, 3, -12.8, 7.2]]);
  // totem
  const tx = 12.5;
  fillShapeInMapStyle(c, rectPath(c, tx - 1.2, -6, 2.4, 17), '#8a6a48');
  for (const [y, col] of [
    [-5.4, W_RED],
    [-1, '#3d6c9c'],
    [3.4, W_GOLD],
  ] as [number, string][]) {
    fillShapeInMapStyle(c, rectPath(c, tx - 1.4, y, 2.8, 3.4), col, false);
    c.fillStyle = '#2f2721';
    c.fillRect(tx - 0.8, y + 0.9, 0.5, 0.5);
    c.fillRect(tx + 0.3, y + 0.9, 0.5, 0.5);
    c.fillRect(tx - 0.5, y + 2.2, 1, 0.35);
  }
  fillShapeInMapStyle(c, polyPath(c, [tx - 3.6, -5.6, tx, -6.4, tx + 3.6, -5.6, tx, -4.8]), '#5b4128', false);
  // feu avec broche
  campfire(c, -1, 12.2);
  wline(c, '#3d2f26', 0.5, 1, [
    [-4.4, 12.6, -4, 8.6],
    [2.4, 12.6, 2, 8.6],
    [-4.6, 8.8, 2.6, 8.8],
  ]);
  fillShapeInMapStyle(c, ellipsePath(c, -1, 8.9, 1.6, 0.9), '#9a5a3a', false);
  glow(c, -1, 10, 6, '#ffd27a', 0.25);
}

export const RUINS_CAMPS = {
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
  camp: {
    n: 'Campement',
    r: 14,
    d(c, o) {
      seedIconRandom(o);
      const k = iconRandom();
      if (k < 0.4) campMilitary(c);
      else if (k < 0.7) campCaravan(c);
      else campHunters(c);
    },
  },
};
