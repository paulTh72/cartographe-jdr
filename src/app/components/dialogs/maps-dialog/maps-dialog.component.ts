/**
 * maps-dialog.component
 * Composant d’interface.
 */
import { ComponentDef } from '../../../core/component.js';
import { appState } from '../../../core/state.js';
import { $, escapeHtml } from '../../../core/utils/dom.util.js';
import { toolOptions } from '../../../models/editor.model.js';
import { DEFAULT_MOUNTAIN_AMOUNT, MOUNTAIN_AMOUNT_CHOICES } from '../../../models/mountain-amount.model.js';
import { type MapData, newMap } from '../../../models/map.model.js';
import { genCity } from '../../../services/generators/city-generator.service.js';
import { generateRealms } from '../../../services/generators/realm-generator.service.js';
import { withTemporaryMap } from '../../../services/rivers.service.js';
import { POPULATION_CHOICES } from '../../../services/generators/city/city-population.js';
import { CITY_FABRIC_CHOICES } from '../../../models/city-block.model.js';
import { CITY_TERRAIN_CHOICES } from '../../../models/city-relief.model.js';
import { CITY_SHAPE_CHOICES } from '../../../services/generators/city/city-layouts.js';
import { genWorld } from '../../../services/generators/world-generator.service.js';
import { WORLD_LANDFORM_CHOICES } from '../../../services/generators/world/world-landforms.js';
import { readMapFile } from '../../../services/map-import.service.js';
import { setPresent } from '../../header/header.component.js';
import { openMap } from '../../../services/maps.service.js';
import { isSampleCityOffered } from '../../../services/sample-maps.service.js';
import { saveLocal } from '../../../services/storage.service.js';
import { toast } from '../../../shared/toast.service.js';
import { onMapListClick } from './map-list-actions.js';

/** Ligne de la ville d'exemple pas encore créée : on peut seulement l'ouvrir, ce qui la crée, ou l'enlever. */
const SAMPLE_CITY_ROW = `<div class="mi" data-sample-city><button class="mo" data-act="open"><b>Exemple : une ville</b><small>Plan de ville · générée quand vous l'ouvrez</small></button><button class="ib" data-act="del" title="Enlever de la liste"><svg class="i" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button></div>`;

/** Refait la liste de « Mes cartes », la plus récente en haut. */
export function renderMapList() {
  if (!appState.currentMap) return;
  const L = [...appState.savedMaps].sort((a, b) => b.updated - a.updated);
  const mapRows = L.map(
    (m) =>
      `<div class="mi${m === appState.currentMap ? ' cur' : ''}" data-id="${escapeHtml(m.id)}"><button class="mo" data-act="open"><b>${escapeHtml(m.name)}</b><small>${m.kind === 'world' ? 'Carte du monde' : 'Plan de ville'} · ${m.w}×${m.h}${m.sample ? ' · exemple généré' : ''} · ${new Date(m.updated).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</small></button><button class="ib" data-act="ren" title="Renommer"><svg class="i" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/></svg></button><button class="ib" data-act="dup" title="Dupliquer"><svg class="i" viewBox="0 0 24 24"><path d="M8 8h12v12H8zM4 16V4h12"/></svg></button><button class="ib" data-act="del" title="Supprimer"><svg class="i" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button></div>`,
  ).join('');
  $('#mapList').innerHTML = mapRows + (isSampleCityOffered() ? SAMPLE_CITY_ROW : '');
}

/**
 * Nombres de royaumes proposés pour un monde généré. Avec zéro, aucun nom de royaume n'est écrit ;
 * avec un seul, le monde entier est un royaume sans frontière.
 */
const WORLD_REALM_CHOICES = [0, 1, 3, 5, 7];

/** Texte du bouton qui propose `count` royaumes. */
function realmChoiceLabel(count: number): string {
  if (count === 0) return 'Aucun royaume';
  return count === 1 ? '1 royaume' : `${count} royaumes`;
}

function segPick(id) {
  const el = $(id);
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    el.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
  });
  return () => el.querySelector('.on').dataset.v;
}

/** Composant MapsDialogComponent : template + styles + initialisation des interactions. */
export const MapsDialogComponent: ComponentDef = {
  selector: 'app-maps-dialog',
  template: `
<div class="ov" id="dMaps" hidden>
  <div class="dlg" role="dialog" aria-label="Mes cartes">
    <div class="dh"><h2>Mes cartes</h2><button class="ib" data-close title="Fermer"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div id="mapList"></div>
    <h3>Nouvelle carte</h3>
    <div class="stack">
      <div class="seg" id="nKind"><button data-v="world" class="on">Carte du monde</button><button data-v="city">Plan de ville</button></div>
      <div class="seg" id="nSize"><button data-v="0">Petite</button><button data-v="1" class="on">Moyenne</button><button data-v="2">Grande</button></div>
      <div class="seg wrap" id="nShape" hidden>${CITY_SHAPE_CHOICES.map(([value, label, hint]) => `<button data-v="${value}" title="${hint}"${value === 'hasard' ? ' class="on"' : ''}>${label}</button>`).join('')}</div>
      <div class="seg wrap" id="nWater" hidden><button data-v="hasard" class="on">Eau au hasard</button><button data-v="riviere">Rivière</button><button data-v="mer">Bord de mer</button><button data-v="lac">Grand lac</button><button data-v="aucune">Sans eau</button></div>
      <div class="seg wrap" id="nPopulation" hidden>${POPULATION_CHOICES.map(([value, label]) => `<button data-v="${value}"${value === 'normale' ? ' class="on"' : ''}>${label}</button>`).join('')}</div>
      <div class="seg wrap" id="nFabric" hidden><button data-v="hasard" title="Un des bâtis ci-contre" class="on">Bâti au hasard</button>${CITY_FABRIC_CHOICES.map(([value, label, hint]) => `<button data-v="${value}" title="${hint}">${label}</button>`).join('')}</div>
      <div class="seg wrap" id="nTerrain" hidden>${CITY_TERRAIN_CHOICES.map(([value, label]) => `<button data-v="${value}"${value === 'hasard' ? ' class="on"' : ''}>${label}</button>`).join('')}</div>
      <div class="seg" id="nGen"><button data-v="0" class="on">Vierge, je dessine</button><button data-v="1">Générée au hasard</button></div>
      <div class="seg" id="nLandform" hidden>${WORLD_LANDFORM_CHOICES.map(([value, label, hint], index) => `<button data-v="${value}" title="${hint}"${index === 0 ? ' class="on"' : ''}>${label}</button>`).join('')}</div>
      <div class="seg wrap" id="nMountains" hidden>${MOUNTAIN_AMOUNT_CHOICES.map(([amount, label, hint]) => `<button data-v="${amount}" title="${hint}"${amount === DEFAULT_MOUNTAIN_AMOUNT ? ' class="on"' : ''}>${label}</button>`).join('')}</div>
      <div class="seg" id="nRealms" hidden>${WORLD_REALM_CHOICES.map((count) => `<button data-v="${count}"${count === 1 ? ' class="on"' : ''}>${realmChoiceLabel(count)}</button>`).join('')}</div>
      <input class="txt" id="nName" placeholder="Nom de la carte (facultatif)" maxlength="80">
      <button class="btn pri" id="nCreate" style="justify-content:center">Créer la carte</button>
      <button class="btn" id="impBtn" style="justify-content:center">Importer un fichier .json</button>
      <input type="file" id="impFile" hidden>
    </div>
    <p class="note">Vos cartes sont enregistrées dans ce navigateur. Exportez-les toutes (menu Fichier) pour les garder en lieu sûr.</p>
  </div>
</div>
`,
  styles: `
.ov{position:fixed;inset:0;background:rgba(4,12,13,.62);display:grid;place-items:center;z-index:30;padding:14px}
.dlg{background:#132b2f;border:1px solid var(--line);border-radius:16px;width:min(580px,100%);max-height:90dvh;overflow:auto;padding:18px 18px 20px;box-shadow:0 24px 60px rgba(0,0,0,.5)}
.dh{display:flex;align-items:center;gap:8px;margin-bottom:12px}
.dh h2{font:600 21px Cinzel,serif;margin:0;flex:1}
.dlg h3{font:600 15px Cinzel,serif;margin:20px 0 10px;letter-spacing:.03em;color:#d9e8e1}
.mi{display:flex;align-items:center;gap:4px;border-radius:12px;padding:3px;background:var(--chip);margin-bottom:6px}
.mi.cur{outline:2px solid var(--acc)}
.mo{flex:1;text-align:left;background:none;border:0;padding:8px 10px;min-height:48px;display:flex;flex-direction:column;justify-content:center}
.mo b{font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mo small{color:var(--mut);font-size:13px}
.mi .ib.warn{width:auto;padding:0 10px;color:var(--red);font-weight:700;font-size:14px}
.stack{display:grid;gap:10px}
.note{color:var(--mut);font-size:13px;margin:14px 0 0}
.menu{display:grid;gap:8px}
.menu .btn{justify-content:flex-start;min-height:50px}
.seg.wrap{flex-wrap:wrap}.seg.wrap button{flex:1 1 30%;font-size:14px}
#nMountains button{flex-basis:45%}
@media (max-width:480px){#nRealms{flex-wrap:wrap}#nRealms button{flex:1 1 30%}}
textarea.txt.note{min-height:110px;resize:vertical;line-height:1.4}
.pgrp{font:600 14px Cinzel,serif;color:var(--mut);margin:14px 0 6px}
.pl{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:var(--chip);border:0;border-radius:11px;padding:6px 10px 6px 6px;margin-bottom:6px;min-height:52px}
.pl:hover{background:var(--chip2)}.pl img,.pl .tg{width:48px;height:38px;border-radius:7px;flex:none}.pl .tg{display:grid;place-items:center;background:#e2d9bc;color:#2b231e;font:700 17px Cinzel,serif}
.pl span{display:flex;flex-direction:column;min-width:0}.pl b{font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pl small{color:var(--mut);font-size:13px}
#imgOut{width:100%;border-radius:8px;display:block;margin-top:8px}
#jsonOut{width:100%;height:180px;font:13px ui-monospace,monospace;background:#0a1719;color:var(--ink);border:1px solid var(--line);border-radius:9px;padding:8px}
`,
  init(): void {
    $('#mapList').addEventListener('click', onMapListClick);
    appState.newMapKind = segPick('#nKind');
    appState.newMapSize = segPick('#nSize');
    appState.newMapGenerate = segPick('#nGen');
    appState.newCityShape = segPick('#nShape');
    appState.newCityWater = segPick('#nWater');
    appState.newCityPopulation = segPick('#nPopulation');
    appState.newCityFabric = segPick('#nFabric');
    appState.newCityTerrain = segPick('#nTerrain');
    appState.newWorldRealmCount = segPick('#nRealms');
    appState.newWorldLandform = segPick('#nLandform');
    appState.newWorldMountainAmount = segPick('#nMountains');
    const shapeVis = () => {
      $('#nLandform').hidden =
        $('#nMountains').hidden =
        $('#nRealms').hidden =
          appState.newMapKind() !== 'world' || appState.newMapGenerate() !== '1';
      $('#nShape').hidden =
        $('#nWater').hidden =
        $('#nPopulation').hidden =
        $('#nFabric').hidden =
        $('#nTerrain').hidden =
          appState.newMapKind() !== 'city' || appState.newMapGenerate() !== '1';
    };
    $('#nKind').addEventListener('click', shapeVis);
    $('#nGen').addEventListener('click', shapeVis);
    $('#mapBtn').onclick = () => {
      renderMapList();
      $('#dMaps').hidden = false;
    };
    document.querySelectorAll('.ov').forEach((o) =>
      o.addEventListener('click', (e) => {
        if (e.target === o || (e.target as any).closest('[data-close]')) (o as any).hidden = true;
      }),
    );
    $('#nCreate').onclick = () => {
      const kind = appState.newMapKind() as MapData['kind'],
        sz = +appState.newMapSize(),
        gen = appState.newMapGenerate() === '1';
      const D =
        kind === 'world'
          ? [
              [128, 88],
              [192, 128],
              [256, 176],
            ]
          : [
              [48, 36],
              [72, 54],
              [96, 72],
            ];
      const [W, H] = D[sz];
      const realmCount = +appState.newWorldRealmCount();
      // le curseur « Montagnes » de l'étape Relief suit, pour que « Remplir le relief » garde la même quantité
      if (gen && kind === 'world') toolOptions.mountainAmount = +appState.newWorldMountainAmount();
      const m = gen
        ? kind === 'world'
          ? genWorld(W, H, 8, appState.newWorldLandform(), realmCount > 0)
          : genCity(W, H, undefined, {
              shape: appState.newCityShape(),
              water: appState.newCityWater(),
              population: appState.newCityPopulation(),
              fabric: appState.newCityFabric(),
              terrain: appState.newCityTerrain(),
            })
        : newMap(kind, W, H, kind === 'world' ? 'Nouveau monde' : 'Nouvelle ville', 8);
      if (gen && kind === 'world' && realmCount > 1) withTemporaryMap(m, () => generateRealms(realmCount));
      const nm = $('#nName').value.trim();
      if (nm) m.name = nm.slice(0, 80);
      appState.savedMaps.push(m);
      openMap(m);
      saveLocal();
      $('#nName').value = '';
      $('#dMaps').hidden = true;
      toast(gen ? 'Carte générée : retouchez-la à votre goût' : 'Carte vierge créée');
    };
    $('#impBtn').onclick = () => $('#impFile').click();
    $('#impFile').onchange = async (e) => {
      const f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      try {
        const maps = readMapFile(await f.text());
        appState.savedMaps.push(...maps);
        saveLocal();
        openMap(maps[0]);
        // les joueurs veulent regarder la carte, pas la modifier
        if (maps[0].forPlayers) setPresent(true);
        $('#dMaps').hidden = true;
        toast(maps.length > 1 ? `${maps.length} cartes chargées` : 'Carte chargée : ' + maps[0].name);
      } catch (_) {
        toast("Ce fichier n'est pas une carte valide");
      }
    };
  },
};
