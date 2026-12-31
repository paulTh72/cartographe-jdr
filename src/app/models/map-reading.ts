/**
 * map-reading
 * Relecture d'une carte enregistrée ou importée, avec vérification de tout ce qu'elle contient.
 * Chaque sorte de contenu (lieux, tracés, royaumes…) est relue dans `map-content-reading.ts`.
 */
import { newUniqueId } from '../core/utils/math.util.js';
import { isBlockRoofColor } from './city-block.model.js';
import { readCityRelief } from './city-relief.model.js';
import { CULTURES } from './culture.model.js';
import { readFog } from './fog.model.js';
import { isHouseRoof, readDistrictRoofs } from './house-roof.model.js';
import { LETTERINGS } from './lettering.model.js';
import {
  hasOneLetterPerCell,
  type MapGrid,
  type PlainMap,
  readAutomaticDistricts,
  readCells,
  readDecorations,
  readDistricts,
  readItems,
  readNotes,
  readPaths,
  readRealmCells,
  readRealms,
  readTerrainUnder,
  readVersions,
  readZones,
} from './map-content-reading.js';
import type { MapData } from './map.model.js';
import { readParty } from './party.model.js';
import { isRoadLook } from './road-look.model.js';
import { STYLES } from './style.model.js';
import { isUnknownLandsEdge } from './unknown-lands.model.js';

/** Côté d'une carte, en cases. */
const MIN_MAP_SIDE = 8;
const MAX_MAP_SIDE = 400;
const MAX_NAME_LENGTH = 80;

/**
 * Relit une carte enregistrée ou importée. Ce qui est abîmé, inconnu ou absent est écarté ou remplacé par sa valeur
 * normale ; `null` si ce n'est pas une carte.
 */
export function fromPlain(plainMap: PlainMap): MapData | null {
  if (!plainMap || (plainMap.kind !== 'world' && plainMap.kind !== 'city')) return null;
  const width = Number(plainMap.w) | 0,
    height = Number(plainMap.h) | 0,
    isSizeAllowed = Math.min(width, height) >= MIN_MAP_SIDE && Math.max(width, height) <= MAX_MAP_SIDE;
  if (!isSizeAllowed || !hasOneLetterPerCell(plainMap.cells, width * height)) return null;
  const grid: MapGrid = {
    kind: plainMap.kind,
    w: width,
    h: height,
    cs: plainMap.kind === 'world' && Number(plainMap.cs) === 8 ? 8 : 16,
  };
  return {
    ...readOptionalFields(plainMap, grid),
    ...readMapContent(plainMap, grid),
    ...readSettings(plainMap),
    id: String(plainMap.id || 'map-' + newUniqueId()),
    name: String(plainMap.name || 'Sans titre').slice(0, MAX_NAME_LENGTH),
    ...grid,
    created: Number(plainMap.created) || Date.now(),
    updated: Number(plainMap.updated) || Date.now(),
    versions: readVersions(plainMap.versions),
  };
}

/** Les cases et tout ce qui est posé dessus. */
function readMapContent(plainMap: PlainMap, grid: MapGrid) {
  return {
    cells: readCells(plainMap.cells as string, grid),
    dist: grid.kind === 'city' ? readDistricts(plainMap.dist, grid) : null,
    objs: readItems(plainMap.objs),
    paths: readPaths(plainMap.paths),
    deco: readDecorations(plainMap.deco),
    zones: readZones(plainMap.zones),
    realm: readRealmCells(plainMap.realm, grid),
    realms: readRealms(plainMap.realms),
    notes: readNotes(plainMap.notes),
  };
}

/** Les réglages d'apparence, toujours présents sur la carte. */
function readSettings(plainMap: PlainMap) {
  const { culture, dscale, icons, lay, parent, relief, sample, shade, style } = plainMap;
  return {
    culture: CULTURES[culture as string] ? (culture as string) : '',
    dscale: Math.max(1, Math.min(3, Number(dscale) || 1)),
    shade: shade !== false,
    lay: lay && typeof lay === 'object' ? lay : null,
    parent: typeof parent === 'string' ? parent : '',
    sample: !!sample,
    style: STYLES[style as string] ? (style as string) : '',
    icons: icons === 'blason' ? 'blason' : '',
    relief: relief === 'plat' ? 'plat' : '',
  };
}

/** Les champs que la carte n'a que si elle s'en sert. */
function readOptionalFields(plainMap: PlainMap, grid: MapGrid): Partial<MapData> {
  const { cityCenter, forPlayers, lettering, roadLook, unknownLandsEdge } = plainMap,
    isCity = grid.kind === 'city';
  return withoutAbsentFields({
    fog: readFog(plainMap.fog, grid),
    forPlayers: forPlayers === true,
    party: readParty(plainMap.party),
    terrainUnderFields: readTerrainUnder(plainMap.terrainUnderFields, grid),
    terrainUnderWater: readTerrainUnder(plainMap.terrainUnderWater, grid),
    terrainUnderSquares: readTerrainUnder(plainMap.terrainUnderSquares, grid),
    automaticDistricts: readAutomaticDistricts(plainMap.automaticDistricts, grid),
    cityCenter: Array.isArray(cityCenter) && cityCenter.length === 2 && cityCenter.every(Number.isFinite) && cityCenter,
    lettering: LETTERINGS[lettering as string] && lettering,
    roadLook: !isCity && isRoadLook(roadLook) && roadLook,
    unknownLandsEdge: !isCity && isUnknownLandsEdge(unknownLandsEdge) && unknownLandsEdge,
    cityRelief: isCity && readCityRelief(plainMap.cityRelief),
    blockRoofColor: isCity && isBlockRoofColor(plainMap.blockRoofColor) && plainMap.blockRoofColor,
    houseRoof: isCity && isHouseRoof(plainMap.houseRoof) && plainMap.houseRoof,
    districtRoofs: isCity && readDistrictRoofs(plainMap.districtRoofs),
    generatedPavings: isCity && readTerrainUnder(plainMap.generatedPavings, grid),
    generatedKinds: isCity && readGeneratedKinds(plainMap.generatedKinds),
  });
}

/** Le dessin donné à chaque tracé par la génération : seulement des textes, ou rien si le champ est abîmé. */
function readGeneratedKinds(plainKinds: unknown): Record<string, string> | null {
  if (!plainKinds || typeof plainKinds !== 'object' || Array.isArray(plainKinds)) return null;
  return Object.fromEntries(
    Object.entries(plainKinds).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
  );
}

/** Enlève les champs vides ou refusés. */
const withoutAbsentFields = (fields: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(fields).filter(([, content]) => content));
