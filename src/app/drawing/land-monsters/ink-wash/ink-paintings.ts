/**
 * ink-paintings
 * Le tableau des bêtes peintes au lavis, et leurs encres selon le style de la carte.
 */
import { hexToRgb } from '../../../core/utils/color.util.js';
import type { MapStyle } from '../../../models/style.model.js';
import { InkTones as InkShades, inkTones, tintInk } from '../../sea-monsters/styles/ink/ink-brush.js';
import type { BeastName } from '../land-monster-tones.js';
import { INK_GIANT_SPIDER, INK_GIANT_WOLF, INK_GRIFFIN, INK_MINOTAUR, INK_SAND_WORM, INK_TROLL } from './ink-beasts.js';
import { INK_CHINESE_DRAGON, INK_DRAGON, INK_HERALDIC_DRAGON, INK_HYDRA } from './ink-dragons.js';
import { InkPainting, paintInkBeast } from './ink-painting.js';

const PAINTINGS: Record<BeastName, InkPainting> = {
  dragon: INK_DRAGON,
  heraldicDragon: INK_HERALDIC_DRAGON,
  chineseDragon: INK_CHINESE_DRAGON,
  griffin: INK_GRIFFIN,
  hydra: INK_HYDRA,
  giantWolf: INK_GIANT_WOLF,
  sandWorm: INK_SAND_WORM,
  giantSpider: INK_GIANT_SPIDER,
  troll: INK_TROLL,
  minotaur: INK_MINOTAUR,
};

/** Les encres sur ce style de carte : transparentes, elles prennent la couleur du sol. */
function inkShadesFor(style: MapStyle, bodyColor?: string): InkShades {
  const paper = style.mono ? 'rgb(240,240,238)' : 'rgb(244,235,212)',
    ink = style.mono ? 'rgb(24,24,24)' : 'rgb(36,28,22)';
  const shades = inkTones({ ink, light: paper, engravedPaper: paper } as Parameters<typeof inkTones>[0]);
  return bodyColor && !style.mono ? tintInk(shades, hexToRgb(bodyColor)) : shades;
}

/** Peint la bête au lavis, teinté de la couleur choisie s'il y en a une. */
export function drawInkWashBeast(c: CanvasRenderingContext2D, beast: BeastName, style: MapStyle, bodyColor?: string) {
  paintInkBeast(c, inkShadesFor(style, bodyColor), PAINTINGS[beast]);
}
