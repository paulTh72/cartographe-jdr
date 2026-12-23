/**
 * versions.service
 * Versions d'une carte : des états enregistrés (avant / après une guerre, une ville
 * qui grandit…) entre lesquels on peut passer. Elles voyagent avec la carte
 * (sauvegarde, export .json).
 */
import { renderOptionsPanel } from '../components/panel/panel.component.js';
import { appState } from '../core/state.js';
import { newUniqueId } from '../core/utils/math.util.js';
import { fromPlain } from '../models/map-reading.js';
import { toPlain } from '../models/map-writing.js';
import { pushUndo } from './history.service.js';
import { requestMapRedraw } from './scene.service.js';
import { markMapModified } from './storage.service.js';
import { renderRegion } from './terrain-render.service.js';
import { toast } from '../shared/toast.service.js';

/** Champs de la carte que garde une version. */
const KEYS = ['name', 'cells', 'dist', 'objs', 'paths', 'deco', 'zones', 'realm', 'realms', 'notes', 'culture', 'style', 'icons', 'relief', 'lay', 'shade'];
export const MAX_VERSIONS = 10;
const MAX_CHARS = 2_500_000;

/** État courant de la carte, sous forme de texte. */
function snapshot() {
  // passage par fromPlain : même forme que la carte une fois la version réappliquée
  const p = toPlain(fromPlain(toPlain(appState.currentMap))),
    o = {};
  for (const k of KEYS) o[k] = p[k];
  // seulement s'il y en a : sinon les versions déjà enregistrées ne seraient plus reconnues comme identiques
  if (p.terrainUnderFields) o['terrainUnderFields'] = p.terrainUnderFields;
  if (p.terrainUnderWater) o['terrainUnderWater'] = p.terrainUnderWater;
  // noté même sans relief : une version qui n'en dit rien date d'avant, et garde celui de la carte
  if (p.kind === 'city') o['cityRelief'] = p.cityRelief || null;
  if (p.terrainUnderSquares) o['terrainUnderSquares'] = p.terrainUnderSquares;
  if (p.automaticDistricts) o['automaticDistricts'] = p.automaticDistricts;
  if (p.cityCenter) o['cityCenter'] = p.cityCenter;
  if (p.houseRoof) o['houseRoof'] = p.houseRoof;
  if (p.districtRoofs) o['districtRoofs'] = p.districtRoofs;
  return JSON.stringify(o);
}

export const versionsOf = () => appState.currentMap.versions || [];

/** Identifiant de la version identique à l'état actuel, s'il y en a une. */
export function currentVersionId() {
  const s = snapshot();
  const v = versionsOf().find((x) => x.data === s);
  return v ? v.id : null;
}

/** Enregistre l'état actuel comme nouvelle version. */
export function saveVersion(name: string, quiet = false) {
  const V = versionsOf();
  if (V.length >= MAX_VERSIONS) {
    if (!quiet) toast(`${MAX_VERSIONS} versions au plus : supprimez-en une d’abord`);
    return null;
  }
  const data = snapshot();
  if (V.reduce((n, v) => n + v.data.length, 0) + data.length > MAX_CHARS) {
    if (!quiet) toast('Plus de place pour une version de plus : supprimez-en une');
    return null;
  }
  const v = { id: newUniqueId(), name: (name || '').trim().slice(0, 60) || 'Version ' + (V.length + 1), at: Date.now(), data };
  appState.currentMap.versions = [...V, v];
  markMapModified();
  if (!quiet) toast('Version « ' + v.name + ' » enregistrée');
  return v;
}

/**
 * Passe à la version `id`. Si l'état actuel n'est enregistré nulle part, il est
 * d'abord gardé comme version automatique, pour ne rien perdre.
 */
export function applyVersion(id: string) {
  const v = versionsOf().find((x) => x.id === id);
  if (!v) return;
  if (!currentVersionId()) {
    const d = new Date();
    saveVersion('Avant le changement · ' + d.toLocaleDateString('fr-FR') + ' ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }), true);
  }
  // une version d'avant les champs semés ou les places automatiques ne doit pas hériter de ceux de la carte actuelle
  const d = fromPlain({
    ...toPlain(appState.currentMap),
    terrainUnderFields: '',
    terrainUnderWater: '',
    terrainUnderSquares: '',
    automaticDistricts: '',
    cityCenter: null,
    houseRoof: null,
    districtRoofs: null,
    ...JSON.parse(v.data),
  });
  if (!d) {
    toast('Cette version est illisible');
    return;
  }
  pushUndo();
  for (const k of KEYS) appState.currentMap[k] = d[k];
  appState.currentMap.terrainUnderFields = d.terrainUnderFields;
  appState.currentMap.terrainUnderWater = d.terrainUnderWater;
  appState.currentMap.cityRelief = d.cityRelief;
  appState.currentMap.terrainUnderSquares = d.terrainUnderSquares;
  appState.currentMap.automaticDistricts = d.automaticDistricts;
  appState.currentMap.cityCenter = d.cityCenter;
  appState.currentMap.houseRoof = d.houseRoof;
  appState.currentMap.districtRoofs = d.districtRoofs;
  v.data = snapshot();
  appState.selectedItem = null;
  const nm = document.getElementById('mapName');
  if (nm) nm.textContent = appState.currentMap.name;
  renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
  markMapModified();
  renderOptionsPanel();
  requestMapRedraw();
  toast('Version « ' + v.name + ' » affichée');
}

export function renameVersion(id: string, name: string) {
  const v = versionsOf().find((x) => x.id === id);
  if (!v || !name.trim()) return;
  v.name = name.trim().slice(0, 60);
  markMapModified();
}

export function deleteVersion(id: string) {
  appState.currentMap.versions = versionsOf().filter((x) => x.id !== id);
  markMapModified();
}
