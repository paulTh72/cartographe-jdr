/**
 * paths.drawing
 * Dessin des tracés (rivières évasées, routes…).
 */
import { activeMapStyle, pathColor, worldTerrainColor } from '../core/render-style.js';
import { WORLD_TERRAINS, isWater } from '../models/terrain.model.js';
import { appState } from '../core/state.js';
import { coastKey, coastLines, tracePath } from '../services/contour.service.js';

export function tracePolyline(c, p) {
  c.beginPath();
  c.moveTo(p[0][0], p[0][1]);
  if (p.length === 2) {
    c.lineTo(p[1][0], p[1][1]);
    return;
  }
  for (let i = 1; i < p.length - 1; i++) {
    c.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
  }
  const l = p[p.length - 1];
  c.lineTo(l[0], l[1]);
}

export function smoothPts(p) {
  const o = [p[0]];
  if (p.length === 2) return [p[0], p[1]];
  for (let i = 1; i < p.length - 1; i++) {
    const a = i === 1 ? p[0] : [(p[i - 1][0] + p[i][0]) / 2, (p[i - 1][1] + p[i][1]) / 2],
      b = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2];
    for (let t = 0.2; t <= 1.001; t += 0.2) {
      const u = 1 - t;
      o.push([
        u * u * a[0] + 2 * u * t * p[i][0] + t * t * b[0],
        u * u * a[1] + 2 * u * t * p[i][1] + t * t * b[1],
      ]);
    }
  }
  o.push(p[p.length - 1]);
  return o;
}

/** Couleur de l'eau des rivières : celle des lacs du style courant (même bleu partout). */
const riverCol = () => worldTerrainColor('l', WORLD_TERRAINS.l.c);

/** Contour des rivières : un trait noir fin, comme le trait de côte. */
const RIVER_INK = '#2a2522';
/** Épaisseur du contour noir, de chaque côté de l'eau d'une rivière. */
export const RIVER_OUTLINE_WIDTH = 0.9;

/** Trace le tracé lissé `s` de i0 à i1, segment par segment, en largeur ws[i] + extra (bouts ronds). */
function strokeRiver(c, s: number[][], ws: number[], i0: number, i1: number, extra: number) {
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.setLineDash([]);
  if (i1 <= i0) return;
  for (let i = i0 + 1; i <= i1; i++) {
    c.lineWidth = ws[i] + extra;
    c.beginPath();
    c.moveTo(s[i - 1][0], s[i - 1][1]);
    c.lineTo(s[i][0], s[i][1]);
    c.stroke();
  }
}

/**
 * Rivière bleu clair bordée d'un fin contour noir. Sa largeur suit p.wd (une largeur par point,
 * posée par le générateur selon le débit) ou, à défaut, s'évase doucement de la source vers l'aval.
 * Si elle se jette dans une eau (mer, lac), le contour s'arrête au rivage et l'eau s'ouvre dedans.
 * pass 0 : contours seuls (dessinés sous toutes les rivières, pour des confluents propres) ;
 * pass 1 : l'eau ; sans pass : les deux.
 */
function taperRiver(c, p, w, pass?: number) {
  if (pass === undefined) {
    taperRiver(c, p, w, 0);
    pass = 1;
  }
  const s: number[][] = smoothPts(p.pts),
    wd = Array.isArray(p.wd) && p.wd.length === p.pts.length ? p.wd : null;
  let n = s.length;
  const baseW = (i: number) => {
    const t = i / (n - 1);
    // rivière tracée à la main : elle s'élargit doucement (×1,8 de la source à l'embouchure)
    if (!wd) return (1.25 + t * 1.0) * w;
    const u = t * (wd.length - 1),
      k = Math.min(wd.length - 2, Math.floor(u));
    return wd[k] + (wd[k + 1] - wd[k]) * (u - k);
  };
  // premier point du tracé qui tombe dans l'eau où la rivière se jette (là où passe le rivage)
  const mouth = p.into ? coastIndex(s, p.into === 'l') : -1;
  const rem = new Float32Array(n);
  for (let i = n - 2; i >= 0; i--) rem[i] = rem[i + 1] + Math.hypot(s[i + 1][0] - s[i][0], s[i + 1][1] - s[i][1]);
  const cr = mouth > 0 ? rem[mouth] : 0,
    ws: number[] = [];
  for (let i = 0; i < n; i++) {
    // l'estuaire s'ouvre un peu sur les 20 derniers pixels avant le rivage
    const e = mouth > 0 ? Math.max(0, 1 - (rem[i] - cr) / 20) : 0;
    ws.push(baseW(i) * (1 + Math.min(1, e) * Math.min(1, e) * 0.5));
  }
  const open = mouth > 0;
  // embouchure : la rivière s'arrête dès que ses deux berges sont passées en mer, selon le trait
  // de côte dessiné (lissé), pas selon les cases. L'eau couvre ainsi le trait de côte à
  // l'embouchure, et le contour, découpé par la côte, s'y raccroche pile.
  let end = n - 1;
  if (open) {
    const land = landTester();
    let i = Math.max(1, mouth - 12);
    while (i < n - 1 && land(s[i][0], s[i][1])) i++;
    // la fin du tracé file droit vers la mer, perpendiculaire à la côte dessinée (lissée, elle
    // ne suit pas les cases : sans ça le tracé peut longer la côte et faire une poche d'eau).
    // On repart d'un peu avant le rivage : de la moitié de la largeur de la rivière.
    let j = land(s[i][0], s[i][1]) ? mouth : i;
    const back = rem[j] + Math.max(2, ws[j] * 0.5);
    while (j > 1 && rem[j - 1] <= back) j--;
    const [px, py] = s[j];
    let best: number[] | null = null;
    for (let r = 1; r <= 20 && !best; r++)
      for (let k = 0; k < 48; k++) {
        const a = (k / 48) * Math.PI * 2,
          x = px + Math.cos(a) * r,
          y = py + Math.sin(a) * r;
        if (!land(x, y)) {
          best = [Math.cos(a), Math.sin(a), r];
          break;
        }
      }
    if (best) {
      const wm = ws[j],
        L = best[2] + wm / 2 + RIVER_OUTLINE_WIDTH + 2;
      s.length = ws.length = j + 1;
      for (let d = 1; d <= L; d += 1) {
        s.push([px + best[0] * d, py + best[1] * d]);
        ws.push(wm);
      }
      n = s.length;
    }
    i = n - 1;
    end = i;
  }
  if (pass === 0) {
    // le contour est découpé par le trait de côte : il s'y raccroche pile
    if (open) {
      c.save();
      c.beginPath();
      tracePath(c, coastLines());
      c.clip('evenodd');
    }
    c.strokeStyle = pathColor(RIVER_INK);
    strokeRiver(c, s, ws, 0, end, 2 * RIVER_OUTLINE_WIDTH);
    if (open) c.restore();
    return;
  }
  c.strokeStyle = pathColor(riverCol());
  if (!open) return strokeRiver(c, s, ws, 0, end, 0);
  // l'embouchure : l'eau est posée sur la terre et sur l'épaisseur du trait de côte (qu'elle
  // efface pour ouvrir la rivière), jamais plus loin en mer
  const m0 = Math.max(0, mouth - 12);
  strokeRiver(c, s, ws, 0, m0, 0);
  mouthWater(c, s, ws, m0, end);
}

/** Eau de l'embouchure, de i0 à i1, gardée seulement sur la terre et sur le trait de côte. */
function mouthWater(c, s: number[][], ws: number[], i0: number, i1: number) {
  const T = c.getTransform(),
    sx = Math.hypot(T.a, T.b),
    sy = Math.hypot(T.c, T.d);
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  const band = Math.max(activeMapStyle.current.coast.line[1] + 2.5, activeMapStyle.current.coast.halo[1] + 1);
  for (let i = i0; i <= i1; i++) {
    const r = ws[i] / 2 + band;
    x0 = Math.min(x0, s[i][0] - r);
    y0 = Math.min(y0, s[i][1] - r);
    x1 = Math.max(x1, s[i][0] + r);
    y1 = Math.max(y1, s[i][1] + r);
  }
  const W = Math.ceil((x1 - x0) * sx) + 2,
    H = Math.ceil((y1 - y0) * sy) + 2;
  if (W <= 2 || H <= 2 || W * H > 4e6 || T.b || T.c) {
    // repli (transformée inattendue) : l'eau sur la terre seulement
    c.save();
    c.beginPath();
    tracePath(c, coastLines());
    c.clip('evenodd');
    strokeRiver(c, s, ws, i0, i1, 0);
    c.restore();
    return;
  }
  const mk = () => {
    const k = document.createElement('canvas');
    k.width = W;
    k.height = H;
    const g = k.getContext('2d')!;
    g.setTransform(sx, 0, 0, sy, -x0 * sx, -y0 * sy);
    return { k, g };
  };
  const A = mk(),
    M = mk();
  A.g.strokeStyle = c.strokeStyle;
  strokeRiver(A.g, s, ws, i0, i1, 0);
  // masque : la terre + l'épaisseur du trait de côte
  const lines = coastLines();
  M.g.fillStyle = M.g.strokeStyle = '#000';
  M.g.beginPath();
  tracePath(M.g, lines);
  M.g.fill('evenodd');
  M.g.lineWidth = band;
  M.g.lineJoin = 'round';
  M.g.stroke();
  A.g.setTransform(1, 0, 0, 1, 0, 0);
  A.g.globalCompositeOperation = 'destination-in';
  A.g.drawImage(M.k, 0, 0);
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(A.k, T.a * x0 + T.e, T.d * y0 + T.f);
  c.restore();
}

/** Test « ce point est-il à terre ? » selon le trait de côte lissé (mis en cache tant que la côte ne change pas). */
let landCache: { key: string; path: Path2D; ctx: CanvasRenderingContext2D } | null = null;
function landTester(): (x: number, y: number) => boolean {
  const lines = coastLines(),
    key = coastKey();
  if (!landCache || landCache.key !== key) {
    const path = new Path2D();
    for (const l of lines) {
      if (l.pts.length < 2) continue;
      path.moveTo(l.pts[0][0], l.pts[0][1]);
      for (let i = 1; i < l.pts.length; i++) path.lineTo(l.pts[i][0], l.pts[i][1]);
      path.closePath();
    }
    const ctx = landCache?.ctx || document.createElement('canvas').getContext('2d')!;
    landCache = { key, path, ctx };
  }
  const { path, ctx } = landCache;
  return (x, y) => ctx.isPointInPath(path, x, y, 'evenodd');
}

/** Indice du premier point du tracé (depuis la source) qui tombe en mer (ou en lac) : le passage du rivage. */
function coastIndex(s: number[][], lake = false): number {
  const M = appState.currentMap,
    CS = appState.cellSize;
  if (!M || !M.cells || !CS) return -1;
  const wet = (x: number, y: number) => {
    const cx = Math.floor(x / CS),
      cy = Math.floor(y / CS);
    if (cx < 0 || cy < 0 || cx >= M.w || cy >= M.h) return true;
    const ch = M.cells[cy * M.w + cx];
    return lake ? ch === 'l' : ch !== 'l' && isWater(ch);
  };
  // premier point en mer depuis la source (un marais posé après coup peut recouvrir le bout du tracé)
  const e = s[s.length - 1];
  if (!wet(e[0], e[1])) return -1;
  for (let i = 1; i < s.length; i++)
    if (wet(s[i][0], s[i][1])) {
      // la suite du tracé doit être surtout en mer, sinon il n'y a plus de côte ici (marais, terre ajoutée)
      let k = 0;
      for (let j = i; j < s.length; j++) if (wet(s[j][0], s[j][1])) k++;
      return k >= (s.length - i) * 0.5 ? i : -1;
    }
  return -1;
}

/** Échantillonne un tracé lissé tous les `step` unités : [x, y, angle]. */
function sampleAlong(pts, step) {
  const s = smoothPts(pts),
    out = [];
  let acc = 0;
  for (let i = 1; i < s.length; i++) {
    const [ax, ay] = s[i - 1],
      [bx, by] = s[i],
      L = Math.hypot(bx - ax, by - ay);
    if (!L) continue;
    const a = Math.atan2(by - ay, bx - ax);
    while (acc <= L) {
      const t = acc / L;
      out.push([ax + (bx - ax) * t, ay + (by - ay) * t, a]);
      acc += step;
    }
    acc -= L;
  }
  return out;
}

/** Courant marin : ligne ondulée en pointillés le long du tracé. */
function wavy(c, pts, w) {
  const S = sampleAlong(pts, 1.5 * w);
  c.strokeStyle = pathColor('rgba(241,249,252,.95)');
  c.lineWidth = 1 * w;
  c.setLineDash([5 * w, 3.5 * w]);
  c.beginPath();
  S.forEach(([x, y, a], i) => {
    const o = Math.sin(i * 0.55) * 1.3 * w,
      px = x - Math.sin(a) * o,
      py = y + Math.cos(a) * o;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  });
  c.stroke();
  c.setLineDash([]);
}

/** Flèches qui indiquent le sens du courant (au milieu et au bout). */
function arrowsAlong(c, pts, w) {
  const S = sampleAlong(pts, 1);
  if (S.length < 4) return;
  const head = (x, y, a) => {
    const L = 5.5 * w,
      sp = 0.5;
    c.beginPath();
    c.moveTo(x - Math.cos(a - sp) * L, y - Math.sin(a - sp) * L);
    c.lineTo(x, y);
    c.lineTo(x - Math.cos(a + sp) * L, y - Math.sin(a + sp) * L);
    c.stroke();
  };
  c.strokeStyle = pathColor('rgba(241,249,252,.95)');
  c.lineWidth = 1.1 * w;
  c.lineJoin = 'round';
  const every = Math.max(60, 90 * w);
  for (let i = Math.floor(every / 2); i < S.length - every / 3; i += every) head(...(S[i] as [number, number, number]));
  head(...(S[S.length - 1] as [number, number, number]));
}

/**
 * Nombre de traits « dessous » (berges, bas-côtés) de chaque tracé. Quand on dessine
 * en deux passes, tous les dessous passent d'abord, puis tous les dessus : aux
 * confluences et aux carrefours, l'eau et les chaussées se rejoignent sans couture.
 */
const UNDER: Record<string, number> = { riviere: 1, canal: 2, route: 1, rue: 1, ruelle: 1, rempart: 1, palissade: 1, quai: 1, ponton: 1 };

/** Dessine un tracé ; `pass` 0 ou 1 pour ne dessiner que ses dessous ou ses dessus. */
export function drawPath(c, p, kind, pass?: number) {
  const w = p.w || 1,
    pts = p.pts;
  if (!pts || pts.length < 2) return;
  const under = UNDER[p.t];
  if (pass === 1 && under === undefined) return;
  let idx = 0;
  const skip = () => {
    const isUnder = idx < (under ?? 99);
    idx++;
    return (pass === 0 && !isUnder) || (pass === 1 && isUnder);
  };
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const L = (col, lw, dash?) => {
    if (skip()) return;
    c.strokeStyle = pathColor(col);
    c.lineWidth = lw;
    c.setLineDash(dash || []);
    tracePolyline(c, pts);
    c.stroke();
  };
  /** Trait de route : couleur d'accent du style s'il en a une (ex. rouge des cartes de pirate). */
  const accentL = (col, lw, dash?) => {
    if (!activeMapStyle.current.accent) return L(col, lw, dash);
    if (skip()) return;
    c.strokeStyle = activeMapStyle.current.accent;
    c.lineWidth = lw * 1.1;
    c.setLineDash(dash || []);
    tracePolyline(c, pts);
    c.stroke();
  };
  if (kind === 'world')
    switch (p.t) {
      case 'riviere':
        if (p.taper === false) {
          c.setLineDash([]);
          if (pass !== 1) {
            c.strokeStyle = pathColor(RIVER_INK);
            c.lineWidth = 2.2 * w + 2 * RIVER_OUTLINE_WIDTH;
            tracePolyline(c, pts);
            c.stroke();
          }
          if (pass !== 0) {
            c.strokeStyle = pathColor(riverCol());
            c.lineWidth = 2.2 * w;
            tracePolyline(c, pts);
            c.stroke();
          }
        } else taperRiver(c, p, w, pass);
        break;
      case 'canal':
        L('#6d6656', 3.6 * w);
        L('#c9bea6', 2.9 * w);
        L('#5f93ad', 2.1 * w);
        L('rgba(225,242,248,.6)', 0.5 * w, [3 * w, 4 * w]);
        break;
      case 'courant':
        L('rgba(234,246,250,.35)', 4.2 * w);
        wavy(c, pts, w);
        arrowsAlong(c, pts, w);
        break;
      case 'routemer':
        L('rgba(250,243,225,.45)', 2.2 * w);
        accentL('rgba(60,48,38,.7)', 0.9 * w, [2.5 * w, 3 * w]);
        break;
      case 'route':
        L('rgba(250,243,225,.7)', 3 * w);
        accentL('#7a5835', 1.5 * w, [6 * w, 3.5 * w]);
        break;
      case 'chemin':
        accentL('#8a6b47', 1.1 * w, [1.6 * w, 2.6 * w]);
        break;
      case 'frontiere':
        if (activeMapStyle.current.dottedBorders) {
          // pointillés blancs lumineux, comme sur les cartes de campagne
          c.strokeStyle = 'rgba(30,30,30,.28)';
          c.lineWidth = 4.2 * w;
          c.setLineDash([]);
          tracePolyline(c, pts);
          c.stroke();
          c.strokeStyle = '#ffffff';
          c.lineWidth = 2 * w;
          c.setLineDash([0.1, 4.2 * w]);
          tracePolyline(c, pts);
          c.stroke();
          break;
        }
        L('rgba(160,50,45,.25)', 5 * w);
        L('#9a3a33', 1.6 * w, [8 * w, 3.5 * w, 1.5 * w, 3.5 * w]);
        break;
    }
  else
    switch (p.t) {
      case 'riviere':
        L('#4b7d91', 31 * w);
        L('#6ea2b6', 27 * w);
        L('rgba(205,232,240,.45)', 1.2, [10, 14]);
        break;
      case 'rue':
        L('#7f7669', 17 * w);
        L('#c3b9a8', 14 * w);
        L('rgba(120,110,95,.3)', 12 * w, [1.2, 3]);
        break;
      case 'ruelle':
        L('#9d855f', 9 * w);
        L('#cfb48a', 7 * w);
        break;
      case 'rempart':
        L('#3f3a34', 11 * w);
        L('#9b9385', 8 * w);
        L('#7b7366', 8 * w, [3.5, 3.5]);
        L('#b3ab9c', 2.4 * w);
        break;
      case 'palissade':
        L('#4e3a29', 3.2 * w);
        L('#8a6845', 2.4 * w, [2, 2]);
        break;
      case 'quai':
        // Blocs de pierre : joints en traits plats (bouts carrés) en travers du quai.
        L('#3f3a33', 18 * w);
        L('#b3a993', 15 * w);
        c.lineCap = 'butt';
        L('rgba(80,70,58,.55)', 15 * w, [1, 9]);
        L('rgba(80,70,58,.35)', 1 * w);
        c.lineCap = 'round';
        break;
      case 'ponton':
        // Planches de bois en travers.
        L('#4b3522', 10 * w);
        c.lineCap = 'butt';
        L('#a9825a', 8 * w);
        L('rgba(70,45,22,.6)', 8 * w, [0.7, 2.6]);
        c.lineCap = 'round';
        break;
    }
  c.setLineDash([]);
}
