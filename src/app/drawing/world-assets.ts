/**
 * world-assets
 * Icônes de la carte du monde.
 */
import { INK, TAU } from '../core/constants.js';
import { circlePath, fillStroke, polygonPath } from './primitives.js';
import { LANDMARKS } from './landmark-assets.js';
import { RUINS_CAMPS } from './ruin-camp-assets.js';
import { SEA_ASSETS } from './sea-assets.js';
import { W_BANNERS, W_TREES, W_INK, W_GOLD, W_RED, W_ROCK, W_SLATE, W_STONE, W_WOOD, drawSorted, circPath, ellipsePath, polyPath, rectPath, randomRoof, scatterPoints, seedIconRandom, wbanner, fillShapeInMapStyle, wfence, wgate, wgnd, whouse, wline, wpeak, wspire, iconRandom, wstakes, wtower, wtree, wwall, wwater } from './watercolor.js';

export const WORLD_ASSETS = {
  hameau: {
    n: 'Hameau',
    r: 9,
    d(c, o) {
      seedIconRandom(o);
      wgnd(c, 0, 8, 12, 3.4);
      if (iconRandom() < 0.6) {
        const fx = iconRandom() < 0.5 ? -13 : 6;
        c.globalAlpha = 0.35;
        c.fillStyle = '#b8a463';
        c.fillRect(fx, 4.5, 7, 4);
        c.globalAlpha = 1;
        wline(c, '#8a7a4a', 0.5, 0.6, [
          [fx, 6, fx + 7, 6],
          [fx, 7.5, fx + 7, 7.5],
        ]);
      }
      const it = [];
      const P = scatterPoints(1 + (iconRandom() < 0.45 ? 1 : 0), 6, 1.5, 8.5, 7);
      for (const p of P) {
        const w = 7 + iconRandom() * 1.5,
          rf = randomRoof();
        it.push([p[1], () => whouse(c, p[0], p[1], w, 6, 5, rf)]);
      }
      const nt = 1 + ((iconRandom() * 2) | 0);
      for (let k = 0; k < nt; k++) {
        const tx = (iconRandom() < 0.5 ? -1 : 1) * (6 + iconRandom() * 5),
          ty = 4 + iconRandom() * 5,
          R = 2.6 + iconRandom();
        it.push([ty, () => wtree(c, tx, ty, R, W_TREES[(iconRandom() * W_TREES.length) | 0])]);
      }
      if (iconRandom() < 0.35) {
        const hx = (iconRandom() - 0.5) * 14;
        it.push([
          11,
          () => {
            fillShapeInMapStyle(c, ellipsePath(c, hx, 10, 2.2, 1.6), '#d8b860', false);
          },
        ]);
      }
      drawSorted(it);
      if (iconRandom() < 0.5) wfence(c, -11, 10.5, -5, 11.5);
    },
  },
  village: {
    n: 'Village',
    r: 12,
    d(c, o) {
      seedIconRandom(o);
      wgnd(c, 0, 9, 15, 4.4);
      const it = [],
        nh = 3 + ((iconRandom() * 3) | 0),
        chap = iconRandom() < 0.4,
        P = scatterPoints(nh + (chap ? 1 : 0), 11, 4, 7, 6.4);
      P.forEach((p, i) => {
        if (chap && i === 0) {
          it.push([p[1], () => wspire(c, p[0], p[1], 3.6, 7, randomRoof())]);
          return;
        }
        const w = 6.5 + iconRandom() * 1.8,
          h = 5 + iconRandom(),
          rf = randomRoof();
        it.push([p[1], () => whouse(c, p[0], p[1], w, h, h * 0.8, rf)]);
      });
      const nt = 1 + ((iconRandom() * 3) | 0);
      for (let k = 0; k < nt; k++) {
        const tx = (iconRandom() < 0.5 ? -1 : 1) * (9 + iconRandom() * 5),
          ty = 3 + iconRandom() * 8,
          R = 2.4 + iconRandom() * 1.1,
          col = W_TREES[(iconRandom() * W_TREES.length) | 0];
        it.push([ty, () => wtree(c, tx, ty, R, col)]);
      }
      if (iconRandom() < 0.3) {
        const wx = (iconRandom() - 0.5) * 8;
        it.push([
          12.5,
          () => {
            fillShapeInMapStyle(c, ellipsePath(c, wx, 12, 1.8, 1), '#a89a82');
            wline(c, '#6b4e34', 0.6, 0.9, [
              [wx - 1.5, 12, wx - 1.5, 9],
              [wx + 1.5, 12, wx + 1.5, 9],
              [wx - 2, 9, wx + 2, 9],
            ]);
          },
        ]);
      }
      drawSorted(it);
    },
  },
  bourg: {
    n: 'Petite ville',
    r: 14,
    d(c, o) {
      seedIconRandom(o);
      wgnd(c, 0, 10, 18, 5);
      const it = [],
        nh = 4 + ((iconRandom() * 3) | 0),
        P = scatterPoints(nh + 1, 12, 4, 7, 6.2);
      P.forEach((p, i) => {
        if (i === 0) {
          const rf = randomRoof();
          it.push([p[1] - 2, () => wspire(c, p[0], p[1] - 2, 4.2, 9, rf)]);
          return;
        }
        const w = 6.5 + iconRandom() * 1.5,
          rf = randomRoof();
        it.push([p[1], () => whouse(c, p[0], p[1], w, 5.3, 4.3, rf)]);
      });
      if (iconRandom() < 0.4) {
        const tx = (iconRandom() < 0.5 ? -1 : 1) * 13,
          rf = randomRoof();
        it.push([9, () => wtower(c, tx, 9, 4.4, 11, rf)]);
      }
      drawSorted(it);
      wstakes(c, 15, 13.5, 4);
    },
  },
  ville: {
    n: 'Ville',
    r: 16,
    d(c, o) {
      seedIconRandom(o);
      wgnd(c, 0, 12, 20, 6);
      const it = [],
        nh = 5 + ((iconRandom() * 3) | 0),
        P = scatterPoints(nh + 1, 14, 4.5, 5, 6.2);
      P.forEach((p, i) => {
        if (i === 0) {
          const rf = randomRoof();
          it.push([p[1] - 3, () => wspire(c, p[0], p[1] - 3, 4.8, 11, rf)]);
          return;
        }
        const w = 6.5 + iconRandom() * 1.8,
          rf = randomRoof();
        it.push([p[1], () => whouse(c, p[0], p[1], w, 5.3, 4.3, rf)]);
      });
      if (iconRandom() < 0.4) {
        const kx = (iconRandom() - 0.5) * 20;
        it.push([-1, () => wtower(c, kx, -1, 6, 10, null)]);
      }
      drawSorted(it);
      const tr = randomRoof(),
        bn = W_BANNERS[(iconRandom() * W_BANNERS.length) | 0];
      wwall(c, 17, 15, 5, 4);
      wtower(c, -17, 16, 5.5, 10, tr);
      wtower(c, 17, 16, 5.5, 10, tr);
      wgate(c, 0, 19);
      if (iconRandom() < 0.7) wbanner(c, iconRandom() < 0.5 ? -17 : 17, -1.5, bn);
    },
  },
  grandeville: {
    n: 'Grande ville',
    r: 19,
    d(c, o) {
      seedIconRandom(o);
      wgnd(c, 0, 14, 24, 7);
      const it = [],
        nh = 8 + ((iconRandom() * 4) | 0),
        twin = iconRandom() < 0.6,
        P = scatterPoints(nh + 2, 18, 6, 5, 6);
      P.forEach((p, i) => {
        if (i === 0) {
          const rf = W_SLATE;
          if (twin)
            it.push([
              p[1] - 5,
              () => {
                wspire(c, p[0] - 3, p[1] - 5, 4.4, 13, rf);
                wspire(c, p[0] + 3, p[1] - 5, 4.4, 13, rf);
              },
            ]);
          else it.push([p[1] - 5, () => wspire(c, p[0], p[1] - 5, 5.6, 15, rf)]);
          return;
        }
        if (i === 1) {
          const bn = W_BANNERS[(iconRandom() * W_BANNERS.length) | 0];
          it.push([
            p[1] - 4,
            () => {
              wtower(c, p[0], p[1] - 4, 7, 12, null);
              wbanner(c, p[0], p[1] - 19, bn);
            },
          ]);
          return;
        }
        const w = 6.5 + iconRandom() * 1.8,
          rf = randomRoof();
        it.push([p[1], () => whouse(c, p[0], p[1], w, 5.3, 4.3, rf)]);
      });
      drawSorted(it);
      const tr = randomRoof();
      wwall(c, 21, 18, 5.5, 5);
      wtower(c, -21, 18, 6, 11, tr);
      wtower(c, 21, 18, 6, 11, tr);
      wtower(c, -5, 22, 6, 11, tr);
      wtower(c, 5, 22, 6, 11, tr);
      wgate(c, 0, 22);
    },
  },
  capitale: {
    n: 'Capitale',
    r: 22,
    d(c, o) {
      seedIconRandom(o);
      wgnd(c, 0, 15, 27, 7.5);
      const v = (iconRandom() * 3) | 0,
        tr = iconRandom() < 0.5 ? '#8a4a3a' : W_SLATE,
        b1 = W_BANNERS[(iconRandom() * W_BANNERS.length) | 0],
        b2 = W_BANNERS[(iconRandom() * W_BANNERS.length) | 0];
      if (v === 0) {
        wtower(c, -11, -3, 6, 14, tr);
        wtower(c, 11, -3, 6, 14, tr);
        wtower(c, 0, -4, 11, 18, null);
        wbanner(c, 0, -23, b1);
        wbanner(c, -11, -25.5, b2);
        wbanner(c, 11, -25.5, b2);
      } else if (v === 1) {
        wtower(c, -8, -6, 7, 12, null);
        wtower(c, 8, -5, 8, 15, tr);
        wtower(c, -1, -2, 9, 20, tr);
        wbanner(c, -1, -36, b1);
        wbanner(c, -8, -19, b2);
      } else {
        for (const x of [-14, -6, 6, 14]) wtower(c, x, -2, 5, 11, tr);
        wtower(c, 0, -3, 12, 19, null);
        wbanner(c, 0, -23, b1);
        wbanner(c, -14, -21, b2);
        wbanner(c, 14, -21, b2);
      }
      const it = [],
        nh = 7 + ((iconRandom() * 4) | 0),
        P = scatterPoints(nh, 20, 5, 8, 6.2);
      for (const p of P) {
        const w = 6.5 + iconRandom() * 1.6,
          rf = randomRoof();
        it.push([p[1], () => whouse(c, p[0], p[1], w, 5.2, 4.2, rf)]);
      }
      if (iconRandom() < 0.6) {
        const sx = (iconRandom() < 0.5 ? -1 : 1) * 15;
        it.push([9, () => wspire(c, sx, 9, 4, 9, W_SLATE)]);
      }
      drawSorted(it);
      wwall(c, 24, 19, 6, 5);
      wtower(c, -24, 19, 6.5, 12, tr);
      wtower(c, 24, 19, 6.5, 12, tr);
      wtower(c, -5.5, 24, 6.5, 12, tr);
      wtower(c, 5.5, 24, 6.5, 12, tr);
      wgate(c, 0, 24);
    },
  },
  chateau: {
    n: 'Château',
    r: 14,
    d(c, o) {
      seedIconRandom(o);
      const tr = randomRoof(),
        bn = W_BANNERS[(iconRandom() * W_BANNERS.length) | 0],
        three = iconRandom() < 0.4;
      wgnd(c, 0, 11, 16, 4.5);
      if (three) wtower(c, 7, 3, 5, 13, tr);
      wtower(c, 0, 6, 9, 13 + iconRandom() * 4, null);
      wbanner(c, 0, -14, bn);
      fillShapeInMapStyle(c, rectPath(c, -9, 2, 18, 9), W_STONE);
      for (let k = -9; k < 8.5; k += 3) fillShapeInMapStyle(c, rectPath(c, k, 0.2, 1.7, 1.9), W_STONE, false);
      wgate(c, 0, 11);
      wtower(c, -10, 12, 6, 12, tr);
      wtower(c, 10, 12, 6, 12, tr);
      if (iconRandom() < 0.5) wtree(c, 13, 12, 2.6, W_TREES[(iconRandom() * 5) | 0]);
    },
  },
  tour: {
    n: 'Tour',
    r: 12,
    d(c, o) {
      seedIconRandom(o);
      wgnd(c, 0, 10, 8, 2.6);
      const cr = iconRandom() < 0.3;
      wtower(c, 0, 10, 7, 14 + iconRandom() * 4, cr ? null : randomRoof());
      if (iconRandom() < 0.5) wtree(c, 6, 11, 2.4, W_TREES[(iconRandom() * 5) | 0]);
      c.fillStyle = 'rgba(60,75,90,.8)';
      c.fillRect(-1, -1, 2, 2.4);
    },
  },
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
    /**
     * Pont vu en 3/4, comme les autres lieux : tablier vu d'en haut et flanc
     * (arches en pierre ou chevalets en bois) toujours tourné vers le bas de
     * l'écran, quel que soit l'angle du pont. o.span étire le tablier.
     */
    d(c, o) {
      seedIconRandom(o);
      const wood = (o.v || 0) < 0.4,
        hl = 12 * Math.max(1, o.span || 1),
        Wd = 3.4,
        D = 5.2,
        r = o.r || 0,
        dx = Math.sin(r) * D,
        dy = Math.cos(r) * D,
        deck = wood ? '#b08a57' : '#ddd2bc',
        side = wood ? '#7c5a3a' : '#bcae94',
        sideDark = wood ? '#5e4329' : '#9d8f76',
        rail = wood ? '#7a5a3c' : '#b5a990';
      // point du flanc : (u le long du pont, bord yE) descendu de t (0 = tablier, 1 = pied)
      const F = (u, yE, t): [number, number] => [u + dx * t, yE + dy * t];
      // ombre portée sur l'eau
      c.globalAlpha = 0.22;
      c.fillStyle = '#1e2a2e';
      c.beginPath();
      for (const [x, y] of [
        [-hl, -Wd],
        [hl, -Wd],
        [hl, Wd],
        [-hl, Wd],
      ])
        c.lineTo(x + dx * 1.7, y + dy * 1.7);
      c.closePath();
      c.fill();
      c.globalAlpha = 1;
      // flanc d'extrémité visible
      if (Math.abs(dx) > D * 0.15) {
        const ex = dx > 0 ? hl : -hl;
        fillShapeInMapStyle(c, polyPath(c, [ex, -Wd, ex, Wd, ...F(ex, Wd, 1), ...F(ex, -Wd, 1)]), sideDark, false);
      }
      // flanc long visible : maçonnerie à arches ou chevalets de bois
      if (Math.abs(dy) > D * 0.15) {
        const yE = dy > 0 ? Wd : -Wd,
          nA = Math.max(1, Math.round((hl * 2) / 9)),
          aw = (hl * 2) / nA;
        fillShapeInMapStyle(c, polyPath(c, [-hl, yE, hl, yE, ...F(hl, yE, 1), ...F(-hl, yE, 1)]), side, false);
        c.lineJoin = 'round';
        if (wood) {
          c.strokeStyle = '#4a3420';
          c.lineWidth = 0.55;
          c.beginPath();
          for (let k = 0; k <= nA; k++) {
            const u = -hl + k * aw;
            c.moveTo(...F(u, yE, 0.25));
            c.lineTo(...F(u, yE, 1.35));
            if (k < nA) {
              c.moveTo(...F(u, yE, 0.35));
              c.lineTo(...F(u + aw, yE, 1));
              c.moveTo(...F(u + aw, yE, 0.35));
              c.lineTo(...F(u, yE, 1));
            }
          }
          c.stroke();
        } else {
          // arches : ouvertures sombres, reflet clair sous chacune
          for (let k = 0; k < nA; k++) {
            const u0 = -hl + k * aw + aw * 0.16,
              u1 = -hl + (k + 1) * aw - aw * 0.16,
              um = (u0 + u1) / 2;
            c.fillStyle = 'rgba(38,52,58,.72)';
            c.beginPath();
            c.moveTo(...F(u0, yE, 1.02));
            c.lineTo(...F(u0, yE, 0.62));
            c.quadraticCurveTo(...F(um, yE, 0.02), ...F(u1, yE, 0.62));
            c.lineTo(...F(u1, yE, 1.02));
            c.closePath();
            c.fill();
            c.strokeStyle = 'rgba(238,246,250,.6)';
            c.lineWidth = 0.5;
            c.beginPath();
            c.moveTo(...F(u0 + 0.6, yE, 1.25));
            c.lineTo(...F(u1 - 0.6, yE, 1.25));
            c.stroke();
          }
          // assises de pierre
          c.strokeStyle = 'rgba(90,78,60,.45)';
          c.lineWidth = 0.35;
          c.beginPath();
          c.moveTo(...F(-hl, yE, 0.3));
          c.lineTo(...F(hl, yE, 0.3));
          c.stroke();
        }
        c.strokeStyle = W_INK;
        c.lineWidth = 0.6;
        c.beginPath();
        c.moveTo(...F(-hl, yE, 1));
        c.lineTo(...F(-hl, yE, 0));
        c.moveTo(...F(hl, yE, 0));
        c.lineTo(...F(hl, yE, 1));
        c.stroke();
      }
      // tablier vu d'en haut
      fillShapeInMapStyle(c, rectPath(c, -hl, -Wd, hl * 2, Wd * 2), deck);
      const s = [];
      if (wood) {
        for (let x = -hl + 2; x < hl; x += 2.4) s.push([x, -Wd, x, Wd]);
      } else {
        for (let x = -hl + 4; x < hl - 1; x += 6) s.push([x, -Wd, x, Wd]);
      }
      wline(c, wood ? '#6b4e34' : '#9a8d78', 0.4, 0.55, s);
      // parapets : bande sur chaque bord, celui du fond un peu plus sombre
      fillShapeInMapStyle(c, rectPath(c, -hl, -Wd - 0.8, hl * 2, 1.4), rail, false);
      fillShapeInMapStyle(c, rectPath(c, -hl, Wd - 0.6, hl * 2, 1.4), rail, false);
      c.strokeStyle = W_INK;
      c.lineWidth = 0.6;
      c.strokeRect(-hl, -Wd - 0.8, hl * 2, Wd * 2 + 1.6);
    },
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
      fillShapeInMapStyle(c, polyPath(c, [6, -6, 12, -4.6, 10.4, -3.6, 12, -2.6, 6, -2.6]), W_BANNERS[(iconRandom() * W_BANNERS.length) | 0]);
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
  navire: {
    n: 'Navire',
    r: 13,
    d(c, o) {
      seedIconRandom(o);
      wwater(c, 0, 9, 16, 4);
      fillShapeInMapStyle(c, polyPath(c, [-13, 4, 13, 4, 9, 9.5, -9, 9.5]), '#8a5d3b');
      wline(c, '#5b4128', 0.5, 0.7, [[-12, 6, 12, 6]]);
      wline(c, '#4a3a30', 1, 1, [
        [0, 4, 0, -14],
        [-6, 4, -6, -6],
      ]);
      fillShapeInMapStyle(
        c,
        () => {
          c.moveTo(0.8, -13);
          c.quadraticCurveTo(10, -5, 0.8, 2);
          c.closePath();
        },
        '#f1e6cf',
      );
      fillShapeInMapStyle(
        c,
        () => {
          c.moveTo(-5.4, -5.5);
          c.quadraticCurveTo(1, -1, -5.4, 2.5);
          c.closePath();
        },
        '#f1e6cf',
      );
      fillShapeInMapStyle(c, polyPath(c, [0, -14, 5, -13, 0, -12]), W_RED, false);
    },
  },
  rose: {
    n: 'Rose des vents',
    r: 40,
    d(c) {
      const R = 38;
      circlePath(c, 0, 0, R * 0.62);
      fillStroke(c, 'rgba(246,239,222,.5)', INK, 0.8);
      circlePath(c, 0, 0, R * 0.7);
      fillStroke(c, null, INK, 0.5);
      const pt = (a, len, wid) => {
        const tx = Math.cos(a) * len,
          ty = Math.sin(a) * len,
          lx = Math.cos(a - Math.PI / 2) * wid,
          ly = Math.sin(a - Math.PI / 2) * wid;
        polygonPath(c, [0, 0, tx, ty, lx, ly]);
        fillStroke(c, '#3a302a', INK, 0.6);
        polygonPath(c, [0, 0, tx, ty, -lx, -ly]);
        fillStroke(c, '#f1e8d2', INK, 0.6);
      };
      for (let k = 0; k < 4; k++) pt(Math.PI / 4 + (k * Math.PI) / 2, R * 0.55, R * 0.1);
      for (let k = 0; k < 4; k++) pt((k * Math.PI) / 2 - Math.PI / 2, R, R * 0.15);
      c.fillStyle = INK;
      c.font = `700 ${R * 0.3}px Cinzel,serif`;
      c.textAlign = 'center';
      c.textBaseline = 'alphabetic';
      c.fillText('N', 0, -R - 3);
    },
  },
  ...SEA_ASSETS,
  ...LANDMARKS,
  ...RUINS_CAMPS,
};
