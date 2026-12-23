/**
 * sea-assets
 * La baleine et l'îlot de la carte du monde, plus proposés dans les outils mais gardés pour les cartes déjà
 * enregistrées. Leurs variations sont tirées de la graine de l'objet. Les autres icônes marines ont leur dossier :
 * `sea-perils/`, `reefs/`, `open-sea/`, `seamarks/`…
 */
import { TAU } from '../core/constants.js';
import { lightenOrDarken } from '../core/utils/color.util.js';
import { W_ROCK, ellipsePath, polyPath, seedIconRandom, fillShapeInMapStyle, iconRandom, wwater } from './watercolor.js';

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

export const SEA_ASSETS = {
  // plus proposée dans les outils : gardée pour les cartes déjà enregistrées qui en ont une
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
};
