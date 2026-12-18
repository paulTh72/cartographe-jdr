/**
 * settlement-assets
 * Icônes illustrées des lieux habités (carte du monde) : hameau, village,
 * bourg, ville, grande ville, capitale, château et tour.
 * Même point de vue 3/4 et même lumière que le reste des icônes ; chaque
 * rang a sa silhouette propre (clocher, palissade, remparts, donjon…) et
 * chaque emplacement tire ses variations de sa graine (toits, maisons,
 * arbres, champs, bannières).
 */
import { lightenOrDarken } from '../core/utils/color.util.js';
import { W_BANNERS, W_TREES, W_SLATE, W_STONE, W_WOOD, drawSorted, circPath, ellipsePath, polyPath, rectPath, seedIconRandom, wbanner, fillShapeInMapStyle, wgate, wgnd, whouse, wline, wspire, iconRandom, wtower, wtree, wwall } from './watercolor.js';

type Item = [number, () => void];

const pick = <T>(a: T[]): T => a[(iconRandom() * a.length) | 0];
const jit = (a: number) => (iconRandom() - 0.5) * 2 * a;

/** Familles de toits : une seule gamme par lieu, pour une ville harmonieuse. */
function roofSet(): string[] {
  const r = iconRandom();
  const sets = [
    ['#b6553d', '#c3684b', '#a64a36', '#c97b57'], // tuiles rouges
    ['#6e839a', '#7d8fa4', '#5f7389', '#8b9db0'], // ardoise
    ['#c08a43', '#b07a39', '#c99a52', '#a06f35'], // chaume
    ['#9c624a', '#aa6d52', '#8c5741', '#b67a5d'], // brique brune
  ];
  return sets[r < 0.45 ? 0 : r < 0.64 ? 1 : r < 0.78 ? 2 : 3];
}

function addHouse(c, it: Item[], x: number, y: number, w: number, h: number, rh: number, roof: string, flip = false) {
  it.push([y, () => whouse(c, x, y, w, h, rh, roof, flip)]);
}

/** Petit champ labouré vu de trois quarts. */
function field(c, x, y, w, h, rot = 0, col = '#d3c188') {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  fillShapeInMapStyle(c, polyPath(c, [-w / 2, 0, -w / 2 + w * 0.2, -h, w / 2 + w * 0.14, -h, w / 2, 0]), col, false);
  const L = [];
  for (let i = 1; i < 5; i++) {
    const t = i / 5;
    L.push([-w / 2 + w * t, 0, -w / 2 + w * 0.2 + w * 0.94 * t, -h]);
  }
  wline(c, '#8f7a48', 0.35, 0.5, L);
  // haie sur le bord haut
  wline(c, '#6f8c52', 0.9, 0.65, [[-w / 2 + w * 0.16, -h + 0.15, w / 2 + w * 0.12, -h + 0.15]]);
  c.restore();
}

/** Puits de village : margelle, auge et petit toit. */
function well(c, x, y) {
  fillShapeInMapStyle(c, ellipsePath(c, x, y, 2.5, 1.15), W_STONE);
  fillShapeInMapStyle(c, ellipsePath(c, x, y - 0.65, 1.45, 0.7), '#3f586a', false);
  wline(c, '#6b4a32', 0.65, 0.9, [
    [x - 1.9, y - 0.5, x - 1.9, y - 4.3],
    [x + 1.9, y - 0.5, x + 1.9, y - 4.3],
  ]);
  fillShapeInMapStyle(c, polyPath(c, [x - 3.1, y - 4.2, x, y - 6.5, x + 3.1, y - 4.2, x + 2.3, y - 3.7, x, y - 5.5, x - 2.3, y - 3.7]), pick([W_WOOD, '#b4513a']), false);
  wline(c, '#5b4128', 0.5, 0.6, [[x - 1.9, y - 2.6, x + 1.9, y - 2.6]]);
}

/** Étal de marché : auvent rayé et petites marchandises. */
function stall(c, x, y) {
  wline(c, '#5f4128', 0.65, 0.9, [
    [x - 3.1, y, x - 3.1, y - 4.3],
    [x + 3.1, y, x + 3.1, y - 4.3],
  ]);
  fillShapeInMapStyle(c, polyPath(c, [x - 3.4, y - 1.1, x + 3.4, y - 1.1, x + 3.2, y - 2.1, x - 3.2, y - 2.1]), W_WOOD);
  const stripes = ['#b94a3a', '#f1e6cf', '#b94a3a'];
  for (let i = 0; i < 3; i++) {
    const x0 = -4.0 + i * 2.66,
      x1 = x0 + 2.66;
    fillShapeInMapStyle(c, polyPath(c, [x + x0, y - 4.0, x + x1, y - 4.0, x + x1 + 0.25, y - 5.2, x + x0 + 0.25, y - 5.2]), stripes[i], false);
  }
  wline(c, '#6b4a32', 0.4, 0.65, [
    [x - 4.0, y - 4.0, x + 4.0, y - 4.0],
    [x - 3.75, y - 5.2, x + 3.75, y - 5.2],
  ]);
  if (iconRandom() < 0.55) fillShapeInMapStyle(c, circPath(c, x - 1.6, y - 2.5, 0.65), '#d58b3c', false);
  if (iconRandom() < 0.55) fillShapeInMapStyle(c, circPath(c, x - 0.3, y - 2.55, 0.65), '#8aa55c', false);
}

/** Église : nef à fenêtres cintrées, clocher à flèche (ou deux tours). */
function church(c, x, y, w, h, roof, tw, th, sh, twin = false, mirror = false) {
  const v = iconRandom();
  if (mirror) {
    c.save();
    c.translate(x, 0);
    c.scale(-1, 1);
    c.translate(-x, 0);
  }
  const rh = h * 0.76,
    nx = twin ? x : x + w * 0.18,
    ny = twin ? y - 1.6 : y,
    d0 = w * 0.34,
    k = 0.44;
  const wall = '#efe4cf';
  // nef : côté ombre, façade, toit
  fillShapeInMapStyle(c, polyPath(c, [nx + w / 2, ny, nx + w / 2 + d0, ny - d0 * k, nx + w / 2 + d0, ny - d0 * k - h, nx + w / 2, ny - h]), '#cdb895');
  fillShapeInMapStyle(c, rectPath(c, nx - w / 2, ny - h, w, h), wall);
  c.globalAlpha = 0.1;
  c.fillStyle = '#6b543c';
  c.fillRect(nx - w / 2, ny - h * 0.18, w, h * 0.18);
  c.globalAlpha = 1;
  // contreforts
  fillShapeInMapStyle(c, rectPath(c, nx - w / 2 - 0.35, ny - h * 0.94, 1.15, h * 0.94), lightenOrDarken(W_STONE, 0.06), false);
  fillShapeInMapStyle(c, rectPath(c, nx + w / 2 - 0.8, ny - h * 0.94, 1.15, h * 0.94), lightenOrDarken(W_STONE, 0.06), false);
  // fenêtres cintrées
  const wwin = Math.max(1.1, w * 0.085),
    hwin = Math.max(1.9, h * 0.36),
    wy = ny - h * 0.77,
    wcol = v < 0.42 ? '#d7a94f' : '#4d6a83';
  const arch = (cx, top, ww, hh) => () => {
    c.moveTo(cx - ww / 2, top + hh);
    c.lineTo(cx - ww / 2, top + ww / 2);
    c.arc(cx, top + ww / 2, ww / 2, Math.PI, 0);
    c.lineTo(cx + ww / 2, top + hh);
    c.closePath();
  };
  const nwin = w > 8.4 ? 3 : 2;
  for (let i = 0; i < nwin; i++) {
    const cx = twin ? nx - w * 0.25 + (i * w * 0.5) / (nwin - 1) : nx - w * 0.28 + (i * w * 0.56) / (nwin - 1);
    fillShapeInMapStyle(c, arch(cx, wy, wwin, hwin), wcol, false);
    if (v < 0.42) wline(c, '#7a5a2a', 0.32, 0.65, [[cx, wy + 0.3, cx, wy + hwin - 0.2]]);
  }
  // portail
  if (!twin) {
    const dw = Math.max(1.3, w * 0.13),
      dh = Math.max(2.2, h * 0.36);
    fillShapeInMapStyle(c, arch(nx - w * 0.02, ny - dh, dw, dh), '#5b3d2c', false);
  }
  // toit de la nef
  fillShapeInMapStyle(
    c,
    polyPath(c, [nx, ny - h - rh, nx + d0, ny - h - rh - d0 * k, nx + w / 2 + d0, ny - h - d0 * k, nx + w / 2, ny - h]),
    lightenOrDarken(roof, -0.1),
  );
  fillShapeInMapStyle(c, polyPath(c, [nx - w / 2 - 0.9, ny - h + 0.1, nx, ny - h - rh, nx + w / 2 + 0.9, ny - h + 0.1]), roof);
  // rosace sur le pignon (grandes églises)
  if (twin || w >= 8.8) {
    const ry = ny - h - rh * 0.34;
    fillShapeInMapStyle(c, circPath(c, nx, ry, Math.min(1.45, w * 0.14)), '#4d6a83', false);
    fillShapeInMapStyle(c, circPath(c, nx, ry, Math.min(0.65, w * 0.065)), v < 0.42 ? '#e7bd60' : '#d9a441', false);
  }
  // clocher(s)
  if (twin) {
    const tx = w * 0.5 - tw * 0.08;
    wspire(c, x - tx, y + 0.4, tw, th, roof, sh);
    wspire(c, x + tx, y + 0.4, tw, th, roof, sh);
  } else {
    wspire(c, x - w * 0.34, y + 0.5, tw, th, roof, sh);
  }
  if (mirror) c.restore();
}

/** Palissade de bois ceinturant le bourg, avec une porte centrale. */
function palisade(c, hw, y, sag, h) {
  const xAt = (t) => -hw + 2 * hw * t,
    yAt = (t) => y + 4 * sag * t * (1 - t);
  // pieux de hauteur inégale, groupés en un seul tracé
  fillShapeInMapStyle(
    c,
    () => {
      const n = Math.round(hw * 1.15);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n,
          px = xAt(t),
          py = yAt(t);
        if (Math.abs(px) < 3.7) continue;
        const sh = h * (0.88 + ((k * 37) % 11) / 50);
        c.moveTo(px - 0.9, py);
        c.lineTo(px - 0.9, py - sh + 0.9);
        c.lineTo(px, py - sh);
        c.lineTo(px + 0.9, py - sh + 0.9);
        c.lineTo(px + 0.9, py);
        c.closePath();
      }
    },
    W_WOOD,
  );
  // lisses
  const segs = [];
  for (let i = 0; i < 18; i++) {
    const t0 = i / 18,
      t1 = (i + 1) / 18;
    if (Math.abs(xAt(t0)) < 3.6 || Math.abs(xAt(t1)) < 3.6) continue;
    for (const f of [0.35, 0.68]) segs.push([xAt(t0), yAt(t0) - h * f, xAt(t1), yAt(t1) - h * f]);
  }
  wline(c, '#5b4128', 0.5, 0.7, segs);
  // poteaux de la porte
  const gy = y + sag;
  wline(c, '#4a3524', 0.95, 0.9, [
    [-3.8, gy + 0.5, -3.8, gy - h * 1.22],
    [3.8, gy + 0.5, 3.8, gy - h * 1.22],
  ]);
}

/** Arbre poussé dans la liste triée (pour passer derrière/devant les maisons). */
function addTree(c, it: Item[], x, y, R, idx = -1) {
  const col = W_TREES[idx >= 0 ? idx : (iconRandom() * W_TREES.length) | 0];
  it.push([y, () => wtree(c, x, y, R, col)]);
}

/** Tour de ville avec fanion éventuel. */
function townTower(c, x, base, w, h, roof, col?: string, banner = true) {
  wtower(c, x, base, w, h, roof);
  if (banner && col) {
    const apex = roof ? base - h - Math.max(w * 1.45, 5.2) : base - h - 2.45;
    wbanner(c, x, apex - 0.4, col);
  }
}

export const SETTLEMENTS = {
  hameau: {
    n: 'Hameau',
    r: 10,
    d(c, o) {
      seedIconRandom(o);
      const v = iconRandom();
      const rs = roofSet();
      wgnd(c, 0, 8.4, 12.6, 4.1);
      // un petit champ sur le côté
      if (v < 0.5) field(c, -8.8, 8.6, 6.8, 3.8, -0.08, '#d3c188');
      else if (v > 0.78) field(c, 8.4, 7.6, 6.4, 3.6, 0.1, '#cdc07d');
      const it: Item[] = [];
      // arbres d'arrière-plan
      addTree(c, it, v < 0.5 ? 8.6 : -9.2, 6.5 + v * 0.4, 2.55 + (v % 0.3), (iconRandom() * W_TREES.length) | 0);
      if (v > 0.4) addTree(c, it, -7.4, 6.8, 2.3);
      // deux chaumières, parfois une troisième
      addHouse(c, it, -3.2 + jit(0.3), 7.1, 7.2, 5.0, 4.5, rs[(iconRandom() * rs.length) | 0], v > 0.55);
      addHouse(c, it, 4.5 + jit(0.25), 10.4, 7.6, 5.4, 4.8, rs[(iconRandom() * rs.length) | 0], v < 0.55);
      if (v > 0.32) addHouse(c, it, -6.9, 10.9, 6.0, 4.4, 4.0, rs[(iconRandom() * rs.length) | 0], v > 0.7);
      // puits ou clôture au premier plan
      if (v < 0.42) it.push([12.4, () => well(c, 0.8, 12.2)]);
      else if (v > 0.6) it.push([12.2, () => wline(c, '#7a5535', 0.75, 0.85, [[-9.6, 11.3, -4.8, 12.1], [-9.6, 11.3, -9.6, 8.6], [-4.8, 12.1, -4.8, 9.4], [-7.2, 11.7, -7.2, 8.9]])]);
      drawSorted(it);
    },
  },

  village: {
    n: 'Village',
    r: 13,
    d(c, o) {
      seedIconRandom(o);
      const v = iconRandom();
      const rs = roofSet();
      const sr = iconRandom() < 0.5 ? pick([W_SLATE, '#5f7389', '#6f8499']) : lightenOrDarken(rs[0], -0.06);
      wgnd(c, 0, 10.2, 16.4, 4.7);
      if (v < 0.42) field(c, -12.6, 9.4, 6.4, 4.0, -0.14, '#d4c38a');
      else if (v > 0.62) field(c, 12.0, 9.0, 6.4, 4.0, 0.14, '#cbc07c');
      const it: Item[] = [];
      addTree(c, it, -12.4, 7.6, 2.6, 1);
      if (v > 0.35) addTree(c, it, 12.8, 8.2, 2.45);
      // église au fond, un peu à gauche
      it.push([8.3, () => church(c, -2.4, 8.3, 8.6, 4.9, sr, 3.6, 7.6, 9.2)]);
      // maisons autour de la place
      addHouse(c, it, -9.3 + jit(0.3), 8.1, 6.6, 4.8, 4.4, rs[(iconRandom() * rs.length) | 0], v > 0.5);
      addHouse(c, it, 8.5 + jit(0.3), 8.4, 6.7, 5.0, 4.5, rs[(iconRandom() * rs.length) | 0], v < 0.5);
      addHouse(c, it, -5.2, 11.8, 7.2, 5.2, 4.6, rs[(iconRandom() * rs.length) | 0], false);
      addHouse(c, it, 2.4 + jit(0.25), 12.0, 7.4, 5.3, 4.8, rs[(iconRandom() * rs.length) | 0], true);
      addHouse(c, it, 9.2 + jit(0.25), 11.4, 6.4, 4.9, 4.3, rs[(iconRandom() * rs.length) | 0], false);
      if (v < 0.62) it.push([13.8, () => well(c, -1.3, 13.9)]);
      else if (v > 0.74) it.push([13.8, () => stall(c, -0.8, 13.9)]);
      drawSorted(it);
    },
  },

  bourg: {
    n: 'Petite ville',
    r: 15,
    d(c, o) {
      seedIconRandom(o);
      const v = iconRandom();
      const rs = roofSet();
      const sr = iconRandom() < 0.55 ? pick([W_SLATE, '#5f7389', '#6f8499']) : lightenOrDarken(rs[0], -0.06);
      const bn = W_BANNERS[(iconRandom() * W_BANNERS.length) | 0];
      wgnd(c, 0, 11.2, 19.4, 5.2);
      if (v < 0.35) field(c, 16.2, 10.2, 5.8, 3.4, 0.12, '#d0bf86');
      const it: Item[] = [];
      addTree(c, it, -15.8, 8.4, 2.6);
      // église à gauche
      it.push([8.7, () => church(c, -6.4, 8.7, 9.3, 5.2, sr, 4.0, 9.0, 10.8)]);
      // rangée du fond
      addHouse(c, it, 2.6 + jit(0.3), 8.2, 7.1, 5.2, 4.7, rs[(iconRandom() * rs.length) | 0], false);
      addHouse(c, it, 10.3 + jit(0.3), 8.8, 6.8, 5.0, 4.5, rs[(iconRandom() * rs.length) | 0], true);
      // rangée du milieu
      addHouse(c, it, -12.3, 11.4, 6.6, 4.8, 4.4, rs[(iconRandom() * rs.length) | 0], true);
      addHouse(c, it, -4.3 + jit(0.2), 11.8, 7.4, 5.4, 4.8, rs[(iconRandom() * rs.length) | 0], false);
      addHouse(c, it, 4.2 + jit(0.2), 11.6, 7.2, 5.2, 4.6, rs[(iconRandom() * rs.length) | 0], true);
      addHouse(c, it, 11.8 + jit(0.2), 11.6, 6.6, 5.0, 4.4, rs[(iconRandom() * rs.length) | 0], false);
      // place : puits ou étal
      if (v < 0.6) it.push([14.6, () => well(c, 0.2, 14.5)]);
      else it.push([14.6, () => stall(c, 0.4, 14.5)]);
      if (v > 0.52) addHouse(c, it, -1.2, 13.9, 6.2, 4.5, 4.1, rs[(iconRandom() * rs.length) | 0], true);
      drawSorted(it);
      // palissade et tour de guet
      palisade(c, 18.4, 15.4, 1.8, 3.3);
      townTower(c, 17.6, 14.8, 5.2, 11.2, sr, bn, v < 0.7);
    },
  },

  ville: {
    n: 'Ville',
    r: 18,
    d(c, o) {
      seedIconRandom(o);
      const v = iconRandom();
      const rs = roofSet();
      const sr = iconRandom() < 0.5 ? pick([W_SLATE, '#5f7389', '#6f8499']) : lightenOrDarken(rs[0], -0.06);
      const bn = W_BANNERS[(iconRandom() * W_BANNERS.length) | 0];
      wgnd(c, 0, 13.0, 21.6, 6.0);
      if (v < 0.35) field(c, -19.2, 9.5, 6.4, 4.0, -0.12, '#d0bf86');
      const it: Item[] = [];
      addTree(c, it, 19.6, 9.8, 2.7);
      addTree(c, it, -19.8, 10.4, 2.5);
      // église à flèche
      it.push([8.9, () => church(c, -3.6, 8.9, 10.0, 5.4, sr, 4.2, 10.2, 12.0)]);
      // rangée arrière
      addHouse(c, it, -14.8 + jit(0.2), 8.8, 6.4, 4.8, 4.4, rs[(iconRandom() * rs.length) | 0], true);
      addHouse(c, it, 5.2 + jit(0.3), 8.2, 6.8, 5.2, 4.7, rs[(iconRandom() * rs.length) | 0], false);
      addHouse(c, it, 12.6 + jit(0.3), 8.6, 6.7, 5.0, 4.5, rs[(iconRandom() * rs.length) | 0], true);
      // rangée centrale
      addHouse(c, it, -11.2 + jit(0.25), 11.0, 7.0, 5.3, 4.7, rs[(iconRandom() * rs.length) | 0], false);
      addHouse(c, it, -3.2 + jit(0.25), 11.1, 7.4, 5.4, 4.9, rs[(iconRandom() * rs.length) | 0], true);
      addHouse(c, it, 4.4 + jit(0.25), 10.9, 7.2, 5.4, 4.8, rs[(iconRandom() * rs.length) | 0], false);
      addHouse(c, it, 11.6 + jit(0.25), 11.0, 7.0, 5.2, 4.6, rs[(iconRandom() * rs.length) | 0], true);
      // rangée de devant
      addHouse(c, it, -8.4 + jit(0.2), 13.2, 6.6, 4.8, 4.2, rs[(iconRandom() * rs.length) | 0], true);
      addHouse(c, it, 0.2 + jit(0.2), 13.4, 6.8, 4.9, 4.3, rs[(iconRandom() * rs.length) | 0], false);
      addHouse(c, it, 8.6 + jit(0.2), 13.1, 6.5, 4.7, 4.2, rs[(iconRandom() * rs.length) | 0], true);
      drawSorted(it);
      // remparts, tours d'angle, tours de porte et châtelet
      wwall(c, 18.2, 15.6, 4.9, 3.2);
      townTower(c, -18.2, 16.2, 5.4, 10.2, sr, bn, v < 0.82);
      townTower(c, 18.2, 16.2, 5.4, 10.2, sr, bn, v < 0.82);
      townTower(c, -6.9, 18.4, 4.6, 8.8, sr, bn, false);
      townTower(c, 6.9, 18.4, 4.6, 8.8, sr, bn, false);
      wgate(c, 0, 18.8);
    },
  },

  grandeville: {
    n: 'Grande ville',
    r: 21,
    d(c, o) {
      seedIconRandom(o);
      iconRandom();
      const rs = roofSet();
      const sr = iconRandom() < 0.5 ? pick([W_SLATE, '#5f7389', '#6f8499']) : lightenOrDarken(rs[0], -0.06);
      const bn = W_BANNERS[(iconRandom() * W_BANNERS.length) | 0];
      wgnd(c, 0, 15.0, 25.8, 6.8);
      const it: Item[] = [];
      addTree(c, it, -24.2, 11.8, 2.6);
      addTree(c, it, 24.2, 11.8, 2.6);
      // cathédrale aux deux tours
      it.push([9.0, () => church(c, -2.6, 9.0, 11.4, 6.0, sr, 3.7, 13.0, 11.2, true)]);
      // donjon crénelé à droite
      it.push([
        10.6,
        () => {
          wtower(c, 12.6, 10.6, 6.4, 15.0, null);
          wbanner(c, 12.6, -7.0, bn);
        },
      ]);
      // rangée arrière
      addHouse(c, it, -14.8 + jit(0.2), 9.0, 6.4, 5.0, 4.5, rs[(iconRandom() * rs.length) | 0], true);
      addHouse(c, it, 6.2 + jit(0.25), 9.2, 6.4, 5.1, 4.5, rs[(iconRandom() * rs.length) | 0], false);
      addHouse(c, it, 17.0 + jit(0.25), 9.6, 6.2, 5.0, 4.4, rs[(iconRandom() * rs.length) | 0], true);
      // rangée centrale
      addHouse(c, it, -17.2 + jit(0.2), 11.9, 6.8, 5.2, 4.7, rs[(iconRandom() * rs.length) | 0], false);
      addHouse(c, it, -9.7 + jit(0.2), 11.5, 7.2, 5.4, 4.8, rs[(iconRandom() * rs.length) | 0], true);
      addHouse(c, it, -2.0 + jit(0.25), 11.7, 7.4, 5.4, 4.9, rs[(iconRandom() * rs.length) | 0], false);
      addHouse(c, it, 5.7 + jit(0.25), 11.6, 7.2, 5.3, 4.7, rs[(iconRandom() * rs.length) | 0], true);
      addHouse(c, it, 13.4 + jit(0.25), 11.6, 7.0, 5.2, 4.6, rs[(iconRandom() * rs.length) | 0], false);
      addHouse(c, it, 19.6 + jit(0.2), 12.0, 6.0, 4.8, 4.2, rs[(iconRandom() * rs.length) | 0], true);
      // rangée de devant
      addHouse(c, it, -13.5 + jit(0.2), 13.8, 6.6, 4.8, 4.2, rs[(iconRandom() * rs.length) | 0], true);
      addHouse(c, it, -5.8 + jit(0.2), 14.0, 6.8, 4.9, 4.3, rs[(iconRandom() * rs.length) | 0], false);
      addHouse(c, it, 1.8 + jit(0.2), 13.9, 7.0, 5.0, 4.4, rs[(iconRandom() * rs.length) | 0], true);
      addHouse(c, it, 9.4 + jit(0.2), 14.0, 6.8, 4.8, 4.3, rs[(iconRandom() * rs.length) | 0], false);
      addHouse(c, it, 16.6 + jit(0.2), 13.8, 6.4, 4.7, 4.2, rs[(iconRandom() * rs.length) | 0], true);
      drawSorted(it);
      // enceinte à six tours
      wwall(c, 23.2, 18.2, 5.4, 4.0);
      townTower(c, -23.2, 18.8, 6.0, 11.5, sr, bn, true);
      townTower(c, 23.2, 18.8, 6.0, 11.5, sr, bn, true);
      townTower(c, -11.7, 21.2, 5.2, 10.2, sr, bn, false);
      townTower(c, 11.7, 21.2, 5.2, 10.2, sr, bn, false);
      townTower(c, -5.6, 22.0, 4.6, 9.2, sr, bn, false);
      townTower(c, 5.6, 22.0, 4.6, 9.2, sr, bn, false);
      wgate(c, 0, 22.6);
    },
  },

  capitale: {
    n: 'Capitale',
    r: 24,
    d(c, o) {
      seedIconRandom(o);
      const v = iconRandom();
      const rs = roofSet();
      const sr = iconRandom() < 0.6 ? pick([W_SLATE, '#5f7389', '#6f8499']) : lightenOrDarken(rs[0], -0.08);
      const bn = W_BANNERS[(iconRandom() * W_BANNERS.length) | 0];
      wgnd(c, 0, 16.4, 29.6, 7.4);
      const it: Item[] = [];
      addTree(c, it, -27.6, 12.6, 2.7);
      addTree(c, it, 27.6, 12.6, 2.7);
      // grande cathédrale à gauche
      it.push([10.8, () => church(c, -17.4, 10.8, 9.2, 5.6, sr, 4.2, 11.4, 12.2)]);
      // palais / donjon royal au centre : trois silhouettes selon la graine
      it.push([
        11.8,
        () => {
          if (v < 0.34) {
            wtower(c, -10.4, 11.6, 6.2, 13.6, sr);
            wtower(c, 10.4, 11.6, 6.2, 13.6, sr);
            wtower(c, 0, 12.0, 9.4, 19.5, sr);
            wbanner(c, 0, -19.8, bn);
          } else if (v < 0.68) {
            wtower(c, -8.6, 11.8, 5.8, 12.4, sr);
            wtower(c, 8.2, 11.4, 6.8, 15.4, sr);
            wtower(c, -0.4, 12.2, 9.2, 20.2, null);
            wbanner(c, -0.4, -10.8, bn);
            wbanner(c, 8.2, -11.6, bn);
          } else {
            for (const x of [-13.4, -5.2, 5.2, 13.4]) wtower(c, x, 11.6, 4.8, 11.2, sr);
            wtower(c, 0, 12.0, 10.8, 20.4, null);
            wbanner(c, 0, -10.9, bn);
            wbanner(c, -13.4, -8.8, bn);
          }
        },
      ]);
      // rangée arrière
      addHouse(c, it, -23.0 + jit(0.2), 10.4, 6.2, 4.9, 4.4, rs[(iconRandom() * rs.length) | 0], false);
      addHouse(c, it, 15.0 + jit(0.25), 10.2, 6.4, 5.0, 4.5, rs[(iconRandom() * rs.length) | 0], true);
      addHouse(c, it, 21.4 + jit(0.2), 10.7, 6.2, 4.9, 4.3, rs[(iconRandom() * rs.length) | 0], false);
      // rangée centrale
      addHouse(c, it, -21.5 + jit(0.2), 12.9, 6.8, 5.2, 4.6, rs[(iconRandom() * rs.length) | 0], true);
      addHouse(c, it, -14.2 + jit(0.2), 13.2, 7.0, 5.3, 4.7, rs[(iconRandom() * rs.length) | 0], false);
      addHouse(c, it, -6.5 + jit(0.25), 13.0, 7.2, 5.4, 4.8, rs[(iconRandom() * rs.length) | 0], true);
      addHouse(c, it, 1.4 + jit(0.25), 13.1, 7.4, 5.4, 4.8, rs[(iconRandom() * rs.length) | 0], false);
      addHouse(c, it, 9.0 + jit(0.25), 13.0, 7.2, 5.3, 4.7, rs[(iconRandom() * rs.length) | 0], true);
      addHouse(c, it, 16.6 + jit(0.25), 13.0, 7.0, 5.2, 4.6, rs[(iconRandom() * rs.length) | 0], false);
      addHouse(c, it, 22.6 + jit(0.2), 13.3, 6.2, 4.8, 4.2, rs[(iconRandom() * rs.length) | 0], true);
      // rangée de devant
      addHouse(c, it, -18.4 + jit(0.2), 15.4, 6.6, 4.8, 4.2, rs[(iconRandom() * rs.length) | 0], false);
      addHouse(c, it, -10.8 + jit(0.2), 15.6, 6.8, 4.9, 4.3, rs[(iconRandom() * rs.length) | 0], true);
      addHouse(c, it, -3.0 + jit(0.2), 15.5, 7.0, 5.0, 4.4, rs[(iconRandom() * rs.length) | 0], false);
      addHouse(c, it, 4.8 + jit(0.2), 15.6, 6.8, 4.9, 4.3, rs[(iconRandom() * rs.length) | 0], true);
      addHouse(c, it, 12.6 + jit(0.2), 15.5, 7.0, 5.0, 4.4, rs[(iconRandom() * rs.length) | 0], false);
      addHouse(c, it, 20.2 + jit(0.2), 15.4, 6.4, 4.8, 4.2, rs[(iconRandom() * rs.length) | 0], true);
      drawSorted(it);
      // grande enceinte à six tours et châtelet central
      wwall(c, 25.4, 20.2, 5.8, 4.4);
      townTower(c, -25.4, 20.8, 6.6, 12.4, sr, bn, true);
      townTower(c, 25.4, 20.8, 6.6, 12.4, sr, bn, true);
      townTower(c, -15.6, 22.8, 5.6, 11.2, sr, bn, false);
      townTower(c, 15.6, 22.8, 5.6, 11.2, sr, bn, false);
      townTower(c, -7.6, 24.1, 5.0, 10.0, sr, bn, false);
      townTower(c, 7.6, 24.1, 5.0, 10.0, sr, bn, false);
      wgate(c, 0, 25.0);
    },
  },

  chateau: {
    n: 'Château',
    r: 15,
    d(c, o) {
      seedIconRandom(o);
      const v = iconRandom();
      const rs = roofSet();
      const cr = iconRandom() < 0.55 ? pick([W_SLATE, '#5f7389', '#6f8499']) : lightenOrDarken(pick(rs), -0.06);
      const bn = W_BANNERS[(iconRandom() * W_BANNERS.length) | 0];
      wgnd(c, 0, 11.4, 17.0, 4.5);
      const it: Item[] = [];
      addTree(c, it, 14.4, 12.8, 2.45);
      if (v > 0.45) addTree(c, it, -14.8, 12.2, 2.3);
      // donjon central et tours du fond
      it.push([
        9.2,
        () => {
          wtower(c, -8.4, 9.2, 5.2, 10.2, cr);
          wtower(c, 8.4, 9.4, 5.2, 10.0, cr);
          wtower(c, 0, 9.6, 8.6, 15.6, null);
          wbanner(c, 0, -8.9, bn);
        },
      ]);
      drawSorted(it);
      // remparts, tours d'angle et porte
      wwall(c, 13.4, 12.2, 4.6, 2.4);
      townTower(c, -13.4, 12.6, 5.2, 9.4, cr, bn, v < 0.72);
      townTower(c, 13.4, 12.6, 5.2, 9.4, cr, bn, false);
      wgate(c, 0, 14.8);
    },
  },

  tour: {
    n: 'Tour',
    r: 12,
    d(c, o) {
      seedIconRandom(o);
      const v = iconRandom();
      const rs = roofSet();
      const cr = iconRandom() < 0.55 ? pick([W_SLATE, '#5f7389', '#6f8499']) : lightenOrDarken(pick(rs), -0.06);
      const bn = W_BANNERS[(iconRandom() * W_BANNERS.length) | 0];
      wgnd(c, 0, 10.0, 10.4, 3.6);
      // quelques rochers au pied de la tour
      fillShapeInMapStyle(c, ellipsePath(c, -4.6, 10.2, 2.4, 1.1), '#b3a58c', false);
      fillShapeInMapStyle(c, ellipsePath(c, 3.8, 10.5, 2.1, 0.95), '#a99b82', false);
      if (v < 0.55) {
        wtower(c, 0, 9.2, 7.6, 13.4 + (v % 0.4) * 1.5, cr);
      } else {
        wtower(c, 0, 9.2, 8.2, 14.8, null);
        if (v > 0.72) wbanner(c, 0, -8.2, bn);
      }
      if (v < 0.55) addTreeLater(c, 6.9, 10.4, 2.45);
      else if (v > 0.68) addTreeLater(c, -6.8, 10.5, 2.35);
    },
  },
};

/** Arbre au premier plan, après l'icône (pour la tour uniquement). */
function addTreeLater(c, x, y, R) {
  wtree(c, x, y, R, W_TREES[(iconRandom() * W_TREES.length) | 0]);
}
