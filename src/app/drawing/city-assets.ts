/**
 * city-assets
 * Bâtiments vus du dessus pour les plans de ville.
 */
import { INK, TAU } from '../core/constants.js';
import { lightenOrDarken } from '../core/utils/color.util.js';
import { circlePath, fillStroke, polygonPath, roofOf } from './primitives.js';
import { W_INK, W_GOLD, circPath, polyPath, rectPath, fillShapeInMapStyle, wline, iconRandom } from './watercolor.js';
import { SHOPS } from './shop-assets.js';
import { drawGate, drawRoundTower } from './city-walls/wall-towers.js';
import { drawPalisadeGate, drawWatchtower } from './city-walls/palisade-towers.js';

function shadowRect(c, w, h) {
  c.globalAlpha = 0.24;
  c.fillStyle = '#2a1f16';
  c.fillRect(-w / 2 + 2.5, -h / 2 + 2.5, w, h);
  c.globalAlpha = 1;
}

function gable(c, w, h, col) {
  shadowRect(c, w, h);
  fillShapeInMapStyle(c, rectPath(c, -w / 2, -h / 2, w, h / 2), lightenOrDarken(col, 0.12), false);
  fillShapeInMapStyle(c, rectPath(c, -w / 2, 0, w, h / 2), lightenOrDarken(col, -0.16), false);
  const tl = [];
  for (let y = 2.5; y < h / 2 - 0.5; y += 2.5) {
    tl.push([-w / 2, -y, w / 2, -y], [-w / 2, y, w / 2, y]);
  }
  wline(c, lightenOrDarken(col, -0.45), 0.4, 0.35, tl);
  c.strokeStyle = W_INK;
  c.lineWidth = 0.7;
  c.strokeRect(-w / 2, -h / 2, w, h);
  c.beginPath();
  c.moveTo(-w / 2, 0);
  c.lineTo(w / 2, 0);
  c.stroke();
}

function hip(c, w, h, col) {
  shadowRect(c, w, h);
  const r = Math.max(0, (w - h) / 2),
    W = w / 2,
    H = h / 2;
  fillShapeInMapStyle(c, polyPath(c, [-W, -H, W, -H, r, 0, -r, 0]), lightenOrDarken(col, 0.14), false);
  fillShapeInMapStyle(c, polyPath(c, [-W, H, W, H, r, 0, -r, 0]), lightenOrDarken(col, -0.19), false);
  fillShapeInMapStyle(c, polyPath(c, [-W, -H, -r, 0, -W, H]), lightenOrDarken(col, -0.02), false);
  fillShapeInMapStyle(c, polyPath(c, [W, -H, r, 0, W, H]), lightenOrDarken(col, -0.09), false);
  c.strokeStyle = W_INK;
  c.lineWidth = 0.7;
  c.strokeRect(-W, -H, w, h);
  c.beginPath();
  c.moveTo(-W, -H);
  c.lineTo(-r, 0);
  c.lineTo(-W, H);
  c.moveTo(W, -H);
  c.lineTo(r, 0);
  c.lineTo(W, H);
  c.moveTo(-r, 0);
  c.lineTo(r, 0);
  c.lineWidth = 0.5;
  c.stroke();
}

function cone(c, x, y, R, col) {
  c.globalAlpha = 0.24;
  c.fillStyle = '#2a1f16';
  c.beginPath();
  c.arc(x + 2.5, y + 2.5, R, 0, TAU);
  c.fill();
  c.globalAlpha = 1;
  fillShapeInMapStyle(c, circPath(c, x, y, R), col);
  c.globalAlpha = 0.25;
  c.fillStyle = '#1d140e';
  c.beginPath();
  c.moveTo(x, y);
  c.arc(x, y, R, -0.3, Math.PI * 0.7);
  c.closePath();
  c.fill();
  c.globalAlpha = 1;
  const s = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    s.push([x, y, x + Math.cos(a) * R, y + Math.sin(a) * R]);
  }
  wline(c, '#2b231e', 0.45, 0.35, s);
  fillShapeInMapStyle(c, circPath(c, x, y, 1), W_GOLD, false);
}

function chimney(c, x, y) {
  fillShapeInMapStyle(c, rectPath(c, x - 1.6, y - 1.6, 3.2, 3.2), '#8a8070');
  c.fillStyle = '#2b231e';
  c.fillRect(x - 0.7, y - 0.7, 1.4, 1.4);
}

export const CITY_ASSETS = {
  maison: {
    n: 'Maison',
    r: 12,
    d(c, o) {
      const col = roofOf(o),
        v = o.v || 0;
      if (v < 0.35) gable(c, 22, 16, col);
      else if (v < 0.7) hip(c, 22, 16, col);
      else {
        c.save();
        c.translate(-6, 5);
        c.rotate(Math.PI / 2);
        gable(c, 12, 10, col);
        c.restore();
        gable(c, 22, 14, col);
      }
      if (iconRandom() < 0.6) chimney(c, 4 + iconRandom() * 4, -4);
      if (iconRandom() < 0.25) {
        fillShapeInMapStyle(c, rectPath(c, -3, 4.5, 4, 3), lightenOrDarken(col, -0.1), false);
      }
    },
  },
  maisonL: {
    n: 'Maison longue',
    r: 16,
    d(c, o) {
      const col = roofOf(o);
      gable(c, 34, 14, col);
      if (iconRandom() < 0.7) chimney(c, -10 + iconRandom() * 20, -3.5);
      if (iconRandom() < 0.5) {
        fillShapeInMapStyle(c, rectPath(c, -2, 3, 5, 3.5), lightenOrDarken(col, -0.08), false);
        fillShapeInMapStyle(c, rectPath(c, 8, 3, 5, 3.5), lightenOrDarken(col, -0.08), false);
      }
    },
  },
  demeure: {
    n: 'Demeure',
    r: 22,
    d(c, o) {
      const col = (o.v || 0) < 0.5 ? '#58646e' : '#7b4a3c';
      c.save();
      c.translate(-13, 7);
      c.rotate(Math.PI / 2);
      gable(c, 24, 14, col);
      c.restore();
      c.save();
      c.translate(0, -5);
      gable(c, 42, 16, col);
      c.restore();
    },
  },
  grange: {
    n: 'Grange',
    r: 20,
    d(c) {
      gable(c, 40, 22, '#c9a85e');
    },
  },
  taverne: {
    n: 'Taverne',
    r: 15,
    d(c, o) {
      gable(c, 30, 20, roofOf(o));
      circlePath(c, 0, 13, 3.2);
      fillStroke(c, '#d9a441', INK, 0.8);
    },
  },
  forge: {
    n: 'Forge',
    r: 13,
    d(c) {
      hip(c, 24, 18, '#636d74');
      c.fillStyle = '#3b3633';
      c.fillRect(4, -7, 5, 5);
      c.strokeStyle = INK;
      c.lineWidth = 0.6;
      c.strokeRect(4, -7, 5, 5);
      c.fillStyle = 'rgba(215,215,215,.55)';
      circlePath(c, 9, -10, 3);
      c.fill();
      circlePath(c, 12, -13.5, 4);
      c.fill();
    },
  },
  eglise: {
    n: 'Église',
    r: 28,
    d(c) {
      const col = '#5d6871';
      circlePath(c, 27, 0, 9);
      fillStroke(c, lightenOrDarken(col, -0.05), INK, 0.9);
      c.save();
      c.translate(4, 0);
      gable(c, 46, 18, col);
      c.restore();
      c.save();
      c.translate(12, 0);
      c.rotate(Math.PI / 2);
      gable(c, 38, 16, col);
      c.restore();
      c.save();
      c.translate(-22, 0);
      hip(c, 14, 14, '#454e55');
      c.restore();
      c.strokeStyle = '#efe0ad';
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(-25, 0);
      c.lineTo(-19, 0);
      c.moveTo(-22, -3.5);
      c.lineTo(-22, 3.5);
      c.stroke();
    },
  },
  temple: {
    n: 'Temple',
    r: 26,
    d(c) {
      shadowRect(c, 46, 32);
      c.fillStyle = '#ddd5c3';
      c.fillRect(-23, -16, 46, 32);
      c.strokeStyle = INK;
      c.lineWidth = 0.9;
      c.strokeRect(-23, -16, 46, 32);
      c.save();
      c.translate(0, 0);
      hip(c, 32, 18, '#b98a5c');
      c.restore();
      c.beginPath();
      for (let x = -19.5; x <= 19.6; x += 5.57) {
        c.moveTo(x + 1.5, -13);
        c.arc(x, -13, 1.5, 0, TAU);
        c.moveTo(x + 1.5, 13);
        c.arc(x, 13, 1.5, 0, TAU);
      }
      for (const y of [-7.5, -2.5, 2.5, 7.5]) {
        c.moveTo(-18.5, y);
        c.arc(-20, y, 1.5, 0, TAU);
        c.moveTo(21.5, y);
        c.arc(20, y, 1.5, 0, TAU);
      }
      fillStroke(c, '#f4eee2', INK, 0.6);
    },
  },
  marche: {
    n: 'Étals de marché',
    r: 20,
    d(c) {
      const C = ['#b8453a', '#3f7a5b', '#3d6c9c'];
      for (let i = -1; i <= 1; i++) {
        const x = i * 14;
        c.fillStyle = 'rgba(25,18,12,.25)';
        c.fillRect(x - 5.5 + 2, -3, 11, 10);
        for (let s = 0; s < 4; s++) {
          c.fillStyle = s % 2 ? '#f3ead7' : C[i + 1];
          c.fillRect(x - 5.5 + s * 2.75, -5, 2.75, 10);
        }
        c.strokeStyle = INK;
        c.lineWidth = 0.8;
        c.strokeRect(x - 5.5, -5, 11, 10);
      }
    },
  },
  tour: {
    n: 'Tour',
    r: 11,
    d(c) {
      drawRoundTower(c);
    },
  },
  chateau: {
    n: 'Château fort',
    r: 30,
    d(c) {
      shadowRect(c, 52, 52);
      c.fillStyle = '#8f877a';
      c.fillRect(-26, -26, 52, 52);
      c.fillStyle = '#cdc4b2';
      c.fillRect(-21, -21, 42, 42);
      c.strokeStyle = INK;
      c.lineWidth = 0.9;
      c.strokeRect(-26, -26, 52, 52);
      c.strokeRect(-21, -21, 42, 42);
      c.strokeStyle = '#5f594f';
      c.setLineDash([2, 2]);
      c.strokeRect(-23.5, -23.5, 47, 47);
      c.setLineDash([]);
      c.save();
      c.translate(0, -2);
      hip(c, 20, 20, '#4f5961');
      c.restore();
      for (const [x, y] of [
        [-24, -24],
        [24, -24],
        [-24, 24],
        [24, 24],
      ])
        cone(c, x, y, 7.5, '#5b656d');
    },
  },
  porte: {
    n: 'Porte de ville',
    r: 22,
    d(c) {
      drawGate(c);
    },
  },
  tour_guet: {
    n: 'Tour de guet',
    r: 7,
    d(c) {
      drawWatchtower(c);
    },
  },
  porte_palissade: {
    n: 'Porte de palissade',
    r: 23,
    d(c) {
      drawPalisadeGate(c);
    },
  },
  pont: {
    n: 'Pont',
    r: 18,
    d(c) {
      shadowRect(c, 36, 12);
      c.fillStyle = '#9a7550';
      c.fillRect(-18, -6, 36, 12);
      c.strokeStyle = 'rgba(50,30,15,.5)';
      c.lineWidth = 0.6;
      c.beginPath();
      for (let x = -15; x < 18; x += 3) {
        c.moveTo(x, -6);
        c.lineTo(x, 6);
      }
      c.stroke();
      c.strokeStyle = '#5b4128';
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(-18, -5.2);
      c.lineTo(18, -5.2);
      c.moveTo(-18, 5.2);
      c.lineTo(18, 5.2);
      c.stroke();
      c.strokeStyle = INK;
      c.lineWidth = 0.8;
      c.strokeRect(-18, -6, 36, 12);
    },
  },
  puits: {
    n: 'Puits',
    r: 7,
    d(c) {
      c.fillStyle = 'rgba(25,18,12,.28)';
      circlePath(c, 2, 2, 5.5);
      c.fill();
      circlePath(c, 0, 0, 5.5);
      fillStroke(c, '#aaa293', INK, 0.9);
      circlePath(c, 0, 0, 3.2);
      fillStroke(c, '#36576a');
      c.strokeStyle = '#5b4128';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(-6.5, 0);
      c.lineTo(6.5, 0);
      c.stroke();
    },
  },
  fontaine: {
    n: 'Fontaine',
    r: 11,
    d(c) {
      const p = [];
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + Math.PI / 8;
        p.push(Math.cos(a) * 10, Math.sin(a) * 10);
      }
      polygonPath(c, p);
      fillStroke(c, '#d0c8b6', INK, 0.9);
      circlePath(c, 0, 0, 7.5);
      fillStroke(c, '#79b0c4', INK, 0.6);
      circlePath(c, 0, 0, 4.8);
      fillStroke(c, null, 'rgba(255,255,255,.65)', 0.7);
      circlePath(c, 0, 0, 2.2);
      fillStroke(c, '#d0c8b6', INK, 0.7);
    },
  },
  statue: {
    n: 'Statue',
    r: 6,
    d(c) {
      shadowRect(c, 9, 9);
      c.fillStyle = '#beb5a3';
      c.fillRect(-4.5, -4.5, 9, 9);
      c.strokeStyle = INK;
      c.lineWidth = 0.8;
      c.strokeRect(-4.5, -4.5, 9, 9);
      circlePath(c, 0, 0, 2.8);
      fillStroke(c, '#837b70', INK, 0.6);
    },
  },
  moulin: {
    n: 'Moulin',
    r: 16,
    d(c, o) {
      cone(c, 0, 0, 9, '#8a6a4a');
      c.save();
      c.rotate(Math.PI / 4 + (o.v || 0));
      for (let i = 0; i < 4; i++) {
        c.fillStyle = '#ece2c8';
        c.fillRect(2, -2, 15, 4);
        c.strokeStyle = INK;
        c.lineWidth = 0.7;
        c.strokeRect(2, -2, 15, 4);
        c.rotate(Math.PI / 2);
      }
      c.restore();
      circlePath(c, 0, 0, 2);
      fillStroke(c, INK);
    },
  },
  arbre: {
    n: 'Arbre',
    r: 10,
    d(c, o) {
      const v = o.v || 0,
        R = 9,
        g = ['#5f8f4c', '#6e9c55', '#4f7f45', '#7aa65c', '#86a85a', '#567f40'][Math.floor(v * 6) % 6];
      c.globalAlpha = 0.22;
      c.fillStyle = '#1d2a14';
      c.beginPath();
      c.arc(3, 3, R, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3 + v * 6;
        fillShapeInMapStyle(c, circPath(c, Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5, R * 0.52), lightenOrDarken(g, ((k % 3) - 1) * 0.06));
      }
      fillShapeInMapStyle(c, circPath(c, 0, 0, R * 0.55), g, false);
      c.globalAlpha = 0.3;
      c.fillStyle = '#eef6cf';
      c.beginPath();
      c.arc(-R * 0.3, -R * 0.3, R * 0.3, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
    },
  },
  buisson: {
    n: 'Buisson',
    r: 6,
    d(c) {
      for (const [x, y] of [
        [-2.5, 0],
        [2.5, -1],
        [0, 2.5],
      ])
        fillShapeInMapStyle(c, circPath(c, x, y, 3.4), '#6f9a5a');
    },
  },
  masure: {
    n: 'Masure',
    r: 8,
    d(c, o) {
      // Petite cabane au toit de chaume, un peu de guingois.
      const w = 15 + (o && o.v ? o.v * 4 : 0),
        h = 11;
      c.save();
      c.rotate(((o && o.v ? o.v : 0.5) - 0.5) * 0.12);
      gable(c, w, h, ['#b59a62', '#a88d58', '#bfa772', '#9c8456'][((o && o.v ? o.v : 0) * 4) | 0]);
      c.restore();
    },
  },
  tente: {
    n: 'Tente',
    r: 9,
    d(c) {
      shadowRect(c, 14, 14);
      for (let k = 0; k < 4; k++) {
        c.save();
        c.rotate((k * Math.PI) / 2);
        polygonPath(c, [0, 0, -7, -7, 7, -7]);
        fillStroke(c, k % 2 ? '#b9a576' : '#dccb9e', INK, 0.6);
        c.restore();
      }
    },
  },
  bateau: {
    n: 'Barque',
    r: 15,
    d(c) {
      c.beginPath();
      c.moveTo(-16, 0);
      c.quadraticCurveTo(-12, -6, 4, -6);
      c.lineTo(16, 0);
      c.lineTo(4, 6);
      c.quadraticCurveTo(-12, 6, -16, 0);
      c.closePath();
      fillStroke(c, '#7a5538', INK, 0.9);
      c.beginPath();
      c.moveTo(-12, 0);
      c.quadraticCurveTo(-9, -4, 3, -4);
      c.lineTo(12, 0);
      c.lineTo(3, 4);
      c.quadraticCurveTo(-9, 4, -12, 0);
      fillStroke(c, '#a37d55');
      circlePath(c, 1, 0, 1.6);
      fillStroke(c, INK);
    },
  },
  voilier: {
    n: 'Navire',
    r: 26,
    d(c) {
      c.globalAlpha = 0.22;
      c.fillStyle = '#1d2a33';
      c.beginPath();
      c.ellipse(3, 3, 26, 9, 0, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
      c.beginPath();
      c.moveTo(-25, 0);
      c.quadraticCurveTo(-20, -9.5, 8, -9.5);
      c.quadraticCurveTo(22, -7, 28, 0);
      c.quadraticCurveTo(22, 7, 8, 9.5);
      c.quadraticCurveTo(-20, 9.5, -25, 0);
      c.closePath();
      fillStroke(c, '#6e4b30', INK, 0.9);
      c.beginPath();
      c.moveTo(-21, 0);
      c.quadraticCurveTo(-17, -6.5, 7, -6.5);
      c.quadraticCurveTo(18, -5, 23, 0);
      c.quadraticCurveTo(18, 5, 7, 6.5);
      c.quadraticCurveTo(-17, 6.5, -21, 0);
      c.closePath();
      fillStroke(c, '#b48d5e');
      c.strokeStyle = 'rgba(70,45,22,.45)';
      c.lineWidth = 0.5;
      c.beginPath();
      for (let y = -4; y <= 4; y += 2) {
        c.moveTo(-18, y);
        c.lineTo(20, y);
      }
      c.stroke();
      // voiles carguées en travers et mâts
      for (const [x, h] of [
        [-9, 12],
        [6, 14],
      ]) {
        c.beginPath();
        c.moveTo(x - 2.2, -h);
        c.quadraticCurveTo(x + 3.2, 0, x - 2.2, h);
        c.lineTo(x + 1.6, h);
        c.quadraticCurveTo(x + 6.5, 0, x + 1.6, -h);
        c.closePath();
        fillStroke(c, '#efe6cf', INK, 0.7);
        circlePath(c, x, 0, 1.6);
        fillStroke(c, '#4a3220');
      }
      c.beginPath();
      c.moveTo(23, 0);
      c.lineTo(33, 0);
      c.strokeStyle = INK;
      c.lineWidth = 1;
      c.stroke();
    },
  },
  entrepot: {
    n: 'Entrepôt',
    r: 22,
    d(c) {
      gable(c, 46, 24, '#9c8a72');
      c.fillStyle = '#4a3a2a';
      c.fillRect(-5, 11, 10, 2.4);
    },
  },
  tombes: {
    n: 'Tombes',
    r: 12,
    d(c) {
      for (let i = 0; i < 6; i++) {
        const x = -8 + (i % 3) * 8,
          y = -5 + Math.floor(i / 3) * 10;
        c.fillStyle = '#b9b3a8';
        c.fillRect(x - 1.8, y - 3, 3.6, 6);
        c.strokeStyle = INK;
        c.lineWidth = 0.6;
        c.strokeRect(x - 1.8, y - 3, 3.6, 6);
      }
    },
  },
  caisses: {
    n: 'Caisses, tonneaux',
    r: 9,
    d(c) {
      for (const [x, y] of [
        [-6, -3],
        [2, -6],
      ]) {
        c.fillStyle = '#a37b4b';
        c.fillRect(x, y, 7, 7);
        c.strokeStyle = INK;
        c.lineWidth = 0.6;
        c.strokeRect(x, y, 7, 7);
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 7, y + 7);
        c.moveTo(x + 7, y);
        c.lineTo(x, y + 7);
        c.stroke();
      }
      for (const [x, y] of [
        [4, 4],
        [-2, 5],
      ]) {
        circlePath(c, x, y, 3.1);
        fillStroke(c, '#8a5e3a', INK, 0.6);
        circlePath(c, x, y, 1.8);
        fillStroke(c, null, 'rgba(0,0,0,.4)', 0.5);
      }
    },
  },
  // enseignes des commerces et artisans
  ...SHOPS,
};
