/**
 * map-content-reading
 * Relecture de ce que contient une carte : cases, lieux, tracés, décors, régions, royaumes, annotations, versions.
 * Tout est vérifié, car le fichier peut venir d'une vieille version ou avoir été modifié à la main.
 */
import { newUniqueId } from '../core/utils/math.util.js';
import { assetDefinition } from '../drawing/assets.js';
import { CULTURES } from './culture.model.js';
import { DECORATIONS, type PlacedDecoration } from './deco.model.js';
import { ANNOTATION_COLORS } from './editor.model.js';
import type { MapData, MapItem, MapPath, MapZone, Realm } from './map.model.js';
import { CITY_PATH_TYPES, WORLD_PATH_TYPES } from './path.model.js';
import { RCODES, REALM_COLORS } from './realm.model.js';
import { CITY_TERRAINS, DISTRICTS, WORLD_TERRAINS } from './terrain.model.js';

/** Une carte lue dans un fichier ou dans le navigateur : rien n'y est encore vérifié. */
export type PlainMap = Record<string, unknown>;

/** Le genre et la taille d'une carte. */
export type MapGrid = Pick<MapData, 'kind' | 'w' | 'h' | 'cs'>;

const MAX_DECORATIONS = 8000;
const MAX_VERSIONS = 12;
/** Longueurs maximales des textes. */
const MAX_ZONE_NAME_LENGTH = 80;
const MAX_REALM_NAME_LENGTH = 50;
const MAX_NOTE_LENGTH = 140;
const MAX_VERSION_NAME_LENGTH = 60;
const NOTE_TYPES = ['arrow', 'zone', 'circle', 'note'];
const HEXADECIMAL_COLOR = /^#[0-9a-f]{6}$/i;
/** Code d'une case sans quartier, sans royaume ou sans rien dessous. */
const NOTHING = '0';

/** Les entrées d'une liste ; aucune si ce n'est pas une liste. Chaque entrée reste à vérifier. */
const entriesOf = <Entry>(list: unknown): Entry[] => (Array.isArray(list) ? list.filter(Boolean) : []);
const isPoint = (point: unknown) =>
  Array.isArray(point) && typeof point[0] === 'number' && typeof point[1] === 'number';
const textOr = (text: unknown, fallback: string) => (typeof text === 'string' ? text : fallback);
const readColor = (color: string, fallback: string) => (HEXADECIMAL_COLOR.test(color) ? color : fallback);
const terrainsOf = ({ kind }: MapGrid) => (kind === 'world' ? WORLD_TERRAINS : CITY_TERRAINS);

/** Est-ce un texte d'une lettre par case ? */
export const hasOneLetterPerCell = (letters: unknown, cellCount: number): letters is string =>
  typeof letters === 'string' && letters.length === cellCount;

/** Lit un texte d'une lettre par case, en remplaçant les lettres refusées ; `null` si sa longueur est fausse. */
function readLetters(letters: unknown, { w, h }: MapGrid, isKnown: (letter: string) => boolean, fallback: string) {
  if (!hasOneLetterPerCell(letters, w * h)) return null;
  return [...letters].map((letter) => (isKnown(letter) ? letter : fallback));
}

/** Le terrain de chaque case ; une lettre inconnue devient de la mer, ou de l'herbe sur un plan de ville. */
export function readCells(letters: string, grid: MapGrid): string[] {
  const terrains = terrainsOf(grid);
  return readLetters(letters, grid, (letter) => !!terrains[letter], grid.kind === 'world' ? 'o' : 'g');
}

/** Le quartier de chaque case d'un plan de ville. */
export const readDistricts = (letters: unknown, grid: MapGrid): string[] =>
  readAutomaticDistricts(letters, grid) ?? Array(grid.w * grid.h).fill(NOTHING);

/** Les quartiers posés automatiquement ; `null` s'il n'y en a pas. */
export const readAutomaticDistricts = (letters: unknown, grid: MapGrid) =>
  readLetters(letters, grid, (letter) => !!DISTRICTS[letter], NOTHING);

/** Le terrain qu'avaient des cases avant une génération ; `null` si la carte ne l'a pas gardé. */
export function readTerrainUnder(letters: unknown, grid: MapGrid) {
  const terrains = terrainsOf(grid);
  return readLetters(letters, grid, (letter) => !!terrains[letter], NOTHING);
}

/** Le royaume de chaque case ; `null` s'il n'y en a pas. */
export const readRealmCells = (letters: unknown, grid: MapGrid) =>
  readLetters(letters, grid, (letter) => RCODES.includes(letter), NOTHING);

/** Lieux, bâtiments et textes, sans ceux d'un type inconnu. */
export const readItems = (items: unknown): MapItem[] =>
  entriesOf<MapItem>(items)
    .filter(
      ({ t: type, x, y }) =>
        typeof x === 'number' && typeof y === 'number' && (type === 'text' || assetDefinition(type)),
    )
    .map((item) => ({
      ...item,
      id: String(item.id || newUniqueId()),
      label: textOr(item.label, ''),
      note: textOr(item.note, ''),
      // absente du fichier quand elle est vide, comme sur les cartes d'avant
      playerNote: textOr(item.playerNote, '') || undefined,
      link: textOr(item.link, ''),
      text: textOr(item.text, ''),
    }));

/** Rivières, routes, rues… d'au moins deux points. */
export const readPaths = (paths: unknown): MapPath[] =>
  entriesOf<MapPath>(paths).filter(
    ({ pts: points, t: type }) =>
      Array.isArray(points) &&
      points.length > 1 &&
      (WORLD_PATH_TYPES[type] || CITY_PATH_TYPES[type]) &&
      points.every(isPoint),
  );

/** Décor peint. */
export const readDecorations = (decorations: unknown): PlacedDecoration[] =>
  entriesOf<PlacedDecoration>(decorations)
    .filter(
      (decoration) =>
        Array.isArray(decoration) &&
        DECORATIONS[decoration[0]] &&
        typeof decoration[1] === 'number' &&
        typeof decoration[2] === 'number',
    )
    // une vieille carte peut ne pas avoir la taille ou le modèle
    .map(([type, x, y, size, look]): PlacedDecoration => [type, x, y, Number(size) || 1, Number(look) || 0])
    .slice(0, MAX_DECORATIONS);

/** Régions reliées à une carte détaillée. */
export const readZones = (zones: unknown): MapZone[] =>
  entriesOf<MapZone>(zones)
    .filter(
      ({ link, rect }) =>
        typeof link === 'string' &&
        Array.isArray(rect) &&
        rect.length === 4 &&
        rect.every((side) => typeof side === 'number'),
    )
    .map(({ id, link, name, rect }) => ({
      id: String(id || newUniqueId()),
      link,
      rect,
      name: String(name || 'Région').slice(0, MAX_ZONE_NAME_LENGTH),
    }));

/** Liste des royaumes. */
export const readRealms = (realms: unknown): Realm[] =>
  entriesOf<Realm>(realms)
    .filter((realm) => RCODES.includes(realm.c))
    .map((realm) => ({
      c: realm.c,
      name: String(realm.name || 'Royaume').slice(0, MAX_REALM_NAME_LENGTH),
      col: readColor(realm.col, REALM_COLORS[0]),
      cul: CULTURES[realm.cul] ? realm.cul : 'generique',
      ...(realm.auto === true ? { auto: true } : {}),
    }));

/** Annotations du MJ. */
export const readNotes = (notes: unknown): MapData['notes'] =>
  entriesOf<MapData['notes'][number]>(notes)
    .filter((note) => NOTE_TYPES.includes(note.t))
    .map((note) => ({
      ...note,
      col: readColor(note.col, ANNOTATION_COLORS[0]),
      text: textOr(note.text, '').slice(0, MAX_NOTE_LENGTH),
    }))
    .filter((note) =>
      note.t === 'circle' || note.t === 'note'
        ? typeof note.x === 'number' && typeof note.y === 'number'
        : Array.isArray(note.pts) &&
          note.pts.every((point: unknown) => Array.isArray(point) && typeof point[0] === 'number'),
    );

/** Versions enregistrées de la carte. */
export const readVersions = (versions: unknown): MapData['versions'] =>
  entriesOf<MapData['versions'][number]>(versions)
    .filter(({ data }) => typeof data === 'string')
    .slice(0, MAX_VERSIONS)
    .map(({ at, data, id, name }) => ({
      id: String(id || newUniqueId()),
      name: String(name || 'Version').slice(0, MAX_VERSION_NAME_LENGTH),
      at: Number(at) || 0,
      data,
    }));
