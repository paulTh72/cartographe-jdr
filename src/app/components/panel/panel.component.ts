/**
 * panel.component
 * Composant d’interface.
 */
import { nameRanges } from '../../services/labels.service.js';
import { measureAction, measureInput, measurePanel } from './measure-panel.js';
import { ComponentDef } from '../../core/component.js';
import { chipAsset, chipDeco, chipPath, chipTerrain } from './chips.js';
import { blk, cols, culOpts, rng, seg, sw } from './panel-ui.js';
import { setStep, setTool } from '../toolbar/toolbar.component.js';
import { st } from '../../core/state.js';
import { $, esc } from '../../core/utils/dom.util.js';
import { fbm, uid } from '../../core/utils/math.util.js';
import { defOf } from '../../drawing/assets.js';
import { AC } from '../../drawing/city-assets.js';
import { AW } from '../../drawing/world-assets.js';
import { CATC, CATW, SETTLE } from '../../models/asset.model.js';
import { DECO } from '../../models/deco.model.js';
import { ACOL, opt } from '../../models/editor.model.js';
import { PC, PW } from '../../models/path.model.js';
import { DIST, TC, TW, TWG, isW } from '../../models/terrain.model.js';
import { PORT_MODES, ROLES } from '../../drawing/city-roles.js';
import { harborOf } from '../../services/harbor.service.js';
import { copyZone } from '../../services/clipboard.service.js';
import { autoTerrain, curAsset, curPath, distFrom, genShape, majority, op, roughen } from '../../services/editing.service.js';
import { pushUndo, updUndo } from '../../services/history.service.js';
import { openMap } from '../../services/maps.service.js';
import { autoInfra } from '../../services/placement.service.js';
import { addRealm, realmBorders, realmNames, realmOf, realmRename } from '../../services/realm.service.js';
import { cityFor } from '../../services/region.service.js';
import { autoRivers, clearAutoRivers } from '../../services/rivers.service.js';
import { autoRoads } from '../../services/roads.service.js';
import { req } from '../../services/scene.service.js';
import { autoDepths } from '../../services/sea.service.js';
import { touch } from '../../services/storage.service.js';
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

export function panel() {
  if (!st.M) return;
  const k = st.M.kind,
    world = k === 'world';
  let h = '',
    title = '';
  switch (st.tool) {
    case 'main':
      title = 'Déplacer et modifier';
      if (world)
        h += `<div class="btns blk"><button class="btn${opt.regionMode ? ' pri' : ''}" data-act="region">${opt.regionMode ? 'Tracez un cadre autour de la région…' : 'Créer une carte de région détaillée'}</button></div>`;
      h +=
        blk(
          'Sélection',
          seg(
            'multi',
            [
              ['0', 'Un élément'],
              ['1', 'Plusieurs (cadre)'],
            ],
            opt.multi ? 1 : 0,
          ),
        ) +
        (st.CLIP
          ? `<div class="btns blk"><button class="btn${opt.pasting ? ' pri' : ''}" data-act="paste">${opt.pasting ? 'Touchez la carte pour coller…' : 'Coller la zone copiée'}</button></div>`
          : '');
      if (st.sel && st.sel.k === 'multi') {
        h += `<p class="help"><b>${st.sel.list.length} élément${st.sel.list.length > 1 ? 's' : ''}</b> sélectionné${st.sel.list.length > 1 ? 's' : ''}. Glissez l'un d'eux pour tout déplacer${opt.multi ? ' ; avec ce mode, deux doigts (ou clic droit) déplacent la carte' : ''}.</p><div class="btns blk"><button class="btn" data-act="m-big">Plus grand</button><button class="btn" data-act="m-small">Plus petit</button><button class="btn" data-act="m-var">Autre aspect</button></div><div class="btns"><button class="btn pri" data-act="m-copy">Copier la zone (terrain compris)</button><button class="btn" data-act="o-dup">Dupliquer</button><button class="btn dng" data-act="o-del">Supprimer</button></div>`;
      } else if (!opt.multi && st.sel && st.sel.k === 'obj') {
        const o = st.sel.o;
        if (o.t === 'text') {
          h +=
            blk('Texte', `<input class="txt" data-act="o-text" value="${esc(o.text)}" maxlength="80">`) +
            blk(
              'Style',
              seg(
                'o-font',
                [
                  ['titre', 'Titre'],
                  ['plume', 'Plume'],
                ],
                o.font,
              ),
            ) +
            rng('o-size', 'Taille', 8, 90, 1, o.size, '') +
            rng('o-curve', 'Courbure', -100, 100, 5, o.curve || 0, '') +
            rng('o-rot', 'Rotation', -180, 180, 5, Math.round(((o.r || 0) * 180) / Math.PI), '°') +
            blk('Couleur', cols('o-col', o.col));
        } else {
          const d = defOf(o.t),
            lk = o.link && st.maps.find((x) => x.id === o.link);
          h +=
            `<p class="help"><b>${esc(d.n)}</b> sélectionné. <b>Faites-le glisser</b> du doigt pour le déplacer.</p>` +
            (world && SETTLE.includes(o.t)
              ? `<div class="btns blk">` +
                (lk
                  ? `<button class="btn pri" data-act="o-open">Ouvrir le plan de ${esc(lk.name)}</button>`
                  : `<button class="btn pri" data-act="o-mk">Générer le plan de cette ville</button>`) +
                `</div>`
              : '') +
            blk(
              'Nom affiché',
              `<input class="txt" data-act="o-label" value="${esc(o.label)}" placeholder="${world ? 'Ex. Port-Brume' : 'Ex. Auberge du Sanglier'}" maxlength="60">`,
            ) +
            (world && SETTLE.includes(o.t)
              ? blk(
                  'Taille du lieu',
                  seg(
                    'o-type',
                    SETTLE.map((t) => [t, AW[t].n]),
                    o.t,
                  ).replace('class="seg"', 'class="seg wrap"'),
                ) +
                blk('Port', seg('o-port', PORT_MODES, o.port || '')) +
                `<p class="help">${portHelp(o, d)}</p>` +
                blk('Vocation', seg('o-role', ROLES, o.role || '').replace('class="seg"', 'class="seg wrap"'))
              : '') +
            blk(
              'Notes',
              `<textarea class="txt note" data-act="o-note" placeholder="Histoire, habitants, PNJ, secrets, accroches de scénario…" maxlength="4000">${esc(o.note || '')}</textarea>`,
            ) +
            rng('o-rot', 'Rotation', -180, 180, 5, Math.round(((o.r || 0) * 180) / Math.PI), '°') +
            rng('o-sc', 'Taille', 30, 300, 5, Math.round((o.s || 1) * 100), '%') +
            (o.t === 'pont' ? rng('o-span', 'Longueur', 100, 800, 10, Math.round((o.span || 1) * 100), '%') : '');
        }
        h += `<div class="btns">${o.t !== 'text' ? '<button class="btn" data-act="o-reroll">Changer d\'aspect</button>' : ''}<button class="btn" data-act="o-dup">Dupliquer</button><button class="btn" data-act="o-front">Devant</button><button class="btn dng" data-act="o-del">Supprimer</button></div>`;
      } else if (st.sel && st.sel.k === 'path') {
        const T = world ? PW : PC;
        h +=
          `<p class="help"><b>${esc(T[st.sel.p.t] ? T[st.sel.p.t].n : 'Tracé')}</b> sélectionné.</p>` +
          rng('p-w', 'Épaisseur', 30, 300, 10, Math.round((st.sel.p.w || 1) * 100), '%') +
          `<div class="btns">${st.sel.p.t === 'riviere' && world ? '<button class="btn" data-act="p-rev">Inverser le sens (source ↔ embouchure)</button><button class="btn" data-act="p-tap">' + (st.sel.p.taper === false ? "Largeur qui s'évase" : 'Largeur constante') + '</button>' : ''}<button class="btn dng" data-act="p-del">Supprimer le tracé</button></div>`;
      } else
        h +=
          (opt.multi
            ? `<p class="help"><b>Tracez un cadre</b> du doigt autour des éléments à sélectionner. Deux doigts (ou clic droit) pour déplacer la carte. Sur ordinateur, Maj + glisser marche aussi en mode « Un élément ».</p>`
            : '') +
          (world
            ? `<p class="help"><b>Étape ${{ forme: '1 · Forme', terrain: '2 · Terrain', details: '3 · Détails' }[opt.step]}.</b> Changez d'étape avec la barre en haut de la carte.</p>`
            : '') +
          `<p class="help">Glissez pour vous déplacer, pincez ou utilisez la molette pour zoomer.</p><p class="help"><b>Touchez un élément</b> (bâtiment, nom, rivière…) pour le déplacer, le renommer, le tourner ou le supprimer.</p><p class="help">Le bouton <b>Lieux</b> (en haut) liste et retrouve tous vos lieux.</p><p class="help">Raccourcis : 1 à 6 pour les outils, Ctrl+Z pour annuler, Suppr pour effacer la sélection.</p>`;
      break;
    case 'shape':
      title = 'Étape 1 · La forme';
      h +=
        `<p class="help">${opt.shapeMode === 'lasso' ? "Dessinez le contour d'une terre <b>d'un seul trait</b> : elle se remplit quand vous levez le doigt. Faites autant d'îles et de continents que vous voulez." : 'Peignez librement les terres ou la mer, comme au feutre.'}</p>` +
        blk(
          'Outil',
          seg(
            'smode',
            [
              ['lasso', 'Contour (lasso)'],
              ['brush', 'Pinceau'],
            ],
            opt.shapeMode,
          ),
        ) +
        blk(
          'Action',
          seg(
            'sadd',
            [
              ['1', 'Ajouter des terres'],
              ['0', 'Creuser la mer'],
            ],
            opt.shapeAdd ? 1 : 0,
          ),
        ) +
        (opt.shapeMode === 'brush' ? rng('size', 'Pinceau', 1, 8, 1, opt.size, '') : '') +
        blk(
          'Retouches',
          `<div class="btns"><button class="btn" data-act="rough">Côtes plus découpées</button><button class="btn" data-act="smooth">Adoucir les côtes</button></div>`,
        ) +
        blk(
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
          blk(
            '',
            `<div class="btns"><button class="btn" data-act="auto">Remplir automatiquement le relief</button><button class="btn" data-act="shallow">Ajouter des hauts-fonds</button><button class="btn" data-act="depths">Creuser haute mer et abysses</button><button class="btn" data-act="nameranges">Nommer les chaînes de montagnes</button></div>` +
              rng('hills', 'Collines', 1, 5, 1, opt.hills, '') +
              `<p class="help">Peu de collines à gauche, beaucoup à droite. Vaut pour « Remplir automatiquement le relief » et les prochaines cartes générées.</p>`,
          ) +
          blk(
            'Rivières',
            rng('rivdens', 'Quantité', 1, 5, 1, opt.rivDens, '') +
              rng('rivlen', 'Longueur', 1, 5, 1, opt.rivLen, '') +
              rng('rivsin', 'Sinuosité', 0, 5, 1, opt.rivSin, '') +
              `<label class="chk"><input type="checkbox" data-act="rivmerge" ${opt.rivMerge !== false ? 'checked' : ''}>Fusionner les rivières trop proches en une plus grosse</label>` +
              `<div class="btns"><button class="btn" data-act="rivers">Générer les rivières</button><button class="btn" data-act="clearriv">Effacer les rivières auto</button></div><p class="help">Plus de quantité : davantage de fleuves et d'affluents qui se rejoignent. Changer un réglage retrace le même réseau ; le bouton en tire un nouveau.</p>`,
          ) +
          `<label class="chk"><input type="checkbox" data-act="shade" ${st.M.shade !== false ? 'checked' : ''}>Ombrage du relief</label>` +
          blk(
            'Hauteur des montagnes',
            seg(
              'relief',
              [
                ['', 'Selon la chaîne'],
                ['plat', 'Uniforme'],
              ],
              st.M.relief || '',
            ) +
              `<p class="help">Selon la chaîne : petits contreforts au bord, grands sommets au cœur des massifs. Peignez une chaîne large pour avoir de hauts sommets.</p>`,
          );
      if (!world)
        h += blk(
          '',
          seg(
            'layer',
            [
              ['sol', 'Sol'],
              ['quartiers', 'Quartiers'],
            ],
            opt.layer,
          ),
        );
      h += blk(
        '',
        seg(
          'fill',
          [
            ['0', 'Pinceau'],
            ['1', 'Remplir une zone'],
          ],
          opt.fill ? 1 : 0,
        ),
      );
      if (world)
        h += TWG.map(([lab, ks]) =>
          blk(
            lab,
            `<div class="grid">${ks.map((c) => sw('terr', c, opt.terrW === c, `<img src="${chipTerrain('world', c)}" alt="">`, TW[c].n)).join('')}</div>`,
          ),
        ).join('');
      else if (opt.layer === 'sol')
        h += blk(
          'Sol',
          `<div class="grid">${Object.keys(TC)
            .map((c) =>
              sw('terr', c, opt.terrC === c, `<img src="${chipTerrain('city', c)}" alt="">`, TC[c].n),
            )
            .join('')}</div>`,
        );
      else
        h += blk(
          'Quartier',
          `<div class="grid">${Object.keys(DIST)
            .map((c) =>
              sw(
                'dist',
                c,
                opt.dist === c,
                `<span class="dot" style="background:${c === '0' ? 'repeating-linear-gradient(45deg,#3a4a4d 0 6px,#2a383a 6px 12px)' : DIST[c].c}"></span>`,
                DIST[c].n,
              ),
            )
            .join(
              '',
            )}</div><p class="help" style="margin-top:8px">Les quartiers teintent le sol. Ajoutez leur nom avec l'outil Texte.</p>`,
        );
      if (!opt.fill) h += rng('size', 'Pinceau', 1, 8, 1, opt.size, '');
      if (world)
        h += `<label class="chk"><input type="checkbox" data-act="landOnly" ${opt.landOnly ? 'checked' : ''}>Ne peindre que sur les terres (protège la côte)</label><p class="help">Les rivières se tracent avec l'outil Tracer.</p><div class="btns"><button class="btn pri" data-act="next" data-v="details">Terrain terminé : étape 3</button></div>`;
      break;
    case 'realm': {
      title = 'Royaumes';
      const RS = st.M.realms || [];
      h +=
        `<p class="help">Peignez les territoires de chaque royaume sur les terres. Chaque royaume a sa culture, qui donne le style des noms de ses lieux.</p>` +
        blk(
          'Royaumes',
          RS.map(
            (r) =>
              `<div class="rrow${opt.realmC === r.c && !opt.realmErase ? ' on' : ''}"><button class="rpick" data-act="rpick" data-v="${r.c}" style="background:${r.col}" aria-label="Peindre ce royaume"></button><input class="txt" data-act="rname" data-c="${r.c}" value="${esc(r.name)}" maxlength="50"><select class="txt rsel" data-act="rcul" data-c="${r.c}">${culOpts(r.cul)}</select><button class="ib" data-act="rdel" data-v="${r.c}" title="Supprimer ce royaume"><svg class="i" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button></div>`,
          ).join('') +
            `<div class="btns"><button class="btn${RS.length ? '' : ' pri'}" data-act="radd">Nouveau royaume</button>${RS.length ? `<button class="btn${opt.realmErase ? ' pri' : ''}" data-act="rerase">Gomme à royaume</button>` : ''}</div>`,
        ) +
        (RS.length
          ? blk(
              '',
              seg(
                'fill',
                [
                  ['0', 'Pinceau'],
                  ['1', 'Remplir une zone'],
                ],
                opt.fill ? 1 : 0,
              ),
            ) +
            (!opt.fill ? rng('size', 'Pinceau', 1, 8, 1, opt.size, '') : '') +
            blk(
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
        blk(
          'Type',
          seg(
            'annt',
            [
              ['arrow', 'Flèche'],
              ['zone', 'Zone'],
              ['circle', 'Cercle'],
              ['note', 'Note'],
            ],
            opt.annT,
          ),
        ) +
        blk(
          'Couleur',
          `<div class="cols">${ACOL.map((c2) => `<button data-act="ancol" data-v="${c2}" class="${c2 === opt.annCol ? 'on' : ''}" style="background:${c2}" aria-label="Couleur"></button>`).join('')}</div>`,
        ) +
        (opt.annT === 'note'
          ? blk(
              'Texte de la note',
              `<input class="txt" data-act="anntext" value="${esc(opt.annText)}" maxlength="140" placeholder="Embuscade de gobelins ici">`,
            )
          : '') +
        `<p class="help">${{ arrow: 'Tracez la flèche du doigt.', zone: 'Entourez la zone du doigt : elle sera hachurée.', circle: 'Glissez depuis le centre pour tracer le cercle.', note: 'Touchez la carte pour coller la note.' }[opt.annT]} La gomme efface aussi les annotations.</p><div class="btns"><button class="btn dng" data-act="annclear">Effacer toutes les annotations</button></div>`;
      break;
    case 'deco':
      title = 'Détails peints';
      h +=
        `<p class="help">Passez le doigt pour semer de petits détails, sans changer le terrain.</p>` +
        blk(
          '',
          seg(
            'derase',
            [
              ['0', 'Ajouter'],
              ['1', 'Effacer'],
            ],
            opt.decoErase ? 1 : 0,
          ),
        ) +
        (opt.decoErase
          ? ''
          : blk(
              'Détail',
              `<div class="grid">${Object.keys(DECO)
                .map((t) => sw('decot', t, opt.decoT === t, `<img src="${chipDeco(t)}" alt="">`, DECO[t].n))
                .join('')}</div>`,
            ) +
            rng('ddens', 'Densité', 1, 8, 1, opt.decoDens, '') +
            rng('dsc', 'Taille', 50, 250, 10, Math.round(opt.decoSc * 100), '%')) +
        rng('size', 'Pinceau', 1, 8, 1, opt.size, '');
      break;
    case 'trace': {
      title = 'Tracer';
      const T = world ? PW : PC,
        cur = curPath();
      h +=
        blk(
          '',
          seg(
            'tmode',
            [
              ['draw', 'Tracer'],
              ['erase', 'Gommer des tracés'],
            ],
            opt.traceErase ? 'erase' : 'draw',
          ),
        ) +
        (opt.traceErase
          ? `<p class="help"><b>Passez le doigt sur ${world ? (opt.step === 'terrain' ? 'une rivière, un canal ou un courant' : 'une route, un chemin ou une frontière') : 'un tracé'}</b> pour l'effacer à cet endroit (le reste du tracé est gardé). Pour supprimer un tracé entier d'un coup : outil Déplacer, touchez-le, puis Supprimer.</p>` +
            rng('size', 'Taille de la gomme', 1, 8, 1, opt.size, '')
          : `<p class="help">Glissez le doigt sur la carte pour tracer. Pour effacer, choisissez « Gommer des tracés » ci-dessus.</p>`) +
        `<label class="chk"><input type="checkbox" data-act="smartTrace" ${opt.smartTrace !== false ? 'checked' : ''}>Raccords automatiques : affluents, embouchures, carrefours et ponts</label>` +
        (world
          ? blk(
              'Routes automatiques',
              `<div class="btns"><button class="btn pri" data-act="autoroads">Relier les lieux habités</button><button class="btn" data-act="clearauto">Effacer les routes auto</button></div><p class="help" style="margin-top:8px">Routes entre les villes, chemins vers les villages et hameaux. Elles contournent la mer et évitent les montagnes. Relancer remplace seulement les routes automatiques.</p>`,
            )
          : '') +
        (world
          ? blk(
              'Ouvrages automatiques',
              `<div class="btns"><button class="btn" data-act="autopont">Ponts où une route traverse l'eau</button><button class="btn" data-act="autoposte">Postes aux croisements route / frontière</button></div>`,
            )
          : '') +
        blk(
          'Type',
          `<div class="grid">${Object.keys(T)
            .map((t) => sw('path', t, cur === t, `<img src="${chipPath(k, t)}" alt="">`, T[t].n))
            .join('')}</div>`,
        ) +
        rng('pw', 'Épaisseur', 30, 300, 10, Math.round(opt.pw * 100), '%');
      break;
    }
    case 'place': {
      title = 'Placer des éléments';
      const A = world ? AW : AC,
        cur = curAsset();
      h +=
        `<p class="help">Choisissez un élément puis touchez un endroit libre de la carte.${world ? ' Les lieux reçoivent un nom au hasard, que vous pouvez changer.' : ''} <b>Pour déplacer une icône, faites-la glisser.</b></p><div class="btns blk"><button class="btn" data-act="edit-last">Modifier le dernier posé (nom, notes…)</button></div>` +
        (world ? CATW : CATC)
          .map(([lab, ks]) =>
            blk(
              lab,
              `<div class="grid">${ks.map((t) => sw('asset', t, cur === t, `<img src="${chipAsset(t)}" alt="">`, A[t].n)).join('')}</div>`,
            ),
          )
          .join('') +
        (world
          ? blk(
              'Style des noms',
              `<select class="txt" data-act="cul"><option value="auto" ${opt.cul === 'auto' ? 'selected' : ''}>Selon le royaume du lieu</option>${culOpts(opt.cul)}</select>`,
            )
          : '') +
        blk(
          world ? 'Nom (sinon au hasard)' : 'Nom (facultatif)',
          `<input class="txt" data-act="label" value="${esc(opt.label)}" placeholder="${world ? 'Ex. Port-Brume' : 'Ex. Forge Durand'}" maxlength="60">`,
        ) +
        rng('rot', 'Rotation', -180, 180, 5, opt.rot, '°') +
        rng('sc', 'Taille', 30, 300, 5, Math.round(opt.sc * 100), '%') +
        (world
          ? ''
          : `<label class="chk"><input type="checkbox" data-act="jit" ${opt.jit ? 'checked' : ''}>Légère variation d'angle (aspect naturel)</label>` +
            blk(
              'Remplir une zone',
              seg(
                'fillk',
                [
                  ['maisons', 'Maisons'],
                  ['riche', 'Quartier riche'],
                  ['ferme', 'Fermes'],
                  ['bois', 'Bois'],
                ],
                opt.fillKind,
              ) +
                `<div class="btns" style="margin-top:8px"><button class="btn${opt.fillMode ? ' pri' : ''}" data-act="fillz">${opt.fillMode ? 'Entourez la zone du doigt…' : 'Entourer une zone à remplir'}</button></div><p class="help" style="margin-top:6px">Les bâtiments s'alignent sur les rues et évitent ce qui existe déjà.</p>`,
            )) +
        (world
          ? blk(
              'Routes automatiques',
              `<div class="btns"><button class="btn pri" data-act="autoroads">Relier les lieux habités</button><button class="btn" data-act="clearauto">Effacer les routes auto</button></div><p class="help" style="margin-top:8px">Routes entre les villes, chemins vers les villages et hameaux. Elles contournent la mer et évitent les montagnes. Relancer remplace seulement les routes automatiques.</p>`,
            )
          : '') +
        (world
          ? blk(
              'Ouvrages automatiques',
              `<div class="btns"><button class="btn" data-act="autopont">Ponts où une route traverse l'eau</button><button class="btn" data-act="autoposte">Postes aux croisements route / frontière</button></div>`,
            )
          : '');
      break;
    }
    case 'text':
      title = 'Texte';
      h +=
        blk('Texte à poser', `<input class="txt" data-act="txt" value="${esc(opt.txt)}" maxlength="80">`) +
        blk(
          'Style',
          seg(
            'tfont',
            [
              ['titre', 'Titre'],
              ['plume', 'Plume'],
            ],
            opt.tfont,
          ),
        ) +
        rng('tsize', 'Taille', 8, 90, 1, opt.tsize, '') +
        rng('tcurve', 'Courbure', -100, 100, 5, opt.tcurve || 0, '') +
        blk('Couleur', cols('tcol', opt.tcol)) +
        `<p class="help">Touchez la carte pour poser le texte : noms de royaumes, de mers, de quartiers…</p>`;
      break;
    case 'erase':
      title = 'Gomme';
      h +=
        (world
          ? opt.step === 'terrain'
            ? `<p class="help"><b>Étape Terrain : la gomme efface les rivières, canaux, courants marins et détails de terrain</b> (rochers, roseaux…). Les lieux, routes et textes ne sont pas touchés. Pour changer un terrain (forêt, montagne…), repeignez par-dessus.</p>`
            : `<p class="help"><b>Étape Détails : la gomme efface les lieux, textes, routes, chemins, frontières et notes MJ.</b> Les rivières et le terrain ne sont pas touchés : passez à l'étape Terrain pour les gommer.</p>`
          : `<p class="help">Passez le doigt sur ce que vous voulez effacer.</p>` +
            blk(
              'La gomme efface',
              seg(
                'emode',
                [
                  ['objs', 'Bâtiments et textes'],
                  ['paths', 'Rues, rivières, remparts'],
                  ['all', 'Tout'],
                ],
                opt.eraseMode || 'objs',
              ).replace('class="seg"', 'class="seg wrap"'),
            )) +
        `<p class="help">Un tracé n'est effacé que sous le doigt : le reste est gardé.</p>` +
        rng('size', 'Taille', 1, 8, 1, opt.size, '') +
        `<p class="help">Astuce : le bouton Lieux (en haut) permet aussi de supprimer un lieu ou toute une catégorie d'un coup.</p>`;
      break;
  }
  $('#pTitle').textContent = title;
  $('#opts').innerHTML = h;
}

export function editSel(fn) {
  if (!st.sel) return;
  if (!st.sel.pushed) {
    pushUndo();
    st.sel.pushed = true;
  }
  fn(st.sel.k === 'obj' ? st.sel.o : st.sel.p);
  touch();
  req();
}

export function dupSel() {
  if (st.sel && st.sel.k === 'multi') {
    pushUndo();
    const nl = st.sel.list.map((o) => ({ ...o, id: uid(), x: o.x + 20, y: o.y + 20, link: '' }));
    st.M.objs.push(...nl);
    const [a, b, c2, d2] = st.sel.rect;
    st.sel = { k: 'multi', list: nl, rect: [a + 20, b + 20, c2 + 20, d2 + 20] };
    st.sbShown = null;
    touch();
    panel();
    req();
    return;
  }
  if (!st.sel || st.sel.k !== 'obj') return;
  pushUndo();
  const o = { ...st.sel.o, id: uid(), x: st.sel.o.x + 14, y: st.sel.o.y + 14, link: '' };
  st.M.objs.push(o);
  st.sel = { k: 'obj', o };
  touch();
  panel();
  req();
}

export function delSel() {
  if (!st.sel) return;
  pushUndo();
  if (st.sel.k === 'multi') {
    const L = st.sel.list;
    st.M.objs = st.M.objs.filter((o) => !L.includes(o));
  } else if (st.sel.k === 'obj') st.M.objs = st.M.objs.filter((o) => o !== st.sel.o);
  else st.M.paths = st.M.paths.filter((p) => p !== st.sel.p);
  st.sel = null;
  touch();
  panel();
  req();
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
    st.opts = $('#opts');
    st.opts.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-act]');
      if (!b) return;
      const a = b.dataset.act,
        v = b.dataset.v;
      if (a.startsWith('ms-') && measureAction(a, v)) {
        panel();
        req();
        return;
      }
      switch (a) {
        case 'layer':
          opt.layer = v;
          break;
        case 'nameranges': {
          pushUndo();
          const n = nameRanges();
          if (n) {
            touch();
            toast(n + ' chaîne' + (n > 1 ? 's' : '') + ' de montagnes nommée' + (n > 1 ? 's' : '') + ' (renommez-les d’un toucher)');
          } else {
            st.undoS.pop();
            toast('Aucune chaîne assez grande : peignez des montagnes plus larges');
          }
          break;
        }
        case 'relief':
          pushUndo();
          st.M.relief = v === 'plat' ? 'plat' : '';
          renderRegion(0, 0, st.M.w - 1, st.M.h - 1);
          touch();
          break;
        case 'fill':
          opt.fill = v === '1';
          break;
        case 'terr':
          st.M.kind === 'world' ? (opt.terrW = v) : (opt.terrC = v);
          break;
        case 'dist':
          opt.dist = v;
          break;
        case 'path':
          st.M.kind === 'world' ? (opt.pathW = v) : (opt.pathC = v);
          break;
        case 'asset':
          st.M.kind === 'world' ? (opt.assetW = v) : (opt.assetC = v);
          break;
        case 'tfont':
          opt.tfont = v;
          break;
        case 'tcol':
          opt.tcol = v;
          break;
        case 'o-font':
          editSel((o) => (o.font = v));
          break;
        case 'o-col':
          editSel((o) => (o.col = v));
          break;
        case 'o-dup':
          dupSel();
          return;
        case 'o-front': {
          pushUndo();
          st.M.objs = st.M.objs.filter((o) => o !== st.sel.o);
          st.M.objs.push(st.sel.o);
          touch();
          req();
          break;
        }
        case 'o-del':
        case 'p-del':
          delSel();
          return;
        case 'fillk':
          opt.fillKind = v;
          break;
        case 'fillz':
          opt.fillMode = !opt.fillMode;
          if (opt.fillMode) toast('Entourez la zone à remplir');
          break;
        case 'region':
          opt.regionMode = !opt.regionMode;
          if (opt.regionMode) {
            st.sel = null;
            toast('Tracez un cadre autour de la région à détailler');
          }
          break;
        case 'autopont':
          st.sel = null;
          op(() => autoInfra('pont'), null);
          break;
        case 'autoposte':
          st.sel = null;
          op(() => autoInfra('poste'), null);
          break;
        case 'rpick':
          opt.realmC = v;
          opt.realmErase = false;
          break;
        case 'radd':
          pushUndo();
          if (addRealm()) {
            touch();
          } else {
            st.undoS.pop();
            updUndo();
          }
          break;
        case 'rerase':
          opt.realmErase = !opt.realmErase;
          break;
        case 'rdel': {
          pushUndo();
          st.M.realms = st.M.realms.filter((r) => r.c !== v);
          if (st.M.realm) for (let i = 0; i < st.M.realm.length; i++) if (st.M.realm[i] === v) st.M.realm[i] = '0';
          st.M.objs = st.M.objs.filter((o) => !(o.auto === 'realm' && o.text && 0));
          if (opt.realmC === v) opt.realmC = st.M.realms[0] ? st.M.realms[0].c : '';
          renderRegion(0, 0, st.M.w - 1, st.M.h - 1);
          touch();
          break;
        }
        case 'rborders':
          st.sel = null;
          op(realmBorders, null);
          break;
        case 'rnames':
          op(realmNames, null);
          break;
        case 'rrename':
          op(realmRename, null);
          break;
        case 'annt':
          opt.annT = v;
          break;
        case 'ancol':
          opt.annCol = v;
          break;
        case 'annclear':
          if (st.M.notes && st.M.notes.length) {
            pushUndo();
            st.M.notes = [];
            touch();
            req();
            toast('Annotations effacées (Annuler pour revenir)');
          }
          break;
        case 'multi':
          opt.multi = v === '1';
          st.sel = null;
          break;
        case 'paste':
          opt.pasting = !opt.pasting;
          if (opt.pasting) toast("Touchez la carte à l'endroit où coller");
          break;
        case 'm-copy':
          copyZone();
          return;
        case 'm-big':
        case 'm-small':
          if (st.sel && st.sel.k === 'multi') {
            pushUndo();
            const f2 = a === 'm-big' ? 1.15 : 1 / 1.15;
            for (const o of st.sel.list) {
              if (o.t === 'text') o.size = Math.round(o.size * f2);
              else o.s = Math.round((o.s || 1) * f2 * 100) / 100;
            }
            touch();
            req();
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
        case 'autoroads':
          st.sel = null;
          op(autoRoads, null);
          break;
        case 'clearauto':
          st.sel = null;
          op(() => {
            const n = st.M.paths.length;
            st.M.paths = st.M.paths.filter((p) => p.auto !== true);
            return st.M.paths.length < n;
          }, 'Routes automatiques effacées');
          break;
        case 'o-mk':
          cityFor(st.sel.o);
          return;
        case 'o-open': {
          const c = st.maps.find((x) => x.id === st.sel.o.link);
          if (c) openMap(c);
          return;
        }
        case 'edit-last':
          if (st.lastPlaced && st.M.objs.includes(st.lastPlaced)) {
            const o = st.lastPlaced;
            setTool('main');
            st.sel = { k: 'obj', o };
            panel();
            req();
            const li = st.opts.querySelector('[data-act=o-label]');
            if (li) li.focus();
          } else toast("Posez d'abord un élément sur la carte");
          return;
        case 'emode':
          opt.eraseMode = v;
          break;
        case 'tmode':
          opt.traceErase = v === 'erase';
          break;
        case 'eall':
          opt.eraseAll = v === '1';
          break;
        case 'smode':
          opt.shapeMode = v;
          break;
        case 'sadd':
          opt.shapeAdd = v === '1';
          break;
        case 'rough':
          op(roughen, 'Côtes redécoupées');
          break;
        case 'smooth':
          op(() => majority(true), 'Côtes adoucies');
          break;
        case 'gshape':
          op(genShape, 'Nouvelle forme : retouchez-la');
          break;
        case 'clear':
          op(() => {
            st.M.cells.fill('o');
            return true;
          }, 'Tout est en mer. Annuler pour revenir.');
          break;
        case 'derase':
          opt.decoErase = v === '1';
          break;
        case 'decot':
          opt.decoT = v;
          break;
        case 'rivers':
          st.sel = null;
          op(() => autoRivers(false), null);
          break;
        case 'clearriv':
          st.sel = null;
          op(() => clearAutoRivers(), "Rivières automatiques effacées");
          break;
        case 'shallow':
          op(() => {
            const dl = distFrom((c2) => !isW(c2)),
              f = 16 / st.CS,
              W = st.M.w,
              C = st.M.cells,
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
                w = (base + fbm(x / (6 * f), y / (6 * f), sd) * 3) * f,
                // bancs de sable isolés un peu plus au large
                bank = dl[i] <= 7 * f && fbm(x / (3 * f), y / (3 * f), sd + 41) > shoals;
              if (dl[i] <= w || bank) {
                C[i] = 'e';
                ch = true;
              }
            }
            return ch;
          }, 'Hauts-fonds tirés au hasard le long des côtes');
          break;
        case 'depths':
          op(() => autoDepths(st.M.cells, st.M.w, st.M.h, st.CS), 'Profondeurs tirées : océan, haute mer, abysses');
          break;
        case 'auto':
          op(autoTerrain, 'Relief généré : repeignez ce qui ne vous plaît pas');
          break;
        case 'next':
          setStep(v);
          return;
      }
      panel();
      req();
    });
    st.opts.addEventListener('change', (e) => {
      if (e.target.tagName === 'SELECT') e.target.dispatchEvent(new Event('input', { bubbles: true }));
    });
    st.opts.addEventListener('input', (e) => {
      const t = e.target,
        a = t.dataset.act;
      if (!a) return;
      const v = t.type === 'checkbox' ? t.checked : t.value,
        n = +v;
      if (measureInput(a, v)) {
        req();
        return;
      }
      const out = t.parentElement.querySelector('output');
      switch (a) {
        case 'size':
          opt.size = n;
          break;
        case 'pw':
          opt.pw = n / 100;
          break;
        case 'rot':
          opt.rot = n;
          break;
        case 'sc':
          opt.sc = n / 100;
          break;
        case 'jit':
          opt.jit = v;
          break;
        case 'cul':
          opt.cul = v;
          break;
        case 'anntext':
          opt.annText = v;
          break;
        case 'rname': {
          const r = realmOf(t.dataset.c);
          if (r) {
            r.name = String(v).slice(0, 50);
            touch();
          }
          break;
        }
        case 'rcul': {
          const r = realmOf(t.dataset.c);
          if (r) {
            r.cul = v;
            touch();
          }
          break;
        }
        case 'hills':
          opt.hills = n;
          break;
        case 'ddens':
          opt.decoDens = n;
          break;
        case 'rivdens':
        case 'rivlen':
        case 'rivsin':
        case 'rivmerge':
          if (a === 'rivdens') opt.rivDens = n;
          else if (a === 'rivlen') opt.rivLen = n;
          else if (a === 'rivmerge') opt.rivMerge = !!v;
          else opt.rivSin = n;
          // retrace le même réseau (même graine) si des rivières automatiques existent déjà
          if (st.M.paths.some((p) => p.auto === 'river')) {
            clearTimeout(rivTimer);
            rivTimer = setTimeout(() => op(() => autoRivers(true, true), null), 180);
          }
          break;
        case 'dsc':
          opt.decoSc = n / 100;
          break;
        case 'shade':
          pushUndo();
          st.M.shade = !!v;
          renderRegion(0, 0, st.M.w - 1, st.M.h - 1);
          touch();
          break;
        case 'smartTrace':
          opt.smartTrace = !!v;
          break;
        case 'landOnly':
          opt.landOnly = v;
          break;
        case 'label':
          opt.label = v;
          break;
        case 'txt':
          opt.txt = v;
          break;
        case 'tsize':
          opt.tsize = n;
          break;
        case 'tcurve':
          opt.tcurve = n;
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
      req();
    });
    $('#pCol').onclick = () => $('#panel').classList.toggle('min');
  },
};
