/**
 * drawing-options
 * Réglages des outils de dessin : royaumes, tracés, annotations et mesure.
 */
import { measurePanel } from '../measure-panel.js';
import { chipPath } from '../chips.js';
import {
  automaticBlockHtml,
  blockHtml,
  cultureOptionsHtml,
  nextStepHtml,
  rangeHtml,
  segmentedHtml,
  swatchHtml,
} from '../panel-ui.js';
import { appState } from '../../../core/state.js';
import { escapeHtml } from '../../../core/utils/dom.util.js';
import { ANNOTATION_COLORS, RIVERS_STEP, toolOptions } from '../../../models/editor.model.js';
import type { RealmDrawMode } from '../../../models/editor.model.js';
import { CITY_PATH_TYPES, TERRAIN_PATH_TYPES, WORLD_PATH_TYPES } from '../../../models/path.model.js';
import { QUAY_PATH_TYPES } from '../../../models/quay.model.js';
import { SEA_ROUTE } from '../../../models/sea-crossing.model.js';
import { hasStreetKinds } from '../../../models/street-kind.model.js';
import { currentCityStep } from '../../../services/city-step.service.js';
import { currentPathType } from '../../../services/editing/tool-choice.js';
import { MAX_ROAD_WINDINESS } from '../../../services/road-windiness.service.js';
import { currentWire, MIN_WIRE_POINTS } from '../../../services/realm-borders/realm-wire.service.js';
import { quayKindsHtml } from './quay-options.js';
import { crossingKindsHtml } from './sea-crossing-options.js';
import { streetKindsHtml } from './street-options.js';
import { automaticCityStreetsHtml } from './city-streets-options.js';
import type { ToolOptionsPanel } from './tool-options.js';

/** Mode d'emploi de chaque façon de dessiner un territoire. */
const REALM_MODE_HELP: Record<RealmDrawMode, string> = {
  wire: 'Touchez la carte pour poser des points autour du territoire, puis touchez le premier point pour fermer : la terre entourée se remplit, la mer est ignorée. Pour modifier une frontière, tirez un de ses points, ou la ligne elle-même.',
  brush: 'Peignez les territoires sur les terres. Au lâcher, les petits bouts oubliés le long de la côte se remplissent.',
  bucket: 'Touchez une terre pour la donner tout entière au royaume choisi.',
};

/** Outil « Royaumes » : peindre et nommer les royaumes. */
export function realmToolOptions(world: boolean): ToolOptionsPanel {
  const realms = appState.currentMap.realms || [];
  const html =
    `<p class="help">${REALM_MODE_HELP[toolOptions.realmDrawMode]}</p>` +
    realmDrawModeHtml() +
    blockHtml('Royaumes', realms.map(realmRowHtml).join('') + realmButtonsHtml(realms.length > 0)) +
    (world ? automaticBlockHtml('realms', automaticRealmsHtml(realms.length > 0)) : '');
  return { title: 'Royaumes', html };
}

/** Contenu du cadre « Faire automatiquement » : générer les royaumes, puis, s'il y en a, chaque finition à part. */
function automaticRealmsHtml(hasRealms: boolean): string {
  return (
    rangeHtml('realmcount', 'Nombre de royaumes', 2, 8, 1, toolOptions.realmCount, '') +
    `<div class="btns"><button class="btn pri" data-act="realmgen">Générer les royaumes</button><button class="btn" data-act="realmclear">Effacer</button></div>` +
    `<p class="help">Chaque royaume s'étend autour d'une de vos villes, et ses frontières suivent si possible les fleuves et les montagnes. Les royaumes peints ou retouchés à la main sont gardés, et comptés dans le nombre.</p>` +
    (hasRealms
      ? `<div class="btns"><button class="btn" data-act="rborders">Tracer les frontières et les postes</button><button class="btn" data-act="rnames">Écrire les noms des royaumes</button><button class="btn" data-act="rrename">Renommer les lieux selon leur culture</button></div>`
      : '')
  );
}

/** Façon de dessiner un territoire, avec les réglages qui vont avec. */
function realmDrawModeHtml(): string {
  const mode = toolOptions.realmDrawMode;
  return (
    blockHtml(
      '',
      segmentedHtml(
        'realm-mode',
        [
          ['wire', 'Fil de fer'],
          ['brush', 'Pinceau'],
          ['bucket', 'Remplir'],
        ],
        mode,
      ),
    ) +
    (mode === 'wire' ? wireButtonsHtml() : '') +
    (mode === 'brush' ? rangeHtml('size', 'Pinceau', 1, 8, 1, toolOptions.brushSize, '') : '') +
    (mode === 'bucket'
      ? ''
      : `<label class="chk"><input type="checkbox" data-act="natural-borders" ${toolOptions.followNaturalBorders ? 'checked' : ''}>${mode === 'wire' ? 'Suivre les fleuves et les crêtes de montagnes' : "S'arrêter aux fleuves"}</label>`)
  );
}

/** Boutons du fil en cours : fermer le tour, revenir d'un point, abandonner. */
function wireButtonsHtml(): string {
  const wire = currentWire();
  if (!wire) return '';
  const canClose = wire.points.length >= MIN_WIRE_POINTS;
  return `<div class="btns"><button class="btn pri" data-act="wire" data-v="close"${canClose ? '' : ' disabled'}>Fermer le tour</button><button class="btn" data-act="wire" data-v="back">Retirer le dernier point</button><button class="btn" data-act="wire" data-v="drop">Abandonner</button></div>`;
}

/** Une ligne de la liste : la couleur à peindre, le nom, la culture et la suppression du royaume. */
function realmRowHtml(realm: { c: string; col: string; name: string; cul: string }): string {
  const painting = toolOptions.realmCode === realm.c && !toolOptions.realmEraseMode;
  return `<div class="rrow${painting ? ' on' : ''}"><button class="rpick" data-act="rpick" data-v="${realm.c}" style="background:${realm.col}" aria-label="Peindre ce royaume"></button><input class="txt" data-act="rname" data-c="${realm.c}" value="${escapeHtml(realm.name)}" maxlength="50"><select class="txt rsel" data-act="rcul" data-c="${realm.c}">${cultureOptionsHtml(realm.cul)}</select><button class="ib" data-act="rdel" data-v="${realm.c}" title="Supprimer ce royaume"><svg class="i" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button></div>`;
}

/** Ajouter un royaume, et effacer un territoire quand il y en a déjà. */
function realmButtonsHtml(hasRealms: boolean): string {
  const eraseButton = hasRealms
    ? `<button class="btn${toolOptions.realmEraseMode ? ' pri' : ''}" data-act="rerase">Gomme à royaume</button>`
    : '';
  return `<div class="btns"><button class="btn${hasRealms ? '' : ' pri'}" data-act="radd">Nouveau royaume</button>${eraseButton}</div>`;
}

/** Outil « Tracer » : « Rivières » à l'étape 3 d'une carte du monde, « Routes » à l'étape 4 ; sur un plan de ville, selon l'étape. */
export function traceToolOptions(world: boolean): ToolOptionsPanel {
  const html =
    blockHtml(
      '',
      segmentedHtml(
        'tmode',
        [
          ['draw', 'Tracer'],
          ['smooth', 'Lisser'],
        ],
        toolOptions.pathSmoothMode ? 'smooth' : 'draw',
      ),
    ) +
    traceModeHelpHtml() +
    pathTypesHtml(world) +
    (!world && QUAY_PATH_TYPES.includes(toolOptions.cityPathType)
      ? quayKindsHtml('quay-kind', toolOptions.cityPathType, toolOptions.quayKinds[toolOptions.cityPathType])
      : '') +
    (!world && hasStreetKinds(toolOptions.cityPathType)
      ? streetKindsHtml('street-kind', toolOptions.cityPathType, toolOptions.streetKinds[toolOptions.cityPathType])
      : '') +
    (world && currentPathType() === SEA_ROUTE ? crossingKindsHtml('crossing-kind', toolOptions.crossingKind) : '') +
    rangeHtml('pw', 'Épaisseur', 30, 300, 10, Math.round(toolOptions.pathWidth * 100), '%') +
    `<label class="chk"><input type="checkbox" data-act="smartTrace" ${toolOptions.autoConnectPaths !== false ? 'checked' : ''}>Raccords automatiques : affluents, embouchures, carrefours et ponts</label>` +
    (world ? automaticTraceBlockHtml() : '') +
    (world && toolOptions.worldBuildStep === RIVERS_STEP
      ? nextStepHtml('details', 'Rivières terminées : étape 4')
      : '') +
    (!world && toolOptions.cityBuildStep === 'streets'
      ? automaticBlockHtml('cityStreets', automaticCityStreetsHtml()) +
        nextStepHtml('districts', 'Rues terminées : étape 3')
      : '');
  return { title: traceToolTitle(world), html };
}

/** Nom de l'outil Tracer selon la carte et l'étape : il ne trace que les tracés de cette étape. */
export function traceToolTitle(world: boolean): string {
  if (!world) return currentCityStep().traceTitle;
  return toolOptions.worldBuildStep === RIVERS_STEP ? 'Rivières' : 'Routes';
}

/** Types de tracés proposés : seulement ceux de l'étape en cours. */
function pathTypesForCurrentStep(world: boolean): Record<string, { n: string }> {
  if (!world) return Object.fromEntries(currentCityStep().pathTypes.map((type) => [type, CITY_PATH_TYPES[type]]));
  const riversStep = toolOptions.worldBuildStep === RIVERS_STEP;
  return Object.fromEntries(
    Object.entries(WORLD_PATH_TYPES).filter(([type]) => TERRAIN_PATH_TYPES.includes(type) === riversStep),
  );
}

/** Choix du type de tracé, avec son aperçu. */
function pathTypesHtml(world: boolean): string {
  const pathTypes = pathTypesForCurrentStep(world),
    mapKind = appState.currentMap.kind,
    current = currentPathType();
  return blockHtml(
    'Type',
    `<div class="grid">${Object.keys(pathTypes)
      .map((type) =>
        swatchHtml(
          'path',
          type,
          current === type,
          `<img src="${chipPath(mapKind, type, { quayKind: toolOptions.quayKinds[type], streetKind: toolOptions.streetKinds[type], crossingKind: type === SEA_ROUTE ? toolOptions.crossingKind : '' })}" alt="">`,
          pathTypes[type].n,
        ),
      )
      .join('')}</div>`,
  );
}

/** Cadre « Faire automatiquement » de l'outil : les rivières à l'étape 3, les routes à l'étape 4. */
function automaticTraceBlockHtml(): string {
  return toolOptions.worldBuildStep === RIVERS_STEP
    ? automaticBlockHtml('rivers', automaticRiversHtml())
    : automaticBlockHtml('roads', automaticRoadsHtml());
}

/** Réseau de rivières tracé automatiquement. */
function automaticRiversHtml(): string {
  return (
    rangeHtml('rivdens', 'Quantité', 1, 5, 1, toolOptions.riverAmount, '') +
    rangeHtml('rivlen', 'Longueur', 1, 5, 1, toolOptions.riverLength, '') +
    rangeHtml('rivsin', 'Sinuosité', 0, 5, 1, toolOptions.riverWindiness, '') +
    `<label class="chk"><input type="checkbox" data-act="rivmerge" ${toolOptions.mergeCloseRivers !== false ? 'checked' : ''}>Fusionner les rivières trop proches en une plus grosse</label>` +
    `<div class="btns"><button class="btn pri" data-act="rivers">Générer les rivières</button><button class="btn" data-act="clearriv">Effacer les rivières auto</button></div><p class="help" style="margin-top:8px">Plus de quantité : davantage de fleuves et d'affluents qui se rejoignent. Changer un réglage retrace le même réseau ; le bouton en tire un nouveau. Vos rivières tracées à la main sont gardées.</p>`
  );
}

/** Routes et ouvrages posés automatiquement. */
function automaticRoadsHtml(): string {
  return (
    blockHtml(
      'Routes automatiques',
      rangeHtml('roadsin', 'Sinuosité', 0, MAX_ROAD_WINDINESS, 1, toolOptions.roadWindiness, '') +
        `<div class="btns"><button class="btn pri" data-act="autoroads">Relier les lieux habités</button><button class="btn" data-act="clearauto">Effacer les routes auto</button></div><p class="help" style="margin-top:8px">Routes entre les villes, chemins vers les villages et hameaux. Elles contournent la mer et évitent les montagnes ; plus de sinuosité les fait serpenter, sans jamais entrer dans l'eau. Relancer remplace seulement les routes automatiques.</p>`,
    ) +
    blockHtml(
      'Ouvrages automatiques',
      `<div class="btns"><button class="btn" data-act="autopont">Ponts où une route traverse l'eau</button><button class="btn" data-act="autoposte">Postes aux croisements route / frontière</button></div>`,
    )
  );
}

/** Aide et taille du pinceau de l'outil Tracer, selon son mode : tracer ou lisser. */
function traceModeHelpHtml(): string {
  if (toolOptions.pathSmoothMode)
    return (
      `<p class="help"><b>Passez le pinceau</b> sur un tracé pour l'arrondir, ou sur la jonction de deux tracés pour en faire une seule courbe. Chaque passage arrondit un peu plus ; seule la zone sous le pinceau bouge.</p>` +
      rangeHtml('size', 'Taille du pinceau', 1, 8, 1, toolOptions.brushSize, '')
    );
  return `<p class="help">Glissez le doigt sur la carte pour tracer. Pour effacer, prenez la Gomme : le reste du tracé est gardé.</p>`;
}

/** Outil « Annotations MJ » : notes privées sur la carte. */
export function annotationToolOptions(world: boolean): ToolOptionsPanel {
  let h = '',
    title = '';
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
  return { title, html: h };
}

/** Outil « Mesure » : distances et temps de trajet. */
export function measureToolOptions(world: boolean): ToolOptionsPanel {
  let h = '',
    title = '';
  const r = measurePanel();
  title = r.title;
  h += r.html;
  return { title, html: h };
}
