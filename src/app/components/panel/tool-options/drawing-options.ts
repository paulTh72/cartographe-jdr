/**
 * drawing-options
 * Réglages des outils de dessin : royaumes, tracés, annotations et mesure.
 */
import { measurePanel } from '../measure-panel.js';
import { chipPath } from '../chips.js';
import { blockHtml, cultureOptionsHtml, rangeHtml, segmentedHtml, swatchHtml } from '../panel-ui.js';
import { appState } from '../../../core/state.js';
import { escapeHtml } from '../../../core/utils/dom.util.js';
import { ANNOTATION_COLORS, toolOptions } from '../../../models/editor.model.js';
import { CITY_PATH_TYPES, WORLD_PATH_TYPES } from '../../../models/path.model.js';
import { currentPathType } from '../../../services/editing.service.js';
import type { ToolOptionsPanel } from './tool-options.js';

/** Outil « Royaumes » : peindre et nommer les royaumes. */
export function realmToolOptions(world: boolean): ToolOptionsPanel {
  let h = '',
    title = '';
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
  return { title, html: h };
}

/** Outil « Tracer » : routes, rivières, remparts et frontières. */
export function traceToolOptions(world: boolean): ToolOptionsPanel {
  let h = '',
    title = '';
  const k = appState.currentMap.kind;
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
          ['smooth', 'Lisser'],
        ],
        toolOptions.pathSmoothMode ? 'smooth' : toolOptions.pathEraseMode ? 'erase' : 'draw',
      ),
    ) +
    traceModeHelpHtml(world) +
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
  return { title, html: h };
}

/** Aide et taille du pinceau de l'outil Tracer, selon son mode : tracer, gommer ou lisser. */
function traceModeHelpHtml(world: boolean): string {
  if (toolOptions.pathSmoothMode)
    return (
      `<p class="help"><b>Passez le pinceau</b> sur un tracé pour l'arrondir, ou sur la jonction de deux tracés pour en faire une seule courbe. Chaque passage arrondit un peu plus ; seule la zone sous le pinceau bouge.</p>` +
      rangeHtml('size', 'Taille du pinceau', 1, 8, 1, toolOptions.brushSize, '')
    );
  if (toolOptions.pathEraseMode)
    return (
      `<p class="help"><b>Passez le doigt sur ${world ? (toolOptions.worldBuildStep === 'terrain' ? 'une rivière, un canal ou un courant' : 'une route, un chemin ou une frontière') : 'un tracé'}</b> pour l'effacer à cet endroit (le reste du tracé est gardé). Pour supprimer un tracé entier d'un coup : outil Déplacer, touchez-le, puis Supprimer.</p>` +
      rangeHtml('size', 'Taille de la gomme', 1, 8, 1, toolOptions.brushSize, '')
    );
  return `<p class="help">Glissez le doigt sur la carte pour tracer. Pour effacer, choisissez « Gommer des tracés » ci-dessus.</p>`;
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
