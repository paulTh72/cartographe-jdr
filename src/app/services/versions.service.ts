/**
 * versions.service
 * Versions d'une carte : des états enregistrés (avant / après une guerre, une ville
 * qui grandit…) entre lesquels on peut passer. Elles voyagent avec la carte
 * (sauvegarde, export .json).
 */
import { panel } from '../components/panel/panel.component.js';
import { state } from '../core/state.js';
import { newId } from '../core/utils/math.util.js';
import { fromPlain, toPlain } from '../models/map.model.js';
import { pushUndo } from './history.service.js';
import { requestRedraw } from './scene.service.js';
import { markModified } from './storage.service.js';
import { renderRegion } from './terrain-render.service.js';
import { toast } from '../shared/toast.service.js';

/** Champs de la carte que garde une version. */
const KEYS = ['name', 'cells', 'dist', 'objs', 'paths', 'deco', 'zones', 'realm', 'realms', 'notes', 'culture', 'style', 'icons', 'relief', 'lay', 'shade'];
export const MAX_VERSIONS = 10;
const MAX_CHARS = 2_500_000;

/** État courant de la carte, sous forme de texte. */
function snapshot() {
  // passage par fromPlain : même forme que la carte une fois la version réappliquée
  const p = toPlain(fromPlain(toPlain(state.map))),
    o = {};
  for (const k of KEYS) o[k] = p[k];
  return JSON.stringify(o);
}

export const versionsOf = () => state.map.versions || [];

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
  const v = { id: newId(), name: (name || '').trim().slice(0, 60) || 'Version ' + (V.length + 1), at: Date.now(), data };
  state.map.versions = [...V, v];
  markModified();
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
  const d = fromPlain({ ...toPlain(state.map), ...JSON.parse(v.data) });
  if (!d) {
    toast('Cette version est illisible');
    return;
  }
  pushUndo();
  for (const k of KEYS) state.map[k] = d[k];
  v.data = snapshot();
  state.selection = null;
  const nm = document.getElementById('mapName');
  if (nm) nm.textContent = state.map.name;
  renderRegion(0, 0, state.map.w - 1, state.map.h - 1);
  markModified();
  panel();
  requestRedraw();
  toast('Version « ' + v.name + ' » affichée');
}

export function renameVersion(id: string, name: string) {
  const v = versionsOf().find((x) => x.id === id);
  if (!v || !name.trim()) return;
  v.name = name.trim().slice(0, 60);
  markModified();
}

export function deleteVersion(id: string) {
  state.map.versions = versionsOf().filter((x) => x.id !== id);
  markModified();
}
