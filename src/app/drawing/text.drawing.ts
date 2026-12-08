/**
 * text.drawing
 * Textes (courbés) et étiquettes des lieux.
 */
import { KEYCITY, RANK, SETTLE } from '../models/asset.model.js';
import { RS } from '../core/render-style.js';
import { INK } from '../core/constants.js';
import { st } from '../core/state.js';
import { rgb } from '../core/utils/color.util.js';

export const fontOf = (o) =>
  o.font === 'titre' ? `600 ${o.size}px Cinzel, serif` : `italic ${o.size}px "IM Fell English", serif`;

export const isLight = (h) => {
  const [r, g, b] = rgb(h);
  return r * 0.3 + g * 0.59 + b * 0.11 > 150;
};

/* ---------- Noms des lieux : importance, masquage au dézoom, anti-chevauchement ---------- */

/** Importance d'un lieu du monde (plus c'est haut, plus son nom résiste au dézoom). */
const IMP_WORLD: Record<string, number> = {
  capitale: 100, grandeville: 90, ville: 80,
  chateau: 62, bourg: 58, port: 55, volcan: 52, massif: 50,
  temple: 45, tour: 42, ruine: 42, mine: 40, grotte: 40, pic: 40, phare: 40, village: 38,
  bataille: 35, camp: 32, repere: 32, ilot: 32, arche: 30, poste: 28,
  hameau: 22,
};

export function labelImportance(o, kind): number {
  if (kind === 'world') return IMP_WORLD[o.t] ?? 25;
  return KEYCITY.includes(o.t) ? 50 : 30;
}

/** Zoom minimal (st.view.s) en dessous duquel le nom d'un lieu du monde est masqué. */
const minZoom = (imp: number) => (imp >= 80 ? 0 : imp >= 55 ? 0.3 : imp >= 35 ? 0.45 : 0.6);

type Box = [number, number, number, number];
const overlaps = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

// largeur des textes, mise en cache (mesurée à chaque image sinon)
const widthCache = new Map<string, number>();
function textWidth(c, font: string, txt: string): number {
  const k = font + '\u0000' + txt;
  let w = widthCache.get(k);
  if (w === undefined) {
    if (widthCache.size > 4000) widthCache.clear();
    c.font = font;
    w = c.measureText(txt).width;
    widthCache.set(k, w);
  }
  return w;
}

function paintLabel(c, txt: string, x: number, y: number, fz: number, font: string) {
  const L = RS.s.label;
  c.save();
  c.font = font;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  if (L.plate) {
    // plaque de nom (style jeu de stratégie)
    const w = textWidth(c, font, txt) + fz * 0.9,
      h = fz * 1.35,
      r = h * 0.3;
    c.beginPath();
    c.roundRect(x - w / 2, y - h / 2, w, h, r);
    c.fillStyle = L.plate.fill;
    c.fill();
    c.strokeStyle = L.plate.stroke;
    c.lineWidth = Math.max(0.6, fz * 0.08);
    c.stroke();
    c.fillStyle = L.col;
    c.fillText(txt, x, y + fz * 0.04);
  } else {
    c.strokeStyle = L.halo;
    c.lineWidth = L.haloW;
    c.strokeText(txt, x, y);
    c.fillStyle = L.col;
    c.fillText(txt, x, y);
  }
  c.restore();
}

export interface LabelItem {
  o: any;
  d: any;
  s: number;
}

/**
 * Dessine les noms des lieux : les plus importants d'abord ; chaque nom essaie
 * dessous, dessus, à droite puis à gauche de son icône, et ne se pose que là où il ne
 * chevauche ni un autre nom ni l'icône d'un autre lieu nommé. Faute de place, il est
 * masqué (sauf à l'export, et pour le lieu sélectionné). Ordre stable : déterministe.
 */
export function drawLabels(c, items: LabelItem[], kind, exp) {
  const L = RS.s.label;
  const vs = st.view.s;
  const selIds = new Set<string>();
  if (st.sel?.k === 'obj' && st.sel.o) selIds.add(st.sel.o.id);
  if (st.sel?.k === 'multi') for (const o of st.sel.list || []) selIds.add(o.id);
  const starMode = (o) => (RS.s.stars || RS.s.dots) && kind === 'world' && SETTLE.includes(o.t) && st.M.icons !== 'blason';
  const iconR = (it: LabelItem) =>
    starMode(it.o) ? ((RS.s.dots ? 5 : 9) + (RANK[it.o.t] ?? 2)) * it.s : it.d.r * it.s;

  const list = items
    .map((it) => ({ ...it, imp: labelImportance(it.o, kind), sel: selIds.has(it.o.id) }))
    .filter((it) => exp || it.sel || kind !== 'world' || vs >= minZoom(it.imp))
    .sort((a, b) => Number(b.sel) - Number(a.sel) || b.imp - a.imp || (a.o.id < b.o.id ? -1 : a.o.id > b.o.id ? 1 : 0));

  // icônes des lieux nommés : obstacles pour les noms des autres
  const icons = list.map((it) => {
    const r = iconR(it) * 0.8;
    return [it.o.x - r, it.o.y - r, it.o.x + r, it.o.y + r] as Box;
  });
  const placed: Box[] = [];

  list.forEach((it, i) => {
    const { o } = it;
    let fz = kind === 'world' ? (o.t === 'capitale' ? 13 : 12) : 10.5;
    if (kind === 'world' && !exp && fz * vs < 9) fz = Math.max(fz, 9 / vs);
    const font = (o.t === 'capitale' ? L.cap : L.place).replace('{s}', String(fz));
    const w = textWidth(c, font, o.label) + fz * (L.plate ? 0.9 : 0.4);
    const hh = fz * (L.plate ? 0.68 : 0.6);
    const star = starMode(o);
    const r = iconR(it);
    const below = star ? o.y + r + fz * 0.35 : o.y + it.d.r * it.s * 0.95 + fz * 0.7;
    const gap = fz * 0.3;
    const cands: [number, number][] = [
      [o.x, below],
      [o.x, o.y - (below - o.y) - (star ? 0 : fz * 0.2)],
      [o.x + r + gap + w / 2, o.y],
      [o.x - r - gap - w / 2, o.y],
    ];
    const boxOf = ([x, y]: [number, number]): Box => [x - w / 2, y - hh, x + w / 2, y + hh];
    const freeOfLabels = (b: Box) => !placed.some((p) => overlaps(b, p));
    const freeOfIcons = (b: Box) => !icons.some((p, j) => j !== i && overlaps(b, p));
    let pick = cands.find((p) => {
      const b = boxOf(p);
      return freeOfLabels(b) && freeOfIcons(b);
    });
    if (!pick) pick = cands.find((p) => freeOfLabels(boxOf(p)));
    if (!pick) {
      if (!exp && !it.sel) return; // pas de place : on masque ce nom
      pick = cands[0];
    }
    placed.push(boxOf(pick));
    paintLabel(c, o.label, pick[0], pick[1], fz, font);
  });
}

export function drawText(c, o) {
  if (!o.text) return;
  c.save();
  c.translate(o.x, o.y);
  c.rotate(o.r || 0);
  c.font = fontOf(o);
  if ('letterSpacing' in c) c.letterSpacing = '0px';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  const sp = o.font === 'titre' ? o.size * (RS.s.textLight ? 0.38 : 0.12) : 0,
    chars = [...o.text],
    ws = chars.map((ch) => c.measureText(ch).width + sp),
    tot = ws.reduce((a, b) => a + b, 0) - sp,
    cv2 = (o.curve || 0) / 100,
    pl = [];
  let acc = 0;
  if (Math.abs(cv2) < 0.01) {
    for (let i = 0; i < chars.length; i++) {
      pl.push([acc + (ws[i] - sp) / 2 - tot / 2, 0, 0]);
      acc += ws[i];
    }
  } else {
    const A = cv2 * Math.PI * 0.9,
      R = tot / Math.abs(A),
      sg = Math.sign(A);
    for (let i = 0; i < chars.length; i++) {
      const th = (acc + (ws[i] - sp) / 2 - tot / 2) / R;
      pl.push([
        R * Math.sin(th),
        sg * R * (1 - Math.cos(th)) - (sg * R * (1 - Math.cos(A / 2))) / 2,
        sg * th,
      ]);
      acc += ws[i];
    }
  }
  // noir et blanc : titres (royaumes) en blanc cerné de noir, écritures à la plume (mers…) en noir
  const light = RS.s.textLight && o.font === 'titre',
    dark = RS.s.textLight && o.font !== 'titre';
  const col = light ? '#ffffff' : dark ? '#1e1e1e' : o.col || INK;
  c.strokeStyle = light ? 'rgba(24,24,24,.9)' : dark ? 'rgba(255,255,255,.9)' : isLight(col) ? 'rgba(30,25,20,.6)' : 'rgba(250,244,230,.85)';
  c.lineWidth = Math.max(2, o.size * 0.22);
  c.fillStyle = col;
  for (const pass of [0, 1])
    for (let i = 0; i < chars.length; i++) {
      const [x, y, r] = pl[i];
      c.save();
      c.translate(x, y);
      c.rotate(r);
      pass ? c.fillText(chars[i], 0, 0) : c.strokeText(chars[i], 0, 0);
      c.restore();
    }
  c.restore();
}
