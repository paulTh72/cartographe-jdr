/**
 * sea-assets
 * Icônes marines de la carte du monde : écueils, coraux, épaves, tourbillons,
 * créatures… Chaque icône a ses variations (tirées de la graine de l'objet).
 */
import { TAU } from '../core/constants.js';
import { lightenOrDarken } from '../core/utils/color.util.js';
import { W_RED, W_ROCK, W_ROCKS, W_WOOD, circPath, ellipsePath, polyPath, rectPath, scatterPoints, seedIconRandom, fillShapeInMapStyle, wline, iconRandom, wwater } from './watercolor.js';

/** Écume : petits arcs blancs autour d'un point. */
function foam(c, x, y, rx, n = 3) {
  c.globalAlpha = 0.75;
  c.strokeStyle = '#f4fafc';
  c.lineWidth = 0.7;
  c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (0.15 + (0.7 * i) / Math.max(1, n - 1)) + (iconRandom() - 0.5) * 0.3;
    const px = x + Math.cos(a) * rx * (i % 2 ? -1 : 1),
      py = y + Math.sin(a) * rx * 0.35;
    c.moveTo(px - 2, py);
    c.quadraticCurveTo(px, py - 1.2, px + 2, py);
  }
  c.stroke();
  c.globalAlpha = 1;
}

/** Rocher anguleux posé sur l'eau, de base `b` et de hauteur `h`. */
function rock(c, x, b, hw, h, col = W_ROCK) {
  const j = () => (iconRandom() - 0.5) * hw * 0.35;
  const pts = [x - hw, b, x - hw * 0.6 + j(), b - h * 0.55, x - hw * 0.1 + j(), b - h, x + hw * 0.45 + j(), b - h * 0.7, x + hw, b];
  fillShapeInMapStyle(c, polyPath(c, pts), col);
  // face ombrée
  c.globalAlpha = 0.35;
  c.fillStyle = lightenOrDarken(col, -0.35);
  c.beginPath();
  c.moveTo(pts[4], pts[5]);
  c.lineTo(pts[6], pts[7]);
  c.lineTo(pts[8], pts[9]);
  c.lineTo(x + hw * 0.1, b);
  c.closePath();
  c.fill();
  c.globalAlpha = 1;
}

/** Un tentacule qui sort de l'eau et s'enroule. */
function tentacle(c, x, b, h, dir, col) {
  const w = 2.4;
  c.lineCap = 'round';
  for (const [lw, cl, a] of [
    [w + 1, lightenOrDarken(col, -0.4), 0.8],
    [w, col, 0.95],
    [w * 0.35, lightenOrDarken(col, 0.35), 0.8],
  ] as [number, string, number][]) {
    c.globalAlpha = a;
    c.strokeStyle = cl;
    c.lineWidth = lw;
    c.beginPath();
    c.moveTo(x, b);
    c.bezierCurveTo(x - dir * 3, b - h * 0.5, x + dir * 4, b - h * 0.8, x + dir * 1.5, b - h);
    c.quadraticCurveTo(x - dir * 1.5, b - h - 2.5, x - dir * 1.2, b - h + 1.2);
    c.stroke();
  }
  c.globalAlpha = 1;
}

const ICE = '#f4f9fb',
  ICE_SHADE = '#b7d2df',
  ICE_DEEP = '#8fb8cc';

/** Plaque de glace plate et irrégulière, centrée en (x, y), de demi-largeur s. */
function floe(c, x, y, s) {
  const j = () => (iconRandom() - 0.5) * s * 0.3;
  fillShapeInMapStyle(
    c,
    polyPath(c, [
      x - s + j(), y,
      x - s * 0.5 + j(), y - s * 0.45,
      x + s * 0.6 + j(), y - s * 0.4,
      x + s + j(), y + s * 0.05,
      x + s * 0.4 + j(), y + s * 0.45,
      x - s * 0.6 + j(), y + s * 0.4,
    ]),
    ICE,
    false,
  );
  c.globalAlpha = 0.45;
  c.fillStyle = ICE_DEEP;
  c.fillRect(x - s * 0.6, y + s * 0.38, s * 1.2, 0.8);
  c.globalAlpha = 1;
}

export const SEA_ASSETS = {
  iceberg: {
    n: 'Iceberg',
    r: 11,
    d(c, o) {
      seedIconRandom(o);
      const flip = iconRandom() < 0.5 ? -1 : 1,
        tabular = iconRandom() < 0.4,
        k = 0.85 + iconRandom() * 0.3;
      // masse immergée, devinée sous l'eau
      c.globalAlpha = 0.35;
      c.fillStyle = '#cfe8f0';
      c.beginPath();
      c.ellipse(0, 7.5, 13 * k, 4.2, 0, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
      wwater(c, 0, 6.5, 13 * k, 3);
      c.save();
      c.scale(flip * k, k);
      const j = () => (iconRandom() - 0.5) * 1.6;
      let body: number[], shade: number[];
      if (tabular) {
        // iceberg tabulaire : falaises droites et sommet plat
        body = [-11, 6.5, -10.5 + j(), -1.5, -8.5, -4 + j() * 0.4, 7.5, -4.6 + j() * 0.4, 10 + j() * 0.5, -1.8, 11, 6.5];
        shade = [7.5, body[7], 10, -1.8, 11, 6.5, 5, 6.5, 4.5, -1];
      } else {
        // iceberg en pics
        const p1 = -9 - iconRandom() * 3,
          p2 = -5.5 - iconRandom() * 3;
        body = [-9, 6.5, -7 + j(), 1, -4.5 + j(), -3.5, -1.5, p1, 1.2 + j(), -4.5, 3.6, p2, 6 + j(), -1, 9, 6.5];
        shade = [-1.5, p1, 1.2, -4.5, 3.6, p2, 6, -1, 9, 6.5, 0.5, 6.5];
      }
      fillShapeInMapStyle(c, polyPath(c, body), ICE);
      c.globalAlpha = 0.6;
      c.fillStyle = ICE_SHADE;
      c.beginPath();
      for (let i = 0; i < shade.length; i += 2) i ? c.lineTo(shade[i], shade[i + 1]) : c.moveTo(shade[i], shade[i + 1]);
      c.closePath();
      c.fill();
      c.globalAlpha = 1;
      // fissures bleutées
      if (tabular)
        wline(c, ICE_DEEP, 0.5, 0.7, [
          [-6, -2.5, -5.5, 4],
          [-1, -3, -1.4, 5],
          [3.5, -3.2, 3, 3],
        ]);
      else
        wline(c, ICE_DEEP, 0.5, 0.7, [
          [-1.5, -6, -2.6, 2],
          [-4.6, -2, -5, 4],
        ]);
      c.restore();
      foam(c, 0, 6.8, 11 * k, 3);
      // un ou deux glaçons détachés
      const n = Math.floor(iconRandom() * 3);
      for (let i = 0; i < n; i++) floe(c, (iconRandom() < 0.5 ? -1 : 1) * (10 + iconRandom() * 4), 8 + iconRandom() * 2, 1.4 + iconRandom());
    },
  },
  glacons: {
    n: 'Glaces flottantes',
    r: 12,
    d(c, o) {
      seedIconRandom(o);
      const P = scatterPoints(4 + Math.floor(iconRandom() * 5), 12, 6, 2, 4).sort((a, b) => a[1] - b[1]);
      for (const [x, y] of P) floe(c, x, y, 1.6 + iconRandom() * 2.6);
    },
  },
  phoques: {
    n: 'Phoques sur la glace',
    r: 11,
    d(c, o) {
      seedIconRandom(o);
      wwater(c, 0, 6, 14, 3.4);
      floe(c, 0, 4.5, 11);
      const n = 2 + Math.floor(iconRandom() * 2),
        COLS = ['#7d7a74', '#6a6862', '#8f8a80'];
      for (let i = 0; i < n; i++) {
        const x = -6 + (12 * i) / Math.max(1, n - 1) + (iconRandom() - 0.5) * 2,
          y = 3 + (iconRandom() - 0.5) * 2,
          dir = iconRandom() < 0.5 ? -1 : 1,
          col = COLS[Math.floor(iconRandom() * COLS.length)];
        // nageoires arrière
        fillShapeInMapStyle(c, polyPath(c, [x - dir * 3, y, x - dir * 5, y - 1.2, x - dir * 4.6, y + 0.9]), lightenOrDarken(col, -0.2), false);
        // corps dodu
        fillShapeInMapStyle(c, ellipsePath(c, x, y, 3.4, 1.5), col);
        // tête relevée
        fillShapeInMapStyle(c, circPath(c, x + dir * 3, y - 1.4, 1.25), col, false);
        c.fillStyle = '#2a2622';
        c.beginPath();
        c.arc(x + dir * 3.5, y - 1.7, 0.3, 0, TAU);
        c.fill();
        // ventre clair
        c.globalAlpha = 0.4;
        c.fillStyle = lightenOrDarken(col, 0.5);
        c.beginPath();
        c.ellipse(x, y + 0.7, 2.4, 0.5, 0, 0, TAU);
        c.fill();
        c.globalAlpha = 1;
      }
      foam(c, 0, 7, 11, 3);
    },
  },
  poissons: {
    n: 'Banc de poissons',
    r: 11,
    d(c, o) {
      seedIconRandom(o);
      const dir = iconRandom() < 0.5 ? -1 : 1,
        col = ['#c9d6dc', '#d8c98a', '#a8c4cf'][Math.floor(iconRandom() * 3)];
      // reflet du banc sous la surface
      c.globalAlpha = 0.25;
      c.fillStyle = '#2e5a72';
      c.beginPath();
      c.ellipse(0, 2, 12, 5.5, -0.15 * dir, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
      const P = scatterPoints(9 + Math.floor(iconRandom() * 5), 11, 4.5, 2, 2.6);
      for (const [x, y] of P) {
        const s = 1.4 + iconRandom() * 0.8;
        c.globalAlpha = 0.9;
        c.fillStyle = col;
        c.beginPath();
        c.ellipse(x, y, s, s * 0.42, -0.15 * dir, 0, TAU);
        c.fill();
        // queue
        c.beginPath();
        c.moveTo(x - dir * s * 0.9, y);
        c.lineTo(x - dir * s * 1.6, y - s * 0.45);
        c.lineTo(x - dir * s * 1.6, y + s * 0.45);
        c.closePath();
        c.fill();
        c.globalAlpha = 1;
      }
      // remous en surface
      c.globalAlpha = 0.7;
      c.strokeStyle = '#eef7fa';
      c.lineWidth = 0.6;
      c.beginPath();
      for (const [x, y] of scatterPoints(3, 10, 4, 2, 5)) {
        c.moveTo(x - 1.6, y - 2);
        c.quadraticCurveTo(x, y - 3, x + 1.6, y - 2);
      }
      c.stroke();
      c.globalAlpha = 1;
    },
  },
  varech: {
    n: 'Forêt de varech',
    r: 12,
    d(c, o) {
      seedIconRandom(o);
      // ombre verte sous l'eau
      c.globalAlpha = 0.3;
      c.fillStyle = '#3f6a4a';
      c.beginPath();
      c.ellipse(0, 2, 13, 6.5, 0, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
      const COLS = ['#6b7a3a', '#5a6b34', '#7f7a3c', '#4f6a3e'];
      const P = scatterPoints(6 + Math.floor(iconRandom() * 4), 11, 5, 2, 3).sort((a, b) => a[1] - b[1]);
      c.lineCap = 'round';
      for (const [x, y] of P) {
        const h = 5 + iconRandom() * 5,
          sway = (iconRandom() - 0.5) * 4,
          col = COLS[Math.floor(iconRandom() * COLS.length)];
        c.globalAlpha = 0.85;
        c.strokeStyle = col;
        c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(x, y + 2);
        c.bezierCurveTo(x - 2 + sway, y - h * 0.3, x + 2 + sway, y - h * 0.6, x + sway, y - h);
        c.stroke();
        // flotteurs
        c.fillStyle = lightenOrDarken(col, 0.25);
        c.beginPath();
        c.ellipse(x + sway, y - h, 1, 0.65, 0, 0, TAU);
        c.fill();
        c.globalAlpha = 1;
      }
    },
  },
  fumerolle: {
    n: 'Volcan sous-marin',
    r: 12,
    d(c, o) {
      seedIconRandom(o);
      // eau sombre et chaude au-dessus de la cheminée
      c.globalAlpha = 0.45;
      c.fillStyle = '#2f4f5e';
      c.beginPath();
      c.ellipse(0, 5, 11, 4.2, 0, 0, TAU);
      c.fill();
      c.globalAlpha = 0.35;
      c.fillStyle = '#b8643a';
      c.beginPath();
      c.ellipse(0, 5, 4, 1.6, 0, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
      // bulles
      c.strokeStyle = '#eef7fa';
      c.lineWidth = 0.6;
      for (let i = 0; i < 9; i++) {
        const x = (iconRandom() - 0.5) * 12,
          y = 6 - iconRandom() * 5,
          r = 0.5 + iconRandom() * 1.1;
        c.globalAlpha = 0.85;
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.stroke();
      }
      // panache de vapeur
      c.fillStyle = '#f2f4f2';
      for (let i = 0; i < 5; i++) {
        c.globalAlpha = 0.55 - i * 0.08;
        c.beginPath();
        c.ellipse((iconRandom() - 0.5) * 2 + i * 0.8, 1 - i * 3.2, 2.4 + i * 0.9, 1.6 + i * 0.5, 0, 0, TAU);
        c.fill();
      }
      c.globalAlpha = 1;
      foam(c, 0, 5.5, 8, 3);
    },
  },
  baleine: {
    n: 'Baleine',
    r: 12,
    d(c, o) {
      seedIconRandom(o);
      const flip = iconRandom() < 0.5 ? -1 : 1,
        col = ['#5d7686', '#4f6272', '#6c7f8a'][Math.floor(iconRandom() * 3)];
      wwater(c, 0, 6, 15, 3.6);
      c.save();
      c.scale(flip, 1);
      if (iconRandom() < 0.6) {
        // dos qui affleure et souffle
        fillShapeInMapStyle(
          c,
          () => {
            c.moveTo(-12, 6);
            c.quadraticCurveTo(-6, -2.5, 4, -1);
            c.quadraticCurveTo(10, 0, 12, 6);
            c.closePath();
          },
          col,
        );
        fillShapeInMapStyle(c, polyPath(c, [5, -0.6, 7.4, -3.4, 7.6, 0]), lightenOrDarken(col, -0.25), false);
        c.globalAlpha = 0.5;
        c.strokeStyle = lightenOrDarken(col, 0.45);
        c.lineWidth = 0.8;
        c.beginPath();
        c.moveTo(-9, 3);
        c.quadraticCurveTo(-4, -1, 2, -0.6);
        c.stroke();
        c.globalAlpha = 1;
        // souffle
        c.strokeStyle = '#eef7fa';
        c.lineWidth = 0.9;
        c.lineCap = 'round';
        c.globalAlpha = 0.9;
        c.beginPath();
        c.moveTo(-7, -1);
        c.quadraticCurveTo(-7.5, -6, -10.5, -8.5);
        c.moveTo(-7, -1);
        c.quadraticCurveTo(-6.5, -6, -3.5, -8.5);
        c.moveTo(-7, -1);
        c.lineTo(-7, -9);
        c.stroke();
        c.globalAlpha = 1;
      } else {
        // queue qui plonge
        fillShapeInMapStyle(
          c,
          () => {
            c.moveTo(-1.5, 6);
            c.quadraticCurveTo(-1, 0, 0, -3);
            c.quadraticCurveTo(-4, -5, -9, -10);
            c.quadraticCurveTo(-4, -8.5, 0, -6.5);
            c.quadraticCurveTo(4, -8.5, 9, -10);
            c.quadraticCurveTo(4, -5, 0, -3);
            c.quadraticCurveTo(1, 0, 1.5, 6);
            c.closePath();
          },
          col,
        );
        // gouttes qui tombent de la nageoire
        c.fillStyle = '#eef7fa';
        for (let i = 0; i < 4; i++) {
          c.beginPath();
          c.arc(-7 + i * 4.5 + (iconRandom() - 0.5), -6 + iconRandom() * 5, 0.5, 0, TAU);
          c.fill();
        }
      }
      c.restore();
      foam(c, 0, 6.4, 12, 4);
    },
  },
  brume: {
    n: 'Banc de brume',
    r: 16,
    d(c, o) {
      seedIconRandom(o);
      const P = scatterPoints(6 + Math.floor(iconRandom() * 3), 13, 5, 0, 5);
      // nappes laiteuses superposées
      for (const [a, col] of [
        [0.22, '#ffffff'],
        [0.18, '#e4edf2'],
      ] as [number, string][]) {
        c.globalAlpha = a;
        c.fillStyle = col;
        for (const [x, y] of P) {
          c.beginPath();
          c.ellipse(x, y, 5 + iconRandom() * 4, 2.6 + iconRandom() * 1.8, 0, 0, TAU);
          c.fill();
        }
      }
      // volutes
      c.globalAlpha = 0.75;
      c.strokeStyle = '#f6fafc';
      c.lineWidth = 0.8;
      c.lineCap = 'round';
      c.beginPath();
      for (let i = 0; i < 3; i++) {
        const y = -4 + i * 4,
          x0 = -12 + iconRandom() * 4,
          x1 = 10 - iconRandom() * 4;
        c.moveTo(x0, y);
        c.bezierCurveTo(x0 + 6, y - 2.5, x1 - 6, y + 2.5, x1, y);
        c.quadraticCurveTo(x1 + 2.5, y - 1.6, x1 + 1, y - 3);
      }
      c.stroke();
      c.globalAlpha = 1;
    },
  },
  ecueil: {
    n: 'Rochers, écueils',
    r: 10,
    d(c, o) {
      seedIconRandom(o);
      wwater(c, 0, 6, 13, 3.6);
      const n = 2 + Math.floor(iconRandom() * 3);
      const P = scatterPoints(n, 9, 1.5, 6, 5).sort((a, b) => a[1] - b[1]);
      for (const [x, y] of P) {
        const hw = 3 + iconRandom() * 3;
        rock(c, x, y, hw, hw * (1.5 + iconRandom() * 0.9), iconRandom() < 0.3 ? W_ROCKS : W_ROCK);
        foam(c, x, y + 0.6, hw + 1.5, 2);
      }
    },
  },
  arche: {
    n: 'Arche rocheuse',
    r: 11,
    d(c, o) {
      seedIconRandom(o);
      wwater(c, 0, 7, 14, 3.6);
      const flip = iconRandom() < 0.5 ? -1 : 1;
      c.save();
      c.scale(flip, 1);
      fillShapeInMapStyle(
        c,
        () => {
          c.moveTo(-11, 7);
          c.lineTo(-10, -1);
          c.quadraticCurveTo(-8, -9, -1, -9.5);
          c.quadraticCurveTo(7, -9, 9, -3);
          c.lineTo(10.5, 7);
          c.lineTo(5.5, 7);
          c.quadraticCurveTo(4.5, -2.5, 0, -2.8);
          c.quadraticCurveTo(-4.5, -2.5, -5.5, 7);
          c.closePath();
        },
        W_ROCK,
      );
      c.globalAlpha = 0.3;
      c.fillStyle = lightenOrDarken(W_ROCK, -0.4);
      c.beginPath();
      c.moveTo(5.5, 7);
      c.quadraticCurveTo(4.5, -2.5, 0, -2.8);
      c.lineTo(1, -5);
      c.quadraticCurveTo(8, -5, 10.5, 7);
      c.closePath();
      c.fill();
      c.globalAlpha = 1;
      wline(c, 'rgba(70,55,40,.5)', 0.5, 1, [
        [-8, -3, -6, -1],
        [6, -6, 8, -4],
      ]);
      c.restore();
      foam(c, 0, 7.4, 11, 3);
    },
  },
  corail: {
    n: 'Récif de corail',
    r: 11,
    d(c, o) {
      seedIconRandom(o);
      // lagon turquoise
      c.globalAlpha = 0.45;
      c.fillStyle = '#8fd0cc';
      c.beginPath();
      c.ellipse(0, 3, 15, 7, 0, 0, TAU);
      c.fill();
      c.globalAlpha = 0.6;
      c.strokeStyle = '#eef8f6';
      c.lineWidth = 0.7;
      c.setLineDash([2, 2]);
      c.beginPath();
      c.ellipse(0, 3, 15, 7, 0, 0, TAU);
      c.stroke();
      c.setLineDash([]);
      c.globalAlpha = 1;
      const COLS = ['#e8846e', '#f0a65c', '#d96a8a', '#e9c35a', '#c9756a'];
      const P = scatterPoints(5 + Math.floor(iconRandom() * 3), 10, 3.5, 3, 4).sort((a, b) => a[1] - b[1]);
      for (const [x, y] of P) {
        const col = COLS[Math.floor(iconRandom() * COLS.length)];
        if (iconRandom() < 0.55) {
          // corail branchu
          const h = 4 + iconRandom() * 3;
          c.lineCap = 'round';
          for (const [lw, cl] of [
            [2, lightenOrDarken(col, -0.35)],
            [1.3, col],
          ] as [number, string][]) {
            c.strokeStyle = cl;
            c.lineWidth = lw;
            c.beginPath();
            c.moveTo(x, y);
            c.lineTo(x, y - h);
            c.moveTo(x, y - h * 0.4);
            c.quadraticCurveTo(x - 2.5, y - h * 0.6, x - 2.6, y - h * 0.95);
            c.moveTo(x, y - h * 0.55);
            c.quadraticCurveTo(x + 2.5, y - h * 0.75, x + 2.4, y - h * 1.1);
            c.stroke();
          }
        } else {
          // corail rond (cerveau)
          fillShapeInMapStyle(c, ellipsePath(c, x, y - 1.6, 2.6, 1.9), col);
          wline(c, lightenOrDarken(col, -0.4), 0.4, 0.7, [
            [x - 1.6, y - 1.8, x + 1.4, y - 1.4],
            [x - 1.2, y - 0.9, x + 1.6, y - 2.4],
          ]);
        }
      }
    },
  },
  epave: {
    n: 'Épave',
    r: 12,
    d(c, o) {
      seedIconRandom(o);
      wwater(c, 0, 7, 15, 3.8);
      const flip = iconRandom() < 0.5 ? -1 : 1,
        tilt = 0.25 + iconRandom() * 0.2;
      c.save();
      c.scale(flip, 1);
      c.translate(0, 6);
      c.rotate(-tilt);
      // coque à moitié engloutie
      fillShapeInMapStyle(c, polyPath(c, [-12, -1, 9, -1, 6, 3.5, -9, 3.5]), lightenOrDarken(W_WOOD, -0.1));
      wline(c, '#4a3a30', 0.5, 0.7, [
        [-10, 1, 7, 1],
        [-4, -1, -4.5, 3.5],
        [2, -1, 1.6, 3.5],
      ]);
      // mât brisé
      wline(c, '#4a3a30', 1.1, 1, [[-2, -1, -1, -11]]);
      wline(c, '#4a3a30', 0.8, 1, [[-1, -11, 3, -13]]);
      // voile déchirée
      fillShapeInMapStyle(
        c,
        () => {
          c.moveTo(-0.6, -10);
          c.quadraticCurveTo(5, -7, 2.5, -3.5);
          c.lineTo(1, -5.5);
          c.lineTo(0.2, -3.2);
          c.closePath();
        },
        '#e6dcc4',
      );
      c.restore();
      // eau qui recouvre la poupe
      c.globalAlpha = 0.55;
      c.fillStyle = '#7fb0c8';
      c.beginPath();
      c.ellipse(flip * 8, 7.5, 7, 2.6, 0, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
      foam(c, flip * 6, 7, 5, 2);
      // débris flottants
      for (const [x, y] of scatterPoints(2, 12, 1, 9, 6)) fillShapeInMapStyle(c, polyPath(c, [x - 1.6, y, x + 1.6, y - 0.4, x + 1.4, y + 0.6, x - 1.4, y + 0.9]), W_WOOD, false);
    },
  },
  tourbillon: {
    n: 'Tourbillon',
    r: 12,
    d(c, o) {
      seedIconRandom(o);
      const dir = iconRandom() < 0.5 ? -1 : 1;
      c.globalAlpha = 0.5;
      c.fillStyle = '#3f6f88';
      c.beginPath();
      c.ellipse(0, 2, 14, 8, 0, 0, TAU);
      c.fill();
      c.globalAlpha = 0.85;
      c.fillStyle = '#24465a';
      c.beginPath();
      c.ellipse(0, 2, 2.6, 1.6, 0, 0, TAU);
      c.fill();
      // spirales
      c.lineCap = 'round';
      for (const [col, lw, off] of [
        ['#9cc7d8', 1.4, 0],
        ['#eef7fa', 0.7, 0.9],
      ] as [string, number, number][]) {
        c.globalAlpha = 0.9;
        c.strokeStyle = col;
        c.lineWidth = lw;
        for (let arm = 0; arm < 3; arm++) {
          c.beginPath();
          for (let i = 0; i <= 26; i++) {
            const t = i / 26,
              a = dir * (t * 5.2 + arm * (TAU / 3) + off * 0.25),
              r = 2.4 + t * 11;
            const x = Math.cos(a) * r,
              y = 2 + Math.sin(a) * r * 0.55;
            i ? c.lineTo(x, y) : c.moveTo(x, y);
          }
          c.stroke();
        }
      }
      c.globalAlpha = 1;
    },
  },
  serpent: {
    n: 'Serpent de mer',
    r: 14,
    d(c, o) {
      seedIconRandom(o);
      wwater(c, 0, 6, 18, 4);
      const flip = iconRandom() < 0.5 ? -1 : 1,
        col = ['#4f8a6c', '#5a7f95', '#7a6a9a'][Math.floor(iconRandom() * 3)];
      c.save();
      c.scale(flip, 1);
      // anneaux qui émergent (arcs épais)
      for (const [x, h] of [
        [-10, 4],
        [-3, 5.5],
      ]) {
        c.lineCap = 'round';
        for (const [lw, cl] of [
          [3.4, lightenOrDarken(col, -0.45)],
          [2.5, col],
          [0.8, lightenOrDarken(col, 0.4)],
        ] as [number, string][]) {
          c.strokeStyle = cl;
          c.lineWidth = lw;
          c.beginPath();
          c.moveTo(x - 3, 6.2);
          c.quadraticCurveTo(x, 6 - h * 1.7, x + 3, 6.2);
          c.stroke();
        }
        // nageoire dorsale
        fillShapeInMapStyle(c, polyPath(c, [x - 1.4, 6 - h * 0.8, x - 0.2, 6 - h * 0.8 - 3, x + 1.2, 6 - h * 0.8]), lightenOrDarken(col, -0.25), false);
      }
      // cou et tête
      fillShapeInMapStyle(
        c,
        () => {
          c.moveTo(3, 6);
          c.quadraticCurveTo(4, -4, 9, -7);
          c.quadraticCurveTo(13.5, -8, 14, -5.5);
          c.quadraticCurveTo(11, -5, 9.5, -3.6);
          c.quadraticCurveTo(7, -1, 7, 6);
          c.closePath();
        },
        col,
      );
      fillShapeInMapStyle(c, polyPath(c, [7.5, -7, 6.5, -11, 9.5, -7.6]), lightenOrDarken(col, -0.2), false);
      fillShapeInMapStyle(c, circPath(c, 10.6, -6.4, 0.7), '#f2d36b', false);
      // ventre clair
      c.globalAlpha = 0.5;
      c.strokeStyle = lightenOrDarken(col, 0.45);
      c.lineWidth = 0.9;
      c.beginPath();
      c.moveTo(6.4, 5);
      c.quadraticCurveTo(6.6, -1, 9, -3.6);
      c.stroke();
      c.globalAlpha = 1;
      c.restore();
      foam(c, 0, 6.4, 13, 4);
    },
  },
  tentacules: {
    n: 'Créature des abysses',
    r: 13,
    d(c, o) {
      seedIconRandom(o);
      wwater(c, 0, 7, 16, 4);
      const col = ['#a0525a', '#8a5a8f', '#b0664a'][Math.floor(iconRandom() * 3)];
      // ombre sous l'eau
      c.globalAlpha = 0.3;
      c.fillStyle = lightenOrDarken(col, -0.4);
      c.beginPath();
      c.ellipse(0, 8, 10, 2.6, 0, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
      const n = 3 + Math.floor(iconRandom() * 2);
      for (let i = 0; i < n; i++) {
        const x = -9 + (18 * i) / (n - 1) + (iconRandom() - 0.5) * 2;
        tentacle(c, x, 7, 7 + iconRandom() * 7, i % 2 ? 1 : -1, col);
      }
      foam(c, 0, 7.5, 12, 4);
    },
  },
  // plus proposé dans les outils : gardé pour les cartes déjà enregistrées qui en ont un
  ilot: {
    n: 'Îlot',
    r: 10,
    d(c, o) {
      seedIconRandom(o);
      wwater(c, 0, 6, 14, 4);
      fillShapeInMapStyle(c, ellipsePath(c, 0, 5, 9, 3), '#e4d3a0');
      const kind = iconRandom();
      if (kind < 0.6) {
        // palmier(s)
        const n = 1 + Math.floor(iconRandom() * 2);
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) / 2) * 6,
            lean = (iconRandom() - 0.5) * 4;
          c.lineCap = 'round';
          c.strokeStyle = '#7a5835';
          c.lineWidth = 1.2;
          c.beginPath();
          c.moveTo(x, 5);
          c.quadraticCurveTo(x + lean * 0.3, -1, x + lean, -6);
          c.stroke();
          for (let k = 0; k < 5; k++) {
            const a = -Math.PI / 2 + ((k - 2) * Math.PI) / 3.2;
            const tx = x + lean + Math.cos(a) * 5.5,
              ty = -6 + Math.sin(a) * 3 + 1.6;
            fillShapeInMapStyle(
              c,
              () => {
                c.moveTo(x + lean, -6);
                c.quadraticCurveTo((x + lean + tx) / 2, ty - 2.2, tx, ty);
                c.quadraticCurveTo((x + lean + tx) / 2, ty - 0.6, x + lean, -6);
              },
              '#6f9a5c',
              false,
            );
          }
        }
      } else {
        // rocher et touffe d'herbe
        rock(c, -1, 4.5, 5, 6);
        fillShapeInMapStyle(c, ellipsePath(c, 3.5, 3.6, 2.6, 1.4), '#8aaa6c', false);
      }
      foam(c, 0, 6.5, 9, 3);
    },
  },
  bouee: {
    n: 'Balise, bouée',
    r: 8,
    d(c, o) {
      seedIconRandom(o);
      wwater(c, 0, 6, 8, 2.6);
      const col = iconRandom() < 0.5 ? W_RED : '#3f8a5a';
      fillShapeInMapStyle(c, polyPath(c, [-3, 6, -1.6, -3, 1.6, -3, 3, 6]), col);
      fillShapeInMapStyle(c, rectPath(c, -2.4, 0.5, 4.8, 1.6), '#f3ead6', false);
      wline(c, '#4a3a30', 0.8, 1, [[0, -3, 0, -7]]);
      fillShapeInMapStyle(c, circPath(c, 0, -7.6, 1.4), '#f6d36a');
    },
  },
};
