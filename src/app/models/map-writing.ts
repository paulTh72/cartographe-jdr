/**
 * map-writing
 * Écriture d'une carte, pour l'enregistrer, l'exporter ou garder une étape d'annulation.
 */
import { fogToPlain } from './fog.model.js';
import type { MapData } from './map.model.js';

/** Champs écrits seulement quand la carte s'en sert : l'absence d'un champ veut dire « comme avant qu'il existe ». */
const OPTIONAL_LETTER_FIELDS = [
  'terrainUnderWater',
  'terrainUnderSquares',
  'automaticDistricts',
  'generatedPavings',
] as const;
const OPTIONAL_CITY_FIELDS = ['cityRelief', 'blockRoofColor', 'houseRoof', 'districtRoofs', 'generatedKinds'] as const;

/** Les champs de cette liste que la carte a. */
const presentFields = <Field extends keyof MapData>(map: MapData, fields: readonly Field[]) =>
  Object.fromEntries(fields.filter((field) => map[field]).map((field) => [field, map[field]])) as Partial<
    Pick<MapData, Field>
  >;

/** De même pour les champs d'une lettre par case, écrits en un seul texte. */
const presentLetterFields = <Field extends string>(map: MapData, fields: readonly Field[]) =>
  Object.fromEntries(fields.filter((field) => map[field]).map((field) => [field, map[field].join('')])) as Partial<
    Record<Field, string>
  >;

/** La carte telle qu'on l'enregistre : un objet simple, où les cases tiennent dans un texte. */
export const toPlain = (map: MapData) => ({
  id: map.id,
  parent: map.parent || '',
  name: map.name,
  kind: map.kind,
  w: map.w,
  h: map.h,
  cs: map.cs || 16,
  cells: map.cells.join(''),
  dist: map.dist ? map.dist.join('') : '',
  objs: map.objs,
  paths: map.paths,
  deco: map.deco || [],
  zones: map.zones || [],
  dscale: map.dscale || 1,
  realm: map.realm ? map.realm.join('') : '',
  realms: map.realms || [],
  terrainUnderFields: map.terrainUnderFields ? map.terrainUnderFields.join('') : '',
  ...presentLetterFields(map, OPTIONAL_LETTER_FIELDS),
  ...presentFields(map, ['cityCenter']),
  notes: map.notes || [],
  culture: map.culture || '',
  shade: map.shade !== false,
  lay: map.lay || null,
  style: map.style || '',
  ...presentFields(map, ['lettering']),
  icons: map.icons || '',
  relief: map.relief || '',
  ...presentFields(map, ['roadLook', 'unknownLandsEdge']),
  ...(map.fog ? { fog: fogToPlain(map.fog) } : {}),
  ...(map.forPlayers ? { forPlayers: true } : {}),
  ...presentFields(map, ['party', ...OPTIONAL_CITY_FIELDS]),
  versions: map.versions || [],
  created: map.created || 0,
  updated: map.updated || 0,
  sample: !!map.sample,
});

/** Sérialisation pour l'historique Annuler / Rétablir (sans les versions, trop lourdes). */
export const serializeForHistory = (map: MapData) => JSON.stringify({ ...toPlain(map), versions: [] });
