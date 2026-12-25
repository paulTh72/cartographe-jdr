/**
 * versions.service
 * Versions d'une carte : des états enregistrés (avant / après une guerre, une ville
 * qui grandit…) entre lesquels on peut passer. Elles voyagent avec la carte
 * (sauvegarde, export .json).
 */
import { renderOptionsPanel } from '../components/panel/panel.component.js';
import { loadLetteringFonts } from '../core/map-fonts.js';
import { appState } from '../core/state.js';
import { newUniqueId } from '../core/utils/math.util.js';
import { LETTERINGS } from '../models/lettering.model.js';
import type { MapData } from '../models/map.model.js';
import { fromPlain } from '../models/map-reading.js';
import { toPlain } from '../models/map-writing.js';
import { pushUndo } from './history.service.js';
import { requestMapRedraw } from './scene.service.js';
import { markMapModified } from './storage.service.js';
import { renderRegion } from './terrain-render.service.js';
import { toast } from '../shared/toast.service.js';

/** Champs que garde toute version. L'ordre compte : une version se reconnaît à son texte. */
const ALWAYS_SAVED_FIELDS = [
  'name',
  'cells',
  'dist',
  'objs',
  'paths',
  'deco',
  'zones',
  'realm',
  'realms',
  'notes',
  'culture',
  'style',
  'icons',
  'relief',
  'lay',
  'shade',
] as const;
/** Champs que garde une version seulement si la carte s'en sert : une version qui n'en dit rien les enlève. */
const SAVED_IF_USED_FIELDS = [
  'terrainUnderSquares',
  'automaticDistricts',
  'cityCenter',
  'houseRoof',
  'districtRoofs',
] as const;
/**
 * Champs gardés depuis peu, notés même quand la carte n'en a pas (`null`) : une version qui n'en dit rien date
 * d'avant, et laisse ceux de la carte.
 */
const RECENTLY_SAVED_FIELDS = ['lettering', 'unknownLandsEdge', 'blockRoofColor'] as const;
/** Tout ce que remet une version. */
const RESTORED_FIELDS = [
  ...ALWAYS_SAVED_FIELDS,
  'terrainUnderFields',
  'terrainUnderWater',
  'cityRelief',
  ...SAVED_IF_USED_FIELDS,
  ...RECENTLY_SAVED_FIELDS,
] as const;
export const MAX_VERSIONS = 10;
/** Place que prennent toutes les versions d'une carte, au plus : au-delà, la carte ne tiendrait plus dans le navigateur. */
const MAX_CHARS = 2_500_000;

/** Ce qu'une version garde de la carte ouverte. */
function savedFields(): Record<string, unknown> {
  // passage par fromPlain : même forme que la carte une fois la version réappliquée
  const plainMap = toPlain(fromPlain(toPlain(appState.currentMap))),
    saved: Record<string, unknown> = {};
  for (const field of ALWAYS_SAVED_FIELDS) saved[field] = plainMap[field];
  // seulement s'il y en a : sinon les versions déjà enregistrées ne seraient plus reconnues comme identiques
  if (plainMap.terrainUnderFields) saved.terrainUnderFields = plainMap.terrainUnderFields;
  if (plainMap.terrainUnderWater) saved.terrainUnderWater = plainMap.terrainUnderWater;
  // noté même sans relief : une version qui n'en dit rien date d'avant, et garde celui de la carte
  if (plainMap.kind === 'city') saved.cityRelief = plainMap.cityRelief || null;
  for (const field of SAVED_IF_USED_FIELDS) if (plainMap[field]) saved[field] = plainMap[field];
  for (const field of RECENTLY_SAVED_FIELDS) saved[field] = plainMap[field] || null;
  return saved;
}

/** État courant de la carte, sous forme de texte. */
const snapshot = () => JSON.stringify(savedFields());

/** Versions de la carte ouverte. */
export const versionsOf = () => appState.currentMap.versions || [];

/** Identifiant de la version identique à l'état actuel, s'il y en a une. */
export function currentVersionId() {
  const saved = savedFields(),
    sameTexts = [JSON.stringify(saved)];
  // sans aucun des réglages gardés depuis peu, la carte est aussi identique à une version qui n'en dit rien
  if (RECENTLY_SAVED_FIELDS.every((field) => !saved[field])) {
    for (const field of RECENTLY_SAVED_FIELDS) delete saved[field];
    sameTexts.push(JSON.stringify(saved));
  }
  return versionsOf().find((version) => sameTexts.includes(version.data))?.id ?? null;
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
  const v = {
    id: newUniqueId(),
    name: (name || '').trim().slice(0, 60) || 'Version ' + (V.length + 1),
    at: Date.now(),
    data,
  };
  appState.currentMap.versions = [...V, v];
  markMapModified();
  if (!quiet) toast('Version « ' + v.name + ' » enregistrée');
  return v;
}

/** Garde l'état actuel comme version automatique, s'il n'est enregistré nulle part. Dit s'il est bien gardé. */
function keepCurrentState(): boolean {
  if (currentVersionId()) return true;
  const now = new Date(),
    day = now.toLocaleDateString('fr-FR'),
    time = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return !!saveVersion(`Avant le changement · ${day} ${time}`, true);
}

/** La carte ouverte telle que la décrit le texte d'une version, ou `null` s'il est illisible. */
function readVersion(versionText: string): MapData | null {
  try {
    // une version d'avant les champs semés ou les places automatiques ne doit pas hériter de ceux de la carte actuelle
    return fromPlain({
      ...toPlain(appState.currentMap),
      terrainUnderFields: '',
      terrainUnderWater: '',
      ...Object.fromEntries(SAVED_IF_USED_FIELDS.map((field) => [field, null])),
      ...JSON.parse(versionText),
    });
  } catch {
    return null;
  }
}

/** Redessine tout ce qui montre la carte ouverte, une fois qu'elle a changé de version. */
function showChangedMap() {
  const map = appState.currentMap,
    lettering = LETTERINGS[map.lettering],
    mapName = document.getElementById('mapName');
  appState.selectedItem = null;
  if (mapName) mapName.textContent = map.name;
  renderRegion(0, 0, map.w - 1, map.h - 1);
  markMapModified();
  renderOptionsPanel();
  requestMapRedraw();
  // la carte est redessinée une seconde fois quand les polices de l'écriture sont arrivées
  if (lettering) loadLetteringFonts([lettering]).then(requestMapRedraw);
}

/**
 * Passe à la version `id`. Si l'état actuel n'est enregistré nulle part, il est d'abord gardé comme version
 * automatique ; s'il n'y a plus de place pour lui, on ne change pas de version, pour ne rien perdre.
 */
export function applyVersion(id: string) {
  const version = versionsOf().find((candidate) => candidate.id === id);
  if (!version) return;
  const restoredMap = readVersion(version.data);
  if (!restoredMap) {
    toast('Cette version est illisible');
    return;
  }
  if (!keepCurrentState()) {
    toast('Plus de place pour garder l’état actuel : supprimez d’abord une version');
    return;
  }
  pushUndo();
  Object.assign(appState.currentMap, Object.fromEntries(RESTORED_FIELDS.map((field) => [field, restoredMap[field]])));
  version.data = snapshot();
  showChangedMap();
  toast('Version « ' + version.name + ' » affichée');
}

/** Renomme une version ; un nom vide est ignoré. */
export function renameVersion(id: string, name: string) {
  const v = versionsOf().find((x) => x.id === id);
  if (!v || !name.trim()) return;
  v.name = name.trim().slice(0, 60);
  markMapModified();
}

/** Supprime une version. */
export function deleteVersion(id: string) {
  appState.currentMap.versions = versionsOf().filter((x) => x.id !== id);
  markMapModified();
}
