/**
 * catalogue.service
 * Les entrées du catalogue pour la carte ouverte : leur nom, la recherche, et les étapes où elles s'emploient.
 */
import { appState } from '../../core/state.js';
import { assetDefinition } from '../../drawing/assets.js';
import {
  CATALOGUE,
  ENTRY_SEARCH_WORDS,
  ENTRY_KIND_TOOLS,
  type CatalogueFamily,
  type EntryKind,
  type MapKind,
} from '../../models/catalogue.model.js';
import { CITY_STEP_KEYS, CITY_STEPS } from '../../models/city-step.model.js';
import { DECORATIONS } from '../../models/deco.model.js';
import { DECORATION_STEP, RIVERS_STEP, toolOptions } from '../../models/editor.model.js';
import { CITY_PATH_TYPES, TERRAIN_PATH_TYPES, WORLD_PATH_TYPES } from '../../models/path.model.js';
import { CITY_TERRAINS, WORLD_TERRAINS } from '../../models/terrain.model.js';
import { currentAssetType } from '../editing/tool-choice.js';

/** Une entrée du catalogue : un élément, un terrain, un décor ou un tracé. */
export interface CatalogueEntry {
  /** Sorte et clé réunies, par exemple « asset:ville » : c'est ce qui est gardé dans les favoris. */
  id: string;
  key: string;
  name: string;
  family: CatalogueFamily;
}

export const openMapKind = (): MapKind => (appState.currentMap.kind === 'world' ? 'world' : 'city');

const entryId = (kind: EntryKind, key: string) => `${kind}:${key}`;

/** Nom affiché d'une entrée. */
function entryName(mapKind: MapKind, kind: EntryKind, key: string): string {
  const isWorld = mapKind === 'world';
  if (kind === 'asset') return assetDefinition(key, mapKind).n;
  if (kind === 'decoration') return DECORATIONS[key].n;
  if (kind === 'terrain') return (isWorld ? WORLD_TERRAINS : CITY_TERRAINS)[key].n;
  return (isWorld ? WORLD_PATH_TYPES : CITY_PATH_TYPES)[key].n;
}

/** Les entrées d'une famille. */
export const familyEntries = (family: CatalogueFamily): CatalogueEntry[] =>
  family.keys.map((key) => ({
    id: entryId(family.kind, key),
    key,
    name: entryName(openMapKind(), family.kind, key),
    family,
  }));

/** Toutes les entrées de la carte ouverte. */
export const allEntries = (): CatalogueEntry[] => CATALOGUE[openMapKind()].flatMap(familyEntries);

/** Nombre d'entrées de cette partie du catalogue pour la carte ouverte. */
export const countEntries = (section: EntryKind): number =>
  CATALOGUE[openMapKind()]
    .filter((family) => family.section === section)
    .reduce((count, { keys }) => count + keys.length, 0);

/** L'entrée de cet identifiant ; rien si elle n'existe pas sur cette sorte de carte. */
export const findEntry = (id: string): CatalogueEntry | undefined => allEntries().find((entry) => entry.id === id);

/** L'entrée choisie pour un outil ; rien pour les outils sans catalogue et pour les quartiers. */
export function chosenEntry(tool: string): CatalogueEntry | undefined {
  const isWorld = openMapKind() === 'world';
  if (tool === 'place') return findEntry(entryId('asset', currentAssetType()));
  if (tool === 'deco') return findEntry(entryId('decoration', toolOptions.decorType));
  if (tool === 'paint' && (isWorld || toolOptions.cityPaintLayer === 'sol'))
    return findEntry(entryId('terrain', isWorld ? toolOptions.worldTerrain : toolOptions.cityTerrain));
  return undefined;
}

/** Étapes d'une carte du monde où une entrée s'emploie. */
function worldStepsOf({ key, family }: CatalogueEntry): string[] {
  if (family.section === 'decoration') return [DECORATION_STEP];
  if (family.kind === 'asset') return ['details'];
  if (family.kind === 'path') return [TERRAIN_PATH_TYPES.includes(key) ? RIVERS_STEP : 'details'];
  return ['terrain'];
}

/** Étapes d'un plan de ville où une entrée s'emploie. */
const cityStepsOf = ({ key, family }: CatalogueEntry): string[] =>
  CITY_STEP_KEYS.filter((step) => {
    const { tools, soils, pathTypes, assetCategories } = CITY_STEPS[step];
    if (family.kind === 'asset') return assetCategories.some(([, types]) => types.includes(key));
    if (family.kind === 'terrain') return soils.includes(key);
    if (family.kind === 'path') return pathTypes.includes(key);
    return tools.includes(ENTRY_KIND_TOOLS.decoration);
  });

/** Étape en cours de la carte ouverte. */
export const currentStep = (): string =>
  openMapKind() === 'world' ? toolOptions.worldBuildStep : toolOptions.cityBuildStep;

/** L'étape où employer cette entrée : l'étape en cours si elle la propose, sinon la première qui la propose. */
export function stepFor(entry: CatalogueEntry): string {
  const steps = openMapKind() === 'world' ? worldStepsOf(entry) : cityStepsOf(entry);
  return steps.includes(currentStep()) ? currentStep() : steps[0];
}

/** Les entrées de l'outil actif, à l'étape en cours : les seules que montre le panneau. */
export const isForActiveTool = (entry: CatalogueEntry): boolean =>
  ENTRY_KIND_TOOLS[entry.family.kind] === appState.activeTool && stepFor(entry) === currentStep();

/** Texte sans accents, majuscules ni apostrophes, pour comparer ce qui est cherché aux noms. */
const simplifyText = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/[’']/g, ' ');

/** Longueur à partir de laquelle un « s » ou un « x » final est pris pour un pluriel. */
const MIN_PLURAL_LENGTH = 4;

/** « dragons » trouve aussi « dragon », sans toucher aux mots courts comme « bois ». */
const removePlural = (word: string) => (word.length > MIN_PLURAL_LENGTH ? word.replace(/[sx]$/, '') : word);

/** Les entrées qui contiennent tous les mots cherchés : d'abord celles dont le nom commence par le premier mot. */
export function searchEntries(query: string): CatalogueEntry[] {
  const words = simplifyText(query).split(/\s+/).filter(Boolean).map(removePlural);
  if (!words.length) return [];
  const nameRank = ({ name }: CatalogueEntry) => {
    const position = simplifyText(name).indexOf(words[0]);
    return position < 0 ? 2 : Math.min(position, 1);
  };
  const entryWords = ENTRY_SEARCH_WORDS[openMapKind()];
  return allEntries()
    .filter(({ id, name, family }) => {
      const searchedText = simplifyText(`${name} ${family.title} ${family.searchWords} ${entryWords[id] ?? ''}`);
      return words.every((word) => searchedText.includes(word));
    })
    .sort((a, b) => nameRank(a) - nameRank(b));
}
