/**
 * terrain-options
 * Réglages des outils qui changent le sol : forme, peinture et gomme.
 */
import { chipTerrain } from '../chips.js';
import { blockHtml, rangeHtml, segmentedHtml, swatchHtml } from '../panel-ui.js';
import { appState } from '../../../core/state.js';
import { toolOptions } from '../../../models/editor.model.js';
import { DISTRICTS, CITY_TERRAINS, WORLD_TERRAINS, WORLD_TERRAIN_GROUPS } from '../../../models/terrain.model.js';
import type { ToolOptionsPanel } from './tool-options.js';

/** Outil « Forme » : dessiner les terres et la mer. */
export function shapeToolOptions(world: boolean): ToolOptionsPanel {
  let h = '',
    title = '';
  title = 'Étape 1 · Les terres';
  h +=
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
      `<div class="btns"><button class="btn" data-act="rough">Côtes plus découpées</button><button class="btn" data-act="smooth">Adoucir les côtes</button></div>`,
    ) +
    blockHtml(
      'Autres',
      `<div class="btns"><button class="btn" data-act="gshape">Forme au hasard</button><button class="btn dng" data-act="clear">Tout remettre en mer</button></div>`,
    ) +
    `<div class="btns"><button class="btn pri" data-act="next" data-v="terrain">Terres terminées : étape 2</button></div>`;
  return { title, html: h };
}

/** Outil « Peindre » : le type de terrain sous le pinceau. */
export function paintToolOptions(world: boolean): ToolOptionsPanel {
  let h = '',
    title = '';
  title = world ? 'Étape 2 · Relief et eaux' : 'Peindre le sol';
  if (world)
    h +=
      `<p class="help">Coloriez vos terres : forêts, montagnes, prairies… Le littoral reste intact.</p>` +
      blockHtml(
        '',
        `<div class="btns"><button class="btn" data-act="auto">Remplir automatiquement le relief</button><button class="btn" data-act="shallow">Ajouter des hauts-fonds</button><button class="btn" data-act="depths">Creuser haute mer et abysses</button><button class="btn" data-act="nameranges">Nommer les chaînes de montagnes</button></div>` +
          rangeHtml('hills', 'Collines', 1, 5, 1, toolOptions.hillAmount, '') +
          `<p class="help">Peu de collines à gauche, beaucoup à droite. Vaut pour « Remplir automatiquement le relief » et les prochaines cartes générées.</p>`,
      ) +
      blockHtml(
        'Rivières',
        rangeHtml('rivdens', 'Quantité', 1, 5, 1, toolOptions.riverAmount, '') +
          rangeHtml('rivlen', 'Longueur', 1, 5, 1, toolOptions.riverLength, '') +
          rangeHtml('rivsin', 'Sinuosité', 0, 5, 1, toolOptions.riverWindiness, '') +
          `<label class="chk"><input type="checkbox" data-act="rivmerge" ${toolOptions.mergeCloseRivers !== false ? 'checked' : ''}>Fusionner les rivières trop proches en une plus grosse</label>` +
          `<div class="btns"><button class="btn" data-act="rivers">Générer les rivières</button><button class="btn" data-act="clearriv">Effacer les rivières auto</button></div><p class="help">Plus de quantité : davantage de fleuves et d'affluents qui se rejoignent. Changer un réglage retrace le même réseau ; le bouton en tire un nouveau.</p>`,
      ) +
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
      );
  if (!world)
    h += blockHtml(
      '',
      segmentedHtml(
        'layer',
        [
          ['sol', 'Sol'],
          ['quartiers', 'Quartiers'],
        ],
        toolOptions.cityPaintLayer,
      ),
    );
  h += blockHtml(
    '',
    segmentedHtml(
      'fill',
      [
        ['0', 'Pinceau'],
        ['1', 'Remplir une zone'],
      ],
      toolOptions.bucketFill ? 1 : 0,
    ),
  );
  if (world)
    h += WORLD_TERRAIN_GROUPS.map(([lab, ks]) =>
      blockHtml(
        lab,
        `<div class="grid">${ks.map((c) => swatchHtml('terr', c, toolOptions.worldTerrain === c, `<img src="${chipTerrain('world', c)}" alt="">`, WORLD_TERRAINS[c].n)).join('')}</div>`,
      ),
    ).join('');
  else if (toolOptions.cityPaintLayer === 'sol')
    h += blockHtml(
      'Sol',
      `<div class="grid">${Object.keys(CITY_TERRAINS)
        .map((c) =>
          swatchHtml(
            'terr',
            c,
            toolOptions.cityTerrain === c,
            `<img src="${chipTerrain('city', c)}" alt="">`,
            CITY_TERRAINS[c].n,
          ),
        )
        .join('')}</div>`,
    );
  else
    h += blockHtml(
      'Quartier',
      `<div class="grid">${Object.keys(DISTRICTS)
        .map((c) =>
          swatchHtml(
            'dist',
            c,
            toolOptions.cityDistrict === c,
            `<span class="dot" style="background:${c === '0' ? 'repeating-linear-gradient(45deg,#3a4a4d 0 6px,#2a383a 6px 12px)' : DISTRICTS[c].c}"></span>`,
            DISTRICTS[c].n,
          ),
        )
        .join(
          '',
        )}</div><p class="help" style="margin-top:8px">Les quartiers teintent le sol. Ajoutez leur nom avec l'outil Texte.</p>`,
    );
  if (!toolOptions.bucketFill) h += rangeHtml('size', 'Pinceau', 1, 8, 1, toolOptions.brushSize, '');
  if (world)
    h += `<label class="chk"><input type="checkbox" data-act="landOnly" ${toolOptions.paintLandOnly ? 'checked' : ''}>Ne peindre que sur les terres (protège la côte)</label><p class="help">Les rivières se tracent avec l'outil Rivières.</p><div class="btns"><button class="btn pri" data-act="next" data-v="details">Relief terminé : étape 3</button></div>`;
  return { title, html: h };
}

/** Outil « Gomme », la seule gomme : ce qu'elle efface dépend de l'étape (carte du monde) ou du réglage (plan de ville). */
export function eraseToolOptions(world: boolean): ToolOptionsPanel {
  const html =
    (world ? worldEraserHelpHtml() : cityEraserTargetHtml()) +
    `<p class="help">Un tracé n'est effacé que sous le doigt : le reste est gardé.</p>` +
    rangeHtml('size', 'Taille', 1, 8, 1, toolOptions.brushSize, '') +
    `<p class="help">Astuce : la loupe, à côté du nom de la carte, permet aussi de supprimer un lieu ou toute une catégorie d'un coup.</p>`;
  return { title: 'Gomme', html };
}

/** Ce que gomme la gomme d'une carte du monde, à l'étape en cours. */
function worldEraserHelpHtml(): string {
  return toolOptions.worldBuildStep === 'terrain'
    ? `<p class="help"><b>Étape Relief et eaux : la gomme efface les rivières, canaux, courants marins et décors</b> (rochers, roseaux…). Les lieux, routes et textes ne sont pas touchés. Pour changer un terrain (forêt, montagne…), repeignez par-dessus.</p>`
    : `<p class="help"><b>Étape Lieux et routes : la gomme efface les lieux, textes, routes, chemins, frontières et notes MJ.</b> Les rivières et le terrain ne sont pas touchés : passez à l'étape Relief et eaux pour les gommer.</p>`;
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
