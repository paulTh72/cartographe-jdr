/**
 * scene.service
 * Composition de la scène et boucle de rendu.
 */
import { drawShips, paperGrain } from '../drawing/brigandine-extras.drawing.js';
import { BLASON_T, drawBlason } from '../drawing/blason.drawing.js';
import { renderStyle } from '../core/render-style.js';
import { TOWN_RANK, SETTLE } from '../models/asset.model.js';
import { drawMeasure } from '../drawing/measure.drawing.js';
import { useStyle } from '../core/render-style.js';
import { activePointers } from '../components/map-canvas/map-canvas.component.js';
import { syncSelBar } from '../components/selection-bar/selection-bar.component.js';
import { INK } from '../core/constants.js';
import { state } from '../core/state.js';
import { assetDef, iconScale } from '../drawing/assets.js';
import { drawLayout, hatch, paperNight, paperOld } from '../drawing/layout.drawing.js';
import { drawNote, drawNotes } from '../drawing/notes.drawing.js';
import { drawPath, trace } from '../drawing/paths.drawing.js';
import { circlePath } from '../drawing/primitives.js';
import { drawLabel, drawText, fontOf } from '../drawing/text.drawing.js';
import { seedFrom } from '../drawing/watercolor.js';
import { options } from '../models/editor.model.js';
import { STYLEF, currentLayout } from '../models/layout.model.js';
import { PATH_LAYER } from '../models/path.model.js';
import { brushR, curPath, eraseRadius, visPath } from './editing.service.js';
import { drawZones } from './region.service.js';
import { mipFor } from './terrain-render.service.js';
import { toWorld } from './view.service.js';
import { harborOf, wetAt } from './harbor.service.js';
import { drawFortBack, drawFortFront, drawMineBack, drawMineFront, drawPort, drawSainteBack, roleGlyph } from '../drawing/city-roles.js';

/** Lieux qui arborent le fanion de leur royaume (styles qui le demandent). */
const FLAG_T = new Set([...SETTLE, 'chateau', 'tour', 'poste']);

/** Couleur du royaume sous un lieu, s'il y en a un. */
function realmColAt(o) {
  if (!state.map.realm || !state.map.realms) return null;
  const x = Math.floor(o.x / state.cellSize),
    y = Math.floor(o.y / state.cellSize);
  if (x < 0 || y < 0 || x >= state.map.w || y >= state.map.h) return null;
  const code = state.map.realm[y * state.map.w + x],
    r = state.map.realms.find((q) => q.c === code);
  return r ? r.col : null;
}

/** Fanion de nation, planté en haut à droite de l'icône. */
function nationFlag(c, r, col) {
  const x = r * 0.55,
    y0 = -r * 0.35,
    y1 = -r * 1.3;
  c.strokeStyle = '#1c1a2a';
  c.lineWidth = 1.1;
  c.beginPath();
  c.moveTo(x, y0);
  c.lineTo(x, y1);
  c.stroke();
  c.beginPath();
  c.moveTo(x, y1);
  c.lineTo(x + r * 0.62, y1 + r * 0.2);
  c.lineTo(x, y1 + r * 0.42);
  c.closePath();
  c.fillStyle = col;
  c.fill();
  c.lineWidth = 0.8;
  c.stroke();
}

/** Étoile noire des villes (style Brigandine) ; cerclée pour la capitale. */
export function townStar(c, t) {
  const rk = TOWN_RANK[t] ?? 2,
    R = 4.2 + rk * 0.9,
    r = R * 0.5;
  c.beginPath();
  for (let k = 0; k < 12; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 6,
      q = k % 2 ? r : R;
    k ? c.lineTo(Math.cos(a) * q, Math.sin(a) * q) : c.moveTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  c.closePath();
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(255,255,255,.9)';
  c.lineWidth = 2.2;
  c.stroke();
  c.fillStyle = '#141414';
  c.fill();
  if (t === 'capitale') {
    c.strokeStyle = '#141414';
    c.lineWidth = 1.3;
    c.beginPath();
    c.arc(0, 0, R + 3, 0, Math.PI * 2);
    c.stroke();
  }
}

/** Point de ville des cartes peintes : noir cerclé de blanc, double cercle pour la capitale. */
export function townDot(c, t) {
  const rk = TOWN_RANK[t] ?? 2,
    r = 1.8 + rk * 0.45;
  c.beginPath();
  c.arc(0, 0, r + 1.1, 0, Math.PI * 2);
  c.fillStyle = 'rgba(255,250,240,.95)';
  c.fill();
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fillStyle = '#1a1410';
  c.fill();
  if (rk >= 4) {
    c.strokeStyle = '#1a1410';
    c.lineWidth = 1.1;
    c.beginPath();
    c.arc(0, 0, r + 3, 0, Math.PI * 2);
    c.stroke();
  }
}

/** Signes de vocation (ancre, tour…) à droite d'une étoile ou d'un point de ville. */
function townGlyphs(c, t, star, port, role) {
  const list = [port ? 'port' : '', role || ''].filter(Boolean);
  if (!list.length) return;
  const rk = TOWN_RANK[t] ?? 2,
    rr = star ? 4.2 + rk * 0.9 : 1.8 + rk * 0.45,
    s = star ? 3.2 : 3,
    ink = star ? '#141414' : '#1a1410';
  list.forEach((g, i) => {
    c.save();
    c.translate(rr + (star ? 3.5 : 4.5) + i * s * 2.3, rr * 0.2 + 3);
    roleGlyph(c, g as any, s, ink, 'rgba(255,250,240,.95)');
    c.restore();
  });
}

/** Icône illustrée d'un lieu habité, avec son port et sa vocation (`k` : échelle de l'icône). */
function drawSettlement(c, o, d, hb, k) {
  const rank = TOWN_RANK[o.t] ?? 2,
    R = d.r,
    role = o.role,
    mineSide = hb && (hb.side === 1 || hb.side === -1) ? -hb.side : -1;
  let spot = null,
    wet = null;
  if (hb) {
    // repère de l'icône → carte (et retour), rotation et échelle comprises
    const cs = Math.cos(o.r || 0),
      sn = Math.sin(o.r || 0);
    // marge d'une demi-case : le trait de côte dessiné est lissé, pas en escalier
    const m = state.cellSize * 0.6,
      wetW = (X, Y) => wetAt(X, Y) && wetAt(X + m, Y) && wetAt(X - m, Y) && wetAt(X, Y + m) && wetAt(X, Y - m);
    wet = (x, y) => wetW(o.x + (cs * x - sn * y) * k, o.y + (sn * x + cs * y) * k);
    let river = null;
    if (hb.river) {
      const dx = (hb.river[0] - o.x) / k,
        dy = (hb.river[1] - o.y) / k;
      river = [cs * dx + sn * dy, -sn * dx + cs * dy];
    }
    spot = { side: hb.side, sea: hb.sea, river };
  }
  if (spot) drawPort(c, R, rank, spot, wet, 'back');
  if (role === 'fort') drawFortBack(c, R, rank);
  else if (role === 'sainte') drawSainteBack(c, R, rank);
  else if (role === 'mine') drawMineBack(c, R, rank, mineSide);
  d.d(c, o);
  if (spot) drawPort(c, R, rank, spot, wet, 'front');
  if (role === 'fort') drawFortFront(c, R, rank);
  else if (role === 'mine') drawMineFront(c, R, rank, mineSide);
}

/** Bords assombris (parchemin roussi) des styles qui le demandent. */
function vignette(c, Wu, Hu) {
  const V = renderStyle.current.vignette,
    sz = Math.min(Wu, Hu) * V.size;
  const band = (x0, y0, x1, y1, rx, ry, rw, rh) => {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, V.col + '.55)');
    g.addColorStop(0.35, V.col + '.22)');
    g.addColorStop(1, V.col + '0)');
    c.fillStyle = g;
    c.fillRect(rx, ry, rw, rh);
  };
  band(0, 0, sz, 0, 0, 0, sz, Hu);
  band(Wu, 0, Wu - sz, 0, Wu - sz, 0, sz, Hu);
  band(0, 0, 0, sz, 0, 0, Wu, sz);
  band(0, Hu, 0, Hu - sz, 0, Hu - sz, Wu, sz);
  // liseré brûlé
  c.strokeStyle = V.col + '.7)';
  c.lineWidth = Math.max(2, sz * 0.06);
  c.strokeRect(0, 0, Wu, Hu);
}

export function drawScene(c, exp, vis) {
  useStyle(state.map.style);
  const Wu = state.map.w * state.cellSize,
    Hu = state.map.h * state.cellSize,
    kind = state.map.kind;
  if (!exp) {
    c.fillStyle = 'rgba(0,0,0,.4)';
    c.fillRect(5, 7, Wu, Hu);
  }
  c.imageSmoothingEnabled = true;
  c.drawImage(exp ? state.offCanvas : mipFor((state.view.s * state.pixelRatio) / state.offScale), 0, 0, Wu, Hu);
  paperNight(c, Wu, Hu);
  if (renderStyle.current.vignette) vignette(c, Wu, Hu);
  if (renderStyle.current.grain && kind === 'world') paperGrain(c, Wu, Hu);
  if (renderStyle.current.ships && kind === 'world' && !options.hide.lieux) drawShips(c, 1);
  hatch(c, Wu, Hu);
  c.save();
  c.beginPath();
  c.rect(0, 0, Wu, Hu);
  c.clip();
  const ps = state.map.paths.filter(visPath).sort((a, b) => (PATH_LAYER[a.t] || 0) - (PATH_LAYER[b.t] || 0));
  // par couche : tous les dessous (berges, bas-côtés), puis tous les dessus, pour des raccords propres
  for (let i = 0; i < ps.length; ) {
    let j = i;
    while (j < ps.length && (PATH_LAYER[ps[j].t] || 0) === (PATH_LAYER[ps[i].t] || 0)) j++;
    for (let k = i; k < j; k++) drawPath(c, ps[k], kind, 0);
    for (let k = i; k < j; k++) drawPath(c, ps[k], kind, 1);
    i = j;
  }
  if (state.gesture && state.gesture.type === 'trace' && state.gesture.pts.length > 1) drawPath(c, { t: curPath(), pts: state.gesture.pts, w: options.pw }, kind);
  if (state.gesture && (state.gesture.type === 'lasso' || state.gesture.type === 'flasso') && state.gesture.pts.length > 1) {
    const p = state.gesture.pts;
    c.beginPath();
    c.moveTo(p[0][0], p[0][1]);
    for (const q of p) c.lineTo(q[0], q[1]);
    c.closePath();
    c.fillStyle =
      state.gesture.type === 'flasso'
        ? 'rgba(224,150,60,.35)'
        : options.shapeAdd
          ? 'rgba(179,204,132,.55)'
          : 'rgba(70,120,150,.55)';
    c.fill();
    c.lineJoin = 'round';
    c.strokeStyle = INK;
    c.lineWidth = 2 / state.view.s;
    c.setLineDash([]);
    c.stroke();
    c.setLineDash([6 / state.view.s, 5 / state.view.s]);
    c.strokeStyle = '#fff';
    c.beginPath();
    c.moveTo(p[p.length - 1][0], p[p.length - 1][1]);
    c.lineTo(p[0][0], p[0][1]);
    c.stroke();
    c.setLineDash([]);
  }
  const inV = (o, r) =>
    !vis || (o.x + r > vis[0] && o.x - r < vis[2] && o.y + r > vis[1] && o.y - r < vis[3]);
  if (!options.hide.lieux)
    for (const o of state.map.objs) {
      if (o.t === 'text') continue;
      const d = assetDef(o.t);
      if (!d) continue;
      const s = iconScale(o, d, exp);
      seedFrom(o);
      if (!inV(o, d.r * s * 1.6 + 30)) continue;
      c.save();
      c.translate(o.x, o.y);
      c.rotate(o.r || 0);
      c.scale(s, s);
      const town = kind === 'world' && SETTLE.includes(o.t),
        hb = town ? harborOf(o, d.r) : null;
      if ((renderStyle.current.stars || renderStyle.current.dots) && town && state.map.icons !== 'blason') {
        if (renderStyle.current.stars) townStar(c, o.t);
        else townDot(c, o.t);
        townGlyphs(c, o.t, renderStyle.current.stars, hb, o.role);
        c.restore();
        continue;
      }
      if (state.map.icons === 'blason' && kind === 'world' && BLASON_T.has(o.t)) {
        drawBlason(c, o, realmColAt(o), town ? { port: !!hb, role: o.role } : null);
        c.restore();
        continue;
      }
      if (town) drawSettlement(c, o, d, hb, s);
      else d.d(c, o);
      if (renderStyle.current.flags && kind === 'world' && FLAG_T.has(o.t)) {
        const col = realmColAt(o);
        if (col) nationFlag(c, d.r, col);
      }
      c.restore();
    }
  if (!options.hide.lieux)
    for (const o of state.map.objs) {
      if (o.t === 'text' || !o.label) continue;
      const d = assetDef(o.t);
      if (d && inV(o, d.r * iconScale(o, d, exp) + 90)) drawLabel(c, o, d, kind, iconScale(o, d, exp), exp);
    }
  if (!options.hide.textes) for (const o of state.map.objs) if (o.t === 'text') drawText(c, o);
  drawNotes(c, exp);
  if (state.gesture && state.gesture.type === 'annot' && state.gesture.pts.length > 1) drawNote(c, { t: options.annT, pts: state.gesture.pts, col: options.annCol });
  if (state.gesture && state.gesture.type === 'acirc' && state.gesture.r > 0)
    drawNote(c, { t: 'circle', x: state.gesture.x, y: state.gesture.y, r: state.gesture.r, col: options.annCol });
  if (!exp) drawZones(c);
  if (options.grid && !exp) {
    c.strokeStyle = 'rgba(40,30,20,.2)';
    c.lineWidth = 1 / state.view.s;
    c.beginPath();
    for (let x = 0; x <= Wu; x += 16) {
      c.moveTo(x, 0);
      c.lineTo(x, Hu);
    }
    for (let y = 0; y <= Hu; y += 16) {
      c.moveTo(0, y);
      c.lineTo(Wu, y);
    }
    c.stroke();
  }
  c.restore();
  paperOld(c, Wu, Hu);
  drawLayout(c, Wu, Hu);
}

export function render() {
  state.redrawPending = false;
  syncSelBar();
  if (state.map) {
    useStyle(state.map.style);
    const sf = [STYLEF[currentLayout().style] || '', renderStyle.current.mono ? 'grayscale(1)' : ''].filter(Boolean).join(' ');
    if (state.canvas.style.filter !== sf) state.canvas.style.filter = sf;
  }
  const w = state.canvas.clientWidth,
    h = state.canvas.clientHeight;
  state.ctx.setTransform(state.pixelRatio, 0, 0, state.pixelRatio, 0, 0);
  state.ctx.clearRect(0, 0, w, h);
  if (!state.map) return;
  state.ctx.save();
  state.ctx.translate(state.view.x, state.view.y);
  state.ctx.scale(state.view.s, state.view.s);
  const vis = [-state.view.x / state.view.s, -state.view.y / state.view.s, (w - state.view.x) / state.view.s, (h - state.view.y) / state.view.s];
  drawScene(state.ctx, false, vis);
  if (state.tool === 'measure' || (state.travelSteps && state.travelSteps.length)) drawMeasure(state.ctx);
  if (state.selection && !state.presenting) {
    state.ctx.strokeStyle = '#e0503c';
    state.ctx.lineWidth = 1.6 / state.view.s;
    state.ctx.setLineDash([5 / state.view.s, 4 / state.view.s]);
    if (state.selection.k === 'obj') {
      const o = state.selection.o;
      if (o.t === 'text') {
        const b = textBox(o);
        state.ctx.save();
        state.ctx.translate(o.x, o.y);
        state.ctx.rotate(o.r || 0);
        state.ctx.strokeRect(-b.w / 2 - 5, -b.h * 0.65 - 3, b.w + 10, b.h * 1.3 + 6);
        state.ctx.restore();
      } else {
        const d = assetDef(o.t);
        if (o.span > 1) {
          const k = iconScale(o, d, false),
            hl = (12 * o.span + 3) * k + 5 / state.view.s,
            hh = 6 * k + 5 / state.view.s;
          state.ctx.save();
          state.ctx.translate(o.x, o.y);
          state.ctx.rotate(o.r || 0);
          state.ctx.strokeRect(-hl, -hh, hl * 2, hh * 2);
          state.ctx.restore();
        } else {
          circlePath(state.ctx, o.x, o.y, d.r * iconScale(o, d, false) + 5 / state.view.s);
          state.ctx.stroke();
        }
      }
    } else if (state.selection.k === 'path') {
      state.ctx.lineWidth = 2.4 / state.view.s;
      trace(state.ctx, state.selection.p.pts);
      state.ctx.stroke();
    } else if (state.selection.k === 'multi') {
      for (const o of state.selection.list) {
        const d = assetDef(o.t),
          r = o.t === 'text' ? Math.max(10, textBox(o).w / 2) : d.r * iconScale(o, d, false);
        circlePath(state.ctx, o.x, o.y, r + 4 / state.view.s);
        state.ctx.stroke();
      }
      const [a, b, c2, d2] = state.selection.rect;
      state.ctx.globalAlpha = 0.6;
      state.ctx.strokeRect(a, b, c2 - a, d2 - b);
      state.ctx.globalAlpha = 1;
    }
    state.ctx.setLineDash([]);
  }
  if (state.gesture && (state.gesture.type === 'box' || state.gesture.type === 'rbox')) {
    state.ctx.setLineDash([6 / state.view.s, 4 / state.view.s]);
    state.ctx.strokeStyle = '#e0503c';
    state.ctx.lineWidth = 1.6 / state.view.s;
    state.ctx.fillStyle = 'rgba(224,80,60,.08)';
    const x0 = Math.min(state.gesture.w0.x, state.gesture.w1.x),
      y0 = Math.min(state.gesture.w0.y, state.gesture.w1.y),
      ww = Math.abs(state.gesture.w1.x - state.gesture.w0.x),
      hh2 = Math.abs(state.gesture.w1.y - state.gesture.w0.y);
    state.ctx.fillRect(x0, y0, ww, hh2);
    state.ctx.strokeRect(x0, y0, ww, hh2);
    state.ctx.setLineDash([]);
  }
  if (
    state.hover &&
    !state.presenting &&
    !state.handMode &&
    ((state.tool === 'paint' && !options.fill) ||
      (state.tool === 'realm' && !options.fill) ||
      state.tool === 'erase' ||
      (state.tool === 'trace' && options.traceErase) ||
      state.tool === 'deco' ||
      (state.tool === 'shape' && options.shapeMode === 'brush')) &&
    !activePointers.size
  ) {
    const w2 = toWorld(state.hover.x, state.hover.y);
    const R =
      state.tool === 'erase' || state.tool === 'trace'
        ? eraseRadius()
        : state.tool === 'deco'
          ? options.size * 16 * 0.5
          : (brushR(options.size) + 0.6) * state.cellSize;
    circlePath(state.ctx, w2.x, w2.y, R);
    state.ctx.strokeStyle = 'rgba(255,255,255,.85)';
    state.ctx.lineWidth = 1.5 / state.view.s;
    state.ctx.stroke();
    state.ctx.strokeStyle = 'rgba(0,0,0,.5)';
    state.ctx.lineWidth = 0.7 / state.view.s;
    state.ctx.stroke();
  }
  // cercle de la gomme sous le doigt pendant qu'on gomme (écran tactile : pas de survol)
  if (state.gesture && state.gesture.type === 'erase' && state.gesture.last && !state.presenting) {
    circlePath(state.ctx, state.gesture.last.x, state.gesture.last.y, eraseRadius());
    state.ctx.fillStyle = 'rgba(224,80,60,.12)';
    state.ctx.fill();
    state.ctx.strokeStyle = 'rgba(224,80,60,.9)';
    state.ctx.lineWidth = 1.8 / state.view.s;
    state.ctx.stroke();
  }
  state.ctx.restore();
}

export const requestRedraw = () => {
  if (!state.redrawPending) {
    state.redrawPending = true;
    requestAnimationFrame(render);
  }
};

export function textBox(o) {
  state.ctx.save();
  state.ctx.font = fontOf(o);
  const w = state.ctx.measureText(o.text || '').width * (o.font === 'titre' ? 1.12 : 1);
  state.ctx.restore();
  return { w, h: o.size };
}
