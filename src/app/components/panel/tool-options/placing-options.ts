/**
 * placing-options
 * Réglages des outils qui posent des éléments : lieux, décor et texte.
 */
import { assetChipHtml, chipDeco } from '../chips.js';
import { blockHtml, colorsHtml, cultureOptionsHtml, rangeHtml, segmentedHtml, swatchHtml } from '../panel-ui.js';
import { escapeHtml } from '../../../core/utils/dom.util.js';
import { CITY_ASSETS } from '../../../drawing/city-assets.js';
import { WORLD_ASSETS } from '../../../drawing/world-assets.js';
import { CITY_ASSET_CATEGORIES, WORLD_ASSET_CATEGORIES } from '../../../models/asset.model.js';
import { DECORATIONS } from '../../../models/deco.model.js';
import { toolOptions } from '../../../models/editor.model.js';
import { currentAssetType } from '../../../services/editing.service.js';
import type { ToolOptionsPanel } from './tool-options.js';

/** Outil « Lieux » : villes, bâtiments et autres éléments à poser. */
export function placeToolOptions(world: boolean): ToolOptionsPanel {
  let h = '',
    title = '';
  title = 'Placer des éléments';
  const A = world ? WORLD_ASSETS : CITY_ASSETS,
    cur = currentAssetType();
  h +=
    `<p class="help">Choisissez un élément puis touchez un endroit libre de la carte.${world ? ' Les lieux reçoivent un nom au hasard, que vous pouvez changer.' : ''} <b>Pour déplacer une icône, faites-la glisser.</b></p><div class="btns blk"><button class="btn" data-act="edit-last">Modifier le dernier posé (nom, notes…)</button></div>` +
    (world ? WORLD_ASSET_CATEGORIES : CITY_ASSET_CATEGORIES)
      .map(([lab, ks]) =>
        blockHtml(
          lab,
          `<div class="grid">${ks.map((t) => swatchHtml('asset', t, cur === t, `<img src="${assetChipHtml(t)}" alt="">`, A[t].n)).join('')}</div>`,
        ),
      )
      .join('') +
    (world
      ? blockHtml(
          'Style des noms',
          `<select class="txt" data-act="cul"><option value="auto" ${toolOptions.placeNameCulture === 'auto' ? 'selected' : ''}>Selon le royaume du lieu</option>${cultureOptionsHtml(toolOptions.placeNameCulture)}</select>`,
        )
      : '') +
    blockHtml(
      world ? 'Nom (sinon au hasard)' : 'Nom (facultatif)',
      `<input class="txt" data-act="label" value="${escapeHtml(toolOptions.placeName)}" placeholder="${world ? 'Ex. Port-Brume' : 'Ex. Forge Durand'}" maxlength="60">`,
    ) +
    rangeHtml('rot', 'Rotation', -180, 180, 5, toolOptions.placeRotation, '°') +
    rangeHtml('sc', 'Taille', 30, 300, 5, Math.round(toolOptions.placeScale * 100), '%') +
    (world
      ? ''
      : `<label class="chk"><input type="checkbox" data-act="jit" ${toolOptions.placeRandomAngle ? 'checked' : ''}>Légère variation d'angle (aspect naturel)</label>` +
        blockHtml(
          'Remplir une zone',
          segmentedHtml(
            'fillk',
            [
              ['maisons', 'Maisons'],
              ['riche', 'Quartier riche'],
              ['ferme', 'Fermes'],
              ['bois', 'Bois'],
            ],
            toolOptions.cityFillKind,
          ) +
            `<div class="btns" style="margin-top:8px"><button class="btn${toolOptions.cityFillMode ? ' pri' : ''}" data-act="fillz">${toolOptions.cityFillMode ? 'Entourez la zone du doigt…' : 'Entourer une zone à remplir'}</button></div><p class="help" style="margin-top:6px">Les bâtiments s'alignent sur les rues et évitent ce qui existe déjà.</p>`,
        )) +
    (world
      ? blockHtml(
          'Peupler la carte',
          segmentedHtml(
            'settledens',
            [
              [1, 'Peu'],
              [2, 'Normal'],
              [3, 'Beaucoup'],
            ],
            toolOptions.settleDensity,
          ) +
            `<label class="chk"><input type="checkbox" data-act="settletowns" ${toolOptions.settleTowns ? 'checked' : ''}>Aussi des villes et des bourgs</label>` +
            `<label class="chk"><input type="checkbox" data-act="settleroads" ${toolOptions.settleRoads ? 'checked' : ''}>Les relier par des routes</label>` +
            `<div class="btns"><button class="btn pri" data-act="autosettle">Placer villages et villes</button><button class="btn" data-act="clearsettle">Effacer les lieux auto</button></div><p class="help" style="margin-top:8px">Sur votre carte telle qu'elle est : près des rivières, des côtes et des routes, jamais en mer ni en montagne. Vos lieux sont gardés. Relancer ne remplace que les lieux posés ici.</p>`,
        )
      : '') +
    (world
      ? blockHtml(
          'Routes automatiques',
          `<div class="btns"><button class="btn pri" data-act="autoroads">Relier les lieux habités</button><button class="btn" data-act="clearauto">Effacer les routes auto</button></div><p class="help" style="margin-top:8px">Routes entre les villes, chemins vers les villages et hameaux. Elles contournent la mer et évitent les montagnes. Relancer remplace seulement les routes automatiques.</p>`,
        )
      : '') +
    (world
      ? blockHtml(
          'Ouvrages automatiques',
          `<div class="btns"><button class="btn" data-act="autopont">Ponts où une route traverse l'eau</button><button class="btn" data-act="autoposte">Postes aux croisements route / frontière</button></div>`,
        )
      : '');
  return { title, html: h };
}

/** Outil « Décor » : cartouches, roses des vents, monstres… */
export function decorationToolOptions(world: boolean): ToolOptionsPanel {
  let h = '',
    title = '';
  title = 'Détails peints';
  h +=
    `<p class="help">Passez le doigt pour semer de petits détails, sans changer le terrain.</p>` +
    blockHtml(
      '',
      segmentedHtml(
        'derase',
        [
          ['0', 'Ajouter'],
          ['1', 'Effacer'],
        ],
        toolOptions.decorEraseMode ? 1 : 0,
      ),
    ) +
    (toolOptions.decorEraseMode
      ? ''
      : blockHtml(
          'Détail',
          `<div class="grid">${Object.keys(DECORATIONS)
            .map((t) =>
              swatchHtml(
                'decot',
                t,
                toolOptions.decorType === t,
                `<img src="${chipDeco(t)}" alt="">`,
                DECORATIONS[t].n,
              ),
            )
            .join('')}</div>`,
        ) +
        rangeHtml('ddens', 'Densité', 1, 8, 1, toolOptions.decorDensity, '') +
        rangeHtml('dsc', 'Taille', 50, 250, 10, Math.round(toolOptions.decorScale * 100), '%')) +
    rangeHtml('size', 'Pinceau', 1, 8, 1, toolOptions.brushSize, '');
  return { title, html: h };
}

/** Outil « Texte » : écrire un nom sur la carte. */
export function textToolOptions(world: boolean): ToolOptionsPanel {
  let h = '',
    title = '';
  title = 'Texte';
  h +=
    blockHtml(
      'Texte à poser',
      `<input class="txt" data-act="txt" value="${escapeHtml(toolOptions.textToPlace)}" maxlength="80">`,
    ) +
    blockHtml(
      'Style',
      segmentedHtml(
        'tfont',
        [
          ['titre', 'Titre'],
          ['plume', 'Plume'],
        ],
        toolOptions.textFont,
      ),
    ) +
    rangeHtml('tsize', 'Taille', 8, 90, 1, toolOptions.textSize, '') +
    rangeHtml('tcurve', 'Courbure', -100, 100, 5, toolOptions.textCurve || 0, '') +
    blockHtml('Couleur', colorsHtml('tcol', toolOptions.textColor)) +
    `<p class="help">Touchez la carte pour poser le texte : noms de royaumes, de mers, de quartiers…</p>`;
  return { title, html: h };
}
