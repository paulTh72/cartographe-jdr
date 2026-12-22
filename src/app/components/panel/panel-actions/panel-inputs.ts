/**
 * panel-inputs
 * Réactions du panneau d’options aux curseurs, cases à cocher et champs texte.
 */
import { CITY_MARKS } from '../../../models/city-automation.model.js';
import { valueOfCastleModel } from '../../../models/castle.model.js';
import { valueOfCityBridgeModel } from '../../../models/city-bridge.model.js';
import { isStreetFurniture, valueOfStreetFurnitureModel } from '../../../models/street-furniture.model.js';
import { isTradeHouse, valueOfTradeHouseModel } from '../../../models/trade-house.model.js';
import { measureInput } from '../measure-panel.js';
import { appState } from '../../../core/state.js';
import { toolOptions } from '../../../models/editor.model.js';
import { editMapWithUndo } from '../../../services/editing.service.js';
import { pushUndo } from '../../../services/history.service.js';
import { keepRealm, realmByColor } from '../../../services/realm.service.js';
import { autoRivers } from '../../../services/rivers.service.js';
import { autoRoads } from '../../../services/roads.service.js';
import { requestMapRedraw } from '../../../services/scene.service.js';
import { markMapModified } from '../../../services/storage.service.js';
import { renderRegion } from '../../../services/terrain-render.service.js';
import { editSelectedItem, setSelectedPathSinuosity } from './selection-actions.js';
import { setShapePointCount } from '../../../services/path-shape/path-shape-mode.service.js';

/** Retracé différé des rivières quand on bouge un curseur. */
let rivTimer: any = 0;
/** Attente avant de retracer les routes quand on fait glisser le curseur, en millisecondes. */
const ROAD_RETRACE_DELAY = 180;
let roadRetraceTimer: ReturnType<typeof setTimeout> | undefined;

/** Un curseur, une case à cocher, un champ texte ou une liste du panneau a changé : on applique la valeur. */
export function onPanelInput(e) {
  const t = e.target,
    a = t.dataset.act;
  if (!a) return;
  const v = t.type === 'checkbox' ? t.checked : t.value,
    n = +v;
  if (measureInput(a, v)) {
    requestMapRedraw();
    return;
  }
  const out = t.parentElement.querySelector('output');
  switch (a) {
    case 'size':
      toolOptions.brushSize = n;
      break;
    case 'pw':
      toolOptions.pathWidth = n / 100;
      break;
    case 'rot':
      toolOptions.placeRotation = n;
      break;
    case 'sc':
      toolOptions.placeScale = n / 100;
      break;
    case 'jit':
      toolOptions.placeRandomAngle = v;
      break;
    case 'cul':
      toolOptions.placeNameCulture = v;
      break;
    case 'anntext':
      toolOptions.annotationText = v;
      break;
    case 'rname': {
      const r = realmByColor(t.dataset.c);
      if (r) {
        r.name = String(v).slice(0, 50);
        keepRealm(r);
        markMapModified();
      }
      break;
    }
    case 'rcul': {
      const r = realmByColor(t.dataset.c);
      if (r) {
        r.cul = v;
        keepRealm(r);
        markMapModified();
      }
      break;
    }
    case 'realmcount':
      toolOptions.realmCount = n;
      break;
    case 'citysize':
      toolOptions.citySize = n;
      break;
    case 'citystreetamount':
      toolOptions.cityStreetAmount = n;
      break;
    case 'citysquareamount':
      toolOptions.citySquareAmount = n;
      break;
    case 'citydistrictcount':
      toolOptions.cityDistrictCount = n;
      break;
    case 'citypopulation':
      toolOptions.cityPopulationLevel = n;
      break;
    case 'cityshopamount':
      toolOptions.cityShopAmount = n;
      break;
    case 'citysuburbcount':
      toolOptions.citySuburbCount = n;
      break;
    case 'cityfieldamount':
      toolOptions.cityFieldAmount = n;
      break;
    case 'citycastle':
      toolOptions.cityHasCastle = e.target.checked;
      break;
    case 'citychurch':
      toolOptions.cityHasChurch = e.target.checked;
      break;
    case 'citytemple':
      toolOptions.cityHasTemple = e.target.checked;
      break;
    case 'citywallruined':
      toolOptions.cityWallRuined = e.target.checked;
      break;
    case 'mountains':
      toolOptions.mountainAmount = n;
      break;
    case 'ddens':
      toolOptions.decorDensity = n;
      break;
    case 'rivdens':
    case 'rivlen':
    case 'rivsin':
    case 'rivmerge':
      if (a === 'rivdens') toolOptions.riverAmount = n;
      else if (a === 'rivlen') toolOptions.riverLength = n;
      else if (a === 'rivmerge') toolOptions.mergeCloseRivers = !!v;
      else toolOptions.riverWindiness = n;
      // retrace le même réseau (même graine) si des rivières automatiques existent déjà
      if (appState.currentMap.paths.some((p) => p.auto === 'river')) {
        clearTimeout(rivTimer);
        rivTimer = setTimeout(() => editMapWithUndo(() => autoRivers(true, true), null), 180);
      }
      break;
    case 'roadsin':
      setRoadWindiness(n);
      break;
    case 'dsc':
      toolOptions.decorScale = n / 100;
      break;
    case 'shade':
      pushUndo();
      appState.currentMap.shade = !!v;
      renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
      markMapModified();
      break;
    case 'smartTrace':
      toolOptions.autoConnectPaths = !!v;
      break;
    case 'natural-borders':
      toolOptions.followNaturalBorders = !!v;
      break;
    case 'landOnly':
      toolOptions.paintLandOnly = v;
      break;
    case 'settletowns':
      toolOptions.settleTowns = !!v;
      break;
    case 'settleroads':
      toolOptions.settleRoads = !!v;
      break;
    case 'settlefields':
      toolOptions.settleFields = !!v;
      break;
    case 'label':
      toolOptions.placeName = v;
      break;
    case 'txt':
      toolOptions.textToPlace = v;
      break;
    case 'tsize':
      toolOptions.textSize = n;
      break;
    case 'tcurve':
      toolOptions.textCurve = n;
      break;
    case 'o-curve':
      editSelectedItem((o) => (o.curve = n));
      break;
    case 'o-text':
      editSelectedItem((o) => {
        o.text = String(v).slice(0, 80);
        // un nom de chaîne ou de quartier retouché à la main est gardé quand on les renomme tous
        if (o.auto === 'range' || o.auto === CITY_MARKS.districtName || o.auto === CITY_MARKS.suburb) o.hand = true;
      });
      break;
    case 'o-label':
      editSelectedItem((o) => (o.label = String(v).slice(0, 60)));
      break;
    case 'o-trade':
      editSelectedItem((o) => (v ? (o.trade = v) : delete o.trade));
      break;
    case 'o-castle-model':
      editSelectedItem((castle) => (castle.v = valueOfCastleModel(+v)));
      break;
    case 'o-city-bridge-model':
      editSelectedItem((bridge) => (bridge.v = valueOfCityBridgeModel(+v)));
      break;
    case 'o-trade-house-model':
      editSelectedItem((building) => {
        if (isTradeHouse(building.t)) building.v = valueOfTradeHouseModel(building.t, +v);
      });
      break;
    case 'o-street-furniture-model':
      editSelectedItem((item) => {
        if (isStreetFurniture(item.t)) item.v = valueOfStreetFurnitureModel(item.t, +v);
      });
      break;
    case 'o-note':
      editSelectedItem((o) => (o.note = String(v).slice(0, 4000)));
      break;
    case 'o-size':
      editSelectedItem((o) => (o.size = n));
      break;
    case 'o-rot':
      editSelectedItem((o) => (o.r = (n * Math.PI) / 180));
      break;
    case 'o-sc':
      editSelectedItem((o) => (o.s = n / 100));
      break;
    case 'o-span':
      editSelectedItem((o) => (o.span = n / 100));
      break;
    case 'p-w':
      editSelectedItem((p) => {
        // une rivière à largeur variable (wd) garde ses proportions
        if (Array.isArray(p.wd)) {
          const r = n / 100 / (p.w || 1);
          p.wd = p.wd.map((v) => Math.round(v * r * 100) / 100);
        }
        p.w = n / 100;
      });
      break;
    case 'p-sin':
      setSelectedPathSinuosity(n);
      break;
    case 'p-shape-n':
      setShapePointCount(n);
      break;
  }
  if (out)
    out.textContent =
      v + (['rot', 'o-rot'].includes(a) ? '°' : ['pw', 'sc', 'o-sc', 'o-span', 'p-w', 'dsc'].includes(a) ? '%' : '');
  requestMapRedraw();
}

/** Curseur « Sinuosité » des routes automatiques : retrace les routes automatiques déjà posées avec ce réglage. */
function setRoadWindiness(windiness: number) {
  toolOptions.roadWindiness = windiness;
  if (!appState.currentMap.paths.some((path) => path.auto === true)) return;
  clearTimeout(roadRetraceTimer);
  roadRetraceTimer = setTimeout(() => editMapWithUndo(() => autoRoads(true), null), ROAD_RETRACE_DELAY);
}
