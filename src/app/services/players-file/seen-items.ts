/**
 * seen-items
 * Les lieux, textes et décors que gardent les joueurs. Un lieu part s'il est dégagé, un texte seulement si toutes ses
 * lettres le sont : un nom à moitié caché serait écrit en entier dans le fichier.
 */
import { useStyle } from '../../core/render-style.js';
import { appState } from '../../core/state.js';
import { freeTextBoxes } from '../../drawing/labels/label-boxes.js';
import { isNameShown } from '../../drawing/name-groups.js';
import { isPaperMark } from '../../drawing/worn-paper/paper-marks/paper-mark-assets.js';
import type { MapData, MapItem } from '../../models/map.model.js';
import { isItemVisible } from '../editing/item-picking.service.js';
import type { FogSight } from './fog-sight.js';

/**
 * Les champs qui servent à dessiner un élément, et la note écrite pour les joueurs. Un champ qui n'est pas ici ne part
 * pas dans le fichier : les notes secrètes du MJ, les liens vers ses plans, et tout champ ajouté plus tard sans qu'on
 * ait pensé aux joueurs.
 */
const PLAYER_FIELDS = [
  'id',
  't',
  'x',
  'y',
  'r',
  'mirrored',
  's',
  'v',
  'label',
  'text',
  'font',
  'size',
  'col',
  'curve',
  'letterSpacing',
  'handColor',
  'nameKind',
  'port',
  'role',
  'houseRoof',
  'trade',
  'mood',
  'monsterStyle',
  'monsterColor',
  'span',
  'bridgeKind',
  'compassDesign',
  'settlementDesign',
  'emblem',
  'banner',
  'playerNote',
];

/** Copie d'un élément avec seulement ce que les joueurs peuvent voir. */
function copyForPlayers(item: MapItem): MapItem {
  const playerValues = PLAYER_FIELDS.filter((field) => item[field] !== undefined).map((field) => [field, item[field]]),
    copy: MapItem = Object.fromEntries(playerValues);
  // la couleur d'un nom dépend du générateur qui l'a écrit
  if (item.t === 'text' && item.auto) copy.auto = item.auto;
  if (copy.label && !isNameShown(item)) copy.label = '';
  return copy;
}

/** Toutes les lettres de ce texte sont-elles dégagées ? */
const isTextClear = (text: MapItem, sight: FogSight) =>
  freeTextBoxes(appState.canvasCtx!, text).every(({ left, right, top, bottom }) =>
    sight.isClear((left + right) / 2, (top + bottom) / 2),
  );

/** Les joueurs voient-ils cet élément ? */
function isItemSeen(item: MapItem, sight: FogSight): boolean {
  // les taches et les plis sont sur la feuille : le brouillard passe dessous
  if (isPaperMark(item.t)) return true;
  if (!isItemVisible(item)) return false;
  return item.t === 'text' ? isTextClear(item, sight) : sight.isClear(item.x, item.y);
}

/** Les éléments de la carte ouverte que voient les joueurs. */
export function keepSeenItems(map: MapData, sight: FogSight): MapItem[] {
  // la place des lettres dépend de l'écriture du style
  useStyle(map.style);
  return map.objs.filter((item) => isItemSeen(item, sight)).map(copyForPlayers);
}
