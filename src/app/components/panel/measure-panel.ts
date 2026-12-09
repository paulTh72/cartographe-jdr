/**
 * measure-panel
 * Panneau de l'outil « Règle » : résultat du trajet et réglage de l'échelle.
 */
import { appState } from '../../core/state.js';
import { escapeHtml } from '../../core/utils/dom.util.js';
import { currentMapLayout } from '../../models/layout.model.js';
import { setLayoutOption } from '../../services/layout.service.js';
import { formatTravelTime, formatDistance, travelStats } from '../../services/travel.service.js';
import { blockHtml, segmentedHtml } from './panel-ui.js';

const UNITS = [
  ['km', 'km'],
  ['miles', 'miles'],
  ['lieues', 'lieues'],
  ['m', 'mètres'],
];

/** Résultat du trajet (distance, durées). */
function measureResult() {
  const S = travelStats(appState.travelSteps || []);
  let res = '';
  if (!S)
    res = `<p class="help">${appState.travelSteps && appState.travelSteps.length ? 'Touchez une deuxième étape.' : 'Touchez la carte pour poser le départ, puis chaque étape du trajet. Une étape posée près d’un lieu se cale dessus.'}</p>`;
  else {
    const row = (l, v, sub = '') => `<div class="msr"><span>${l}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
    res = row('Distance', formatDistance(S.dist, S.unit));
    if (S.days) {
      res +=
        row('À pied', formatTravelTime(S.days.pied), '30 km par jour sur route') +
        row('À cheval', formatTravelTime(S.days.cheval), '60 km par jour sur route') +
        row('En chariot', formatTravelTime(S.days.chariot), '35 km par jour sur route') +
        (S.days.bateau != null ? row('En bateau', formatTravelTime(S.days.bateau), '120 km par jour à la voile') : '');
      const parts = [];
      if (S.roadKm > 0.5) parts.push(Math.round((S.roadKm / S.km) * 100) + ' % sur route ou chemin');
      if (S.seaKm > 0.5) parts.push(Math.round((S.seaKm / S.km) * 100) + ' % en mer (compté en bateau)');
      res += `<p class="help">Hors route, le terrain ralentit : forêts ×1,8, marais ×2,6, montagnes ×3.${parts.length ? ' Ce trajet : ' + parts.join(', ') + '.' : ''}</p>`;
    } else res += row('À pied', Math.max(1, Math.round(S.walkMin)) + ' min', 'à 5 km/h');
  }
  return res;
}

/** Contenu du panneau de la règle. */
export function measurePanel() {
  const L = currentMapLayout(),
    world = appState.currentMap.kind === 'world',
    res = measureResult();
  const html =
    `<div class="msbox">${res}</div>` +
    `<div class="btns blk"><button class="btn" data-act="ms-undo"${appState.travelSteps && appState.travelSteps.length ? '' : ' disabled'}>Retirer la dernière étape</button><button class="btn dng" data-act="ms-clear"${appState.travelSteps && appState.travelSteps.length ? '' : ' disabled'}>Effacer le trajet</button></div>` +
    blockHtml(
      'Échelle de la carte',
      `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span>1 carreau de grille =</span><input class="txt" data-act="ms-per" type="number" min="0.01" step="0.1" value="${escapeHtml(L.per)}" style="width:84px"></div>` +
        segmentedHtml('ms-unit', UNITS, UNITS.some(([u]) => u === L.unit) ? L.unit : 'km') +
        `<p class="help">${world ? 'Affichez la grille (bouton grille en haut) pour voir les carreaux.' : ''} Cette échelle sert aussi à la barre d’échelle de la mise en page.</p>`,
    );
  return { title: 'Règle de voyage', html };
}

/** Boutons du panneau ; renvoie vrai si l'action était pour la règle. */
export function measureAction(a: string, v: string) {
  switch (a) {
    case 'ms-undo':
      if (appState.travelSteps) appState.travelSteps.pop();
      return true;
    case 'ms-clear':
      appState.travelSteps = [];
      return true;
    case 'ms-unit':
      setLayoutOption('unit', v);
      return true;
  }
  return false;
}

/** Champs du panneau. */
export function measureInput(a: string, v: string) {
  if (a !== 'ms-per') return false;
  const n = +v;
  if (n > 0) setLayoutOption('per', n);
  const box = document.querySelector('.msbox');
  if (box) box.innerHTML = measureResult();
  return true;
}
