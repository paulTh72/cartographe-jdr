/**
 * city-fill.service
 * Remplissage de zones de ville.
 */
import { TAU } from '../core/constants.js';
import { appState } from '../core/state.js';
import { distToPolyline, distToSegment, randomAt, pointInPolygon, round1, newUniqueId } from '../core/utils/math.util.js';
import { assetDefinition } from '../drawing/assets.js';
import { FOOTPATH, STREET_PATHS } from '../models/city-automation.model.js';
import { toolOptions } from '../models/editor.model.js';
import { pushUndo, updateUndoButtons } from './history.service.js';
import { requestMapRedraw } from './scene.service.js';
import { markMapModified } from './storage.service.js';
import { renderRegion } from './terrain-render.service.js';
import { toast } from '../shared/toast.service.js';

export function fillZone(poly) {
  const kind = toolOptions.cityFillKind,
    hwC = { rue: 8.5, ruelle: 4.5, sente: 2.5, rempart: 6, palissade: 2, riviere: 15, quai: 7, ponton: 4.5 };
  pushUndo();
  let n = 0,
    cellsCh = false;
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  for (const [a, b] of poly) {
    x0 = Math.min(x0, a);
    y0 = Math.min(y0, b);
    x1 = Math.max(x1, a);
    y1 = Math.max(y1, b);
  }
  const okP = (x, y, r) => {
    if (!pointInPolygon(x, y, poly) || x < r || y < r || x > appState.currentMap.w * appState.cellSize - r || y > appState.currentMap.h * appState.cellSize - r) return false;
    for (const p of appState.currentMap.paths)
      if (distToPolyline(x, y, p.pts) < (hwC[p.t] || 4) * (p.w || 1) + r * 0.72) return false;
    for (const o of appState.currentMap.objs) {
      if (o.t === 'text') continue;
      const d = assetDefinition(o.t);
      if (d && Math.hypot(x - o.x, y - o.y) < (d.r * (o.s || 1) + r) * 0.8) return false;
    }
    return true;
  };
  const add = (t, x, y, ang, sc) => {
    appState.currentMap.objs.push({
      id: newUniqueId(),
      t,
      x: round1(x),
      y: round1(y),
      r: ang,
      s: sc || 1,
      v: Math.random(),
      label: '',
      note: '',
    });
    n++;
  };
  const nearAng = (x, y) => {
    let best = 1e9,
      a = Math.random() * TAU;
    for (const p of appState.currentMap.paths) {
      if (p.t === 'riviere' || p.t === 'rempart' || p.t === 'palissade') continue;
      for (let i = 1; i < p.pts.length; i++) {
        const d = distToSegment(x, y, p.pts[i - 1][0], p.pts[i - 1][1], p.pts[i][0], p.pts[i][1]);
        if (d < best) {
          best = d;
          a = Math.atan2(p.pts[i][1] - p.pts[i - 1][1], p.pts[i][0] - p.pts[i - 1][0]);
        }
      }
    }
    return a;
  };
  const pickT = (L) => {
    let r = Math.random();
    for (const it of L) {
      r -= it[2];
      if (r <= 0) return it;
    }
    return L[0];
  };
  const rnd = () => [x0 + Math.random() * (x1 - x0), y0 + Math.random() * (y1 - y0)];
  if (kind === 'bois') {
    for (let t = 0; t < 600; t++) {
      const [x, y] = rnd();
      const sc = 0.7 + Math.random() * 0.6;
      if (okP(x, y, 7 * sc)) add(Math.random() < 0.85 ? 'arbre' : 'buisson', x, y, Math.random() * TAU, sc);
    }
  } else if (kind === 'ferme') {
    const W = appState.currentMap.w;
    for (let y = Math.floor(y0 / appState.cellSize); y <= Math.floor(y1 / appState.cellSize); y++)
      for (let x = Math.floor(x0 / appState.cellSize); x <= Math.floor(x1 / appState.cellSize); x++) {
        if (x < 0 || y < 0 || x >= W || y >= appState.currentMap.h) continue;
        if (pointInPolygon((x + 0.5) * appState.cellSize, (y + 0.5) * appState.cellSize, poly) && appState.currentMap.cells[y * W + x] !== 'e') {
          appState.currentMap.cells[y * W + x] = randomAt(x >> 2, y >> 2, 5) < 0.15 ? 'k' : 'f';
          cellsCh = true;
        }
      }
    let g2 = 0;
    for (let t = 0; t < 80 && g2 < 3; t++) {
      const [x, y] = rnd();
      if (okP(x, y, 20)) {
        add(Math.random() < 0.6 ? 'grange' : 'maisonL', x, y, nearAng(x, y), 1);
        g2++;
      }
    }
    for (let t = 0; t < 120; t++) {
      const [x, y] = rnd();
      if (okP(x, y, 8) && Math.random() < 0.5) add('arbre', x, y, Math.random() * TAU, 0.8);
    }
  } else {
    const T =
      kind === 'riche'
        ? [
            ['demeure', 22, 0.45],
            ['maison', 12, 0.35],
            ['maisonL', 15, 0.2],
          ]
        : [
            ['maison', 12, 0.62],
            ['maisonL', 15, 0.28],
            ['taverne', 15, 0.03],
            ['forge', 13, 0.07],
          ];
    for (const p of appState.currentMap.paths) {
      if (![...STREET_PATHS, FOOTPATH].includes(p.t)) continue;
      for (let i = 1; i < p.pts.length; i++) {
        const a = p.pts[i - 1],
          b = p.pts[i],
          L = Math.hypot(b[0] - a[0], b[1] - a[1]),
          ang = Math.atan2(b[1] - a[1], b[0] - a[0]),
          nx = -Math.sin(ang),
          ny = Math.cos(ang);
        for (let t = 11; t < L; t += 21) {
          const px = a[0] + ((b[0] - a[0]) * t) / L,
            py = a[1] + ((b[1] - a[1]) * t) / L;
          for (const sd of [-1, 1]) {
            const it = pickT(T),
              off2 = hwC[p.t] * (p.w || 1) + (it[0] === 'demeure' ? 18 : 10) + Math.random() * 3,
              x = px + nx * sd * off2,
              y = py + ny * sd * off2;
            if (okP(x, y, it[1])) add(it[0], x, y, ang + (Math.random() - 0.5) * 0.12, 1);
          }
        }
      }
    }
    for (let t = 0; t < 700; t++) {
      const [x, y] = rnd(),
        it = pickT(T);
      if (okP(x, y, it[1])) add(it[0], x, y, nearAng(x, y) + (Math.random() - 0.5) * 0.15, 1);
    }
    if (kind === 'riche')
      for (let t = 0; t < 80; t++) {
        const [x, y] = rnd();
        if (okP(x, y, 7)) add('arbre', x, y, Math.random() * TAU, 0.7);
      }
  }
  if (cellsCh) renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
  if (!n && !cellsCh) {
    appState.undoStack.pop();
    updateUndoButtons();
    toast('Pas de place libre dans cette zone');
    requestMapRedraw();
    return;
  }
  markMapModified();
  requestMapRedraw();
  toast(
    n +
      ' élément' +
      (n > 1 ? 's' : '') +
      ' ajouté' +
      (n > 1 ? 's' : '') +
      (cellsCh ? ' et champs semés' : ''),
  );
}
