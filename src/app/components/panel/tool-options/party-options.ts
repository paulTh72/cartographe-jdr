/**
 * party-options
 * Panneau de l'outil « Groupe » : le voyage (jours, distance), le brouillard autour du pion, puis les aspects.
 */
import { appState } from '../../../core/state.js';
import {
  type MapParty,
  PARTY_FOG_RADIUS,
  PARTY_TOKENS,
  PARTY_TRAILS,
  PARTY_TRANSPORTS,
  type PartyToken,
  type PartyTrail,
} from '../../../models/party.model.js';
import { partyTravel } from '../../../services/party/party-travel.service.js';
import { formatDistance, formatTravelTime, type TravelStats } from '../../../services/travel.service.js';
import { blockHtml, rangeHtml, segmentedHtml, swatchHtml } from '../panel-ui.js';
import { chipPartyToken, chipPartyTrail } from '../party-chips.js';
import type { ToolOptionsPanel } from './tool-options.js';

/** À partir de cette durée, une marche en ville se compte en heures. */
const LONGEST_WALK_IN_MINUTES = 120;

/** Durée d'un trajet : en jours sur une carte du monde, en temps de marche dans une ville. */
function travelTime({ days, walkMin }: TravelStats, party: MapParty): string {
  if (days) return formatTravelTime(days[party.transport]);
  const minutes = Math.max(1, Math.round(walkMin ?? 0));
  return minutes < LONGEST_WALK_IN_MINUTES ? `${minutes} min` : `${Math.round(minutes / 60)} h`;
}

const travelRowHtml = (label: string, stats: TravelStats, party: MapParty) =>
  `<div class="msr"><span>${label}</span><b>${travelTime(stats, party)}</b><small>${formatDistance(stats.dist, stats.unit)}</small></div>`;

/** Le voyage : depuis le départ, puis la dernière étape. */
function travelHtml(party: MapParty): string {
  const travel = partyTravel(party);
  if (!travel) return '<p class="help">Le groupe est au départ.</p>';
  const { total, lastLeg } = travel,
    rows =
      travelRowHtml('Depuis le départ', total, party) +
      (lastLeg ? travelRowHtml('Dernière étape', lastLeg, party) : ''),
    seaNote = total.seaKm ? '<p class="help">La partie en mer est comptée en bateau.</p>' : '';
  return `<div class="msbox">${rows}</div>${seaNote}<p class="help">L’échelle de la carte se règle avec l’outil <b>Règle</b>.</p>`;
}

/** Lever le brouillard autour du pion : seulement si la carte en a. */
function partyFogHtml({ liftsFog, fogRadius }: MapParty): string {
  if (!appState.currentMap.fog)
    return '<p class="help">Avec l’outil <b>Brouillard</b>, couvrez la carte : il pourra se lever tout seul autour du pion.</p>';
  const { smallest, largest } = PARTY_FOG_RADIUS;
  return (
    `<label class="chk"><input type="checkbox" data-act="party-fog" ${liftsFog ? 'checked' : ''}>Lever le brouillard autour du pion</label>` +
    (liftsFog ? rangeHtml('party-fog-radius', 'Taille', smallest, largest, 1, fogRadius, '') : '')
  );
}

/** Le choix du pion et celui du chemin. */
function partyLooksHtml({ token, trail }: MapParty): string {
  const tokens = Object.entries(PARTY_TOKENS).map(([key, name]) =>
      swatchHtml('party-token', key, key === token, `<img src="${chipPartyToken(key as PartyToken)}" alt="">`, name),
    ),
    trails = Object.entries(PARTY_TRAILS).map(([key, name]) =>
      swatchHtml('party-trail', key, key === trail, `<img src="${chipPartyTrail(key as PartyTrail)}" alt="">`, name),
    );
  return (
    blockHtml('Pion', `<div class="grid">${tokens.join('')}</div>`) +
    blockHtml('Chemin', `<div class="grid">${trails.join('')}</div>`)
  );
}

/** Outil « Groupe » : suivre le voyage des joueurs sur la carte. */
export function partyToolOptions(isWorld: boolean): ToolOptionsPanel {
  const title = 'Groupe',
    { party } = appState.currentMap;
  if (!party)
    return {
      title,
      html: '<p class="help">Touchez la carte pour poser le <b>pion des joueurs</b> à son point de départ. Près d’un lieu, il se met dessus.</p>',
    };
  const hasMoved = party.course.length > 1 ? '' : ' disabled';
  return {
    title,
    html:
      '<p class="help">Touchez la carte : le groupe y va <b>tout droit</b>. Ou tirez le pion : il suit le chemin de votre doigt.</p>' +
      travelHtml(party) +
      (isWorld
        ? blockHtml('', segmentedHtml('party-transport', Object.entries(PARTY_TRANSPORTS), party.transport))
        : '') +
      `<div class="btns blk"><button class="btn" data-act="party-back"${hasMoved}>Revenir à l’étape d’avant</button></div>` +
      partyFogHtml(party) +
      partyLooksHtml(party) +
      `<div class="btns"><button class="btn" data-act="party-restart"${hasMoved}>Effacer le chemin</button><button class="btn dng" data-act="party-remove">Retirer le groupe</button></div>`,
  };
}
