/**
 * terrain-options
 * Réglages des outils qui changent le sol : forme, peinture et gomme.
 */
import { catalogueShelfHtml } from '../catalogue-shelf.js';
import { chipUnknownLands } from '../chips.js';
import { automaticBlockHtml, blockHtml, foldedSettingsHtml, nextStepHtml, rangeHtml, segmentedHtml, swatchHtml } from '../panel-ui.js';
import { appState } from '../../../core/state.js';
import { DECORATION_STEP, RIVERS_STEP, toolOptions } from '../../../models/editor.model.js';
import { DISTRICTS, CITY_TERRAINS, UNKNOWN_LAND, WORLD_TERRAINS } from '../../../models/terrain.model.js';
import {
  DEFAULT_UNKNOWN_LANDS_EDGE,
  UNKNOWN_LANDS_EDGES,
  type UnknownLandsEdge,
} from '../../../models/unknown-lands.model.js';
import { automaticCityGroundHtml } from './city-ground-options.js';
import { automaticCityDistrictsHtml } from './city-districts-options.js';
import { districtRoofHtml } from './house-roof-options.js';
import type { ToolOptionsPanel } from './tool-options.js';

/** Outil « Forme » : dessiner les terres et la mer. */
export function shapeToolOptions(): ToolOptionsPanel {
  const html =
    `<p class="help">${toolOptions.landShapeMode === 'lasso' ? "Dessinez le contour d'une terre <b>d'un seul trait</b> : elle se remplit quand vous levez le doigt. Faites autant d'îles et de continents que vous voulez." : 'Peignez librement les terres ou la mer, comme au feutre.'}</p>` +
    blockHtml(
      'Outil',
      segmentedHtml(
        'smode',
        [
          ['lasso', 'Contour (lasso)'],
          ['brush', 'Pinceau'],
        ],
        toolOptions.landShapeMode,
      ),
    ) +
    blockHtml(
      'Action',
      segmentedHtml(
        'sadd',
        [
          ['1', 'Ajouter des terres'],
          ['0', 'Creuser la mer'],
        ],
        toolOptions.landShapeAdds ? 1 : 0,
      ),
    ) +
    (toolOptions.landShapeMode === 'brush' ? rangeHtml('size', 'Pinceau', 1, 8, 1, toolOptions.brushSize, '') : '') +
    blockHtml(
      'Retouches',
      `<div class="btns"><button class="btn" data-act="rough">Côtes plus découpées</button><button class="btn" data-act="smooth">Adoucir les côtes</button><button class="btn dng" data-act="clear">Tout remettre en mer</button></div>`,
    ) +
    automaticBlockHtml(
      'shape',
      `<div class="btns"><button class="btn pri" data-act="gshape">Forme au hasard</button></div>`,
    ) +
    nextStepHtml('terrain', 'Terres terminées : étape 2');
  return { title: 'Étape 1 · Les terres', html };
}

/** Outil « Peindre » : le type de terrain sous le pinceau. */
export function paintToolOptions(world: boolean): ToolOptionsPanel {
  if (!world) return { title: cityPaintTitle(), html: cityPaintOptionsHtml() };
  const html =
    paintModeHtml(worldPaintSettingsHtml()) +
    catalogueShelfHtml() +
    unknownLandsHtml() +
    automaticBlockHtml('paint', automaticReliefHtml()) +
    nextStepHtml(RIVERS_STEP, 'Relief terminé : étape 3');
  return { title: WORLD_TERRAINS[toolOptions.worldTerrain].n, html };
}

/** Terres inconnues choisies : ce qu'elles effacent, et le choix de leur bord, le même pour toute la carte. */
function unknownLandsHtml(): string {
  if (toolOptions.worldTerrain !== UNKNOWN_LAND) return '';
  const chosenEdge = appState.currentMap.unknownLandsEdge ?? DEFAULT_UNKNOWN_LANDS_EDGE;
  return blockHtml(
    'Bord des terres inconnues',
    `<p class="help">Sous le pinceau, la carte redevient vierge, terre et mer : <b>lieux, noms, décors et royaumes sont effacés</b>, rivières et routes sont coupées au bord. « Annuler » ramène tout.</p>` +
      `<div class="grid">${Object.entries(UNKNOWN_LANDS_EDGES)
        .map(([edge, name]) =>
          swatchHtml(
            'unknown-edge',
            edge,
            edge === chosenEdge,
            `<img src="${chipUnknownLands(edge as UnknownLandsEdge)}" alt="">`,
            name,
          ),
        )
        .join('')}</div>`,
  );
}

/** Pinceau ou remplissage, et les réglages repliés : taille du pinceau, puis `otherSettingsHtml`. */
function paintModeHtml(otherSettingsHtml: string): string {
  const modes = [
    ['0', 'Pinceau'],
    ['1', 'Remplir'],
  ];
  return foldedSettingsHtml(
    segmentedHtml('fill', modes, toolOptions.bucketFill ? 1 : 0),
    'Réglages',
    rangeHtml('size', 'Pinceau', 1, 8, 1, toolOptions.brushSize, '') + otherSettingsHtml,
  );
}

/** Protection de la côte et dessin du relief d'une carte du monde. */
const worldPaintSettingsHtml = (): string =>
  `<label class="chk"><input type="checkbox" data-act="landOnly" ${toolOptions.paintLandOnly ? 'checked' : ''}>Ne peindre que sur les terres (protège la côte)</label>` +
  reliefSettingsHtml();

/** Réglages du dessin du relief : ombrage et hauteur des montagnes. */
function reliefSettingsHtml(): string {
  return (
    `<label class="chk"><input type="checkbox" data-act="shade" ${appState.currentMap.shade !== false ? 'checked' : ''}>Ombrage du relief</label>` +
    blockHtml(
      'Hauteur des montagnes',
      segmentedHtml(
        'relief',
        [
          ['', 'Selon la chaîne'],
          ['plat', 'Uniforme'],
        ],
        appState.currentMap.relief || '',
      ) +
        `<p class="help">Selon la chaîne : petits contreforts au bord, grands sommets au cœur des massifs. Peignez une chaîne large pour avoir de hauts sommets.</p>`,
    )
  );
}

/** Relief, fonds marins et noms des chaînes posés automatiquement. Les rivières sont dans l'outil Rivières. */
function automaticReliefHtml(): string {
  return (
    `<div class="btns"><button class="btn pri" data-act="auto">Remplir le relief</button></div>` +
    rangeHtml('mountains', 'Montagnes', 1, 10, 1, toolOptions.mountainAmount, '') +
    `<p class="help">Peu de montagnes à gauche, beaucoup à droite. Vaut pour « Remplir le relief ». Pour un monde généré, le choix se fait dans la fenêtre « Nouvelle carte ».</p>` +
    `<div class="btns blk"><button class="btn" data-act="shallow">Ajouter des hauts-fonds</button><button class="btn" data-act="depths">Creuser haute mer et abysses</button><button class="btn" data-act="nameranges">Nommer les chaînes de montagnes</button></div>`
  );
}

/** Titre de l'outil « Peindre » d'un plan de ville : le sol choisi, ou les quartiers. */
const cityPaintTitle = () =>
  toolOptions.cityPaintLayer === 'sol' ? CITY_TERRAINS[toolOptions.cityTerrain].n : 'Peindre les quartiers';

/** Panneau « Peindre » d'un plan de ville : les sols, ou les quartiers. */
function cityPaintOptionsHtml(): string {
  const isSoil = toolOptions.cityPaintLayer === 'sol';
  const fillHelp = isSoil
    ? "Touchez une zone : le sol change jusqu'au bord du quartier coloré, de la muraille ou d'un autre sol."
    : "Touchez une zone : la couleur s'arrête aux murailles et aux autres quartiers.";
  return (
    paintModeHtml('') +
    (toolOptions.bucketFill ? `<p class="help">${fillHelp}</p>` : '') +
    (isSoil ? catalogueShelfHtml() : cityDistrictChoicesHtml()) +
    cityPaintNextStepHtml()
  );
}

/** Terrain ou quartiers automatiques, et passage à l'étape suivante, aux deux étapes d'un plan de ville où l'on commence par peindre. */
function cityPaintNextStepHtml(): string {
  if (toolOptions.cityBuildStep === 'ground')
    return (
      automaticBlockHtml('cityGround', automaticCityGroundHtml()) + nextStepHtml('streets', 'Terrain terminé : étape 2')
    );
  if (toolOptions.cityBuildStep === 'districts')
    return (
      automaticBlockHtml('cityDistricts', automaticCityDistrictsHtml()) +
      nextStepHtml('buildings', 'Quartiers terminés : étape 4')
    );
  return '';
}

/** Les quartiers d'un plan de ville. */
function cityDistrictChoicesHtml(): string {
  const noDistrictPattern = 'repeating-linear-gradient(45deg,#3a4a4d 0 6px,#2a383a 6px 12px)';
  return blockHtml(
    'Quartier',
    `<div class="grid">${Object.keys(DISTRICTS)
      .map((district) =>
        swatchHtml(
          'dist',
          district,
          toolOptions.cityDistrict === district,
          `<span class="dot" style="background:${district === '0' ? noDistrictPattern : DISTRICTS[district].c}"></span>`,
          DISTRICTS[district].n,
        ),
      )
      .join(
        '',
      )}</div><p class="help" style="margin-top:8px">Les quartiers teintent le sol. Ajoutez leur nom avec l'outil Texte, ou plus bas avec « Faire automatiquement ».</p>`,
  ) + districtRoofHtml(toolOptions.cityDistrict);
}

/** Outil « Gomme », la seule gomme : ce qu'elle efface dépend de l'étape (carte du monde) ou du réglage (plan de ville). */
export function eraseToolOptions(world: boolean): ToolOptionsPanel {
  if (toolOptions.isPlaying) return noteEraserOptions();
  const html =
    (world ? worldEraserHelpHtml() : cityEraserTargetHtml()) +
    `<p class="help">Un tracé n'est effacé que sous le doigt : le reste est gardé.</p>` +
    rangeHtml('size', 'Taille', 1, 8, 1, toolOptions.brushSize, '') +
    `<p class="help">Astuce : la loupe, à côté du nom de la carte, permet aussi de supprimer un lieu ou toute une catégorie d'un coup.</p>`;
  return { title: 'Gomme', html };
}

/** Gomme du mode Jouer : elle n'efface que les notes du MJ. */
const noteEraserOptions = (): ToolOptionsPanel => ({
  title: 'Gomme des notes',
  html:
    `<p class="help">Passez le doigt sur les notes à effacer. Le reste de la carte n'est pas touché.</p>` +
    rangeHtml('size', 'Taille', 1, 8, 1, toolOptions.brushSize, '') +
    `<div class="btns"><button class="btn" data-act="note-eraser">Revenir aux notes</button></div>`,
});

/** Ce que gomme la gomme d'une carte du monde, à l'étape en cours. */
function worldEraserHelpHtml(): string {
  if (toolOptions.worldBuildStep === DECORATION_STEP)
    return `<p class="help"><b>Étape Décoration : la gomme efface les décorations</b> (navires, vagues, créatures, arbres, rochers…). Les rivières, lieux, routes et textes ne sont pas touchés.</p>`;
  if (toolOptions.worldBuildStep === RIVERS_STEP)
    return `<p class="help"><b>Étape Rivières : la gomme efface les rivières, canaux et courants marins.</b> Le terrain, les décorations, les lieux et les routes ne sont pas touchés.</p>`;
  return `<p class="help"><b>Étape Lieux et routes : la gomme efface les lieux, textes, routes, chemins, frontières et notes MJ.</b> Les rivières et les décorations ne sont pas touchées : passez à l'étape Rivières ou Décoration pour les gommer. Pour changer un terrain, repeignez-le à l'étape Relief.</p>`;
}

/** Choix de ce que gomme la gomme d'un plan de ville. */
function cityEraserTargetHtml(): string {
  return (
    `<p class="help">Passez le doigt sur ce que vous voulez effacer.</p>` +
    blockHtml(
      'La gomme efface',
      segmentedHtml(
        'emode',
        [
          ['objs', 'Bâtiments et textes'],
          ['paths', 'Rues, rivières, remparts'],
          ['deco', 'Décors'],
          ['all', 'Tout'],
        ],
        toolOptions.eraserTarget || 'objs',
      ).replace('class="seg"', 'class="seg wrap"'),
    )
  );
}
