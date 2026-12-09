/**
 * placement.service
 * Pose d’éléments, noms automatiques et calage sur rivières/frontières.
 */
import { panel } from '../components/panel/panel.component.js';
import { addMeasurePoint } from './travel.service.js';
import { WATER_PATHS } from '../models/path.model.js';
import { RANK } from '../models/asset.model.js';
import { st } from '../core/state.js';
import { r1, segX, uid } from '../core/utils/math.util.js';
import { defOf } from '../drawing/assets.js';
import { smoothPts } from '../drawing/paths.drawing.js';
import { opt } from '../models/editor.model.js';
import { pasteAt } from './clipboard.service.js';
import { curAsset } from './editing.service.js';
import { pushUndo } from './history.service.js';
import { de, nm } from './names.service.js';
import { cultureAt } from './realm.service.js';
import { req } from './scene.service.js';
import { touch } from './storage.service.js';
import { toast } from '../shared/toast.service.js';
import { SETTLE } from '../models/asset.model.js';
import { harborOf } from './harbor.service.js';

export const SNAP = { pont: WATER_PATHS, gue: WATER_PATHS, barrage: WATER_PATHS, poste: ['frontiere'] };

export function nearestOn(x, y, types) {
  let best = null;
  for (const p of st.M.paths) {
    if (!types.includes(p.t)) continue;
    const P = p.pts;
    for (let i = 1; i < P.length; i++) {
      const ax = P[i - 1][0],
        ay = P[i - 1][1],
        bx = P[i][0],
        by = P[i][1],
        dx = bx - ax,
        dy = by - ay,
        l = dx * dx + dy * dy;
      let t = l ? ((x - ax) * dx + (y - ay) * dy) / l : 0;
      t = Math.max(0, Math.min(1, t));
      const px = ax + dx * t,
        py = ay + dy * t,
        d = Math.hypot(x - px, y - py);
      if (!best || d < best.d) best = { d, x: px, y: py, ang: Math.atan2(dy, dx), p };
    }
  }
  return best;
}

export function crossings(aT, bT) {
  const out = [];
  for (const A of st.M.paths) {
    if (!aT.includes(A.t)) continue;
    for (const B of st.M.paths) {
      if (!bT.includes(B.t) || A === B) continue;
      for (let i = 1; i < A.pts.length; i++)
        for (let j = 1; j < B.pts.length; j++) {
          const X = segX(A.pts[i - 1], A.pts[i], B.pts[j - 1], B.pts[j]);
          if (X) out.push({ ...X, pair: A.id + '|' + B.id });
        }
    }
  }
  return out;
}

/** Cases d'eau qu'un pont peut enjamber (mer, eaux côtières, lac, récifs). */
const BRIDGEABLE = 'oelr';

/** Longueur du tablier d'un pont à l'échelle 1 (voir l'icône « pont »). */
export const BRIDGE_LEN = 24;

/**
 * Traversées d'eau par les routes et chemins : chaque passage d'une rive à l'autre
 * donne son milieu, son angle, sa longueur et ses deux extrémités.
 * Un tracé qui finit dans l'eau ne compte pas.
 */
export function waterRuns(maxLen = Infinity, minLen = 0) {
  const CS = st.CS,
    W = st.M.w,
    H = st.M.h,
    C = st.M.cells;
  const wet = (x, y) => {
    const i = Math.floor(x / CS),
      j = Math.floor(y / CS);
    return i >= 0 && j >= 0 && i < W && j < H && BRIDGEABLE.includes(C[j * W + i]);
  };
  const out = [];
  for (const p of st.M.paths) {
    if (!['route', 'chemin'].includes(p.t) || !p.pts || p.pts.length < 2) continue;
    // échantillonnage régulier du tracé lissé
    const sm = smoothPts(p.pts),
      S = [];
    for (let i = 1; i < sm.length; i++) {
      const [ax, ay] = sm[i - 1],
        [bx, by] = sm[i],
        n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (CS / 3)));
      for (let k = 0; k < n; k++) S.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
    }
    S.push(sm[sm.length - 1]);
    let start = -1;
    for (let k = 0; k <= S.length; k++) {
      const w = k < S.length && wet(S[k][0], S[k][1]);
      if (w && start < 0) start = k;
      if (!w && start >= 0) {
        if (start > 0 && k < S.length) {
          const a = S[start - 1],
            b = S[k],
            len = Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (len <= maxLen && len >= minLen)
            out.push({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, aA: Math.atan2(b[1] - a[1], b[0] - a[0]), len, a, b });
        }
        start = -1;
      }
    }
  }
  return out;
}

/** Distance d'un point au segment [a, b]. */
function distSeg(x, y, a, b) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    L = dx * dx + dy * dy || 1,
    t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
}

/** Pose un pont sur une traversée d'eau : centré, dans l'axe, assez long pour toucher les rives. */
function bridgeOver(o, run) {
  o.x = r1(run.x);
  o.y = r1(run.y);
  o.r = run.aA;
  o.span = Math.round(Math.max(1, (run.len + st.CS * 0.9) / (BRIDGE_LEN * (o.s || 1))) * 100) / 100;
}

export function snapObj(o, quiet?) {
  const T = SNAP[o.t];
  if (!T || st.M.kind !== 'world') return false;
  const lim = Math.max(40, 36 / st.view.s);
  if (o.t === 'poste') {
    const X = crossings(['route', 'chemin'], ['frontiere'])
      .filter((q) => Math.hypot(q.x - o.x, q.y - o.y) < lim)
      .sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0];
    if (X) {
      o.x = r1(X.x);
      o.y = r1(X.y);
      o.r = 0;
      return true;
    }
  } else {
    if (o.t === 'pont') {
      // une route qui traverse la mer ou un lac (détroit, bras de mer…)
      const R = waterRuns()
        .map((r) => ({ r, d: distSeg(o.x, o.y, r.a, r.b) }))
        .filter((q) => q.d < lim * 0.8)
        .sort((u, v) => u.d - v.d)[0];
      const Xr = crossings(['route', 'chemin'], WATER_PATHS)
        .map((q) => ({ q, d: Math.hypot(q.x - o.x, q.y - o.y) }))
        .filter((q) => q.d < lim * 0.6)
        .sort((u, v) => u.d - v.d)[0];
      if (R && (!Xr || R.d < Xr.d)) {
        bridgeOver(o, R.r);
        return true;
      }
    }
    delete o.span;
    const X = crossings(['route', 'chemin'], WATER_PATHS)
      .filter((q) => Math.hypot(q.x - o.x, q.y - o.y) < lim * 0.6)
      .sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0];
    if (X && o.t !== 'barrage') {
      o.x = r1(X.x);
      o.y = r1(X.y);
      o.r = X.aA;
      return true;
    }
  }
  const n = nearestOn(o.x, o.y, T);
  if (n && n.d < lim) {
    o.x = r1(n.x);
    o.y = r1(n.y);
    o.r = o.t === 'poste' ? 0 : o.t === 'barrage' ? n.ang - Math.PI / 2 : n.ang + Math.PI / 2;
    return true;
  }
  if (!quiet)
    toast(
      o.t === 'poste'
        ? 'Aucune frontière à proximité : tracez-en une avec Tracer → Frontière'
        : o.t === 'pont'
          ? 'Aucune route ne traverse de rivière ou de bras de mer ici : posé librement (tournez-le avec ⟲ ⟳)'
          : 'Aucune rivière à proximité : posé librement',
    );
  return false;
}

export function autoInfra(kind, quiet?) {
  let n = 0;
  const near = (t, x, y) => st.M.objs.some((o) => o.t === t && Math.hypot(o.x - x, o.y - y) < 24);
  if (kind === 'pont') {
    st.M.objs = st.M.objs.filter((o) => !(o.auto && o.t === 'pont'));
    // un lieu habité cache déjà la traversée : pas de pont dessiné sur son icône
    const onTown = (x, y) =>
      st.M.kind === 'world' &&
      st.M.objs.some((o) => (RANK[o.t] ?? -1) >= 1 && Math.hypot(o.x - x, o.y - y) < 13 + 2 * RANK[o.t]);
    const made: { x: number; y: number; pair: string }[] = [];
    for (const X of crossings(['route', 'chemin'], WATER_PATHS)) {
      if (near('pont', X.x, X.y)) continue;
      // la même route qui recoupe la même rivière tout près (elle serpente le long de l'eau) :
      // un seul pont
      if (made.some((b) => b.pair === X.pair && Math.hypot(b.x - X.x, b.y - X.y) < BRIDGE_LEN * 1.6)) continue;
      if (onTown(X.x, X.y)) continue;
      made.push({ x: X.x, y: X.y, pair: X.pair });
      st.M.objs.push({
        id: uid(),
        t: 'pont',
        x: r1(X.x),
        y: r1(X.y),
        r: X.aA,
        s: 1,
        v: Math.random(),
        label: '',
        note: '',
        auto: true,
      });
      n++;
    }
    // détroits et lacs traversés par une route (jusqu'à 12 cases de large)
    for (const R of waterRuns(st.CS * 12, st.CS * 1.5)) {
      if (near('pont', R.x, R.y) || onTown(R.x, R.y)) continue;
      const o = { id: uid(), t: 'pont', x: 0, y: 0, r: 0, s: 1, v: Math.random(), label: '', note: '', auto: true };
      bridgeOver(o, R);
      st.M.objs.push(o);
      n++;
    }
  } else {
    for (const X of crossings(['route', 'chemin'], ['frontiere'])) {
      if (near('poste', X.x, X.y)) continue;
      st.M.objs.push({
        id: uid(),
        t: 'poste',
        x: r1(X.x),
        y: r1(X.y),
        r: 0,
        s: 1,
        v: Math.random(),
        label: NAMEF.poste(),
        note: '',
      });
      n++;
    }
  }
  if (!quiet)
    toast(
      n
        ? n +
            (kind === 'pont'
              ? ' pont' + (n > 1 ? 's' : '') + ' posé' + (n > 1 ? 's' : '')
              : ' poste' + (n > 1 ? 's' : '') + '-frontière posé' + (n > 1 ? 's' : ''))
        : kind === 'pont'
          ? 'Aucune route ne traverse de rivière ni de bras de mer'
          : 'Aucune route ne croise de frontière (Tracer → Frontière)',
    );
  return n > 0;
}

export const NAMEF = {
  hameau: () => nm(2),
  village: () => nm(2),
  bourg: () => nm(2),
  ville: () => nm(2),
  grandeville: () => nm(2),
  capitale: () => nm(2),
  ruine: () => 'Ruines ' + de(nm(2)),
  grotte: () => 'Antre ' + de(nm(2)),
  chateau: () => 'Fort ' + nm(2),
  tour: () => 'Tour ' + de(nm(2)),
  temple: () => 'Temple ' + de(nm(2)),
  mine: () => 'Mine ' + de(nm(2)),
  port: () => 'Port-' + nm(2),
  barrage: () => 'Barrage ' + de(nm(2)),
  poste: () => 'Poste ' + de(nm(2)),
  pic: () => 'Mont ' + nm(2),
  massif: () => 'Massif ' + de(nm(2)),
  volcan: () => 'Mont ' + nm(2),
  phare: () => 'Phare ' + de(nm(2)),
  ecueil: () => 'Écueils ' + de(nm(2)),
  corail: () => 'Récif ' + de(nm(2)),
  epave: () => 'Épave ' + de(nm(2)),
  tourbillon: () => 'Gouffre ' + de(nm(2)),
  arche: () => 'Arche ' + de(nm(2)),
  ilot: () => 'Îlot ' + de(nm(2)),
};

export function tapAction(w) {
  if (w.x < 0 || w.y < 0 || w.x > st.M.w * st.CS || w.y > st.M.h * st.CS) return;
  if (opt.pasting) {
    pasteAt(w);
    return;
  }
  if (st.tool === 'measure') {
    addMeasurePoint(w);
    panel();
    req();
    return;
  }
  if (st.tool === 'annot' && opt.annT === 'note') {
    const t = opt.annText.trim();
    if (!t) {
      toast("Écrivez d'abord le texte de la note dans le panneau");
      return;
    }
    pushUndo();
    if (!st.M.notes) st.M.notes = [];
    st.M.notes.push({ id: uid(), t: 'note', x: r1(w.x), y: r1(w.y), text: t.slice(0, 140), col: opt.annCol });
    touch();
    req();
    return;
  }
  if (st.tool === 'place') {
    pushUndo();
    const city = st.M.kind === 'city';
    const t = curAsset();
    let label = opt.label.trim();
    st.CUL = opt.cul === 'auto' ? cultureAt(w) : opt.cul;
    if (!label && !city && NAMEF[t]) label = NAMEF[t]();
    st.CUL = 'generique';
    const o = {
      id: uid(),
      t,
      x: r1(w.x),
      y: r1(w.y),
      r: (opt.rot * Math.PI) / 180 + (city && opt.jit ? (Math.random() - 0.5) * 0.3 : 0),
      s: opt.sc,
      v: Math.random(),
      label,
      note: '',
    };
    if (SNAP[t]) snapObj(o);
    st.M.objs.push(o);
    st.lastPlaced = o;
    if (opt.label) {
      opt.label = '';
      const li = st.opts.querySelector('[data-act=label]');
      if (li) li.value = '';
    }
    touch();
    req();
    const hb = !city && SETTLE.includes(t) ? harborOf(o, defOf(t).r) : null;
    toast(
      defOf(t).n +
        (label ? ' « ' + label + ' »' : '') +
        ' ajouté' +
        (hb ? (hb.sea ? ', avec son port de mer' : ', avec son port de lac ou de rivière') : ''),
    );
  } else if (st.tool === 'text') {
    const t = opt.txt.trim();
    if (!t) {
      toast("Écrivez d'abord le texte dans le panneau");
      return;
    }
    pushUndo();
    const o = {
      id: uid(),
      t: 'text',
      x: r1(w.x),
      y: r1(w.y),
      r: 0,
      text: t.slice(0, 80),
      size: opt.tsize,
      font: opt.tfont,
      col: opt.tcol,
      curve: opt.tcurve || 0,
    };
    st.M.objs.push(o);
    touch();
    req();
    toast("Texte posé. « Déplacer » permet de l'ajuster.");
  }
}
