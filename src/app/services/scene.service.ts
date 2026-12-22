/**
 * scene.service
 * Composition de la scène et boucle de rendu.
 */
import { drawShips, paperGrain } from '../drawing/brigandine-extras.drawing.js';
import { BLASON_T, drawBlason } from '../drawing/blason.drawing.js';
import { activeMapStyle } from '../core/render-style.js';
import { TOWN_RANK, SETTLE } from '../models/asset.model.js';
import { townDot, townStar } from '../drawing/town-markers.js';
import { drawMeasure } from '../drawing/measure.drawing.js';
import { useStyle } from '../core/render-style.js';
import { activePointers } from '../components/map-canvas/gestures/pointers.js';
import { updateSelectionBar } from '../components/selection-bar/selection-bar.component.js';
import { syncNamesButton } from '../components/header/header.component.js';
import { INK } from '../core/constants.js';
import { appState } from '../core/state.js';
import { assetDefinition, iconScale } from '../drawing/assets.js';
import { drawLayout, fillHatching, paperNight, paperOld } from '../drawing/layout.drawing.js';
import { drawWornPaper } from '../drawing/worn-paper/worn-paper.js';
import { isPaperMark } from '../drawing/worn-paper/paper-marks/paper-mark-assets.js';
import { drawNote, drawNotes } from '../drawing/notes.drawing.js';
import { PATH_PASS_COUNT, drawPath, tracePolyline } from '../drawing/paths.drawing.js';
import { circlePath } from '../drawing/primitives.js';
import { drawLabel, drawText, fontFor } from '../drawing/text.drawing.js';
import { layOutPlaceLabels } from '../drawing/labels/place-label-layout.js';
import { isNameShown } from '../drawing/name-groups.js';
import { seedIconRandom } from '../drawing/watercolor.js';
import { drawTradeLogo } from '../drawing/trade-logos.js';
import { toolOptions } from '../models/editor.model.js';
import { STYLEF, currentMapLayout } from '../models/layout.model.js';
import { PATH_LAYER } from '../models/path.model.js';
import { drawCliffStairs } from '../drawing/city-relief/stairs.js';
import { keepsTrueLength } from '../models/bridge.model.js';
import { brushRadius, currentPathType, eraseRadius, visPath } from './editing.service.js';
import { drawZones } from './region.service.js';
import { terrainMipmapFor } from './terrain-render.service.js';
import { toWorld } from './view.service.js';
import { harborOf, wetAt } from './harbor.service.js';
import { orderIconsForDrawing } from './icon-order.service.js';
import type { PortTown } from './icon-order.service.js';
import { drawFortBack, drawFortFront, drawMineBack, drawMineFront, drawPort, drawSainteBack, roleGlyph } from '../drawing/city-roles.js';
import type { PortWater } from '../drawing/city-roles.js';
import { sinuosityPortionPoints } from './path-sinuosity.service.js';
import { drawShapeHandles } from '../drawing/path-shape-handles.drawing.js';
import { activeShapePointIndex } from './path-shape/path-shape-mode.service.js';
import { isRealmWireMode, WIRE_SNAP_PIXELS } from '../components/map-canvas/gestures/realm-wire-gesture.js';
import { drawBorderWires, drawWire } from '../drawing/realm-wire.drawing.js';
import { currentBorderGraph } from './realm-borders/border-graph.service.js';
import { currentWire, wirePreview } from './realm-borders/realm-wire.service.js';
import { drawItemIcon } from '../drawing/mirror.drawing.js';

/** Couleur de la partie d'un tracé choisie pour le réglage de sinuosité. */
const PATH_PORTION_COLOR = '#f0a020';

/** Lieux qui arborent le fanion de leur royaume (styles qui le demandent). */
const FLAG_T = new Set([...SETTLE, 'chateau', 'tour', 'poste']);

/** Couleur du royaume sous un lieu, s'il y en a un. */
function realmColAt(o) {
  if (!appState.currentMap.realm || !appState.currentMap.realms) return null;
  const x = Math.floor(o.x / appState.cellSize),
    y = Math.floor(o.y / appState.cellSize);
  if (x < 0 || y < 0 || x >= appState.currentMap.w || y >= appState.currentMap.h) return null;
  const code = appState.currentMap.realm[y * appState.currentMap.w + x],
    r = appState.currentMap.realms.find((q) => q.c === code);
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
    water: PortWater | null = null;
  if (hb) {
    // repère de l'icône → carte (et retour), rotation et échelle comprises
    const cs = Math.cos(o.r || 0),
      sn = Math.sin(o.r || 0);
    // marge d'une demi-case : le trait de côte dessiné est lissé, pas en escalier
    const m = appState.cellSize * 0.6,
      wetW = (X, Y) => wetAt(X, Y) && wetAt(X + m, Y) && wetAt(X - m, Y) && wetAt(X, Y + m) && wetAt(X, Y - m);
    const toMap = (x: number, y: number): [number, number] => [o.x + (cs * x - sn * y) * k, o.y + (sn * x + cs * y) * k];
    water = { isWater: (x, y) => wetAt(...toMap(x, y)), isOpenWater: (x, y) => wetW(...toMap(x, y)) };
    let river = null;
    if (hb.river) {
      const dx = (hb.river[0] - o.x) / k,
        dy = (hb.river[1] - o.y) / k;
      river = [cs * dx + sn * dy, -sn * dx + cs * dy];
    }
    spot = { side: hb.side, sea: hb.sea, river };
  }
  if (spot) drawPort(c, R, rank, spot, water, 'back');
  if (role === 'fort') drawFortBack(c, R, rank);
  else if (role === 'sainte') drawSainteBack(c, R, rank);
  else if (role === 'mine') drawMineBack(c, R, rank, mineSide);
  drawItemIcon(c, o, () => d.d(c, o));
  if (spot) drawPort(c, R, rank, spot, water, 'front');
  if (role === 'fort') drawFortFront(c, R, rank);
  else if (role === 'mine') drawMineFront(c, R, rank, mineSide);
}

/** Ville portuaire de la carte du monde, avec la hauteur où mouille son grand navire, ou null. */
function portTownOf(o, kind: string): PortTown | null {
  const definition = assetDefinition(o.t);
  if (kind !== 'world' || !definition || !SETTLE.includes(o.t) || !harborOf(o, definition.r)) return null;
  return { x: o.x, y: o.y, shipLineY: o.y + definition.r * (o.s || 1) * 0.75 };
}

/** Bords assombris (parchemin roussi) des styles qui le demandent. */
export function vignette(c, Wu, Hu) {
  const V = activeMapStyle.current.vignette,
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
  useStyle(appState.currentMap.style);
  const Wu = appState.currentMap.w * appState.cellSize,
    Hu = appState.currentMap.h * appState.cellSize,
    kind = appState.currentMap.kind;
  if (!exp) {
    c.fillStyle = 'rgba(0,0,0,.4)';
    c.fillRect(5, 7, Wu, Hu);
  }
  c.imageSmoothingEnabled = true;
  c.drawImage(exp ? appState.terrainCanvas : terrainMipmapFor((appState.viewport.s * appState.pixelRatio) / appState.terrainScale), 0, 0, Wu, Hu);
  paperNight(c, Wu, Hu);
  if (activeMapStyle.current.vignette) vignette(c, Wu, Hu);
  if (activeMapStyle.current.grain && kind === 'world') paperGrain(c, Wu, Hu);
  if (activeMapStyle.current.ships && kind === 'world' && !toolOptions.hiddenLayers.lieux) drawShips(c, 1);
  fillHatching(c, Wu, Hu);
  c.save();
  c.beginPath();
  c.rect(0, 0, Wu, Hu);
  c.clip();
  const ps = appState.currentMap.paths.filter(visPath).sort((a, b) => (PATH_LAYER[a.t] || 0) - (PATH_LAYER[b.t] || 0));
  // par couche : tous les dessous (berges, bas-côtés), puis tous les dessus, puis l'eau
  // profonde des rivières, bande par bande, pour des raccords propres
  for (let i = 0; i < ps.length; ) {
    let j = i;
    while (j < ps.length && (PATH_LAYER[ps[j].t] || 0) === (PATH_LAYER[ps[i].t] || 0)) j++;
    for (let pass = 0; pass < PATH_PASS_COUNT; pass++) for (let k = i; k < j; k++) drawPath(c, ps[k], kind, pass);
    i = j;
  }
  // les escaliers descendent la falaise par-dessus les chemins qui y mènent
  drawCliffStairs(c, appState.currentMap);
  if (appState.pointerGesture && appState.pointerGesture.type === 'trace' && appState.pointerGesture.pts.length > 1) drawPath(c, { t: currentPathType(), pts: appState.pointerGesture.pts, w: toolOptions.pathWidth, quayKind: toolOptions.quayKinds[currentPathType()] }, kind);
  if (appState.pointerGesture && (appState.pointerGesture.type === 'lasso' || appState.pointerGesture.type === 'flasso') && appState.pointerGesture.pts.length > 1) {
    const p = appState.pointerGesture.pts;
    c.beginPath();
    c.moveTo(p[0][0], p[0][1]);
    for (const q of p) c.lineTo(q[0], q[1]);
    c.closePath();
    c.fillStyle =
      appState.pointerGesture.type === 'flasso'
        ? 'rgba(224,150,60,.35)'
        : toolOptions.landShapeAdds
          ? 'rgba(179,204,132,.55)'
          : 'rgba(70,120,150,.55)';
    c.fill();
    c.lineJoin = 'round';
    c.strokeStyle = INK;
    c.lineWidth = 2 / appState.viewport.s;
    c.setLineDash([]);
    c.stroke();
    c.setLineDash([6 / appState.viewport.s, 5 / appState.viewport.s]);
    c.strokeStyle = '#fff';
    c.beginPath();
    c.moveTo(p[p.length - 1][0], p[p.length - 1][1]);
    c.lineTo(p[0][0], p[0][1]);
    c.stroke();
    c.setLineDash([]);
  }
  const inV = (o, r) =>
    !vis || (o.x + r > vis[0] && o.x - r < vis[2] && o.y + r > vis[1] && o.y - r < vis[3]);
  if (!toolOptions.hiddenLayers.lieux)
    for (const o of orderIconsForDrawing(appState.currentMap.objs, (o) => portTownOf(o, kind))) {
      // les marques du papier se dessinent avec le papier, par-dessus les noms et le cadre
      if (o.t === 'text' || isPaperMark(o.t)) continue;
      const d = assetDefinition(o.t);
      if (!d) continue;
      const s = iconScale(o, d, exp);
      seedIconRandom(o);
      if (!inV(o, d.r * s * 1.6 + 30)) continue;
      c.save();
      c.translate(o.x, o.y);
      c.rotate(o.r || 0);
      c.scale(s, s);
      const town = kind === 'world' && SETTLE.includes(o.t),
        hb = town ? harborOf(o, d.r) : null;
      if ((activeMapStyle.current.stars || activeMapStyle.current.dots) && town && appState.currentMap.icons !== 'blason') {
        if (activeMapStyle.current.stars) townStar(c, o.t);
        else townDot(c, o.t);
        townGlyphs(c, o.t, activeMapStyle.current.stars, hb, o.role);
        c.restore();
        continue;
      }
      if (appState.currentMap.icons === 'blason' && kind === 'world' && BLASON_T.has(o.t)) {
        drawBlason(c, o, realmColAt(o), town ? { port: !!hb, role: o.role } : null);
        c.restore();
        continue;
      }
      if (town) drawSettlement(c, o, d, hb, s);
      else drawItemIcon(c, o, () => d.d(c, o));
      if (kind === 'city' && o.trade) drawTradeLogo(c, o);
      if (activeMapStyle.current.flags && kind === 'world' && FLAG_T.has(o.t)) {
        const col = realmColAt(o);
        if (col) nationFlag(c, d.r, col);
      }
      c.restore();
    }
  if (!toolOptions.hiddenLayers.lieux) {
    // les noms se rangent sur toute la carte, pas seulement à l'écran : ils ne bougent pas quand on la fait glisser
    const labelPositions = layOutPlaceLabels(c, kind, exp, !toolOptions.hiddenLayers.textes);
    for (const [o, position] of labelPositions) {
      const d = assetDefinition(o.t);
      if (inV(position, d.r * iconScale(o, d, exp) + 90)) drawLabel(c, o, d, kind, iconScale(o, d, exp), exp, position);
    }
  }
  if (!toolOptions.hiddenLayers.textes)
    for (const o of appState.currentMap.objs) if (o.t === 'text' && isNameShown(o)) drawText(c, o);
  drawNotes(c, exp);
  if (appState.pointerGesture && appState.pointerGesture.type === 'annot' && appState.pointerGesture.pts.length > 1) drawNote(c, { t: toolOptions.annotationType, pts: appState.pointerGesture.pts, col: toolOptions.annotationColor });
  if (appState.pointerGesture && appState.pointerGesture.type === 'acirc' && appState.pointerGesture.r > 0)
    drawNote(c, { t: 'circle', x: appState.pointerGesture.x, y: appState.pointerGesture.y, r: appState.pointerGesture.r, col: toolOptions.annotationColor });
  if (!exp) drawZones(c);
  if (toolOptions.showGrid && !exp) {
    c.strokeStyle = 'rgba(40,30,20,.2)';
    c.lineWidth = 1 / appState.viewport.s;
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
  // en dernier : les plis et les taches passent aussi sur le cadre et le cartouche, imprimés sur la même feuille
  drawWornPaper(
    c,
    Wu,
    Hu,
    currentMapLayout(),
    appState.currentMap.style || 'aquarelle',
    appState.currentMap.id,
    appState.currentMap.objs,
  );
}

export function renderFrame() {
  appState.redrawPending = false;
  updateSelectionBar();
  syncNamesButton();
  if (appState.currentMap) {
    useStyle(appState.currentMap.style);
    const sf = [STYLEF[currentMapLayout().style] || '', activeMapStyle.current.mono ? 'grayscale(1)' : ''].filter(Boolean).join(' ');
    if (appState.canvas.style.filter !== sf) appState.canvas.style.filter = sf;
  }
  const w = appState.canvas.clientWidth,
    h = appState.canvas.clientHeight;
  appState.canvasCtx.setTransform(appState.pixelRatio, 0, 0, appState.pixelRatio, 0, 0);
  appState.canvasCtx.clearRect(0, 0, w, h);
  if (!appState.currentMap) return;
  appState.canvasCtx.save();
  appState.canvasCtx.translate(appState.viewport.x, appState.viewport.y);
  appState.canvasCtx.scale(appState.viewport.s, appState.viewport.s);
  const vis = [-appState.viewport.x / appState.viewport.s, -appState.viewport.y / appState.viewport.s, (w - appState.viewport.x) / appState.viewport.s, (h - appState.viewport.y) / appState.viewport.s];
  drawScene(appState.canvasCtx, false, vis);
  if (appState.activeTool === 'measure' || (appState.travelSteps && appState.travelSteps.length)) drawMeasure(appState.canvasCtx);
  if (isRealmWireMode() && !appState.presentationMode) drawRealmWireMode();
  if (appState.selectedItem && !appState.presentationMode) {
    appState.canvasCtx.strokeStyle = '#e0503c';
    appState.canvasCtx.lineWidth = 1.6 / appState.viewport.s;
    appState.canvasCtx.setLineDash([5 / appState.viewport.s, 4 / appState.viewport.s]);
    if (appState.selectedItem.kind === 'obj') {
      const o = appState.selectedItem.item;
      if (o.t === 'text') {
        const b = textBounds(o);
        appState.canvasCtx.save();
        appState.canvasCtx.translate(o.x, o.y);
        appState.canvasCtx.rotate(o.r || 0);
        appState.canvasCtx.strokeRect(-b.w / 2 - 5, -b.h * 0.65 - 3, b.w + 10, b.h * 1.3 + 6);
        appState.canvasCtx.restore();
      } else {
        const d = assetDefinition(o.t);
        if (keepsTrueLength(o)) {
          const k = iconScale(o, d, false),
            hl = (12 * o.span + 3) * k + 5 / appState.viewport.s,
            hh = 6 * k + 5 / appState.viewport.s;
          appState.canvasCtx.save();
          appState.canvasCtx.translate(o.x, o.y);
          appState.canvasCtx.rotate(o.r || 0);
          appState.canvasCtx.strokeRect(-hl, -hh, hl * 2, hh * 2);
          appState.canvasCtx.restore();
        } else {
          circlePath(appState.canvasCtx, o.x, o.y, d.r * iconScale(o, d, false) + 5 / appState.viewport.s);
          appState.canvasCtx.stroke();
        }
      }
    } else if (appState.selectedItem.kind === 'path') {
      appState.canvasCtx.lineWidth = 2.4 / appState.viewport.s;
      tracePolyline(appState.canvasCtx, appState.selectedItem.path.pts);
      appState.canvasCtx.stroke();
      const portion = appState.selectedItem.sinuosity && sinuosityPortionPoints(appState.selectedItem.sinuosity);
      if (portion) {
        appState.canvasCtx.strokeStyle = PATH_PORTION_COLOR;
        appState.canvasCtx.lineWidth = 4 / appState.viewport.s;
        tracePolyline(appState.canvasCtx, portion);
        appState.canvasCtx.stroke();
      }
      const shapeEdit = appState.selectedItem.shapeEdit;
      if (shapeEdit) drawShapeHandles(appState.canvasCtx, shapeEdit, activeShapePointIndex(), appState.viewport.s);
    } else if (appState.selectedItem.kind === 'multi') {
      for (const o of appState.selectedItem.items) {
        const d = assetDefinition(o.t),
          r = o.t === 'text' ? Math.max(10, textBounds(o).w / 2) : d.r * iconScale(o, d, false);
        circlePath(appState.canvasCtx, o.x, o.y, r + 4 / appState.viewport.s);
        appState.canvasCtx.stroke();
      }
      const [a, b, c2, d2] = appState.selectedItem.rect;
      appState.canvasCtx.globalAlpha = 0.6;
      appState.canvasCtx.strokeRect(a, b, c2 - a, d2 - b);
      appState.canvasCtx.globalAlpha = 1;
    }
    appState.canvasCtx.setLineDash([]);
  }
  if (
    appState.pointerGesture &&
    (appState.pointerGesture.type === 'box' ||
      appState.pointerGesture.type === 'rbox' ||
      appState.pointerGesture.type === 'portionbox')
  ) {
    appState.canvasCtx.setLineDash([6 / appState.viewport.s, 4 / appState.viewport.s]);
    appState.canvasCtx.strokeStyle = '#e0503c';
    appState.canvasCtx.lineWidth = 1.6 / appState.viewport.s;
    appState.canvasCtx.fillStyle = 'rgba(224,80,60,.08)';
    const x0 = Math.min(appState.pointerGesture.w0.x, appState.pointerGesture.w1.x),
      y0 = Math.min(appState.pointerGesture.w0.y, appState.pointerGesture.w1.y),
      ww = Math.abs(appState.pointerGesture.w1.x - appState.pointerGesture.w0.x),
      hh2 = Math.abs(appState.pointerGesture.w1.y - appState.pointerGesture.w0.y);
    appState.canvasCtx.fillRect(x0, y0, ww, hh2);
    appState.canvasCtx.strokeRect(x0, y0, ww, hh2);
    appState.canvasCtx.setLineDash([]);
  }
  if (
    appState.hoverPoint &&
    !appState.presentationMode &&
    !appState.handMode &&
    ((appState.activeTool === 'paint' && !toolOptions.bucketFill) ||
      (appState.activeTool === 'realm' && toolOptions.realmDrawMode === 'brush') ||
      appState.activeTool === 'erase' ||
      (appState.activeTool === 'trace' && toolOptions.pathSmoothMode) ||
      appState.activeTool === 'deco' ||
      (appState.activeTool === 'shape' && toolOptions.landShapeMode === 'brush')) &&
    !activePointers.size
  ) {
    const w2 = toWorld(appState.hoverPoint.x, appState.hoverPoint.y);
    const R =
      appState.activeTool === 'erase' || appState.activeTool === 'trace'
        ? eraseRadius()
        : appState.activeTool === 'deco'
          ? toolOptions.brushSize * 16 * 0.5
          : (brushRadius(toolOptions.brushSize) + 0.6) * appState.cellSize;
    circlePath(appState.canvasCtx, w2.x, w2.y, R);
    appState.canvasCtx.strokeStyle = 'rgba(255,255,255,.85)';
    appState.canvasCtx.lineWidth = 1.5 / appState.viewport.s;
    appState.canvasCtx.stroke();
    appState.canvasCtx.strokeStyle = 'rgba(0,0,0,.5)';
    appState.canvasCtx.lineWidth = 0.7 / appState.viewport.s;
    appState.canvasCtx.stroke();
  }
  // cercle de la gomme ou du pinceau « Lisser » sous le doigt pendant le geste (écran tactile : pas de survol)
  if (
    appState.pointerGesture &&
    (appState.pointerGesture.type === 'erase' || appState.pointerGesture.type === 'pathsmooth') &&
    appState.pointerGesture.last &&
    !appState.presentationMode
  ) {
    circlePath(appState.canvasCtx, appState.pointerGesture.last.x, appState.pointerGesture.last.y, eraseRadius());
    appState.canvasCtx.fillStyle = 'rgba(224,80,60,.12)';
    appState.canvasCtx.fill();
    appState.canvasCtx.strokeStyle = 'rgba(224,80,60,.9)';
    appState.canvasCtx.lineWidth = 1.8 / appState.viewport.s;
    appState.canvasCtx.stroke();
  }
  appState.canvasCtx.restore();
}

/** Mode « Fil de fer » des royaumes : les frontières à tirer, ou le fil en cours et son bout élastique. */
function drawRealmWireMode() {
  const context = appState.canvasCtx,
    scale = appState.viewport.s,
    gesture = appState.pointerGesture,
    wire = currentWire(),
    graph = currentBorderGraph();
  drawBorderWires(context, graph, (gesture && gesture.borderDrag) || null, !wire, scale);
  if (!wire) return;
  const hover = appState.hoverPoint && !activePointers.size ? toWorld(appState.hoverPoint.x, appState.hoverPoint.y) : null;
  drawWire(context, graph.grid, wire, hover ? wirePreview(hover, WIRE_SNAP_PIXELS / scale) : [], scale);
}

export const requestMapRedraw = () => {
  if (!appState.redrawPending) {
    appState.redrawPending = true;
    requestAnimationFrame(renderFrame);
  }
};

export function textBounds(o) {
  appState.canvasCtx.save();
  appState.canvasCtx.font = fontFor(o);
  const w =
    appState.canvasCtx.measureText(o.text || '').width * (o.font === 'titre' ? 1.12 : 1) +
    (o.text || '').length * o.size * (o.font === 'titre' ? 0 : o.letterSpacing || 0);
  appState.canvasCtx.restore();
  return { w, h: o.size };
}
