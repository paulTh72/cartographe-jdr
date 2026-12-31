/**
 * paths.drawing
 * Dessin des tracés (rivières évasées, routes…).
 */
import { drawBorderMark } from './border-marks.js';
import { activeMapStyle, pathColor } from '../core/render-style.js';
import { RIVER_PASS_COUNT, drawEvenRiver, taperRiver } from './rivers/river-drawing.js';
import { drawCityRiver } from './rivers/city-river.js';
import { drawRampart } from './city-walls/rampart.js';
import { drawDirtFootpath } from './footpaths/dirt-footpath.js';
import { drawPalisade } from './city-walls/palisade.js';
import { townCenterOf } from './city-walls/wall-geometry.js';
import { wallPointsThroughGates } from './city-walls/wall-through-gates.js';
import { drawPier } from './city-harbor/pier.js';
import { drawQuay } from './quays/quay-drawing.js';
import { drawSeaCrossing } from './sea-crossings/crossing-drawing.js';
import { drawStreet } from './streets/street-drawing.js';
import { FOOTPATH } from '../models/city-automation.model.js';
import { quayKindOf } from '../models/quay.model.js';
import { crossingKindOf } from '../models/sea-crossing.model.js';
import { streetKindOf } from '../models/street-kind.model.js';
import { wallStyleOf } from '../models/wall-style.model.js';
import { ACCENT_WIDENING, ROAD_MARKS, type RoadType } from './road-marks.js';
import { drawEarthRibbon, isRibbonRoad } from './world-roads/earth-ribbon.js';
import { drawStyledWall } from './wall-styles/styled-wall-drawing.js';

/** Passes de dessin des tracés : 0 les dessous, 1 les dessus, puis celles de l'eau profonde des rivières. */
export const PATH_PASS_COUNT = RIVER_PASS_COUNT;
/** Largeur de l'eau d'une rivière du monde de largeur constante (échantillon de la légende), pour une épaisseur 1. */
const EVEN_RIVER_WIDTH = 2.2;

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
      o.push([u * u * a[0] + 2 * u * t * p[i][0] + t * t * b[0], u * u * a[1] + 2 * u * t * p[i][1] + t * t * b[1]]);
    }
  }
  o.push(p[p.length - 1]);
  return o;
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
const UNDER: Record<string, number> = {
  riviere: 1,
  canal: 2,
  route: 1,
  rue: 1,
  ruelle: 1,
  sente: 1,
  rempart: 1,
  palissade: 1,
  quai: 1,
  ponton: 1,
};

/** Dessine un tracé ; `pass` 0 ou 1 pour ne dessiner que ses dessous ou ses dessus (2 et plus : eau profonde des rivières, voir PATH_PASS_COUNT). */
export function drawPath(c, p, kind, pass?: number) {
  const w = p.w || 1,
    pts = p.pts;
  if (!pts || pts.length < 2) return;
  // les routes et les sentiers du monde ; sur une carte d'avant, les pointillés plus bas
  if (kind === 'world' && isRibbonRoad(p)) return drawEarthRibbon(c, p, pass);
  const under = UNDER[p.t];
  if (pass === 1 && under === undefined) return;
  // les passes 2 et suivantes (eau profonde) ne concernent que les rivières, sauf les échantillons de la légende
  if (pass !== undefined && pass >= 2 && (p.t !== 'riviere' || p.taper === false)) return;
  // un quai ou une jetée qui a une matière ; sans matière (cartes d'avant), l'ancien dessin plus bas
  const quayKind = quayKindOf(p);
  if (quayKind) return drawQuay(c, p, quayKind, pass);
  // de même pour une rue ou une ruelle : sans modèle, le dessin d'origine
  const streetKind = streetKindOf(p);
  if (streetKind && drawStreet(c, p, streetKind, pass)) return;
  // de même pour une muraille : sans style choisi, le dessin d'origine
  const wallStyle = wallStyleOf(p);
  if (wallStyle) return drawStyledWall(c, p, wallStyle, pass);
  // de même pour une route maritime : sans modèle, le dessin d'origine
  const crossingKind = crossingKindOf(p);
  if (crossingKind) return drawSeaCrossing(c, p, crossingKind);
  if (p.t === FOOTPATH) return drawDirtFootpath(c, p, pass);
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
    c.lineWidth = lw * ACCENT_WIDENING;
    c.setLineDash(dash || []);
    tracePolyline(c, pts);
    c.stroke();
  };
  if (kind === 'world')
    switch (p.t) {
      case 'riviere':
        if (p.taper === false) drawEvenRiver(c, pts, EVEN_RIVER_WIDTH * w, pass);
        else taperRiver(c, p, w, pass);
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
      case 'chemin': {
        const { verge, color, width, dash, gap } = ROAD_MARKS[p.t as RoadType];
        if (verge) L(verge.color, verge.width * w);
        accentL(color, width * w, [dash * w, gap * w]);
        break;
      }
      case 'frontiere': {
        const { borderMark } = activeMapStyle.current;
        if (borderMark) {
          drawBorderMark(c, pts, borderMark, w);
          break;
        }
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
    }
  else
    switch (p.t) {
      case 'riviere':
        drawCityRiver(c, p, w, pass);
        break;
      case 'rue':
        L('#7f7669', 17 * w);
        L('#c3b9a8', 14 * w);
        // Grain des pavés sur toute la chaussée : plus étroit, il laisserait un liseré clair, visible aux carrefours.
        L('rgba(120,110,95,.3)', 14 * w, [1.2, 3]);
        break;
      case 'ruelle':
        L('#9d855f', 9 * w);
        L('#cfb48a', 7 * w);
        break;
      case 'rempart':
        drawRampart(c, wallPointsThroughGates(p), w, pass, townCenterOf(p));
        break;
      case 'palissade':
        drawPalisade(c, wallPointsThroughGates(p), w, pass, townCenterOf(p));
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
        drawPier(c, pts, w, pass);
        break;
    }
  c.setLineDash([]);
}
