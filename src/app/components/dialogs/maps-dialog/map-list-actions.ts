/**
 * map-list-actions
 * Boutons de chaque carte dans la liste « Mes cartes » : ouvrir, renommer, dupliquer, supprimer.
 */
import { appState } from '../../../core/state.js';
import { $ } from '../../../core/utils/dom.util.js';
import { newUniqueId } from '../../../core/utils/math.util.js';
import { fromPlain } from '../../../models/map-reading.js';
import { toPlain } from '../../../models/map-writing.js';
import type { MapData } from '../../../models/map.model.js';
import { genWorld } from '../../../services/generators/world-generator.service.js';
import { openMap } from '../../../services/maps.service.js';
import { deleteLocal, markMapChanged } from '../../../services/map-storage/map-saver.js';
import { createSampleCity, isSampleCityOffered, offerSampleCity } from '../../../services/sample-maps.service.js';
import { saveLocal } from '../../../services/storage.service.js';
import { runBehindLoadingScreen } from '../../../shared/loading-screen.service.js';
import { toast } from '../../../shared/toast.service.js';
import { renderMapList } from './maps-dialog.component.js';

/** Le bouton Supprimer demande confirmation pendant ce temps (ms), puis redevient normal. */
const DELETE_CONFIRM_MS = 3500;

/** Clic dans la liste des cartes : applique le bouton touché à la carte de sa ligne. */
export function onMapListClick(e: MouseEvent) {
  const target = e.target as HTMLElement,
    button = target.closest<HTMLElement>('[data-act]'),
    row = target.closest<HTMLElement>('.mi');
  if (!button || !row) return;
  if (row.dataset.sampleCity !== undefined) {
    onSampleCityClick(button.dataset.act);
    return;
  }
  const map = appState.savedMaps.find((x) => x.id === row.dataset.id);
  if (!map) return;
  switch (button.dataset.act) {
    case 'open':
      $('#dMaps').hidden = true;
      runBehindLoadingScreen('Ouverture de la carte…', () => openMap(map));
      break;
    case 'ren':
      startRenaming(map, row);
      break;
    case 'dup':
      duplicateMap(map);
      break;
    case 'del':
      deleteMapAfterConfirm(map, button);
      break;
  }
}

/** Ligne de la ville d'exemple pas encore créée : l'ouvrir la crée ; l'enlever ne perd rien, donc sans confirmation. */
function onSampleCityClick(action: string) {
  if (action === 'open') {
    $('#dMaps').hidden = true;
    runBehindLoadingScreen('Génération de la ville…', () => {
      openMap(createSampleCity());
      // la ligne n'est plus proposée : sans enregistrement, la ville manquerait à la prochaine visite
      saveLocal();
    });
    return;
  }
  offerSampleCity(false);
  renderMapList();
}

/** Remplace le nom de la carte par un champ texte ; Entrée valide, Échap annule. */
function startRenaming(map: MapData, row: HTMLElement) {
  const nameElement = row.querySelector('.mo b');
  const input = document.createElement('input');
  input.className = 'txt';
  input.value = map.name;
  input.maxLength = 80;
  nameElement.replaceWith(input);
  input.focus();
  input.select();
  const finishRenaming = () => {
    const name = input.value.trim();
    if (name && name !== map.name) {
      map.name = name;
      markMapChanged(map);
      saveLocal();
      if (map === appState.currentMap) $('#mapName').textContent = name;
    }
    renderMapList();
  };
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') input.blur();
    if (ev.key === 'Escape') {
      input.value = map.name;
      input.blur();
    }
  });
  input.addEventListener('blur', finishRenaming);
  input.addEventListener('click', (ev) => ev.stopPropagation());
}

/** Ajoute une copie de la carte à la liste. */
function duplicateMap(map: MapData) {
  const copy = fromPlain({
    ...toPlain(map),
    id: 'map-' + Date.now().toString(36) + newUniqueId().slice(0, 4),
    name: map.name + ' (copie)',
    created: Date.now(),
    updated: Date.now(),
    sample: false,
  });
  appState.savedMaps.push(copy);
  saveLocal();
  renderMapList();
}

/** Premier clic : le bouton demande « Supprimer ? ». Second clic : la carte est supprimée. */
function deleteMapAfterConfirm(map: MapData, button: HTMLElement) {
  if (!button.classList.contains('warn')) {
    button.classList.add('warn');
    button.textContent = 'Supprimer ?';
    setTimeout(() => {
      if (button.isConnected) renderMapList();
    }, DELETE_CONFIRM_MS);
    return;
  }
  // supprimer la carte affichée en ouvre une autre, ce qui peut bloquer la page plusieurs secondes
  runBehindLoadingScreen('Suppression de la carte…', () => deleteMap(map));
}

/** Retire la carte de la liste et de la base ; si elle était ouverte, une autre s'ouvre à sa place. */
function deleteMap(map: MapData) {
  appState.savedMaps = appState.savedMaps.filter((x) => x !== map);
  // il reste toujours au moins une carte à afficher
  if (!appState.savedMaps.length) {
    if (isSampleCityOffered()) createSampleCity();
    else appState.savedMaps.push(genWorld(192, 128, 8));
  }
  if (map === appState.currentMap) openMap(appState.savedMaps[0]);
  deleteLocal(map.id);
  saveLocal();
  renderMapList();
  toast('Carte supprimée');
}
