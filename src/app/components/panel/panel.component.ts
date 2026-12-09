/**
 * panel.component
 * Composant d’interface.
 */
import { nameRanges } from '../../services/labels.service.js';
import { measureAction, measureInput, measurePanel } from './measure-panel.js';
import { ComponentDef } from '../../core/component.js';
import { assetChipHtml, chipDeco, chipPath, chipTerrain } from './chips.js';
import { blockHtml, colorsHtml, cultureOptionsHtml, rangeHtml, segmentedHtml, swatchHtml } from './panel-ui.js';
import { setEditStep, setTool } from '../toolbar/toolbar.component.js';
import { appState } from '../../core/state.js';
import { $, escapeHtml } from '../../core/utils/dom.util.js';
import { fractalNoise, newUniqueId } from '../../core/utils/math.util.js';
import { assetDefinition } from '../../drawing/assets.js';
import { CITY_ASSETS } from '../../drawing/city-assets.js';
import { WORLD_ASSETS } from '../../drawing/world-assets.js';
import { CITY_ASSET_CATEGORIES, WORLD_ASSET_CATEGORIES, SETTLE } from '../../models/asset.model.js';
import { DECORATIONS } from '../../models/deco.model.js';
import { ANNOTATION_COLORS, toolOptions } from '../../models/editor.model.js';
import { CITY_PATH_TYPES, WORLD_PATH_TYPES } from '../../models/path.model.js';
import { DISTRICTS, CITY_TERRAINS, WORLD_TERRAINS, WORLD_TERRAIN_GROUPS, isWater } from '../../models/terrain.model.js';
import { PORT_MODES, ROLES } from '../../drawing/city-roles.js';
import { harborOf } from '../../services/harbor.service.js';
import { copyZone } from '../../services/clipboard.service.js';
import { generateTerrain, currentAssetType, currentPathType, distanceField, generateLandShape, smoothTerrainByMajority, editMapWithUndo, roughenCoasts } from '../../services/editing.service.js';
import { pushUndo, updateUndoButtons } from '../../services/history.service.js';
import { openMap } from '../../services/maps.service.js';
import { generateInfrastructure } from '../../services/placement.service.js';
import { addRealm, realmBorders, realmNames, realmByColor, realmRename } from '../../services/realm.service.js';
import { cityMapOf } from '../../services/region.service.js';
import { autoRivers, clearAutoRivers } from '../../services/rivers.service.js';
import { autoRoads } from '../../services/roads.service.js';
import { autoSettlements, clearAutoSettlements } from '../../services/settlements.service.js';
import { requestMapRedraw } from '../../services/scene.service.js';
import { autoDepths } from '../../services/sea.service.js';
import { markMapModified } from '../../services/storage.service.js';
import { renderRegion } from '../../services/terrain-render.service.js';
import { toast } from '../../shared/toast.service.js';

/** Retracé différé des rivières quand on bouge un curseur. */
let rivTimer: any = 0;

/** Ce que la détection d'eau a trouvé autour d'une ville. */
function portHelp(o, d) {
  if (o.port === 'non') return 'Pas de port, même au bord de l’eau.';
  const h = harborOf(o, d.r);
  if (!h) return 'Aucune eau tout près : la ville n’a pas de port. Posez-la au bord de la mer, d’un lac ou d’une rivière.';
  const where = h.side === 0 ? 'devant' : h.side === 2 ? 'derrière' : h.side < 0 ? 'à gauche' : 'à droite';
  return o.port === 'oui' && !harborOf({ ...o, port: '' }, d.r)
    ? 'Port forcé, sans eau détectée.'
    : `Port ${h.sea ? 'de mer' : 'de lac ou de rivière'}, quai ${where}. ${h.sea ? 'Navires selon la taille de la ville, jusqu’au galion pour une capitale.' : 'Navires jusqu’à la caravelle.'}`;
}

export function renderOptionsPanel() {
  if (!appState.currentMap) return;
  const k = appState.currentMap.kind,
    world = k === 'world';
  let h = '',
    title = '';
  switch (appState.activeTool) {
    case 'main':
      title = 'Déplacer et modifier';
      if (world)
        h += `<div class="btns blk"><button class="btn${toolOptions.regionDrawMode ? ' pri' : ''}" data-act="region">${toolOptions.regionDrawMode ? 'Tracez un cadre autour de la région…' : 'Créer une carte de région détaillée'}</button></div>`;
      h +=
        blockHtml(
          'Sélection',
          segmentedHtml(
            'multi',
            [
              ['0', 'Un élément'],
              ['1', 'Plusieurs (cadre)'],
            ],
            toolOptions.multiSelect ? 1 : 0,
          ),
        ) +
        (appState.mapClipboard
          ? `<div class="btns blk"><button class="btn${toolOptions.pasteMode ? ' pri' : ''}" data-act="paste">${toolOptions.pasteMode ? 'Touchez la carte pour coller…' : 'Coller la zone copiée'}</button></div>`
          : '');
      if (appState.selectedItem && appState.selectedItem.kind === 'multi') {
        h += `<p class="help"><b>${appState.selectedItem.items.length} élément${appState.selectedItem.items.length > 1 ? 's' : ''}</b> sélectionné${appState.selectedItem.items.length > 1 ? 's' : ''}. Glissez l'un d'eux pour tout déplacer${toolOptions.multiSelect ? ' ; avec ce mode, deux doigts (ou clic droit) déplacent la carte' : ''}.</p><div class="btns blk"><button class="btn" data-act="m-big">Plus grand</button><button class="btn" data-act="m-small">Plus petit</button><button class="btn" data-act="m-var">Autre aspect</button></div><div class="btns"><button class="btn pri" data-act="m-copy">Copier la zone (terrain compris)</button><button class="btn" data-act="o-dup">Dupliquer</button><button class="btn dng" data-act="o-del">Supprimer</button></div>`;
      } else if (!toolOptions.multiSelect && appState.selectedItem && appState.selectedItem.kind === 'obj') {
        const o = appState.selectedItem.item;
        if (o.t === 'text') {
          h +=
            blockHtml('Texte', `<input class="txt" data-act="o-text" value="${escapeHtml(o.text)}" maxlength="80">`) +
            blockHtml(
              'Style',
              segmentedHtml(
                'o-font',
                [
                  ['titre', 'Titre'],
                  ['plume', 'Plume'],
                ],
                o.font,
              ),
            ) +
            rangeHtml('o-size', 'Taille', 8, 90, 1, o.size, '') +
            rangeHtml('o-curve', 'Courbure', -100, 100, 5, o.curve || 0, '') +
            rangeHtml('o-rot', 'Rotation', -180, 180, 5, Math.round(((o.r || 0) * 180) / Math.PI), '°') +
            blockHtml('Couleur', colorsHtml('o-col', o.col));
        } else {
          const d = assetDefinition(o.t),
            lk = o.link && appState.savedMaps.find((x) => x.id === o.link);
          h +=
            `<p class="help"><b>${escapeHtml(d.n)}</b> sélectionné. <b>Faites-le glisser</b> du doigt pour le déplacer.</p>` +
            (world && SETTLE.includes(o.t)
              ? `<div class="btns blk">` +
                (lk
                  ? `<button class="btn pri" data-act="o-open">Ouvrir le plan de ${escapeHtml(lk.name)}</button>`
                  : `<button class="btn pri" data-act="o-mk">Générer le plan de cette ville</button>`) +
                `</div>`
              : '') +
            blockHtml(
              'Nom affiché',
              `<input class="txt" data-act="o-label" value="${escapeHtml(o.label)}" placeholder="${world ? 'Ex. Port-Brume' : 'Ex. Auberge du Sanglier'}" maxlength="60">`,
            ) +
            (world && SETTLE.includes(o.t)
              ? blockHtml(
                  'Taille du lieu',
                  segmentedHtml(
                    'o-type',
                    SETTLE.map((t) => [t, WORLD_ASSETS[t].n]),
                    o.t,
                  ).replace('class="seg"', 'class="seg wrap"'),
                ) +
                blockHtml('Port', segmentedHtml('o-port', PORT_MODES, o.port || '')) +
                `<p class="help">${portHelp(o, d)}</p>` +
                blockHtml('Vocation', segmentedHtml('o-role', ROLES, o.role || '').replace('class="seg"', 'class="seg wrap"'))
              : '') +
            blockHtml(
              'Notes',
              `<textarea class="txt note" data-act="o-note" placeholder="Histoire, habitants, PNJ, secrets, accroches de scénario…" maxlength="4000">${escapeHtml(o.note || '')}</textarea>`,
            ) +
            rangeHtml('o-rot', 'Rotation', -180, 180, 5, Math.round(((o.r || 0) * 180) / Math.PI), '°') +
            rangeHtml('o-sc', 'Taille', 30, 300, 5, Math.round((o.s || 1) * 100), '%') +
            (o.t === 'pont' ? rangeHtml('o-span', 'Longueur', 100, 800, 10, Math.round((o.span || 1) * 100), '%') : '');
        }
        h += `<div class="btns">${o.t !== 'text' ? '<button class="btn" data-act="o-reroll">Changer d\'aspect</button>' : ''}<button class="btn" data-act="o-dup">Dupliquer</button><button class="btn" data-act="o-front">Devant</button><button class="btn dng" data-act="o-del">Supprimer</button></div>`;
      } else if (appState.selectedItem && appState.selectedItem.kind === 'path') {
        const T = world ? WORLD_PATH_TYPES : CITY_PATH_TYPES;
        h +=
          `<p class="help"><b>${escapeHtml(T[appState.selectedItem.path.t] ? T[appState.selectedItem.path.t].n : 'Tracé')}</b> sélectionné.</p>` +
          rangeHtml('p-w', 'Épaisseur', 30, 300, 10, Math.round((appState.selectedItem.path.w || 1) * 100), '%') +
          `<div class="btns">${appState.selectedItem.path.t === 'riviere' && world ? '<button class="btn" data-act="p-rev">Inverser le sens (source ↔ embouchure)</button><button class="btn" data-act="p-tap">' + (appState.selectedItem.path.taper === false ? "Largeur qui s'évase" : 'Largeur constante') + '</button>' : ''}<button class="btn dng" data-act="p-del">Supprimer le tracé</button></div>`;
      } else
        h +=
          (toolOptions.multiSelect
            ? `<p class="help"><b>Tracez un cadre</b> du doigt autour des éléments à sélectionner. Deux doigts (ou clic droit) pour déplacer la carte. Sur ordinateur, Maj + glisser marche aussi en mode « Un élément ».</p>`
            : '') +
          (world
            ? `<p class="help"><b>Étape ${{ forme: '1 · Forme', terrain: '2 · Terrain', details: '3 · Détails' }[toolOptions.worldBuildStep]}.</b> Changez d'étape avec la barre en haut de la carte.</p>`
            : '') +
          `<p class="help">Glissez pour vous déplacer, pincez ou utilisez la molette pour zoomer.</p><p class="help"><b>Touchez un élément</b> (bâtiment, nom, rivière…) pour le déplacer, le renommer, le tourner ou le supprimer.</p><p class="help">Le bouton <b>Lieux</b> (en haut) liste et retrouve tous vos lieux.</p><p class="help">Raccourcis : 1 à 6 pour les outils, Ctrl+Z pour annuler, Suppr pour effacer la sélection.</p>`;
      break;
    case 'shape':
      title = 'Étape 1 · La forme';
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
        `<div class="btns"><button class="btn pri" data-act="next" data-v="terrain">Forme terminée : étape 2</button></div>`;
      break;
    case 'paint':
      title = world ? 'Étape 2 · Le terrain' : 'Peindre le sol';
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
              swatchHtml('terr', c, toolOptions.cityTerrain === c, `<img src="${chipTerrain('city', c)}" alt="">`, CITY_TERRAINS[c].n),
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
        h += `<label class="chk"><input type="checkbox" data-act="landOnly" ${toolOptions.paintLandOnly ? 'checked' : ''}>Ne peindre que sur les terres (protège la côte)</label><p class="help">Les rivières se tracent avec l'outil Tracer.</p><div class="btns"><button class="btn pri" data-act="next" data-v="details">Terrain terminé : étape 3</button></div>`;
      break;
    case 'realm': {
      title = 'Royaumes';
      const RS = appState.currentMap.realms || [];
      h +=
        `<p class="help">Peignez les territoires de chaque royaume sur les terres. Chaque royaume a sa culture, qui donne le style des noms de ses lieux.</p>` +
        blockHtml(
          'Royaumes',
          RS.map(
            (r) =>
              `<div class="rrow${toolOptions.realmCode === r.c && !toolOptions.realmEraseMode ? ' on' : ''}"><button class="rpick" data-act="rpick" data-v="${r.c}" style="background:${r.col}" aria-label="Peindre ce royaume"></button><input class="txt" data-act="rname" data-c="${r.c}" value="${escapeHtml(r.name)}" maxlength="50"><select class="txt rsel" data-act="rcul" data-c="${r.c}">${cultureOptionsHtml(r.cul)}</select><button class="ib" data-act="rdel" data-v="${r.c}" title="Supprimer ce royaume"><svg class="i" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button></div>`,
          ).join('') +
            `<div class="btns"><button class="btn${RS.length ? '' : ' pri'}" data-act="radd">Nouveau royaume</button>${RS.length ? `<button class="btn${toolOptions.realmEraseMode ? ' pri' : ''}" data-act="rerase">Gomme à royaume</button>` : ''}</div>`,
        ) +
        (RS.length
          ? blockHtml(
              '',
              segmentedHtml(
                'fill',
                [
                  ['0', 'Pinceau'],
                  ['1', 'Remplir une zone'],
                ],
                toolOptions.bucketFill ? 1 : 0,
              ),
            ) +
            (!toolOptions.bucketFill ? rangeHtml('size', 'Pinceau', 1, 8, 1, toolOptions.brushSize, '') : '') +
            blockHtml(
              'Finitions',
              `<div class="btns"><button class="btn" data-act="rborders">Tracer les frontières et les postes</button><button class="btn" data-act="rnames">Écrire les noms des royaumes</button><button class="btn" data-act="rrename">Renommer les lieux selon leur culture</button></div>`,
            )
          : '');
      break;
    }
    case 'measure': {
      const r = measurePanel();
      title = r.title;
      h += r.html;
      break;
    }
    case 'annot':
      title = 'Annotations MJ';
      h +=
        `<p class="help">Vos notes de préparation, sur un calque à part : invisibles en mode Présenter, masquables dans les calques.</p>` +
        blockHtml(
          'Type',
          segmentedHtml(
            'annt',
            [
              ['arrow', 'Flèche'],
              ['zone', 'Zone'],
              ['circle', 'Cercle'],
              ['note', 'Note'],
            ],
            toolOptions.annotationType,
          ),
        ) +
        blockHtml(
          'Couleur',
          `<div class="cols">${ANNOTATION_COLORS.map((c2) => `<button data-act="ancol" data-v="${c2}" class="${c2 === toolOptions.annotationColor ? 'on' : ''}" style="background:${c2}" aria-label="Couleur"></button>`).join('')}</div>`,
        ) +
        (toolOptions.annotationType === 'note'
          ? blockHtml(
              'Texte de la note',
              `<input class="txt" data-act="anntext" value="${escapeHtml(toolOptions.annotationText)}" maxlength="140" placeholder="Embuscade de gobelins ici">`,
            )
          : '') +
        `<p class="help">${{ arrow: 'Tracez la flèche du doigt.', zone: 'Entourez la zone du doigt : elle sera hachurée.', circle: 'Glissez depuis le centre pour tracer le cercle.', note: 'Touchez la carte pour coller la note.' }[toolOptions.annotationType]} La gomme efface aussi les annotations.</p><div class="btns"><button class="btn dng" data-act="annclear">Effacer toutes les annotations</button></div>`;
      break;
    case 'deco':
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
                .map((t) => swatchHtml('decot', t, toolOptions.decorType === t, `<img src="${chipDeco(t)}" alt="">`, DECORATIONS[t].n))
                .join('')}</div>`,
            ) +
            rangeHtml('ddens', 'Densité', 1, 8, 1, toolOptions.decorDensity, '') +
            rangeHtml('dsc', 'Taille', 50, 250, 10, Math.round(toolOptions.decorScale * 100), '%')) +
        rangeHtml('size', 'Pinceau', 1, 8, 1, toolOptions.brushSize, '');
      break;
    case 'trace': {
      title = 'Tracer';
      const T = world ? WORLD_PATH_TYPES : CITY_PATH_TYPES,
        cur = currentPathType();
      h +=
        blockHtml(
          '',
          segmentedHtml(
            'tmode',
            [
              ['draw', 'Tracer'],
              ['erase', 'Gommer des tracés'],
            ],
            toolOptions.pathEraseMode ? 'erase' : 'draw',
          ),
        ) +
        (toolOptions.pathEraseMode
          ? `<p class="help"><b>Passez le doigt sur ${world ? (toolOptions.worldBuildStep === 'terrain' ? 'une rivière, un canal ou un courant' : 'une route, un chemin ou une frontière') : 'un tracé'}</b> pour l'effacer à cet endroit (le reste du tracé est gardé). Pour supprimer un tracé entier d'un coup : outil Déplacer, touchez-le, puis Supprimer.</p>` +
            rangeHtml('size', 'Taille de la gomme', 1, 8, 1, toolOptions.brushSize, '')
          : `<p class="help">Glissez le doigt sur la carte pour tracer. Pour effacer, choisissez « Gommer des tracés » ci-dessus.</p>`) +
        `<label class="chk"><input type="checkbox" data-act="smartTrace" ${toolOptions.autoConnectPaths !== false ? 'checked' : ''}>Raccords automatiques : affluents, embouchures, carrefours et ponts</label>` +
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
          : '') +
        blockHtml(
          'Type',
          `<div class="grid">${Object.keys(T)
            .map((t) => swatchHtml('path', t, cur === t, `<img src="${chipPath(k, t)}" alt="">`, T[t].n))
            .join('')}</div>`,
        ) +
        rangeHtml('pw', 'Épaisseur', 30, 300, 10, Math.round(toolOptions.pathWidth * 100), '%');
      break;
    }
    case 'place': {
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
      break;
    }
    case 'text':
      title = 'Texte';
      h +=
        blockHtml('Texte à poser', `<input class="txt" data-act="txt" value="${escapeHtml(toolOptions.textToPlace)}" maxlength="80">`) +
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
      break;
    case 'erase':
      title = 'Gomme';
      h +=
        (world
          ? toolOptions.worldBuildStep === 'terrain'
            ? `<p class="help"><b>Étape Terrain : la gomme efface les rivières, canaux, courants marins et détails de terrain</b> (rochers, roseaux…). Les lieux, routes et textes ne sont pas touchés. Pour changer un terrain (forêt, montagne…), repeignez par-dessus.</p>`
            : `<p class="help"><b>Étape Détails : la gomme efface les lieux, textes, routes, chemins, frontières et notes MJ.</b> Les rivières et le terrain ne sont pas touchés : passez à l'étape Terrain pour les gommer.</p>`
          : `<p class="help">Passez le doigt sur ce que vous voulez effacer.</p>` +
            blockHtml(
              'La gomme efface',
              segmentedHtml(
                'emode',
                [
                  ['objs', 'Bâtiments et textes'],
                  ['paths', 'Rues, rivières, remparts'],
                  ['all', 'Tout'],
                ],
                toolOptions.eraserTarget || 'objs',
              ).replace('class="seg"', 'class="seg wrap"'),
            )) +
        `<p class="help">Un tracé n'est effacé que sous le doigt : le reste est gardé.</p>` +
        rangeHtml('size', 'Taille', 1, 8, 1, toolOptions.brushSize, '') +
        `<p class="help">Astuce : le bouton Lieux (en haut) permet aussi de supprimer un lieu ou toute une catégorie d'un coup.</p>`;
      break;
  }
  $('#pTitle').textContent = title;
  $('#opts').innerHTML = h;
}

function editSel(fn) {
  if (!appState.selectedItem) return;
  if (!appState.selectedItem.pushed) {
    pushUndo();
    appState.selectedItem.pushed = true;
  }
  fn(appState.selectedItem.kind === 'obj' ? appState.selectedItem.item : appState.selectedItem.path);
  markMapModified();
  requestMapRedraw();
}

export function duplicateSelection() {
  if (appState.selectedItem && appState.selectedItem.kind === 'multi') {
    pushUndo();
    const nl = appState.selectedItem.items.map((o) => ({ ...o, id: newUniqueId(), x: o.x + 20, y: o.y + 20, link: '' }));
    appState.currentMap.objs.push(...nl);
    const [a, b, c2, d2] = appState.selectedItem.rect;
    appState.selectedItem = { kind: 'multi', items: nl, rect: [a + 20, b + 20, c2 + 20, d2 + 20] };
    appState.selectionBarKey = null;
    markMapModified();
    renderOptionsPanel();
    requestMapRedraw();
    return;
  }
  if (!appState.selectedItem || appState.selectedItem.kind !== 'obj') return;
  pushUndo();
  const o = { ...appState.selectedItem.item, id: newUniqueId(), x: appState.selectedItem.item.x + 14, y: appState.selectedItem.item.y + 14, link: '' };
  appState.currentMap.objs.push(o);
  appState.selectedItem = { kind: 'obj', item: o };
  markMapModified();
  renderOptionsPanel();
  requestMapRedraw();
}

export function deleteSelection() {
  if (!appState.selectedItem) return;
  pushUndo();
  if (appState.selectedItem.kind === 'multi') {
    const L = appState.selectedItem.items;
    appState.currentMap.objs = appState.currentMap.objs.filter((o) => !L.includes(o));
  } else if (appState.selectedItem.kind === 'obj') appState.currentMap.objs = appState.currentMap.objs.filter((o) => o !== appState.selectedItem.item);
  else appState.currentMap.paths = appState.currentMap.paths.filter((p) => p !== appState.selectedItem.path);
  appState.selectedItem = null;
  markMapModified();
  renderOptionsPanel();
  requestMapRedraw();
}

/** Composant PanelComponent : template + styles + initialisation des interactions. */
export const PanelComponent: ComponentDef = {
  selector: 'app-panel',
  template: `
<aside id="panel">
  <div class="ph"><h2 id="pTitle">Déplacer</h2><button class="ib" id="pCol" title="Replier les options"><svg class="i" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button></div>
  <div id="opts"></div>
</aside>
`,
  styles: `
#panel{grid-area:panel;background:var(--bar);border-left:1px solid var(--line);overflow:auto;padding:14px 14px 24px}
.ph{display:flex;align-items:center;gap:8px;margin-bottom:10px}
.ph h2{font:600 17px Cinzel,serif;margin:0;flex:1;letter-spacing:.03em}
#pCol{display:none}
.blk{margin:0 0 14px}
.lab{font-size:13px;color:var(--mut);margin:0 0 6px;font-weight:500}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(80px,1fr));gap:8px}
.sw{display:flex;flex-direction:column;align-items:center;gap:4px;padding:5px 4px 6px;background:var(--chip);border:2px solid transparent;border-radius:11px;font-size:13px;line-height:1.15;text-align:center}
.sw img{width:100%;border-radius:7px;display:block}
.sw .dot{width:100%;height:40px;border-radius:7px;display:block}
.sw.on{border-color:var(--acc);background:var(--chip2)}
.seg{display:flex;background:var(--chip);border-radius:11px;padding:3px;gap:3px}
.seg button{flex:1;min-height:38px;border:0;border-radius:8px;background:none;color:var(--mut);font-weight:500}
.seg button.on{background:var(--acc);color:#0c1d20}
.rng{display:grid;grid-template-columns:5.6em 1fr 3.2em;align-items:center;gap:8px;min-height:42px;font-size:14px}
.rng output{text-align:right;color:var(--mut);font-variant-numeric:tabular-nums}
input[type=range]{width:100%;accent-color:var(--acc);height:28px}
.txt{width:100%;font:16px "Alegreya Sans",sans-serif;background:#0a1719;color:var(--ink);border:1px solid var(--line);border-radius:9px;padding:9px 11px;min-height:44px}
.chk{display:flex;align-items:center;gap:10px;min-height:42px;font-size:14px}
.chk input{width:20px;height:20px;accent-color:var(--acc)}
.cols{display:flex;gap:8px}
.cols button{width:40px;height:40px;border-radius:50%;border:2px solid var(--line)}
.cols button.on{outline:2px solid var(--acc);outline-offset:2px}
.btns{display:flex;flex-wrap:wrap;gap:8px}
.btn{min-height:44px;padding:0 14px;border-radius:10px;background:var(--chip);border:1px solid var(--line);font-weight:500;display:inline-flex;align-items:center;gap:8px}
.btn:hover{background:var(--chip2)}
.btn.pri{background:var(--acc);color:#0c1d20;border:0;font-weight:700}
.btn.dng{color:var(--red)}
.help{color:var(--mut);font-size:14px;margin:0 0 12px}
.help b{color:var(--ink);font-weight:500}
@media(max-width:760px){
  #panel{border-left:0;border-top:1px solid var(--line);max-height:36dvh;padding:8px 12px 10px}
  #panel.min{max-height:none;overflow:hidden}#panel.min #opts{display:none}
  .ph{margin-bottom:6px}.ph h2{font-size:15px}#pCol{display:grid}
  .grid{display:flex;overflow-x:auto;gap:8px;padding-bottom:4px;scroll-snap-type:x proximity}
  .grid>.sw{flex:0 0 76px;scroll-snap-align:start}
  .blk{margin-bottom:10px}
}
`,
  init(): void {
    appState.optionsPanelEl = $('#opts');
    appState.optionsPanelEl.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-act]');
      if (!b) return;
      const a = b.dataset.act,
        v = b.dataset.v;
      if (a.startsWith('ms-') && measureAction(a, v)) {
        renderOptionsPanel();
        requestMapRedraw();
        return;
      }
      switch (a) {
        case 'layer':
          toolOptions.cityPaintLayer = v;
          break;
        case 'nameranges': {
          pushUndo();
          const n = nameRanges();
          if (n) {
            markMapModified();
            toast(n + ' chaîne' + (n > 1 ? 's' : '') + ' de montagnes nommée' + (n > 1 ? 's' : '') + ' (renommez-les d’un toucher)');
          } else {
            appState.undoStack.pop();
            toast('Aucune chaîne assez grande : peignez des montagnes plus larges');
          }
          break;
        }
        case 'relief':
          pushUndo();
          appState.currentMap.relief = v === 'plat' ? 'plat' : '';
          renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
          markMapModified();
          break;
        case 'fill':
          toolOptions.bucketFill = v === '1';
          break;
        case 'terr':
          appState.currentMap.kind === 'world' ? (toolOptions.worldTerrain = v) : (toolOptions.cityTerrain = v);
          break;
        case 'dist':
          toolOptions.cityDistrict = v;
          break;
        case 'path':
          appState.currentMap.kind === 'world' ? (toolOptions.worldPathType = v) : (toolOptions.cityPathType = v);
          break;
        case 'asset':
          appState.currentMap.kind === 'world' ? (toolOptions.worldAssetType = v) : (toolOptions.cityAssetType = v);
          break;
        case 'tfont':
          toolOptions.textFont = v;
          break;
        case 'tcol':
          toolOptions.textColor = v;
          break;
        case 'o-font':
          editSel((o) => (o.font = v));
          break;
        case 'o-col':
          editSel((o) => (o.col = v));
          break;
        case 'o-dup':
          duplicateSelection();
          return;
        case 'o-front': {
          pushUndo();
          appState.currentMap.objs = appState.currentMap.objs.filter((o) => o !== appState.selectedItem.item);
          appState.currentMap.objs.push(appState.selectedItem.item);
          markMapModified();
          requestMapRedraw();
          break;
        }
        case 'o-del':
        case 'p-del':
          deleteSelection();
          return;
        case 'fillk':
          toolOptions.cityFillKind = v;
          break;
        case 'fillz':
          toolOptions.cityFillMode = !toolOptions.cityFillMode;
          if (toolOptions.cityFillMode) toast('Entourez la zone à remplir');
          break;
        case 'region':
          toolOptions.regionDrawMode = !toolOptions.regionDrawMode;
          if (toolOptions.regionDrawMode) {
            appState.selectedItem = null;
            toast('Tracez un cadre autour de la région à détailler');
          }
          break;
        case 'autopont':
          appState.selectedItem = null;
          editMapWithUndo(() => generateInfrastructure('pont'), null);
          break;
        case 'autoposte':
          appState.selectedItem = null;
          editMapWithUndo(() => generateInfrastructure('poste'), null);
          break;
        case 'rpick':
          toolOptions.realmCode = v;
          toolOptions.realmEraseMode = false;
          break;
        case 'radd':
          pushUndo();
          if (addRealm()) {
            markMapModified();
          } else {
            appState.undoStack.pop();
            updateUndoButtons();
          }
          break;
        case 'rerase':
          toolOptions.realmEraseMode = !toolOptions.realmEraseMode;
          break;
        case 'rdel': {
          pushUndo();
          appState.currentMap.realms = appState.currentMap.realms.filter((r) => r.c !== v);
          if (appState.currentMap.realm) for (let i = 0; i < appState.currentMap.realm.length; i++) if (appState.currentMap.realm[i] === v) appState.currentMap.realm[i] = '0';
          appState.currentMap.objs = appState.currentMap.objs.filter((o) => !(o.auto === 'realm' && o.text && 0));
          if (toolOptions.realmCode === v) toolOptions.realmCode = appState.currentMap.realms[0] ? appState.currentMap.realms[0].c : '';
          renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
          markMapModified();
          break;
        }
        case 'rborders':
          appState.selectedItem = null;
          editMapWithUndo(realmBorders, null);
          break;
        case 'rnames':
          editMapWithUndo(realmNames, null);
          break;
        case 'rrename':
          editMapWithUndo(realmRename, null);
          break;
        case 'annt':
          toolOptions.annotationType = v;
          break;
        case 'ancol':
          toolOptions.annotationColor = v;
          break;
        case 'annclear':
          if (appState.currentMap.notes && appState.currentMap.notes.length) {
            pushUndo();
            appState.currentMap.notes = [];
            markMapModified();
            requestMapRedraw();
            toast('Annotations effacées (Annuler pour revenir)');
          }
          break;
        case 'multi':
          toolOptions.multiSelect = v === '1';
          appState.selectedItem = null;
          break;
        case 'paste':
          toolOptions.pasteMode = !toolOptions.pasteMode;
          if (toolOptions.pasteMode) toast("Touchez la carte à l'endroit où coller");
          break;
        case 'm-copy':
          copyZone();
          return;
        case 'm-big':
        case 'm-small':
          if (appState.selectedItem && appState.selectedItem.kind === 'multi') {
            pushUndo();
            const f2 = a === 'm-big' ? 1.15 : 1 / 1.15;
            for (const o of appState.selectedItem.items) {
              if (o.t === 'text') o.size = Math.round(o.size * f2);
              else o.s = Math.round((o.s || 1) * f2 * 100) / 100;
            }
            markMapModified();
            requestMapRedraw();
          }
          return;
        case 'm-var':
          $('#sbVar').click();
          return;
        case 'o-type':
          editSel((o) => (o.t = v));
          break;
        case 'o-port':
          editSel((o) => (v ? (o.port = v) : delete o.port));
          break;
        case 'o-role':
          editSel((o) => (v ? (o.role = v) : delete o.role));
          break;
        case 'p-rev':
          editSel((p) => p.pts.reverse());
          break;
        case 'p-tap':
          editSel((p) => (p.taper = p.taper === false));
          break;
        case 'o-reroll':
          editSel((o) => (o.v = Math.random()));
          return;
        case 'settledens':
          toolOptions.settleDensity = +v;
          break;
        case 'autosettle':
          appState.selectedItem = null;
          editMapWithUndo(autoSettlements, null);
          break;
        case 'clearsettle':
          appState.selectedItem = null;
          editMapWithUndo(clearAutoSettlements, 'Lieux automatiques effacés');
          break;
        case 'autoroads':
          appState.selectedItem = null;
          editMapWithUndo(autoRoads, null);
          break;
        case 'clearauto':
          appState.selectedItem = null;
          editMapWithUndo(() => {
            const n = appState.currentMap.paths.length;
            appState.currentMap.paths = appState.currentMap.paths.filter((p) => p.auto !== true);
            return appState.currentMap.paths.length < n;
          }, 'Routes automatiques effacées');
          break;
        case 'o-mk':
          cityMapOf(appState.selectedItem.item);
          return;
        case 'o-open': {
          const c = appState.savedMaps.find((x) => x.id === appState.selectedItem.item.link);
          if (c) openMap(c);
          return;
        }
        case 'edit-last':
          if (appState.lastPlacedItem && appState.currentMap.objs.includes(appState.lastPlacedItem)) {
            const o = appState.lastPlacedItem;
            setTool('main');
            appState.selectedItem = { kind: 'obj', item: o };
            renderOptionsPanel();
            requestMapRedraw();
            const li = appState.optionsPanelEl.querySelector('[data-act=o-label]');
            if (li) li.focus();
          } else toast("Posez d'abord un élément sur la carte");
          return;
        case 'emode':
          toolOptions.eraserTarget = v;
          break;
        case 'tmode':
          toolOptions.pathEraseMode = v === 'erase';
          break;
        case 'eall':
          toolOptions.eraserAllLegacy = v === '1';
          break;
        case 'smode':
          toolOptions.landShapeMode = v;
          break;
        case 'sadd':
          toolOptions.landShapeAdds = v === '1';
          break;
        case 'rough':
          editMapWithUndo(roughenCoasts, 'Côtes redécoupées');
          break;
        case 'smooth':
          editMapWithUndo(() => smoothTerrainByMajority(true), 'Côtes adoucies');
          break;
        case 'gshape':
          editMapWithUndo(generateLandShape, 'Nouvelle forme : retouchez-la');
          break;
        case 'clear':
          editMapWithUndo(() => {
            appState.currentMap.cells.fill('o');
            return true;
          }, 'Tout est en mer. Annuler pour revenir.');
          break;
        case 'derase':
          toolOptions.decorEraseMode = v === '1';
          break;
        case 'decot':
          toolOptions.decorType = v;
          break;
        case 'rivers':
          appState.selectedItem = null;
          editMapWithUndo(() => autoRivers(false), null);
          break;
        case 'clearriv':
          appState.selectedItem = null;
          editMapWithUndo(() => clearAutoRivers(), "Rivières automatiques effacées");
          break;
        case 'shallow':
          editMapWithUndo(() => {
            const dl = distanceField((c2) => !isWater(c2)),
              f = 16 / appState.cellSize,
              W = appState.currentMap.w,
              C = appState.currentMap.cells,
              sd = (Math.random() * 1e5) | 0,
              base = 0.8 + Math.random() * 0.8,
              shoals = 0.66 + Math.random() * 0.08;
            // un nouveau tirage remplace les hauts-fonds côtiers précédents
            for (let i = 0; i < C.length; i++) if (C[i] === 'e' && dl[i] > 0 && dl[i] <= 7 * f) C[i] = 'o';
            let ch = false;
            for (let i = 0; i < C.length; i++) {
              if (C[i] !== 'o' || dl[i] <= 0) continue;
              const x = i % W,
                y = (i / W) | 0,
                // largeur de la bande qui varie le long de la côte
                w = (base + fractalNoise(x / (6 * f), y / (6 * f), sd) * 3) * f,
                // bancs de sable isolés un peu plus au large
                bank = dl[i] <= 7 * f && fractalNoise(x / (3 * f), y / (3 * f), sd + 41) > shoals;
              if (dl[i] <= w || bank) {
                C[i] = 'e';
                ch = true;
              }
            }
            return ch;
          }, 'Hauts-fonds tirés au hasard le long des côtes');
          break;
        case 'depths':
          editMapWithUndo(() => autoDepths(appState.currentMap.cells, appState.currentMap.w, appState.currentMap.h, appState.cellSize), 'Profondeurs tirées : océan, haute mer, abysses');
          break;
        case 'auto':
          editMapWithUndo(generateTerrain, 'Relief généré : repeignez ce qui ne vous plaît pas');
          break;
        case 'next':
          setEditStep(v);
          return;
      }
      renderOptionsPanel();
      requestMapRedraw();
    });
    appState.optionsPanelEl.addEventListener('change', (e) => {
      if (e.target.tagName === 'SELECT') e.target.dispatchEvent(new Event('input', { bubbles: true }));
    });
    appState.optionsPanelEl.addEventListener('input', (e) => {
      const t = e.target,
        a = t.dataset.act;
      if (!a) return;
      const v = t.type === 'checkbox' ? t.checked : t.value,
        n = +v;
      if (measureInput(a, v)) {
        requestMapRedraw();
        return;
      }
      const out = t.parentElement.querySelector('output');
      switch (a) {
        case 'size':
          toolOptions.brushSize = n;
          break;
        case 'pw':
          toolOptions.pathWidth = n / 100;
          break;
        case 'rot':
          toolOptions.placeRotation = n;
          break;
        case 'sc':
          toolOptions.placeScale = n / 100;
          break;
        case 'jit':
          toolOptions.placeRandomAngle = v;
          break;
        case 'cul':
          toolOptions.placeNameCulture = v;
          break;
        case 'anntext':
          toolOptions.annotationText = v;
          break;
        case 'rname': {
          const r = realmByColor(t.dataset.c);
          if (r) {
            r.name = String(v).slice(0, 50);
            markMapModified();
          }
          break;
        }
        case 'rcul': {
          const r = realmByColor(t.dataset.c);
          if (r) {
            r.cul = v;
            markMapModified();
          }
          break;
        }
        case 'hills':
          toolOptions.hillAmount = n;
          break;
        case 'ddens':
          toolOptions.decorDensity = n;
          break;
        case 'rivdens':
        case 'rivlen':
        case 'rivsin':
        case 'rivmerge':
          if (a === 'rivdens') toolOptions.riverAmount = n;
          else if (a === 'rivlen') toolOptions.riverLength = n;
          else if (a === 'rivmerge') toolOptions.mergeCloseRivers = !!v;
          else toolOptions.riverWindiness = n;
          // retrace le même réseau (même graine) si des rivières automatiques existent déjà
          if (appState.currentMap.paths.some((p) => p.auto === 'river')) {
            clearTimeout(rivTimer);
            rivTimer = setTimeout(() => editMapWithUndo(() => autoRivers(true, true), null), 180);
          }
          break;
        case 'dsc':
          toolOptions.decorScale = n / 100;
          break;
        case 'shade':
          pushUndo();
          appState.currentMap.shade = !!v;
          renderRegion(0, 0, appState.currentMap.w - 1, appState.currentMap.h - 1);
          markMapModified();
          break;
        case 'smartTrace':
          toolOptions.autoConnectPaths = !!v;
          break;
        case 'landOnly':
          toolOptions.paintLandOnly = v;
          break;
        case 'settletowns':
          toolOptions.settleTowns = !!v;
          break;
        case 'settleroads':
          toolOptions.settleRoads = !!v;
          break;
        case 'label':
          toolOptions.placeName = v;
          break;
        case 'txt':
          toolOptions.textToPlace = v;
          break;
        case 'tsize':
          toolOptions.textSize = n;
          break;
        case 'tcurve':
          toolOptions.textCurve = n;
          break;
        case 'o-curve':
          editSel((o) => (o.curve = n));
          break;
        case 'o-text':
          editSel((o) => {
            o.text = String(v).slice(0, 80);
            // un nom de chaîne retouché à la main est gardé quand on renomme les chaînes
            if (o.auto === 'range') o.hand = true;
          });
          break;
        case 'o-label':
          editSel((o) => (o.label = String(v).slice(0, 60)));
          break;
        case 'o-note':
          editSel((o) => (o.note = String(v).slice(0, 4000)));
          break;
        case 'o-size':
          editSel((o) => (o.size = n));
          break;
        case 'o-rot':
          editSel((o) => (o.r = (n * Math.PI) / 180));
          break;
        case 'o-sc':
          editSel((o) => (o.s = n / 100));
          break;
        case 'o-span':
          editSel((o) => (o.span = n / 100));
          break;
        case 'p-w':
          editSel((p) => {
            // une rivière à largeur variable (wd) garde ses proportions
            if (Array.isArray(p.wd)) {
              const r = n / 100 / (p.w || 1);
              p.wd = p.wd.map((v) => Math.round(v * r * 100) / 100);
            }
            p.w = n / 100;
          });
          break;
      }
      if (out)
        out.textContent =
          v + (['rot', 'o-rot'].includes(a) ? '°' : ['pw', 'sc', 'o-sc', 'o-span', 'p-w', 'dsc'].includes(a) ? '%' : '');
      requestMapRedraw();
    });
    $('#pCol').onclick = () => $('#panel').classList.toggle('min');
  },
};
