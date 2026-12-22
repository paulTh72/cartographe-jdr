/**
 * wall-options
 * Menu du style d'une muraille (pierre, bois…), quand on touche la muraille, une de ses tours ou une de ses portes.
 */
import { appState } from '../../../core/state.js';
import { WALL_PATHS } from '../../../models/city-automation.model.js';
import type { MapPath } from '../../../models/map.model.js';
import { WALL_STYLES, WALL_STYLE_NAMES, wallStyleOf } from '../../../models/wall-style.model.js';
import { chipPath } from '../chips.js';
import { blockHtml, swatchHtml } from '../panel-ui.js';

/** Nom du premier choix : la muraille sans style, telle qu'elle est générée. */
const ORIGINAL_STYLE_NAME = "D'origine";

/** Les styles, chacun avec son aperçu, puis, s'il y a plusieurs murailles, le bouton pour toutes. */
export function wallStyleHtml(wall: MapPath): string {
  const current = wallStyleOf(wall),
    wallCount = appState.currentMap.paths.filter((path) => WALL_PATHS.includes(path.t)).length,
    swatch = (style: string, isChosen: boolean, name: string) =>
      swatchHtml(
        'p-wall-style',
        style,
        isChosen,
        `<img src="${chipPath('city', wall.t, { wallStyle: style })}" alt="">`,
        name,
      ),
    swatches = [
      swatch('', !current, ORIGINAL_STYLE_NAME),
      ...WALL_STYLES.map((style) => swatch(style, style === current, WALL_STYLE_NAMES[style])),
    ];
  return (
    blockHtml('Style de la muraille', `<div class="grid">${swatches.join('')}</div>`) +
    `<p class="help">Les tours et les portes posées sur la muraille prennent son style.</p>` +
    (wallCount > 1
      ? `<div class="btns blk"><button class="btn" data-act="p-wall-all">Même style pour toutes les murailles</button></div>`
      : '')
  );
}
