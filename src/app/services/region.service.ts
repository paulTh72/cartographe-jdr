/**
 * region.service
 * Cartes de région et plans de ville liés.
 */
import { applyStep, setTool } from '../components/toolbar/toolbar.component.js';
import { st } from '../core/state.js';
import { distPoly, fbm, r1, uid } from '../core/utils/math.util.js';
import { RANK } from '../models/asset.model.js';
import { opt } from '../models/editor.model.js';
import { blank } from '../models/map.model.js';
import { isW } from '../models/terrain.model.js';
import { genCity } from './generators/city-generator.service.js';
import { pushUndo } from './history.service.js';
import { openMap } from './maps.service.js';
import { de, nm } from './names.service.js';
import { saveLocal, saveRemote, touch } from './storage.service.js';
import { toast } from '../shared/toast.service.js';

export function createRegion(x0, y0, x1, y1) {
  const src = st.M,
    W = src.w,
    H = src.h,
    cs = st.CS;
  x0 = Math.max(0, x0);
  y0 = Math.max(0, y0);
  x1 = Math.min(W * cs, x1);
  y1 = Math.min(H * cs, y1);
  const cwF = (x1 - x0) / cs,
    chF = (y1 - y0) / cs;
  if (cwF < 6 || chF < 4) {
    toast('Cadre trop petit : entourez une zone plus grande');
    return;
  }
  const F = Math.max(1.5, Math.min(256 / cwF, 176 / chF, 8)),
    Nw = Math.max(16, Math.round(cwF * F)),
    Nh = Math.max(12, Math.round(chF * F)),
    sc = (Nw * 8) / (x1 - x0);
  const inR = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1,
    big = src.objs
      .filter((o) => RANK[o.t] !== undefined && inR(o.x, o.y))
      .sort((a, b) => RANK[b.t] - RANK[a.t])[0];
  const name = 'Région ' + (big && big.label ? de(big.label) : de(nm(2)));
  pushUndo();
  const m = blank('world', Nw, Nh, name, 8),
    sd = (Math.random() * 1e5) | 0,
    cx0 = x0 / cs,
    cy0 = y0 / cs;
  for (let y = 0; y < Nh; y++)
    for (let x = 0; x < Nw; x++) {
      let u = cx0 + (x + 0.5) / F,
        v = cy0 + (y + 0.5) / F;
      u +=
        (fbm(x / (F * 1.6), y / (F * 1.6), sd) - 0.5) * 1.1 +
        (fbm(x / (F * 0.5), y / (F * 0.5), sd + 3) - 0.5) * 0.35;
      v +=
        (fbm(x / (F * 1.6) + 50, y / (F * 1.6), sd + 1) - 0.5) * 1.1 +
        (fbm(x / (F * 0.5) + 50, y / (F * 0.5), sd + 4) - 0.5) * 0.35;
      const si = Math.max(0, Math.min(W - 1, Math.floor(u))),
        sj = Math.max(0, Math.min(H - 1, Math.floor(v)));
      m.cells[y * Nw + x] = src.cells[sj * W + si];
      if (src.realm) {
        if (!m.realm) m.realm = Array(Nw * Nh).fill('0');
        m.realm[y * Nw + x] = src.realm[sj * W + si];
      }
    }
  if (src.realms) m.realms = JSON.parse(JSON.stringify(src.realms));
  m.culture = src.culture || '';
  const T = (x, y) => [r1((x - x0) * sc), r1((y - y0) * sc)],
    kz = Math.min(2.5, Math.max(1, sc / 2));
  for (const o of src.objs) {
    if (!inR(o.x, o.y) || o.t === 'rose') continue;
    const [x, y] = T(o.x, o.y);
    m.objs.push(
      o.t === 'text'
        ? { ...o, id: uid(), x, y, size: Math.min(64, Math.round(o.size * Math.min(1.6, kz))) }
        : { ...o, id: uid(), x, y, s: Math.round((o.s || 1) * Math.min(1.6, kz) * 100) / 100 },
    );
  }
  for (const p of src.paths) {
    let run = [];
    const flush = () => {
      if (run.length > 1) m.paths.push({ ...p, id: uid(), pts: run, w: r1((p.w || 1) * kz) });
      run = [];
    };
    const mg = 24;
    for (const q of p.pts) {
      if (q[0] >= x0 - mg && q[0] <= x1 + mg && q[1] >= y0 - mg && q[1] <= y1 + mg) run.push(T(q[0], q[1]));
      else flush();
    }
    flush();
  }
  for (const d of src.deco || [])
    if (inR(d[1], d[2])) {
      const [x, y] = T(d[1], d[2]);
      m.deco.push([d[0], x, y, r1(d[3] * Math.min(1.8, kz)), d[4]]);
    }
  m.objs.push({
    id: uid(),
    t: 'text',
    x: (Nw * 8) / 2,
    y: 36,
    r: 0,
    text: name.toUpperCase(),
    size: 28,
    font: 'titre',
    col: '#5a2a22',
    curve: 0,
  });
  m.parent = src.id;
  m.shade = src.shade;
  m.dscale = Math.max(1, Math.min(2.5, Math.round(kz * 2) / 2));
  src.zones = (src.zones || []).concat({
    id: uid(),
    link: m.id,
    rect: [r1(x0), r1(y0), r1(x1), r1(y1)],
    name,
  });
  touch();
  st.maps.push(m);
  saveLocal();
  saveRemote(m);
  openMap(m);
  opt.step = 'terrain';
  applyStep();
  setTool('paint');
  toast(
    name +
      ' créée (×' +
      Math.round(F * 10) / 10 +
      '). Affinez côtes et terrain, puis « ← » pour revenir au monde.',
  );
}

export function zoneLabelHit(w) {
  if (!st.M.zones) return null;
  for (const z of st.M.zones) {
    const [x0, y0] = z.rect,
      lw = ((z.name || '').length * 7.5 + 40) / st.view.s,
      lh = 24 / st.view.s;
    if (
      w.x >= x0 &&
      w.x <= x0 + lw &&
      w.y >= y0 - lh &&
      w.y <= y0 + 2 / st.view.s &&
      st.maps.some((m) => m.id === z.link)
    )
      return z;
  }
  return null;
}

export function drawZones(c) {
  if (!st.M.zones || !st.M.zones.length) return;
  for (const z of st.M.zones) {
    if (!st.maps.some((m) => m.id === z.link)) continue;
    const [x0, y0, x1, y1] = z.rect,
      k = 1 / st.view.s;
    c.save();
    c.strokeStyle = 'rgba(43,35,30,.8)';
    c.lineWidth = 1.4 * k;
    c.setLineDash([7 * k, 5 * k]);
    c.strokeRect(x0, y0, x1 - x0, y1 - y0);
    c.setLineDash([]);
    c.font = `500 ${12 * k}px "Alegreya Sans", sans-serif`;
    const t = '' + (z.name || 'Région');
    const tw = c.measureText(t).width + 14 * k;
    c.fillStyle = 'rgba(12,29,32,.88)';
    c.fillRect(x0, y0 - 22 * k, tw, 20 * k);
    c.fillStyle = '#ebf2ee';
    c.textBaseline = 'middle';
    c.fillText(t, x0 + 7 * k, y0 - 12 * k);
    c.restore();
  }
}

/** Eau autour d'un lieu de la carte du monde : mer, lac, rivière ou aucune (pour son plan de ville). */
function waterAround(o) {
  const M = st.M,
    cs = st.CS,
    gx = Math.floor(o.x / cs),
    gy = Math.floor(o.y / cs);
  let sea = 0,
    lake = 0;
  for (let y = gy - 3; y <= gy + 3; y++)
    for (let x = gx - 3; x <= gx + 3; x++) {
      if (x < 0 || y < 0 || x >= M.w || y >= M.h) continue;
      const ch = M.cells[y * M.w + x];
      if (ch === 'l') lake++;
      else if (isW(ch)) sea++;
    }
  if (sea) return sea >= lake ? 'mer' : 'lac';
  if (lake) return 'lac';
  if ((M.paths || []).some((p) => p.t === 'riviere' && distPoly(o.x, o.y, p.pts) < cs * 3)) return 'riviere';
  return 'aucune';
}

export function cityFor(o) {
  const big = ['grandeville', 'capitale'].includes(o.t),
    small = ['hameau', 'village'].includes(o.t),
    [W, H] = big ? [96, 72] : small ? [48, 36] : [72, 54];
  if (!o.label) o.label = nm(2);
  pushUndo();
  const c = genCity(W, H, o.label, { shape: st.gShape ? st.gShape() : 'organique', water: waterAround(o) });
  c.parent = st.M.id;
  o.link = c.id;
  touch();
  st.maps.push(c);
  saveLocal();
  saveRemote(c);
  openMap(c);
  toast('Plan de ' + c.name + ' créé. La flèche ← ramène au monde.');
}
