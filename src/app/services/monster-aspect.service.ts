/**
 * monster-aspect.service
 * Les aspects d'un monstre marin ou terrestre : ses styles de dessin, tous proposés quel que soit le style de la
 * carte. Celui que la carte donne d'office vient en premier ; tant qu'il est choisi, le monstre suit la carte.
 */
import { LAND_MONSTER_ASSETS, landMonsterStyleOfItem } from '../drawing/land-monsters/land-monster-assets.js';
import { LAND_MONSTER_STYLE_CHOICES } from '../drawing/land-monsters/land-monster-styles.js';
import { MONSTER_ASSETS, monsterStyleOfItem } from '../drawing/sea-monsters/monster-assets.js';
import { MONSTER_STYLE_CHOICES } from '../drawing/sea-monsters/monster-styles.js';
import type { MapItem } from '../models/map.model.js';

/** Vrai pour un monstre marin. */
export const isSeaMonster = (item: MapItem): boolean => item.t in MONSTER_ASSETS;

/** Vrai pour un monstre, marin ou terrestre. */
export const isMonster = (item: MapItem): boolean => isSeaMonster(item) || item.t in LAND_MONSTER_ASSETS;

/** Les styles de dessin de ce monstre : valeur enregistrée et libellé. */
const styleChoicesOf = (monster: MapItem): [string, string][] =>
  isSeaMonster(monster) ? MONSTER_STYLE_CHOICES : LAND_MONSTER_STYLE_CHOICES;

/** Le style avec lequel ce monstre est dessiné : le sien, sinon celui de la carte. */
const drawnStyleOf = (monster: MapItem): string =>
  isSeaMonster(monster) ? monsterStyleOfItem(monster) : landMonsterStyleOfItem(monster);

/** Tous les styles de ce monstre, celui de la carte d'abord : il s'enregistre comme une absence de choix. */
export function monsterStyleAspects(monster: MapItem) {
  const mapStyle = drawnStyleOf({ ...monster, monsterStyle: undefined }),
    choices = styleChoicesOf(monster),
    mapStyleName = choices.find(([style]) => style === mapStyle)[1];
  return [
    { name: `${mapStyleName} (comme la carte)`, aspect: { v: monster.v, monsterStyle: undefined } },
    ...choices
      .filter(([style]) => style !== mapStyle)
      .map(([monsterStyle, name]) => ({ name, aspect: { v: monster.v, monsterStyle } })),
  ];
}

/** Le style qui suit celui du monstre, dans l'ordre des choix. */
export function nextMonsterStyle(monster: MapItem): string {
  const styles = styleChoicesOf(monster).map(([style]) => style);
  return styles[(styles.indexOf(drawnStyleOf(monster)) + 1) % styles.length];
}
