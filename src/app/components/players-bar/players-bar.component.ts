/**
 * players-bar.component
 * La barre du MJ quand la fenêtre des joueurs est ouverte : ce qu'ils voient, et de quoi le changer.
 */
import { appState } from '../../core/state.js';
import { ComponentDef } from '../../core/component.js';
import { $ } from '../../core/utils/dom.util.js';
import {
  closePlayersWindow,
  playersWindowStatus,
  showGameMasterViewToPlayers,
  showOpenMapToPlayers,
} from '../../services/players-window/players-window.service.js';

/** Ce que voient les joueurs, en une phrase. */
function statusText(shownMapName: string, isOpenMapShown: boolean): string {
  if (!isOpenMapShown) return `Les joueurs voient toujours « ${shownMapName} »`;
  return appState.currentMap.fog
    ? 'Les joueurs suivent cette carte'
    : 'Les joueurs voient toute la carte, sans brouillard';
}

/** Montre la barre, et ses boutons selon la carte que regardent les joueurs. */
export function syncPlayersBar() {
  const status = playersWindowStatus(),
    isShown = !!status && !appState.presentationMode;
  $('#playersBar').hidden = !isShown;
  $('#playersBtn').setAttribute('aria-pressed', String(!!status));
  if (!status) return;
  const text = statusText(status.shownMapName, status.isOpenMapShown);
  if ($('#playersStatus').textContent !== text) $('#playersStatus').textContent = text;
  $('#playersSameView').hidden = !status.isOpenMapShown;
  $('#playersWholeMap').textContent = status.isOpenMapShown ? 'Toute la carte' : 'Montrer cette carte';
}

export const PlayersBarComponent: ComponentDef = {
  selector: 'app-players-bar',
  template: `
<div class="players-bar" id="playersBar" role="group" aria-label="Fenêtre des joueurs" hidden>
  <span id="playersStatus" role="status"></span>
  <button class="btn" id="playersSameView" title="Cadrer leur fenêtre comme la vôtre">Ma vue</button>
  <button class="btn" id="playersWholeMap"></button>
  <button class="btn" id="playersClose" title="Fermer la fenêtre des joueurs">Fermer</button>
</div>
`,
  styles: `
#playersBtn[aria-pressed=true]{background:var(--acc);color:#10221c}
.players-bar{grid-area:stage;align-self:end;justify-self:start;z-index:2;margin:12px;max-width:calc(100% - 92px);display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:6px;background:rgba(12,29,32,.94);border:1px solid var(--line);border-radius:14px}
.players-bar span{padding:0 8px;font-weight:500}
.players-bar .btn{min-height:40px;padding:0 12px}
/* un téléphone n'a pas de second écran */
@media(max-width:760px){#playersBtn{display:none}}
`,
  init(): void {
    $('#playersSameView').onclick = showGameMasterViewToPlayers;
    $('#playersWholeMap').onclick = showOpenMapToPlayers;
    $('#playersClose').onclick = closePlayersWindow;
  },
};
