/**
 * deco.drawing
 * Dessin des détails peints.
 */
import { TAU } from '../core/constants.js';
import { appState } from '../core/state.js';
import { tuft } from './primitives.js';
import { CORAL_DECORATION, drawCoralCluster } from './coral-cluster.js';
import { wPine, wTree } from './terrain-decor.js';
import { circPath, ellipsePath, polyPath, fillShapeInMapStyle, wline } from './watercolor.js';

export function drawDeco(c, d) {
  const [t, x, y, s, v] = d;
  appState.iconRandomSeed = 1 + ((v * 1e6) | 0);
  switch (t) {
    case 'arbre':
      wTree(c, x, y, 2.8 * s, ['#5f8f4c', '#6e9c55', '#4f7f45', '#7aa65c', '#86a85a', '#94ad5c'][(v * 6) | 0]);
      break;
    case 'sapin':
      wPine(c, x, y, 3.8 * s, ['#3d6b52', '#335e46', '#4a785c', '#2e5440'][(v * 4) | 0]);
      break;
    case 'buisson':
      fillShapeInMapStyle(c, circPath(c, x - 1.3 * s, y, 1.6 * s), '#6f9a5a');
      fillShapeInMapStyle(c, circPath(c, x + 1.2 * s, y - 0.4 * s, 1.5 * s), '#5f8c52');
      break;
    case 'rocher': {
      const k = s * (0.8 + v * 0.6);
      fillShapeInMapStyle(
        c,
        polyPath(c, [
          x - 3 * k,
          y + 1.2 * k,
          x - 2.2 * k,
          y - 1.4 * k,
          x - 0.2 * k,
          y - 2.4 * k,
          x + 2.4 * k,
          y - 1 * k,
          x + 3 * k,
          y + 1.2 * k,
        ]),
        '#b9b2a4',
      );
      c.globalAlpha = 0.3;
      c.fillStyle = '#4a4238';
      c.beginPath();
      c.moveTo(x - 0.2 * k, y - 2.4 * k);
      c.lineTo(x + 2.4 * k, y - k);
      c.lineTo(x + 3 * k, y + 1.2 * k);
      c.lineTo(x + 0.6 * k, y + 1.2 * k);
      c.closePath();
      c.fill();
      c.globalAlpha = 1;
      if (v > 0.5)
        fillShapeInMapStyle(
          c,
          polyPath(c, [x + 2.4 * k, y + 1.2 * k, x + 3 * k, y - 0.2 * k, x + 4.4 * k, y + 1.2 * k]),
          '#a8a194',
          false,
        );
      break;
    }
    case 'fleurs':
      for (let k = 0; k < 5; k++) {
        const a = k * 1.3 + v * 6,
          r = 1 + ((k * 7919 + v * 1e3) % 3);
        c.fillStyle = ['#e9c84a', '#e07a8a', '#f4f0e8', '#b78ad8', '#e0612f'][((v * 5 + k) % 5) | 0];
        c.beginPath();
        c.arc(x + Math.cos(a) * r * s, y + Math.sin(a) * r * s * 0.6, 0.75 * s, 0, TAU);
        c.fill();
      }
      tuft(c, x, y + 1, 'rgba(90,120,60,.7)');
      break;
    case 'herbes':
      tuft(c, x - 1.5 * s, y, '#6f8f4c');
      tuft(c, x + 1.5 * s, y + 0.6, '#7f9d55');
      break;
    case 'roseaux':
      wline(c, '#5c7a48', 0.6, 0.9, [
        [x - 1.4 * s, y, x - 1.8 * s, y - 4 * s],
        [x, y, x, y - 4.8 * s],
        [x + 1.4 * s, y, x + 1.9 * s, y - 3.8 * s],
      ]);
      c.fillStyle = '#7a5535';
      for (const [a, b] of [
        [-1.8, -4],
        [0, -4.8],
        [1.9, -3.8],
      ]) {
        c.beginPath();
        c.ellipse(x + a * s, y + b * s, 0.5 * s, 1.1 * s, 0, 0, TAU);
        c.fill();
      }
      break;
    case 'dune':
      fillShapeInMapStyle(
        c,
        () => {
          c.moveTo(x - 5 * s, y + 1);
          c.quadraticCurveTo(x, y - 3 * s, x + 5 * s, y + 1);
          c.quadraticCurveTo(x, y - 1 * s, x - 5 * s, y + 1);
          c.closePath();
        },
        '#d9b574',
        false,
      );
      wline(c, '#b8955b', 0.5, 0.6, [[x - 3 * s, y, x + 3 * s, y - 0.6 * s]]);
      break;
    case 'souche':
      fillShapeInMapStyle(c, ellipsePath(c, x, y, 1.8 * s, 1.1 * s), '#8a6648');
      c.strokeStyle = '#5b4128';
      c.lineWidth = 0.4;
      c.beginPath();
      c.ellipse(x, y - 0.1, 1 * s, 0.6 * s, 0, 0, TAU);
      c.stroke();
      if (v > 0.4) {
        fillShapeInMapStyle(
          c,
          polyPath(c, [x + 2 * s, y + 0.6, x + 6 * s, y - 0.6 * s, x + 6.2 * s, y + 0.2 * s, x + 2.2 * s, y + 1.4]),
          '#7a5a40',
        );
      }
      break;
    case 'cairn':
      for (const [a, b, h] of [
        [-2.5, 0, 4],
        [0, -0.5, 5.5],
        [2.5, 0, 3.6],
      ])
        fillShapeInMapStyle(
          c,
          polyPath(c, [
            x + (a - 0.9) * s,
            y + b,
            x + (a - 0.7) * s,
            y + b - h * s,
            x + (a + 0.7) * s,
            y + b - h * s - 0.4,
            x + (a + 0.9) * s,
            y + b,
          ]),
          '#b3ab9b',
        );
      break;
    case CORAL_DECORATION:
      drawCoralCluster(c, x, y, s);
      break;
  }
}
