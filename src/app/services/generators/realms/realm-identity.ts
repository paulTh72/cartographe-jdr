/**
 * realm-identity
 * Génération des royaumes, étape 3 : leur donner un nom, une couleur et une culture, tous différents.
 * Sur un monde généré, le royaume de la capitale reprend le nom écrit en grand au milieu de la carte.
 */
import { appState } from '../../../core/state.js';
import { textNameKind } from '../../../drawing/name-colors.js';
import { CULTURES } from '../../../models/culture.model.js';
import type { MapItem } from '../../../models/map.model.js';
import { RCODES, REALM_COLORS } from '../../../models/realm.model.js';
import { cultureName, nameWithDe } from '../../names.service.js';
import type { RealmGen } from './realm-context.js';

/** Culture des lieux quand la carte n'en a pas. */
const DEFAULT_CULTURE = 'generique';
/** Essais pour trouver un nom que personne ne porte. */
const NAME_ATTEMPTS = 20;

/** Crée un royaume par siège et l'ajoute à la carte. */
export function createRealms(c: RealmGen) {
  const { worldMap, seats } = c,
    kingdomName = takeKingdomName(c),
    // le lieu le plus important de la carte est la capitale du royaume qui donne son nom au monde
    mainSeat = seats.reduce((main, seat) => (seat.townRank > main.townRank ? seat : main)),
    mainCulture = worldMap.culture || DEFAULT_CULTURE,
    cultures = shuffled(
      c,
      Object.keys(CULTURES).filter((culture) => culture !== mainCulture && culture !== DEFAULT_CULTURE),
    );
  c.realms = [];
  for (const seat of seats) {
    const isMain = seat === mainSeat,
      culture = isMain ? mainCulture : cultures[c.realms.length % cultures.length],
      realm = {
        c: [...RCODES].find((code) => !worldMap.realms.some((other) => other.c === code)),
        name: isMain && kingdomName ? 'Royaume ' + nameWithDe(kingdomName) : newRealmName(c, culture),
        col: unusedColor(c),
        cul: culture,
        auto: true,
      };
    c.realms.push(realm);
    worldMap.realms.push(realm);
  }
}

const isKingdomName = (item: MapItem) => item.t === 'text' && textNameKind(item) === 'kingdom';

/** Retire de la carte le grand nom du royaume unique et le renvoie, en minuscules après l'initiale. */
function takeKingdomName(c: RealmGen): string {
  const label = c.worldMap.objs.find(isKingdomName);
  if (!label) return '';
  c.worldMap.objs = c.worldMap.objs.filter((item) => item !== label);
  const name = String(label.text);
  return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
}

/** Un nom dans la langue de `culture`, que nul autre royaume de la carte ne porte. */
function newRealmName(c: RealmGen, culture: string): string {
  const previousCulture = appState.nameCulture;
  appState.nameCulture = culture;
  let name = '';
  for (let attempt = 0; attempt < NAME_ATTEMPTS; attempt++) {
    name = 'Royaume ' + nameWithDe(cultureName());
    if (!c.worldMap.realms.some((realm) => realm.name === name)) break;
  }
  appState.nameCulture = previousCulture;
  return name;
}

/** La première couleur libre ; après la dernière, on recommence. */
function unusedColor(c: RealmGen): string {
  const { realms } = c.worldMap;
  return (
    REALM_COLORS.find((color) => !realms.some((realm) => realm.col === color)) ||
    REALM_COLORS[realms.length % REALM_COLORS.length]
  );
}

/** Les mêmes éléments dans un ordre tiré au hasard. */
function shuffled(c: RealmGen, cultures: string[]): string[] {
  return cultures
    .map((culture) => ({ culture, order: c.random() }))
    .sort((first, second) => first.order - second.order)
    .map(({ culture }) => culture);
}
