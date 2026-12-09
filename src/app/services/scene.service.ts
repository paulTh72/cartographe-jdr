/**
 * scene.service
 * Composition de la scène et boucle de rendu.
 */
import { drawShips, paperGrain } from '../drawing/brigandine-extras.drawing.js';
import { BLASON_T, drawBlason } from '../drawing/blason.drawing.js';
import { RS } from '../core/render-style.js';
import { RANK, SETTLE } from '../models/asset.model.js';
import { drawMeasure } from '../drawing/measure.drawing.js';
import { useStyle } from '../core/render-style.js';
import { ptrs } from '../components/map-canvas/map-canvas.component.js';
import { syncSelBar } from '../components/selection-bar/selection-bar.component.js';
import { INK } from '../core/constants.js';
import { st } from '../core/state.js';
import { defOf, vsc } from '../drawing/assets.js';
import { drawLayout, hatch, paperNight, paperOld } from '../drawing/layout.drawing.js';
import { drawNote, drawNotes } from '../drawing/notes.drawing.js';
import { drawPath, trace } from '../drawing/paths.drawing.js';
import { circ } from '../drawing/primitives.js';
import { drawLabel, drawText, fontOf } from '../drawing/text.drawing.js';
import { seedOf } from '../drawing/watercolor.js';
import { opt } from '../models/editor.model.js';
import { STYLEF, lay } from '../models/layout.model.js';
import { LAYER } from '../models/path.model.js';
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
  if (!st.M.realm || !st.M.realms) return null;
  const x = Math.floor(o.x / st.CS),
    y = Math.floor(o.y / st.CS);
  if (x < 0 || y < 0 || x >= st.M.w || y >= st.M.h) return null;
  const code = st.M.realm[y * st.M.w + x],
    r = st.M.realms.find((q) => q.c === code);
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
  const rk = RANK[t] ?? 2,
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
  const rk = RANK[t] ?? 2,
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
  const rk = RANK[t] ?? 2,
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
  const rank = RANK[o.t] ?? 2,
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
    const m = st.CS * 0.6,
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
export function vignette(c, Wu, Hu) {
  const V = RS.s.vignette,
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
  useStyle(st.M.style);
  const Wu = st.M.w * st.CS,
    Hu = st.M.h * st.CS,
    kind = st.M.kind;
  if (!exp) {
    c.fillStyle = 'rgba(0,0,0,.4)';
    c.fillRect(5, 7, Wu, Hu);
  }
  c.imageSmoothingEnabled = true;
  c.drawImage(exp ? st.off : mipFor((st.view.s * st.dpr) / st.K), 0, 0, Wu, Hu);
  paperNight(c, Wu, Hu);
  if (RS.s.vignette) vignette(c, Wu, Hu);
  if (RS.s.grain && kind === 'world') paperGrain(c, Wu, Hu);
  if (RS.s.ships && kind === 'world' && !opt.hide.lieux) drawShips(c, 1);
  hatch(c, Wu, Hu);
  c.save();
  c.beginPath();
  c.rect(0, 0, Wu, Hu);
  c.clip();
  const ps = st.M.paths.filter(visPath).sort((a, b) => (LAYER[a.t] || 0) - (LAYER[b.t] || 0));
  // par couche : tous les dessous (berges, bas-côtés), puis tous les dessus, pour des raccords propres
  for (let i = 0; i < ps.length; ) {
    let j = i;
    while (j < ps.length && (LAYER[ps[j].t] || 0) === (LAYER[ps[i].t] || 0)) j++;
    for (let k = i; k < j; k++) drawPath(c, ps[k], kind, 0);
    for (let k = i; k < j; k++) drawPath(c, ps[k], kind, 1);
    i = j;
  }
  if (st.g && st.g.type === 'trace' && st.g.pts.length > 1) drawPath(c, { t: curPath(), pts: st.g.pts, w: opt.pw }, kind);
  if (st.g && (st.g.type === 'lasso' || st.g.type === 'flasso') && st.g.pts.length > 1) {
    const p = st.g.pts;
    c.beginPath();
    c.moveTo(p[0][0], p[0][1]);
    for (const q of p) c.lineTo(q[0], q[1]);
    c.closePath();
    c.fillStyle =
      st.g.type === 'flasso'
        ? 'rgba(224,150,60,.35)'
        : opt.shapeAdd
          ? 'rgba(179,204,132,.55)'
          : 'rgba(70,120,150,.55)';
    c.fill();
    c.lineJoin = 'round';
    c.strokeStyle = INK;
    c.lineWidth = 2 / st.view.s;
    c.setLineDash([]);
    c.stroke();
    c.setLineDash([6 / st.view.s, 5 / st.view.s]);
    c.strokeStyle = '#fff';
    c.beginPath();
    c.moveTo(p[p.length - 1][0], p[p.length - 1][1]);
    c.lineTo(p[0][0], p[0][1]);
    c.stroke();
    c.setLineDash([]);
  }
  const inV = (o, r) =>
    !vis || (o.x + r > vis[0] && o.x - r < vis[2] && o.y + r > vis[1] && o.y - r < vis[3]);
  if (!opt.hide.lieux)
    for (const o of st.M.objs) {
      if (o.t === 'text') continue;
      const d = defOf(o.t);
      if (!d) continue;
      const s = vsc(o, d, exp);
      seedOf(o);
      if (!inV(o, d.r * s * 1.6 + 30)) continue;
      c.save();
      c.translate(o.x, o.y);
      c.rotate(o.r || 0);
      c.scale(s, s);
      const town = kind === 'world' && SETTLE.includes(o.t),
        hb = town ? harborOf(o, d.r) : null;
      if ((RS.s.stars || RS.s.dots) && town && st.M.icons !== 'blason') {
        if (RS.s.stars) townStar(c, o.t);
        else townDot(c, o.t);
        townGlyphs(c, o.t, RS.s.stars, hb, o.role);
        c.restore();
        continue;
      }
      if (st.M.icons === 'blason' && kind === 'world' && BLASON_T.has(o.t)) {
        drawBlason(c, o, realmColAt(o), town ? { port: !!hb, role: o.role } : null);
        c.restore();
        continue;
      }
      if (town) drawSettlement(c, o, d, hb, s);
      else d.d(c, o);
      if (RS.s.flags && kind === 'world' && FLAG_T.has(o.t)) {
        const col = realmColAt(o);
        if (col) nationFlag(c, d.r, col);
      }
      c.restore();
    }
  if (!opt.hide.lieux)
    for (const o of st.M.objs) {
      if (o.t === 'text' || !o.label) continue;
      const d = defOf(o.t);
      if (d && inV(o, d.r * vsc(o, d, exp) + 90)) drawLabel(c, o, d, kind, vsc(o, d, exp), exp);
    }
  if (!opt.hide.textes) for (const o of st.M.objs) if (o.t === 'text') drawText(c, o);
  drawNotes(c, exp);
  if (st.g && st.g.type === 'annot' && st.g.pts.length > 1) drawNote(c, { t: opt.annT, pts: st.g.pts, col: opt.annCol });
  if (st.g && st.g.type === 'acirc' && st.g.r > 0)
    drawNote(c, { t: 'circle', x: st.g.x, y: st.g.y, r: st.g.r, col: opt.annCol });
  if (!exp) drawZones(c);
  if (opt.grid && !exp) {
    c.strokeStyle = 'rgba(40,30,20,.2)';
    c.lineWidth = 1 / st.view.s;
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
  st.need = false;
  syncSelBar();
  if (st.M) {
    useStyle(st.M.style);
    const sf = [STYLEF[lay().style] || '', RS.s.mono ? 'grayscale(1)' : ''].filter(Boolean).join(' ');
    if (st.cv.style.filter !== sf) st.cv.style.filter = sf;
  }
  const w = st.cv.clientWidth,
    h = st.cv.clientHeight;
  st.ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
  st.ctx.clearRect(0, 0, w, h);
  if (!st.M) return;
  st.ctx.save();
  st.ctx.translate(st.view.x, st.view.y);
  st.ctx.scale(st.view.s, st.view.s);
  const vis = [-st.view.x / st.view.s, -st.view.y / st.view.s, (w - st.view.x) / st.view.s, (h - st.view.y) / st.view.s];
  drawScene(st.ctx, false, vis);
  if (st.tool === 'measure' || (st.meas && st.meas.length)) drawMeasure(st.ctx);
  if (st.sel && !st.present) {
    st.ctx.strokeStyle = '#e0503c';
    st.ctx.lineWidth = 1.6 / st.view.s;
    st.ctx.setLineDash([5 / st.view.s, 4 / st.view.s]);
    if (st.sel.k === 'obj') {
      const o = st.sel.o;
      if (o.t === 'text') {
        const b = textBox(o);
        st.ctx.save();
        st.ctx.translate(o.x, o.y);
        st.ctx.rotate(o.r || 0);
        st.ctx.strokeRect(-b.w / 2 - 5, -b.h * 0.65 - 3, b.w + 10, b.h * 1.3 + 6);
        st.ctx.restore();
      } else {
        const d = defOf(o.t);
        if (o.span > 1) {
          const k = vsc(o, d, false),
            hl = (12 * o.span + 3) * k + 5 / st.view.s,
            hh = 6 * k + 5 / st.view.s;
          st.ctx.save();
          st.ctx.translate(o.x, o.y);
          st.ctx.rotate(o.r || 0);
          st.ctx.strokeRect(-hl, -hh, hl * 2, hh * 2);
          st.ctx.restore();
        } else {
          circ(st.ctx, o.x, o.y, d.r * vsc(o, d, false) + 5 / st.view.s);
          st.ctx.stroke();
        }
      }
    } else if (st.sel.k === 'path') {
      st.ctx.lineWidth = 2.4 / st.view.s;
      trace(st.ctx, st.sel.p.pts);
      st.ctx.stroke();
    } else if (st.sel.k === 'multi') {
      for (const o of st.sel.list) {
        const d = defOf(o.t),
          r = o.t === 'text' ? Math.max(10, textBox(o).w / 2) : d.r * vsc(o, d, false);
        circ(st.ctx, o.x, o.y, r + 4 / st.view.s);
        st.ctx.stroke();
      }
      const [a, b, c2, d2] = st.sel.rect;
      st.ctx.globalAlpha = 0.6;
      st.ctx.strokeRect(a, b, c2 - a, d2 - b);
      st.ctx.globalAlpha = 1;
    }
    st.ctx.setLineDash([]);
  }
  if (st.g && (st.g.type === 'box' || st.g.type === 'rbox')) {
    st.ctx.setLineDash([6 / st.view.s, 4 / st.view.s]);
    st.ctx.strokeStyle = '#e0503c';
    st.ctx.lineWidth = 1.6 / st.view.s;
    st.ctx.fillStyle = 'rgba(224,80,60,.08)';
    const x0 = Math.min(st.g.w0.x, st.g.w1.x),
      y0 = Math.min(st.g.w0.y, st.g.w1.y),
      ww = Math.abs(st.g.w1.x - st.g.w0.x),
      hh2 = Math.abs(st.g.w1.y - st.g.w0.y);
    st.ctx.fillRect(x0, y0, ww, hh2);
    st.ctx.strokeRect(x0, y0, ww, hh2);
    st.ctx.setLineDash([]);
  }
  if (
    st.hover &&
    !st.present &&
    !st.hand &&
    ((st.tool === 'paint' && !opt.fill) ||
      (st.tool === 'realm' && !opt.fill) ||
      st.tool === 'erase' ||
      (st.tool === 'trace' && opt.traceErase) ||
      st.tool === 'deco' ||
      (st.tool === 'shape' && opt.shapeMode === 'brush')) &&
    !ptrs.size
  ) {
    const w2 = toWorld(st.hover.x, st.hover.y);
    const R =
      st.tool === 'erase' || st.tool === 'trace'
        ? eraseRadius()
        : st.tool === 'deco'
          ? opt.size * 16 * 0.5
          : (brushR(opt.size) + 0.6) * st.CS;
    circ(st.ctx, w2.x, w2.y, R);
    st.ctx.strokeStyle = 'rgba(255,255,255,.85)';
    st.ctx.lineWidth = 1.5 / st.view.s;
    st.ctx.stroke();
    st.ctx.strokeStyle = 'rgba(0,0,0,.5)';
    st.ctx.lineWidth = 0.7 / st.view.s;
    st.ctx.stroke();
  }
  // cercle de la gomme sous le doigt pendant qu'on gomme (écran tactile : pas de survol)
  if (st.g && st.g.type === 'erase' && st.g.last && !st.present) {
    circ(st.ctx, st.g.last.x, st.g.last.y, eraseRadius());
    st.ctx.fillStyle = 'rgba(224,80,60,.12)';
    st.ctx.fill();
    st.ctx.strokeStyle = 'rgba(224,80,60,.9)';
    st.ctx.lineWidth = 1.8 / st.view.s;
    st.ctx.stroke();
  }
  st.ctx.restore();
}

export const req = () => {
  if (!st.need) {
    st.need = true;
    requestAnimationFrame(render);
  }
};

export function textBox(o) {
  st.ctx.save();
  st.ctx.font = fontOf(o);
  const w = st.ctx.measureText(o.text || '').width * (o.font === 'titre' ? 1.12 : 1);
  st.ctx.restore();
  return { w, h: o.size };
}
