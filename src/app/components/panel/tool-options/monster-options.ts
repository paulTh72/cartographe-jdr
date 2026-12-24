/**
 * monster-options
 * Réglages d'un monstre sélectionné : l'humeur d'un monstre marin naïf, puis la couleur.
 * Son style de dessin se choisit avec le bouton « Aspect » (voir aspect-gallery).
 */
import { appState } from '../../../core/state.js';
import { monsterStyleOfItem } from '../../../drawing/sea-monsters/monster-assets.js';
import { MOOD_CHOICES } from '../../../drawing/sea-monsters/moods.js';
import type { MapItem } from '../../../models/map.model.js';
import { isSeaMonster } from '../../../services/monster-aspect.service.js';
import { blockHtml, segmentedHtml } from '../panel-ui.js';
import { monsterColorHtml } from './monster-color-options.js';

/** L'humeur ne se voit que sur le dessin naïf. */
const showsMood = (monster: MapItem): boolean => monsterStyleOfItem(monster) === 'naif';

/** Les réglages d'un monstre marin ou terrestre. */
export function monsterOptionsHtml(monster: MapItem): string {
  const moodHtml = isSeaMonster(monster)
    ? `<div data-monster-mood ${showsMood(monster) ? '' : 'hidden'}>` +
      blockHtml('Humeur', segmentedHtml('o-mood', MOOD_CHOICES, monster.mood || '')) +
      `</div>`
    : '';
  return moodHtml + monsterColorHtml(monster);
}

/** Montre ou cache l'humeur quand le style du monstre change sans que le panneau soit redessiné. */
export function refreshMoodVisibility(monster: MapItem) {
  const moodBlock = appState.optionsPanelEl.querySelector('[data-monster-mood]') as HTMLElement | null;
  if (moodBlock) moodBlock.hidden = !showsMood(monster);
}
