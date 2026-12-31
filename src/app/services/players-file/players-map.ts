/**
 * players-map
 * La carte à donner aux joueurs : celle qu'ils voient dans leur fenêtre, sans rien de ce qu'on leur cache. Ce qui est
 * caché n'est pas masqué mais absent : même ouvert dans un éditeur de texte, le fichier n'en dit rien.
 *
 * Étapes : ce que montre le brouillard (fog-sight), les cases (seen-cells), les lieux et textes (seen-items), les tracés
 * (seen-paths), le relief (seen-relief), le groupe (seen-party), puis les royaumes et la mise en page. La carte est
 * écrite champ par champ, sans recopier celle du MJ : un champ ajouté plus tard ne part pas tant qu'on ne l'a pas mis ici.
 */
import { activeMapStyle } from '../../core/render-style.js';
import { appState } from '../../core/state.js';
import { toolOptions } from '../../models/editor.model.js';
import { currentMapLayout } from '../../models/layout.model.js';
import { type MapData, type MapItem, newMapId, type Realm } from '../../models/map.model.js';
import { visPath } from '../editing/item-picking.service.js';
import { type FogSight, readFogSight } from './fog-sight.js';
import { keepSeenCells, nearestSeenCells } from './seen-cells.js';
import { keepSeenItems } from './seen-items.js';
import { keepSeenParty } from './seen-party.js';
import { keepSeenPaths } from './seen-paths.js';
import { keepSeenRelief } from './seen-relief.js';

/** Case sans quartier ni royaume (enregistrée dans les cartes). */
const NO_CODE = '0';
/** Nom d'un royaume dont les joueurs voient les terres, mais pas le nom. */
const UNNAMED_REALM = 'Royaume inconnu';

/** Le terrain, les quartiers et les royaumes des cases visibles. */
function seenGrids(map: MapData, sight: FogSight) {
  const models = nearestSeenCells(map, sight),
    hasRealms = !!map.realm && !toolOptions.hiddenLayers.royaumes;
  return {
    cells: keepSeenCells(map.cells, models, map.kind === 'world' ? 'o' : 'g'),
    dist: map.dist && keepSeenCells(map.dist, models, NO_CODE),
    realm: hasRealms ? keepSeenCells(map.realm!, models, NO_CODE) : undefined,
  };
}

/** Les royaumes dont on voit une terre ; leur nom seulement s'il est écrit sur la partie visible. */
function seenRealms(map: MapData, codes: string[] | undefined, items: MapItem[]): Realm[] {
  const seenCodes = new Set(codes),
    writtenNames = items.filter(({ t, text }) => t === 'text' && text).map(({ text }) => text!.toUpperCase()),
    // la carte écrit « ALBE » pour le « Royaume d'Albe »
    isWritten = (name: string) => writtenNames.some((writtenName) => name.toUpperCase().endsWith(writtenName));
  return (map.realms ?? [])
    .filter(({ c: code }) => seenCodes.has(code))
    .map(({ c, name, col }) => ({ c, col, name: isWritten(name) ? name : UNNAMED_REALM, cul: 'generique' }));
}

/** La mise en page, sans ce que ses réglages diraient de caché : titre non affiché, lignes et noms masqués. */
function layoutForPlayers(map: MapData, seen: Pick<MapData, 'cells' | 'paths' | 'objs'>) {
  if (!map.lay) return null;
  const { cart: hasTitleBlock, title, sub, legendHidden } = currentMapLayout(),
    seenKeys = new Set([
      ...seen.cells.map((letter) => 'terrain:' + letter),
      ...seen.paths.map((path) => 'path:' + path.t),
      ...seen.objs.map((item) => 'place:' + item.t),
    ]);
  return {
    ...map.lay,
    title: hasTitleBlock ? title : '',
    sub: hasTitleBlock ? sub : '',
    legendHidden: legendHidden.filter((key) => seenKeys.has(key)),
    // les noms masqués ne sont plus dans la carte
    hiddenNames: [],
  };
}

/** Le toit choisi pour les quartiers qu'on voit. */
const seenDistrictRoofs = ({ districtRoofs }: MapData, districts: string[] | null) =>
  districtRoofs && Object.fromEntries(Object.entries(districtRoofs).filter(([code]) => districts?.includes(code)));

/** La carte ouverte, telle que les joueurs peuvent l'avoir chez eux. */
export function createPlayersMap(): MapData {
  const map: MapData = appState.currentMap,
    { name, kind, w, h, cs, dscale, shade, style, lettering, icons, relief } = map,
    sight = readFogSight(map, activeMapStyle.current.id),
    grids = seenGrids(map, sight),
    objs = keepSeenItems(map, sight),
    paths = keepSeenPaths(map, map.paths.filter(visPath), sight),
    deco = toolOptions.hiddenLayers.details ? [] : (map.deco ?? []).filter(([, x, y]) => sight.isClear(x, y)),
    now = Date.now();
  return {
    ...{ id: newMapId(), name, kind, w, h, cs, dscale, shade, style, lettering, icons, relief },
    ...grids,
    objs,
    paths,
    deco,
    realms: seenRealms(map, grids.realm, objs),
    lay: layoutForPlayers(map, { cells: grids.cells, paths, objs }),
    roadLook: map.roadLook,
    unknownLandsEdge: map.unknownLandsEdge,
    cityRelief: keepSeenRelief(map, sight),
    blockRoofColor: map.blockRoofColor,
    houseRoof: map.houseRoof,
    districtRoofs: seenDistrictRoofs(map, grids.dist),
    fog: map.fog,
    party: toolOptions.hiddenLayers.groupe ? undefined : keepSeenParty(map, sight),
    forPlayers: true,
    created: now,
    updated: now,
  };
}
