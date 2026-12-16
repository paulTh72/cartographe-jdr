/**
 * world-assets
 * Icônes de la carte du monde.
 */
import { TAU } from '../core/constants.js';
import { activeMapStyle } from '../core/render-style.js';
import { drawCompassRose } from './compass/compass-rose.js';
import { LANDMARKS } from './landmark-assets.js';
import { RUINS_CAMPS } from './ruin-camp-assets.js';
import { COUNTRYSIDE_ASSETS } from './countryside/countryside-assets.js';
import { SEA_ASSETS } from './sea-assets.js';
import { WAVE_ASSETS } from './sea-waves/wave-assets.js';
import { MONSTER_ASSETS } from './sea-monsters/monster-assets.js';
import { SHIP_ASSETS } from './ship-assets.js';
import { SETTLEMENT_ASSETS } from './settlements/settlement-assets.js';
import { drawWorldBridge } from './bridges/world-bridge.drawing.js';
import {
  W_BANNERS,
  W_INK,
  W_GOLD,
  W_RED,
  W_ROCK,
  W_WOOD,
  circPath,
  ellipsePath,
  polyPath,
  rectPath,
  randomRoof,
  seedIconRandom,
  fillShapeInMapStyle,
  wgnd,
  whouse,
  wline,
  wpeak,
  iconRandom,
  wwater,
} from './watercolor.js';

export const WORLD_ASSETS = {
  ...SETTLEMENT_ASSETS,
  grotte: {
    n: 'Grotte, donjon',
    r: 13,
    d(c, o) {
      seedIconRandom(o);
      wgnd(c, 0, 9, 16, 3.6);
      fillShapeInMapStyle(
        c,
        () => {
          c.moveTo(-15, 9);
          c.quadraticCurveTo(-12, -6, -4, -10);
          c.quadraticCurveTo(4, -13, 9, -6);
          c.quadraticCurveTo(14, 0, 15, 9);
          c.closePath();
        },
        W_ROCK,
      );
      c.globalAlpha = 0.3;
      c.fillStyle = '#4a3e33';
      c.beginPath();
      c.moveTo(4, -11);
      c.quadraticCurveTo(14, 0, 15, 9);
      c.lineTo(6, 9);
      c.closePath();
      c.fill();
      c.globalAlpha = 1;
      fillShapeInMapStyle(
        c,
        () => {
          c.moveTo(-6, 9);
          c.quadraticCurveTo(-5, -5, 1, -4);
          c.quadraticCurveTo(6, -3, 6, 9);
          c.closePath();
        },
        '#2a211b',
      );
      wline(c, '#d9cdb6', 0.6, 0.8, [
        [-3, -3.5, -2.3, -0.5],
        [0, -4, 0.6, -1.2],
        [3, -3.3, 3.4, -0.6],
      ]);
      wline(c, '#6b5c4c', 0.5, 0.5, [
        [-11, 0, -7, -3],
        [8, -2, 11, 2],
        [-9, 5, -12, 3],
      ]);
      c.fillStyle = '#f1e8d6';
      c.beginPath();
      c.arc(-1, 7.4, 1.1, 0, TAU);
      c.fill();
    },
  },
  bataille: {
    n: 'Bataille',
    r: 12,
    d(c, o) {
      seedIconRandom(o);
      c.globalAlpha = 0.28;
      c.fillStyle = '#b03a2e';
      c.beginPath();
      c.ellipse(0, 1, 12, 10, 0.3, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
      for (const s of [-1, 1]) {
        c.save();
        c.rotate(s * 0.72);
        fillShapeInMapStyle(c, polyPath(c, [-1, 6, -1, -11, 0, -13, 1, -11, 1, 6]), '#dcdde0');
        fillShapeInMapStyle(c, rectPath(c, -4.2, 6, 8.4, 1.6), W_GOLD);
        fillShapeInMapStyle(c, rectPath(c, -0.9, 7.6, 1.8, 4), '#6b4e34', false);
        fillShapeInMapStyle(c, circPath(c, 0, 12.3, 1.2), W_GOLD, false);
        c.restore();
      }
    },
  },
  repere: {
    n: 'Repère',
    r: 11,
    d(c, o) {
      seedIconRandom(o);
      fillShapeInMapStyle(
        c,
        () => {
          c.moveTo(0, 12);
          c.bezierCurveTo(-4, 4, -9, 0, -9, -5);
          c.arc(0, -5, 9, Math.PI, 0);
          c.bezierCurveTo(9, 0, 4, 4, 0, 12);
          c.closePath();
        },
        W_RED,
      );
      fillShapeInMapStyle(c, circPath(c, 0, -5, 3.3), '#f6efdf', false);
    },
  },
  pic: {
    n: 'Pic, mont',
    r: 20,
    d(c, o) {
      seedIconRandom(o);
      wgnd(c, 0, 14, 25, 4.8);
      const j = () => 0.82 + iconRandom() * 0.36;
      if (iconRandom() < 0.8) wpeak(c, -12, 14, 10, 16 * j(), 0.38);
      if (iconRandom() < 0.8) wpeak(c, 13, 14, 9, 13 * j(), 0.35);
      wpeak(c, (iconRandom() - 0.5) * 4, 14, 17, 34 * j(), 0.3 + iconRandom() * 0.1);
    },
  },
  massif: {
    n: 'Massif, chaîne',
    r: 24,
    d(c, o) {
      seedIconRandom(o);
      wgnd(c, 0, 13, 30, 5.2);
      const j = () => 0.8 + iconRandom() * 0.4;
      wpeak(c, -14, 9, 10, 20 * j(), 0.38);
      wpeak(c, 13, 10, 11, 22 * j(), 0.38);
      wpeak(c, -21, 14, 8, 12 * j(), 0.42);
      wpeak(c, 21, 14, 7, 11 * j(), 0.42);
      wpeak(c, -4 + (iconRandom() - 0.5) * 6, 14, 13, 27 * j(), 0.36);
      wpeak(c, 9, 14, 10, 18 * j(), 0.38);
    },
  },
  volcan: {
    n: 'Volcan',
    r: 20,
    d(c, o) {
      seedIconRandom(o);
      wgnd(c, 0, 14, 23, 4.8);
      c.globalAlpha = 0.4;
      c.fillStyle = '#8e8984';
      for (const [x, y, r] of [
        [2, -17, 4],
        [5, -23, 5.5],
        [1, -30, 6.5],
        [-4, -35, 5],
      ]) {
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.fill();
      }
      c.globalAlpha = 1;
      fillShapeInMapStyle(c, polyPath(c, [-18, 14, -4, -12, 4, -12, 18, 14]), '#7a675e', false);
      fillShapeInMapStyle(c, polyPath(c, [2, -12, 4, -12, 18, 14, 4, 14]), '#4a3b36', false);
      c.globalAlpha = 0.55;
      c.fillStyle = '#f08a3c';
      c.beginPath();
      c.ellipse(0, -12, 7, 3, 0, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
      wline(c, '#e0612f', 1.7, 1, [
        [-1, -11, -3, -4],
        [-3, -4, -6, 7],
        [2, -11, 3.5, -1],
        [3.5, -1, 6, 10],
      ]);
      wline(c, '#f6c95c', 0.6, 1, [
        [-1, -11, -2.8, -4],
        [2, -11, 3.2, -2],
      ]);
      fillShapeInMapStyle(c, ellipsePath(c, 0, -12, 4, 1.4), '#e0612f', false);
      c.strokeStyle = W_INK;
      c.lineWidth = 0.8;
      c.beginPath();
      c.moveTo(-18, 14);
      c.lineTo(-4, -12);
      c.moveTo(4, -12);
      c.lineTo(18, 14);
      c.stroke();
    },
  },
  pont: {
    n: 'Pont',
    r: 13,
    d: drawWorldBridge,
  },
  gue: {
    n: 'Gué',
    r: 10,
    d(c, o) {
      seedIconRandom(o);
      for (let k = 0; k < 5; k++) {
        const x = -9 + k * 4.5,
          y = (iconRandom() - 0.5) * 2.2;
        fillShapeInMapStyle(c, ellipsePath(c, x, y, 1.8 + iconRandom() * 0.6, 1.3), k % 2 ? '#b8b0a0' : '#a9a190');
        c.globalAlpha = 0.6;
        c.strokeStyle = '#eef6fa';
        c.lineWidth = 0.5;
        c.beginPath();
        c.ellipse(x + 0.6, y + 0.4, 2.6, 1.8, 0, 0, Math.PI);
        c.stroke();
        c.globalAlpha = 1;
      }
    },
  },
  barrage: {
    n: 'Barrage',
    r: 15,
    d(c, o) {
      seedIconRandom(o);
      c.globalAlpha = 0.5;
      c.fillStyle = '#7fb0c8';
      c.beginPath();
      c.ellipse(0, -7, 15, 6, 0, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
      fillShapeInMapStyle(
        c,
        () => {
          c.moveTo(-16, -2);
          c.quadraticCurveTo(0, -7, 16, -2);
          c.lineTo(16, 3);
          c.quadraticCurveTo(0, -2, -16, 3);
          c.closePath();
        },
        '#c9bfab',
      );
      const s = [];
      for (let x = -13; x < 14; x += 3.2) s.push([x, -3.4 + Math.abs(x) * 0.12, x, 1.4 + Math.abs(x) * 0.12]);
      wline(c, '#8f8470', 0.4, 0.5, s);
      wline(c, '#eef6fa', 0.8, 0.85, [
        [-3, 2, -3.6, 7],
        [0, 1.6, 0, 7.4],
        [3, 2, 3.6, 7],
      ]);
      c.globalAlpha = 0.4;
      c.fillStyle = '#7fb0c8';
      c.beginPath();
      c.ellipse(0, 8, 5, 2, 0, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
      fillShapeInMapStyle(c, rectPath(c, -2.4, -5.6, 4.8, 3), '#9b8a78');
    },
  },
  poste: {
    n: 'Poste-frontière',
    r: 11,
    d(c, o) {
      seedIconRandom(o);
      wgnd(c, 0, 8, 12, 3);
      whouse(c, -4, 8, 7, 6, 4.5, randomRoof());
      wline(c, '#4a3a30', 0.9, 1, [[6, 9, 6, -6]]);
      fillShapeInMapStyle(
        c,
        polyPath(c, [6, -6, 12, -4.6, 10.4, -3.6, 12, -2.6, 6, -2.6]),
        W_BANNERS[(iconRandom() * W_BANNERS.length) | 0],
      );
      c.save();
      c.translate(2, 6);
      c.rotate(-0.12);
      for (let k = 0; k < 5; k++) {
        c.fillStyle = k % 2 ? '#f3ead6' : W_RED;
        c.fillRect(k * 3, -0.9, 3, 1.8);
      }
      c.strokeStyle = W_INK;
      c.lineWidth = 0.4;
      c.strokeRect(0, -0.9, 15, 1.8);
      c.restore();
      fillShapeInMapStyle(c, rectPath(c, 1, 5, 2, 4.5), '#6b4e34', false);
    },
  },
  port: {
    n: 'Port',
    r: 13,
    d(c, o) {
      seedIconRandom(o);
      wwater(c, 0, 6, 15, 6);
      fillShapeInMapStyle(c, rectPath(c, -14, 1, 15, 3.2), W_WOOD);
      const pl = [];
      for (let x = -12; x < 1; x += 2.4) pl.push([x, 1, x, 4.2]);
      wline(c, '#5b4128', 0.4, 0.6, pl);
      for (const x of [-12, -6, 0]) fillShapeInMapStyle(c, rectPath(c, x - 0.6, 4.2, 1.2, 3.4), '#6b4e34', false);
      fillShapeInMapStyle(c, polyPath(c, [3, 6, 13, 6, 11, 9, 5, 9]), '#8a5d3b');
      wline(c, '#4a3a30', 0.8, 1, [[8, 6, 8, -8]]);
      fillShapeInMapStyle(
        c,
        () => {
          c.moveTo(8.6, -7.5);
          c.quadraticCurveTo(15, -2, 8.6, 4);
          c.closePath();
        },
        '#f1e6cf',
      );
      fillShapeInMapStyle(c, polyPath(c, [8, -8, 12, -7, 8, -6]), W_RED, false);
      fillShapeInMapStyle(c, rectPath(c, -12, -4, 4, 5), '#a37b4b');
      fillShapeInMapStyle(c, circPath(c, -5, -1.5, 2.2), '#8a5e3a');
    },
  },
  phare: {
    n: 'Phare',
    r: 12,
    d(c, o) {
      seedIconRandom(o);
      wwater(c, 0, 10, 11, 3.4);
      c.globalAlpha = 0.28;
      c.fillStyle = '#f6d36a';
      c.beginPath();
      c.moveTo(0, -10);
      c.lineTo(-15, -15);
      c.lineTo(-15, -7);
      c.closePath();
      c.moveTo(0, -10);
      c.lineTo(15, -15);
      c.lineTo(15, -7);
      c.closePath();
      c.fill();
      c.globalAlpha = 1;
      fillShapeInMapStyle(c, polyPath(c, [-4, 10, -2.4, -7, 2.4, -7, 4, 10]), '#f3ead6');
      c.globalAlpha = 0.85;
      c.fillStyle = W_RED;
      c.beginPath();
      c.moveTo(-3.6, 6);
      c.lineTo(3.6, 6);
      c.lineTo(3.3, 2.5);
      c.lineTo(-3.3, 2.5);
      c.closePath();
      c.moveTo(-3, -0.5);
      c.lineTo(3, -0.5);
      c.lineTo(2.8, -3.6);
      c.lineTo(-2.8, -3.6);
      c.closePath();
      c.fill();
      c.globalAlpha = 1;
      fillShapeInMapStyle(c, rectPath(c, -3, -11, 6, 4), '#f6d36a');
      fillShapeInMapStyle(c, polyPath(c, [-3.6, -11, 0, -14.5, 3.6, -11]), W_RED);
      fillShapeInMapStyle(c, rectPath(c, -4.2, -7.4, 8.4, 1.2), '#4a3a30', false);
    },
  },
  ...SHIP_ASSETS,
  rose: {
    n: 'Rose des vents',
    r: 40,
    d(c, o) {
      drawCompassRose(c, activeMapStyle.current.id, o?.compassDesign || 0);
    },
  },
  ...SEA_ASSETS,
  ...WAVE_ASSETS,
  ...MONSTER_ASSETS,
  ...LANDMARKS,
  ...RUINS_CAMPS,
  ...COUNTRYSIDE_ASSETS,
};
